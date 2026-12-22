import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { parseIstInput } from "./dates";
import type { ActionResult } from "./types";

// ── Results ──────────────────────────────────────────────────────────────────

export function ok(message?: string): ActionResult {
  return { ok: true, message };
}

export function fail(error: string, fieldErrors?: Record<string, string>): ActionResult {
  return { ok: false, error, fieldErrors };
}

/** Converts a zod error into a result with one message per field path ("stops.2.note"). */
export function invalid(error: z.ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in fieldErrors)) fieldErrors[key] = issue.message;
  }
  return { ok: false, error: "Please check the highlighted fields and try again.", fieldErrors };
}

// ── Reading FormData ─────────────────────────────────────────────────────────

/**
 * Plain object of the string fields in a form. Fields listed in `multi`
 * (checkbox groups) are returned as string arrays.
 */
export function readForm(formData: FormData, multi: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    // React adds $ACTION_* bookkeeping fields to progressively enhanced forms.
    if (typeof value !== "string" || key.startsWith("$") || multi.includes(key)) continue;
    out[key] = value;
  }
  for (const key of multi) out[key] = formData.getAll(key).filter((v): v is string => typeof v === "string");
  return out;
}

/** Collects `prefix:<uuid>` number fields (price tables) into a map; blank inputs become null. */
export function readPriceMap(formData: FormData, prefix: string): Map<string, number | null> | "invalid" {
  const out = new Map<string, number | null>();
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string" || !key.startsWith(`${prefix}:`)) continue;
    const id = key.slice(prefix.length + 1);
    if (!z.uuid().safeParse(id).success) return "invalid";
    const raw = value.trim();
    if (raw === "") {
      out.set(id, null);
      continue;
    }
    const amount = Number(raw);
    if (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000) return "invalid";
    out.set(id, amount);
  }
  return out;
}

// ── Zod building blocks ──────────────────────────────────────────────────────

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : (v ?? undefined));
const missingToBlank = (v: unknown) => v ?? "";

export const zId = z.uuid("Choose a valid option");

export const zOptionalId = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)),
  z.uuid("Choose a valid option").nullable(),
);

export function zText(max = 200) {
  return z.preprocess(missingToBlank, z.string().trim().max(max, `Keep this under ${max} characters`));
}

export function zRequired(label: string, max = 200) {
  return z.preprocess(
    missingToBlank,
    z.string().trim().min(1, `${label} is required`).max(max, `Keep this under ${max} characters`),
  );
}

/** Trimmed text that is stored as NULL when left blank. */
export function zNullableText(max = 200) {
  return z.preprocess(
    missingToBlank,
    z
      .string()
      .trim()
      .max(max, `Keep this under ${max} characters`)
      .transform((v) => (v === "" ? null : v)),
  );
}

export function zInt(label: string, min = 0, max = 10_000_000) {
  return z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label} is required` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`),
  );
}

export function zOptionalInt(label: string, min = 0, max = 10_000_000) {
  return z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)),
    z.coerce
      .number({ error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`)
      .nullable(),
  );
}

export function zFloat(label: string, min: number, max: number) {
  return z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label} is required` })
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`),
  );
}

/** Checkbox / hidden boolean. An unchecked checkbox is simply absent from the form. */
export const zBool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const zSlug = z.preprocess(
  missingToBlank,
  z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Slug is required")
    .max(120, "Keep the slug under 120 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens only"),
);

export const zTime = z.preprocess(
  missingToBlank,
  z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time as HH:mm"),
);

/** One entry per line → trimmed string[] with blanks removed. */
export function zLines(maxItems = 40, maxLength = 300) {
  return z.preprocess(
    missingToBlank,
    z
      .string()
      .transform((v) =>
        v
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
      )
      .pipe(
        z
          .array(z.string().max(maxLength, `Keep each line under ${maxLength} characters`))
          .max(maxItems, `At most ${maxItems} lines`),
      ),
  );
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toDateOnly(value: string, ctx: z.RefinementCtx): Date {
  const date = DATE_RE.test(value) ? new Date(value) : new Date(Number.NaN);
  if (Number.isNaN(date.getTime())) {
    ctx.addIssue({ code: "custom", message: "Enter a valid date" });
    return z.NEVER;
  }
  return date;
}

/** `<input type="date">` → Date for a date-only column (UTC midnight). */
export const zDateOnly = z.preprocess(missingToBlank, z.string().trim().min(1, "Choose a date").transform(toDateOnly));

export const zOptionalDateOnly = z.preprocess(
  missingToBlank,
  z
    .string()
    .trim()
    .transform((v, ctx) => (v === "" ? null : toDateOnly(v, ctx))),
);

function toIstInstant(value: string, ctx: z.RefinementCtx): Date {
  const date = parseIstInput(value);
  if (!date) {
    ctx.addIssue({ code: "custom", message: "Enter a valid date and time" });
    return z.NEVER;
  }
  return date;
}

/** `<input type="datetime-local">` (IST wall-clock) → UTC instant. */
export const zIstDateTime = z.preprocess(
  missingToBlank,
  z.string().trim().min(1, "Choose a date and time").transform(toIstInstant),
);

export const zOptionalIstDateTime = z.preprocess(
  missingToBlank,
  z
    .string()
    .trim()
    .transform((v, ctx) => (v === "" ? null : toIstInstant(v, ctx))),
);

/** Hidden field holding JSON produced by a client-side editor. */
export function zJson<T extends z.ZodType>(schema: T) {
  return z.preprocess((value, ctx) => {
    if (typeof value !== "string" || value === "") return undefined;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "This section could not be read. Reload the page and try again." });
      return z.NEVER;
    }
  }, schema);
}

export const zOptionalUrl = z.preprocess(
  missingToBlank,
  z
    .string()
    .trim()
    .max(600, "Keep the link under 600 characters")
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v) || v.startsWith("/"), "Enter a full link starting with https://")
    .transform((v) => (v === "" ? null : v)),
);

// ── Prisma errors ────────────────────────────────────────────────────────────

/** For a unique-constraint violation returns a lowercase description of the fields involved. */
export function uniqueTarget(error: unknown): string | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return JSON.stringify(error.meta?.target ?? error.message).toLowerCase();
  }
  return null;
}

/**
 * Maps a unique violation to a friendly field error. `rules` are checked in
 * order; the first whose needles ALL appear in the constraint target wins.
 */
export function uniqueFail(
  error: unknown,
  rules: { needles: string[]; field: string; message: string }[],
): ActionResult | null {
  const target = uniqueTarget(error);
  if (target === null) return null;
  for (const rule of rules) {
    if (rule.needles.every((needle) => target.includes(needle.toLowerCase()))) {
      return fail(rule.message, { [rule.field]: rule.message });
    }
  }
  return fail("That value is already in use. Please choose a different one.");
}

/** True when a delete / update was refused because other records still point at the row. */
export function isForeignKeyError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2003" || error.code === "P2014")
  );
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

/**
 * Detects the Postgres exclusion constraints that stop a vehicle or driver
 * being double-booked (SQLSTATE 23P01). Returns which resource clashed.
 */
export function overlapViolation(error: unknown): "vehicle" | "driver" | "unknown" | null {
  const text = error instanceof Error ? `${error.message} ${JSON.stringify((error as { meta?: unknown }).meta ?? "")}` : "";
  if (text.includes("booking_assignments_vehicle_no_overlap")) return "vehicle";
  if (text.includes("booking_assignments_driver_no_overlap")) return "driver";
  if (text.includes("23P01") || text.includes("exclusion constraint")) return "unknown";
  return null;
}
