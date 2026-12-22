"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { DRIVER_STATUSES } from "../constants";
import type { ActionResult, ActionState } from "../types";
import {
  fail,
  invalid,
  isForeignKeyError,
  isNotFoundError,
  ok,
  readForm,
  uniqueFail,
  zId,
  zNullableText,
  zOptionalDateOnly,
  zOptionalId,
  zRequired,
  zText,
} from "../validation";

const driverSchema = z.object({
  id: zOptionalId,
  name: zRequired("Name", 120),
  phone: z.preprocess(
    (v) => v ?? "",
    z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+91|91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"))
      .transform((v) => `+91${v.slice(-10)}`),
  ),
  licenceNumber: zRequired("Licence number", 40),
  licenceExpiry: zOptionalDateOnly,
  assignedVehicleId: zOptionalId,
  status: z.enum(DRIVER_STATUSES),
  languages: zText(120),
  notes: zNullableText(2000),
});

export async function saveDriver(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = driverSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;

  if (id && data.status !== "AVAILABLE") {
    const upcoming = await db.bookingAssignment.count({
      where: { driverId: id, isActive: true, endAt: { gt: new Date() } },
    });
    if (upcoming > 0) {
      return fail(
        `This driver still has ${upcoming} active trip assignment${upcoming === 1 ? "" : "s"}. Reassign those bookings before changing the status.`,
        { status: "Driver has upcoming trips" },
      );
    }
  }

  let savedId: string;
  try {
    const row = id ? await db.driver.update({ where: { id }, data }) : await db.driver.create({ data });
    savedId = row.id;
  } catch (error) {
    const unique = uniqueFail(error, [
      { needles: ["phone"], field: "phone", message: "Another driver already has this phone number" },
    ]);
    if (unique) return unique;
    if (isForeignKeyError(error)) {
      return fail("That vehicle no longer exists.", { assignedVehicleId: "Choose a vehicle" });
    }
    if (isNotFoundError(error)) return fail("This driver no longer exists.");
    throw error;
  }

  if (!id) redirect(`/admin/drivers/${savedId}?created=1`);
  refresh();
  return ok("Driver saved.");
}

const deleteSchema = z.object({ id: zId });

export async function deleteDriver(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("catalogue");
  const parsed = deleteSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id } = parsed.data;

  // The database would silently blank the driver on old trips; keep the history instead.
  const assignments = await db.bookingAssignment.count({ where: { driverId: id } });
  if (assignments > 0) {
    return fail(
      `This driver has ${assignments} trip${assignments === 1 ? "" : "s"} in their history and cannot be deleted. Set the status to Inactive instead.`,
    );
  }
  try {
    await db.driver.delete({ where: { id } });
  } catch (error) {
    if (isForeignKeyError(error)) return fail("This driver has trip history. Set the status to Inactive instead.");
    if (isNotFoundError(error)) return fail("This driver no longer exists.");
    throw error;
  }
  redirect("/admin/drivers?deleted=1");
}
