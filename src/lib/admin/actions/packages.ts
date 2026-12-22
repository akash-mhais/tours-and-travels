"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { PACKAGE_TYPES } from "../constants";
import type { ActionResult, ActionState } from "../types";
import {
  fail,
  invalid,
  isForeignKeyError,
  isNotFoundError,
  ok,
  readForm,
  uniqueFail,
  zBool,
  zFloat,
  zId,
  zInt,
  zJson,
  zLines,
  zOptionalId,
  zOptionalUrl,
  zRequired,
  zSlug,
  zText,
  zTime,
} from "../validation";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const price = z.number().int("Prices must be whole rupees").min(0).max(10_000_000).nullable();

const stopSchema = z.object({
  id: z.uuid().optional(),
  destinationId: z.uuid("Choose a destination for every stop"),
  dayNumber: z.number().int().min(1, "Day must be 1 or more").max(30),
  stayMinutes: z.number().int().min(0, "Stay cannot be negative").max(2880),
  note: z.string().trim().max(300, "Keep stop notes under 300 characters"),
  isOptional: z.boolean(),
  extraCharge: z.number().int().min(0, "Extra charge cannot be negative").max(1_000_000),
});

const pricingSchema = z.object({
  base: z.record(z.uuid(), price),
  seasons: z
    .array(
      z
        .object({
          label: z.string().trim().min(1, "Give each season a name").max(80),
          validFrom: z.string().regex(DATE_RE, "Choose a start date for each season"),
          validTo: z.string().regex(DATE_RE, "Choose an end date for each season"),
          prices: z.record(z.uuid(), price),
        })
        .refine((s) => s.validTo >= s.validFrom, { path: ["validTo"], message: "A season must end on or after its start date" }),
    )
    .max(12, "At most 12 seasons"),
});

const packageSchema = z
  .object({
    id: zOptionalId,
    title: zRequired("Title", 140),
    slug: zSlug,
    type: z.enum(PACKAGE_TYPES),
    summary: zText(300),
    description: zText(6000),
    durationHours: zInt("Duration (hours)", 1, 24),
    durationDays: zInt("Duration (days)", 1, 30),
    startLocationId: z.uuid("Choose where the trip starts"),
    returnsToStart: zBool,
    totalDistanceKm: zFloat("Total distance", 0, 10_000),
    driveMinutes: zInt("Driving time", 0, 100_000),
    inclusions: zLines(),
    exclusions: zLines(),
    imageUrl: zOptionalUrl,
    imageCredit: zText(120),
    imageLicense: zText(60),
    imageSourceUrl: zOptionalUrl,
    artMotif: zRequired("Illustration", 40),
    artPalette: zRequired("Colour palette", 40),
    minAdvanceHours: zInt("Minimum notice", 0, 720),
    maxPassengers: zInt("Maximum passengers", 1, 60),
    availableDays: z
      .array(z.coerce.number().int().min(0).max(6))
      .min(1, "Choose at least one day of the week")
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
    earliestStart: zTime,
    latestStart: zTime,
    isFeatured: zBool,
    isActive: zBool,
    sortOrder: zInt("Sort order", 0, 9999),
    stops: zJson(z.array(stopSchema).max(40, "At most 40 stops")),
    pricing: zJson(pricingSchema),
  })
  .refine((v) => v.latestStart >= v.earliestStart, {
    path: ["latestStart"],
    message: "Latest start must not be before the earliest start",
  });

