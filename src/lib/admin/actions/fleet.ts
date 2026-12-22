"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { TAGS } from "@/lib/data";
import { db } from "@/lib/db";
import { VEHICLE_STATUSES } from "../constants";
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
  zId,
  zInt,
  zLines,
  zNullableText,
  zOptionalId,
  zOptionalUrl,
  zRequired,
} from "../validation";

const vehicleSchema = z.object({
  id: zOptionalId,
  name: zRequired("Name", 120),
  categoryId: z.uuid("Choose a vehicle category"),
  registrationNumber: z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .trim()
      .toUpperCase()
      .min(4, "Registration number is required")
      .max(20, "Keep the registration number under 20 characters")
      .regex(/^[A-Z0-9][A-Z0-9 -]*$/, "Use letters, numbers, spaces and hyphens only")
      .transform((v) => v.replace(/\s+/g, " ")),
  ),
  seats: zInt("Seats", 1, 60),
  luggage: zInt("Luggage", 0, 60),
  isAC: zBool,
  fuelType: zRequired("Fuel type", 40),
  features: zLines(20, 80),
  imageUrl: zOptionalUrl,
  status: z.enum(VEHICLE_STATUSES),
  notes: zNullableText(2000),
});

export async function saveVehicle(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = vehicleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;

  if (id && data.status !== "AVAILABLE") {
    const upcoming = await db.bookingAssignment.count({
      where: { vehicleId: id, isActive: true, endAt: { gt: new Date() } },
    });
    if (upcoming > 0) {
      return fail(
        `This vehicle still has ${upcoming} active trip assignment${upcoming === 1 ? "" : "s"}. Reassign those bookings before taking it out of service.`,
        { status: "Vehicle has upcoming trips" },
      );
    }
  }

  let savedId: string;
  try {
    const row = id ? await db.vehicle.update({ where: { id }, data }) : await db.vehicle.create({ data });
    savedId = row.id;
  } catch (error) {
    const unique = uniqueFail(error, [
      {
        needles: ["registration"],
        field: "registrationNumber",
        message: "Another vehicle already has this registration number",
      },
    ]);
    if (unique) return unique;
    if (isForeignKeyError(error)) return fail("That vehicle category no longer exists.", { categoryId: "Choose a category" });
    if (isNotFoundError(error)) return fail("This vehicle no longer exists.");
    throw error;
  }

  updateTag(TAGS.fleet);
  if (!id) redirect(`/admin/fleet/${savedId}?created=1`);
  refresh();
  return ok("Vehicle saved.");
}

const deleteSchema = z.object({ id: zId });

export async function deleteVehicle(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = parsed.data;

  const assignments = await db.bookingAssignment.count({ where: { vehicleId: id } });
  if (assignments > 0) {
    return fail(
      `This vehicle has ${assignments} trip assignment${assignments === 1 ? "" : "s"} in its history and cannot be deleted. Set its status to Inactive instead.`,
    );
  }
  try {
    await db.vehicle.delete({ where: { id } });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return fail("This vehicle has trip history and cannot be deleted. Set its status to Inactive instead.");
    }
    if (isNotFoundError(error)) return fail("This vehicle no longer exists.");
    throw error;
  }
  updateTag(TAGS.fleet);
  redirect("/admin/fleet?deleted=1");
}
