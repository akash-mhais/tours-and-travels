"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { DESTINATION_CATEGORIES } from "../constants";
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
  zNullableText,
  zOptionalId,
  zRequired,
  zSlug,
  zText,
} from "../validation";

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Every image needs a link")
    .max(600)
    .refine((v) => /^https?:\/\/\S+$/i.test(v) || v.startsWith("/"), "Image links must start with https://"),
  alt: z.string().trim().max(200, "Keep image descriptions under 200 characters"),
  credit: z.string().trim().max(120, "Keep photo credits under 120 characters").default(""),
  license: z.string().trim().max(60, "Keep the licence under 60 characters").default(""),
  sourceUrl: z
    .string()
    .trim()
    .max(600)
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Source links must start with https://")
    .default(""),
});

const destinationSchema = z.object({
  id: zOptionalId,
  name: zRequired("Name", 120),
  slug: zSlug,
  category: z.enum(DESTINATION_CATEGORIES),
  tagline: zText(200),
  description: zText(6000),
  address: zText(300),
  latitude: zFloat("Latitude", -90, 90),
  longitude: zFloat("Longitude", -180, 180),
  distanceFromShirdiKm: zFloat("Distance from Shirdi", 0, 5000),
  travelTimeMinutes: zInt("Travel time", 0, 10_000),
  visitDurationMinutes: zInt("Visit duration", 0, 10_000),
  bestTime: zText(200),
  googlePlaceId: zNullableText(200),
  artMotif: zRequired("Illustration", 40),
  artPalette: zRequired("Colour palette", 40),
  isAttraction: zBool,
  isFeatured: zBool,
  isActive: zBool,
  sortOrder: zInt("Sort order", 0, 9999),
  images: zJson(z.array(imageSchema).max(20, "At most 20 images")),
});

export async function saveDestination(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = destinationSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, images, ...data } = parsed.data;

  let savedId: string;
  try {
    savedId = await db.$transaction(async (tx) => {
      const row = id ? await tx.destination.update({ where: { id }, data }) : await tx.destination.create({ data });
      await tx.destinationImage.deleteMany({ where: { destinationId: row.id } });
      if (images.length) {
        await tx.destinationImage.createMany({
          data: images.map((image, index) => ({
            destinationId: row.id,
            url: image.url,
            alt: image.alt,
            credit: image.credit,
            license: image.license,
            sourceUrl: image.sourceUrl || null,
            sortOrder: index + 1,
          })),
        });
      }
      return row.id;
    });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["slug"], field: "slug", message: "Another destination already uses this slug" },
    ]);
    if (unique) return unique;
    if (isNotFoundError(error)) return fail("This destination no longer exists.");
    throw error;
  }

  updateTag(TAGS.destinations);
  if (!id) redirect(`/admin/destinations/${savedId}?created=1`);
  refresh();
  return ok("Destination saved.");
}

const flagSchema = z.object({ id: zId, field: z.enum(["isActive", "isFeatured"]), value: zBool });

export async function setDestinationFlag(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = flagSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, field, value } = parsed.data;
  try {
    await db.destination.update({
      where: { id },
      data: field === "isActive" ? { isActive: value } : { isFeatured: value },
    });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This destination no longer exists.");
    throw error;
  }
  updateTag(TAGS.destinations);
  refresh();
  return ok();
}

const deleteSchema = z.object({ id: zId });

export async function deleteDestination(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = parsed.data;

  const [stops, starts, routes, routeStops] = await Promise.all([
    db.packageStop.count({ where: { destinationId: id } }),
    db.package.count({ where: { startLocationId: id } }),
    db.route.count({ where: { OR: [{ originId: id }, { destinationId: id }] } }),
    db.routeStop.count({ where: { destinationId: id } }),
  ]);
  const uses: string[] = [];
  if (stops + starts > 0) uses.push("packages");
  if (routes + routeStops > 0) uses.push("routes");
  if (uses.length) {
    return fail(
      `This destination is used by ${uses.join(" and ")} and cannot be deleted. Deactivate it instead to hide it from the website.`,
    );
  }

  try {
    await db.destination.delete({ where: { id } });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return fail("This destination is still used by packages or routes. Deactivate it instead.");
    }
    if (isNotFoundError(error)) return fail("This destination no longer exists.");
    throw error;
  }
  updateTag(TAGS.destinations);
  redirect("/admin/destinations?deleted=1");
}