/** Creates or updates a package together with its stops and price table, in one transaction. */
export async function savePackage(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = packageSchema.safeParse(readForm(formData, ["availableDays"]));
  if (!parsed.success) return invalid(parsed.error);
  const { id, stops, pricing, ...data } = parsed.data;

  const categories = await db.vehicleCategory.findMany({ select: { id: true } });
  const known = new Set(categories.map((c) => c.id));
  const priceRows: {
    vehicleCategoryId: string;
    price: number;
    seasonLabel: string | null;
    validFrom: Date | null;
    validTo: Date | null;
  }[] = [];
  for (const [vehicleCategoryId, amount] of Object.entries(pricing.base)) {
    if (amount !== null && known.has(vehicleCategoryId)) {
      priceRows.push({ vehicleCategoryId, price: amount, seasonLabel: null, validFrom: null, validTo: null });
    }
  }
  for (const season of pricing.seasons) {
    for (const [vehicleCategoryId, amount] of Object.entries(season.prices)) {
      if (amount !== null && known.has(vehicleCategoryId)) {
        priceRows.push({
          vehicleCategoryId,
          price: amount,
          seasonLabel: season.label,
          validFrom: new Date(season.validFrom),
          validTo: new Date(season.validTo),
        });
      }
    }
  }

  let savedId: string;
  try {
    savedId = await db.$transaction(async (tx) => {
      const pkg = id ? await tx.package.update({ where: { id }, data }) : await tx.package.create({ data });

      // Stops are replaced wholesale. Existing stop ids are kept so bookings
      // that chose an optional stop still point at the right row.
      const existing = await tx.packageStop.findMany({ where: { packageId: pkg.id }, select: { id: true } });
      const reusable = new Set(existing.map((s) => s.id));
      await tx.packageStop.deleteMany({ where: { packageId: pkg.id } });
      if (stops.length) {
        await tx.packageStop.createMany({
          data: stops.map((stop, index) => ({
            ...(stop.id && reusable.has(stop.id) ? { id: stop.id } : {}),
            packageId: pkg.id,
            destinationId: stop.destinationId,
            sortOrder: index + 1,
            dayNumber: stop.dayNumber,
            stayMinutes: stop.stayMinutes,
            note: stop.note,
            isOptional: stop.isOptional,
            extraCharge: stop.isOptional ? stop.extraCharge : 0,
          })),
        });
      }

      await tx.packagePricing.deleteMany({ where: { packageId: pkg.id } });
      if (priceRows.length) {
        await tx.packagePricing.createMany({ data: priceRows.map((row) => ({ ...row, packageId: pkg.id })) });
      }
      return pkg.id;
    });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["slug"], field: "slug", message: "Another package already uses this slug" },
      { needles: ["sort"], field: "stops", message: "The stops could not be saved. Reload the page and try again." },
    ]);
    if (unique) return unique;
    if (isForeignKeyError(error)) {
      return fail("One of the selected destinations no longer exists. Reload the page and choose again.");
    }
    if (isNotFoundError(error)) return fail("This package no longer exists.");
    throw error;
  }

  updateTag(TAGS.packages);
  if (!id) redirect(`/admin/packages/${savedId}?created=1`);
  refresh();
  return ok("Package saved.");
}

const flagSchema = z.object({ id: zId, field: z.enum(["isActive", "isFeatured"]), value: zBool });

export async function setPackageFlag(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = flagSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, field, value } = parsed.data;
  try {
    await db.package.update({ where: { id }, data: field === "isActive" ? { isActive: value } : { isFeatured: value } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This package no longer exists.");
    throw error;
  }
  updateTag(TAGS.packages);
  refresh();
  return ok();
}

const deleteSchema = z.object({ id: zId });

export async function deletePackage(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = parsed.data;

  const bookings = await db.booking.count({ where: { packageId: id } });
  if (bookings > 0) {
    return fail(
      `This package has ${bookings} booking${bookings === 1 ? "" : "s"} and cannot be deleted. Deactivate it instead to hide it from the website.`,
    );
  }
  try {
    await db.package.delete({ where: { id } });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return fail("This package is still referenced by other records. Deactivate it instead.");
    }
    if (isNotFoundError(error)) return fail("This package no longer exists.");
    throw error;
  }
  updateTag(TAGS.packages);
  updateTag(TAGS.reviews);
  redirect("/admin/packages?deleted=1");
}
