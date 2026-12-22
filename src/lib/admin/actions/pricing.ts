"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { ADJUSTMENTS, ART_KEYS, RENTAL_KINDS, SERVICE_TYPES } from "../constants";
import type { ActionResult, ActionState } from "../types";
import {
  fail,
  invalid,
  isForeignKeyError,
  isNotFoundError,
  ok,
  readForm,
  readPriceMap,
  uniqueFail,
  zBool,
  zFloat,
  zId,
  zInt,
  zOptionalDateOnly,
  zOptionalId,
  zRequired,
  zSlug,
  zText,
} from "../validation";

// ── Vehicle categories (rate table) ──────────────────────────────────────────

const categoryFields = {
  name: zRequired("Name", 80),
  description: zText(300),
  exampleModels: zText(200),
  seats: zInt("Seats", 1, 60),
  luggage: zInt("Luggage", 0, 60),
  perKmRate: zInt("Round-trip rate", 1, 1000),
  oneWayPerKmRate: zInt("One-way rate", 1, 1000),
  minKmPerDay: zInt("Minimum km per day", 0, 2000),
  minKmOneWay: zInt("Minimum km one-way", 0, 2000),
  driverAllowancePerDay: zInt("Driver allowance", 0, 10_000),
  tollFactor: zFloat("Toll factor", 0, 10),
  extraKmRate: zInt("Extra km rate", 0, 1000),
  extraHourRate: zInt("Extra hour rate", 0, 10_000),
  waitingChargePerHour: zInt("Waiting charge", 0, 10_000),
  isActive: zBool,
  sortOrder: zInt("Sort order", 0, 9999),
};

const categoryUpdateSchema = z.object({ id: zId, ...categoryFields });
const categoryCreateSchema = z.object({ slug: zSlug, artKey: z.enum(ART_KEYS), ...categoryFields });

export async function updateVehicleCategory(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = categoryUpdateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  try {
    await db.vehicleCategory.update({ where: { id }, data });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This vehicle category no longer exists.");
    throw error;
  }
  updateTag(TAGS.fleet);
  updateTag(TAGS.pricing);
  refresh();
  return ok(`${data.name} rates saved.`);
}

export async function createVehicleCategory(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = categoryCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await db.vehicleCategory.create({ data: parsed.data });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["slug"], field: "slug", message: "Another vehicle category already uses this slug" },
    ]);
    if (unique) return unique;
    throw error;
  }
  updateTag(TAGS.fleet);
  updateTag(TAGS.pricing);
  refresh();
  return ok(`${parsed.data.name} added.`);
}

// ── Rental plans ─────────────────────────────────────────────────────────────

const planSchema = z.object({
  id: zOptionalId,
  name: zRequired("Name", 80),
  slug: zSlug,
  kind: z.enum(RENTAL_KINDS),
  hours: zInt("Hours", 0, 720),
  includedKm: zInt("Included km", 0, 5000),
  description: zText(300),
  isActive: zBool,
  sortOrder: zInt("Sort order", 0, 9999),
});

/** Creates or updates a rental plan and its price for each vehicle category. */
export async function saveRentalPlan(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = planSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const prices = readPriceMap(formData, "price");
  if (prices === "invalid") return fail("Plan prices must be whole rupee amounts, or left blank.");
  const { id, ...data } = parsed.data;

  const categories = await db.vehicleCategory.findMany({ select: { id: true } });
  const known = new Set(categories.map((c) => c.id));
  const rows = [...prices.entries()].flatMap(([vehicleCategoryId, price]) =>
    price !== null && known.has(vehicleCategoryId) ? [{ vehicleCategoryId, price }] : [],
  );

  try {
    await db.$transaction(async (tx) => {
      const plan = id ? await tx.rentalPlan.update({ where: { id }, data }) : await tx.rentalPlan.create({ data });
      await tx.rentalPlanPrice.deleteMany({ where: { rentalPlanId: plan.id } });
      if (rows.length) {
        await tx.rentalPlanPrice.createMany({ data: rows.map((row) => ({ ...row, rentalPlanId: plan.id })) });
      }
    });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["slug"], field: "slug", message: "Another rental plan already uses this slug" },
    ]);
    if (unique) return unique;
    if (isNotFoundError(error)) return fail("This rental plan no longer exists.");
    throw error;
  }
  updateTag(TAGS.pricing);
  refresh();
  return ok(id ? `${data.name} saved.` : `${data.name} added.`);
}

const toggleSchema = z.object({ id: zId, value: zBool });

export async function setRentalPlanActive(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = toggleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await db.rentalPlan.update({ where: { id: parsed.data.id }, data: { isActive: parsed.data.value } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This rental plan no longer exists.");
    throw error;
  }
  updateTag(TAGS.pricing);
  refresh();
  return ok();
}

// ── Pricing rules (seasonal adjustments) ─────────────────────────────────────

const ruleSchema = z
  .object({
    id: zOptionalId,
    name: zRequired("Name", 80),
    description: zText(300),
    serviceTypes: z.array(z.enum(SERVICE_TYPES)).transform((list) => [...new Set(list)]),
    vehicleCategoryId: zOptionalId,
    adjustment: z.enum(ADJUSTMENTS),
    value: zInt("Value", -100_000, 100_000),
    startDate: zOptionalDateOnly,
    endDate: zOptionalDateOnly,
    isActive: zBool,
  })
  .refine((v) => v.value !== 0, { path: ["value"], message: "Enter a value other than zero" })
  .refine((v) => v.adjustment !== "PERCENT" || (v.value >= -100 && v.value <= 300), {
    path: ["value"],
    message: "A percentage must be between -100 and 300",
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate.getTime() >= v.startDate.getTime(), {
    path: ["endDate"],
    message: "The end date must be on or after the start date",
  });

export async function savePricingRule(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = ruleSchema.safeParse(readForm(formData, ["serviceTypes"]));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  try {
    if (id) await db.pricingRule.update({ where: { id }, data });
    else await db.pricingRule.create({ data });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return fail("That vehicle category no longer exists.", { vehicleCategoryId: "Choose a category" });
    }
    if (isNotFoundError(error)) return fail("This pricing rule no longer exists.");
    throw error;
  }
  updateTag(TAGS.pricing);
  refresh();
  return ok(id ? "Rule saved." : "Rule added.");
}

export async function setPricingRuleActive(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = toggleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await db.pricingRule.update({ where: { id: parsed.data.id }, data: { isActive: parsed.data.value } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This pricing rule no longer exists.");
    throw error;
  }
  updateTag(TAGS.pricing);
  refresh();
  return ok();
}

const deleteSchema = z.object({ id: zId });

export async function deletePricingRule(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("pricing");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  await db.pricingRule.deleteMany({ where: { id: parsed.data.id } });
  updateTag(TAGS.pricing);
  refresh();
  return ok("Rule deleted.");
}
