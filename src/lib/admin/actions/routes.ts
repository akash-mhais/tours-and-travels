"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { ROUTE_KINDS } from "../constants";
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
  zJson,
  zOptionalId,
  zSlug,
  zText,
} from "../validation";

const stopSchema = z.object({
  destinationId: z.uuid("Choose a place for every stop"),
  note: z.string().trim().max(300, "Keep stop notes under 300 characters"),
});

const routeSchema = z
  .object({
    id: zOptionalId,
    originId: z.uuid("Choose where the route starts"),
    destinationId: z.uuid("Choose where the route ends"),
    kind: z.enum(ROUTE_KINDS),
    slug: zSlug,
    distanceKm: zFloat("Distance", 1, 5000),
    durationMinutes: zInt("Duration", 1, 10_000),
    tollEstimate: zInt("Toll estimate", 0, 100_000),
    parkingEstimate: zInt("Parking estimate", 0, 100_000),
    description: zText(2000),
    isPopular: zBool,
    isActive: zBool,
    sortOrder: zInt("Sort order", 0, 9999),
    stops: zJson(z.array(stopSchema).max(20, "At most 20 stops")),
  })
  .refine((v) => v.originId !== v.destinationId, {
    path: ["destinationId"],
    message: "The destination must be different from the origin",
  });

/** Creates or updates a route with its intermediate stops and optional fixed fares. */
export async function saveRoute(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = routeSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const fares = readPriceMap(formData, "fare");
  if (fares === "invalid") return fail("Fixed fares must be whole rupee amounts, or left blank.");
  const { id, stops, ...data } = parsed.data;

  const categories = await db.vehicleCategory.findMany({ select: { id: true } });
  const known = new Set(categories.map((c) => c.id));
  const fareRows = [...fares.entries()].flatMap(([vehicleCategoryId, oneWayFare]) =>
    oneWayFare !== null && oneWayFare > 0 && known.has(vehicleCategoryId) ? [{ vehicleCategoryId, oneWayFare }] : [],
  );

  let savedId: string;
  try {
    savedId = await db.$transaction(async (tx) => {
      const route = id ? await tx.route.update({ where: { id }, data }) : await tx.route.create({ data });
      await tx.routeStop.deleteMany({ where: { routeId: route.id } });
      if (stops.length) {
        await tx.routeStop.createMany({
          data: stops.map((stop, index) => ({
            routeId: route.id,
            destinationId: stop.destinationId,
            note: stop.note,
            sortOrder: index + 1,
          })),
        });
      }
      await tx.routeFare.deleteMany({ where: { routeId: route.id } });
      if (fareRows.length) {
        await tx.routeFare.createMany({ data: fareRows.map((row) => ({ ...row, routeId: route.id })) });
      }
      return route.id;
    });
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["slug"], field: "slug", message: "Another route already uses this slug" },
      {
        needles: ["origin"],
        field: "destinationId",
        message: "A route between these two places already exists",
      },
    ]);
    if (unique) return unique;
    if (isForeignKeyError(error)) return fail("One of the selected places no longer exists. Reload and choose again.");
    if (isNotFoundError(error)) return fail("This route no longer exists.");
    throw error;
  }

  updateTag(TAGS.routes);
  if (!id) redirect(`/admin/routes/${savedId}?created=1`);
  refresh();
  return ok("Route saved.");
}

const flagSchema = z.object({ id: zId, field: z.enum(["isActive", "isPopular"]), value: zBool });

export async function setRouteFlag(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = flagSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, field, value } = parsed.data;
  try {
    await db.route.update({ where: { id }, data: field === "isActive" ? { isActive: value } : { isPopular: value } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This route no longer exists.");
    throw error;
  }
  updateTag(TAGS.routes);
  refresh();
  return ok();
}

const deleteSchema = z.object({ id: zId });

export async function deleteRoute(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = parsed.data;

  const bookings = await db.booking.count({ where: { routeId: id } });
  if (bookings > 0) {
    return fail(
      `This route has ${bookings} booking${bookings === 1 ? "" : "s"} and cannot be deleted. Deactivate it instead to hide it from the website.`,
    );
  }
  try {
    await db.route.delete({ where: { id } });
  } catch (error) {
    if (isForeignKeyError(error)) return fail("This route is still referenced by other records. Deactivate it instead.");
    if (isNotFoundError(error)) return fail("This route no longer exists.");
    throw error;
  }
  updateTag(TAGS.routes);
  redirect("/admin/routes?deleted=1");
}
