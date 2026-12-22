"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { BOOKING_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, STATUS_SHORT, TRANSITIONS } from "../constants";
import type { ActionResult, ActionState } from "../types";
import {
  fail,
  invalid,
  isNotFoundError,
  ok,
  overlapViolation,
  readForm,
  zId,
  zInt,
  zIstDateTime,
  zNullableText,
  zOptionalId,
  zOptionalInt,
  zOptionalIstDateTime,
} from "../validation";

// ── Status ───────────────────────────────────────────────────────────────────

const statusSchema = z.object({
  bookingId: zId,
  to: z.enum(BOOKING_STATUSES),
  note: zNullableText(500),
});

/**
 * Moves a booking along the allowed transitions and records the change in
 * booking_status_history inside the same transaction.
 */
export async function updateBookingStatus(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("bookings");
  const parsed = statusSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { bookingId, to, note } = parsed.data;

  const result = await db.$transaction(async (tx): Promise<ActionResult> => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: { status: true, assignments: { where: { isActive: true }, select: { driverId: true } } },
    });
    if (!booking) return fail("This booking no longer exists.");

    const from = booking.status;
    if (!TRANSITIONS[from].includes(to)) {
      return fail(`A booking that is "${STATUS_SHORT[from]}" cannot be moved to "${STATUS_SHORT[to]}".`);
    }
    if (to === "CANCELLED" && !note) {
      return fail("Add a reason for the cancellation.", { note: "A cancellation reason is required" });
    }
    if (to === "DRIVER_ASSIGNED" && !booking.assignments.some((a) => a.driverId)) {
      return fail("Assign a vehicle and a driver before marking this booking as driver assigned.");
    }
    if (to === "IN_PROGRESS" && !booking.assignments.some((a) => a.driverId)) {
      return fail("This booking has no active vehicle and driver. Assign them before starting the trip.");
    }

    // Guard against two people changing the same booking at once.
    const updated = await tx.booking.updateMany({ where: { id: bookingId, status: from }, data: { status: to } });
    if (updated.count !== 1) return fail("This booking was just changed by someone else. Reload and try again.");

    await tx.bookingStatusHistory.create({
      data: { bookingId, fromStatus: from, toStatus: to, note, changedById: admin.id },
    });

    // Cancelled and completed trips release their vehicle and driver. The rows
    // stay for the per-vehicle / per-driver history.
    if (to === "CANCELLED" || to === "COMPLETED") {
      await tx.bookingAssignment.updateMany({ where: { bookingId, isActive: true }, data: { isActive: false } });
    }
    return ok(`Booking marked as ${STATUS_SHORT[to].toLowerCase()}.`);
  });

  if (result.ok) refresh();
  return result;
}

// ── Vehicle + driver assignment ──────────────────────────────────────────────

const assignSchema = z
  .object({
    bookingId: zId,
    vehicleId: z.uuid("Choose a vehicle"),
    driverId: zOptionalId,
    startAt: zIstDateTime,
    endAt: zIstDateTime,
  })
  .refine((v) => v.endAt.getTime() > v.startAt.getTime(), {
    path: ["endAt"],
    message: "The end must be after the start",
  });

export async function assignVehicleAndDriver(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin("bookings");
  const parsed = assignSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { bookingId, vehicleId, driverId, startAt, endAt } = parsed.data;

  const [booking, vehicle, driver] = await Promise.all([
    db.booking.findUnique({ where: { id: bookingId }, select: { status: true, passengers: true, reference: true } }),
    db.vehicle.findUnique({ where: { id: vehicleId } }),
    driverId ? db.driver.findUnique({ where: { id: driverId } }) : null,
  ]);

  if (!booking) return fail("This booking no longer exists.");
  if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
    return fail(`This booking is ${STATUS_SHORT[booking.status].toLowerCase()}, so its assignment can no longer change.`);
  }
  if (!vehicle || vehicle.status !== "AVAILABLE") {
    return fail("That vehicle is not available for trips.", { vehicleId: "Choose an available vehicle" });
  }
  if (vehicle.seats < booking.passengers) {
    const message = `${vehicle.name} has ${vehicle.seats} seats but this booking is for ${booking.passengers} passengers.`;
    return fail(message, { vehicleId: "Not enough seats for this booking" });
  }
  if (driverId && (!driver || driver.status !== "AVAILABLE")) {
    return fail("That driver is not available for trips.", { driverId: "Choose an available driver" });
  }
  if (!driverId && (booking.status === "DRIVER_ASSIGNED" || booking.status === "IN_PROGRESS")) {
    return fail(
      `This booking is "${STATUS_SHORT[booking.status]}", so it needs a driver. Choose one, or move the booking back to Confirmed first.`,
      { driverId: "A driver is required at this stage" },
    );
  }

  // Friendly double-booking check. Overlap: existing.start < new.end AND existing.end > new.start.
  const window = { isActive: true, bookingId: { not: bookingId }, startAt: { lt: endAt }, endAt: { gt: startAt } };
  const include = { booking: { select: { reference: true } } } as const;
  const [vehicleClash, driverClash] = await Promise.all([
    db.bookingAssignment.findFirst({ where: { ...window, vehicleId }, include, orderBy: { startAt: "asc" } }),
    driverId
      ? db.bookingAssignment.findFirst({ where: { ...window, driverId }, include, orderBy: { startAt: "asc" } })
      : null,
  ]);
  if (vehicleClash) {
    const message = `${vehicle.name} (${vehicle.registrationNumber}) is already assigned to booking ${vehicleClash.booking.reference} from ${formatDateTime(vehicleClash.startAt)} to ${formatDateTime(vehicleClash.endAt)}.`;
    return fail(message, { vehicleId: `Busy with ${vehicleClash.booking.reference}` });
  }
  if (driverClash && driver) {
    const message = `${driver.name} is already assigned to booking ${driverClash.booking.reference} from ${formatDateTime(driverClash.startAt)} to ${formatDateTime(driverClash.endAt)}.`;
    return fail(message, { driverId: `Busy with ${driverClash.booking.reference}` });
  }

  try {
    await db.$transaction(async (tx) => {
      // Release whatever this booking held before, keeping the rows as history.
      await tx.bookingAssignment.updateMany({ where: { bookingId, isActive: true }, data: { isActive: false } });
      await tx.bookingAssignment.create({
        data: { bookingId, vehicleId, driverId, startAt, endAt, isActive: true, assignedById: admin.id },
      });
    });
  } catch (error) {
    // The database exclusion constraints are the final word if two people
    // assigned the same vehicle or driver at the same moment.
    const clash = overlapViolation(error);
    if (clash === "vehicle") {
      return fail("That vehicle was just assigned to another booking for an overlapping time. Choose a different vehicle.", {
        vehicleId: "Just assigned elsewhere",
      });
    }
    if (clash === "driver") {
      return fail("That driver was just assigned to another booking for an overlapping time. Choose a different driver.", {
        driverId: "Just assigned elsewhere",
      });
    }
    if (clash) return fail("That vehicle or driver was just assigned to an overlapping booking. Please choose again.");
    throw error;
  }

  refresh();
  return ok(driverId ? "Vehicle and driver assigned." : "Vehicle assigned. Add a driver when one is confirmed.");
}

const releaseSchema = z.object({ bookingId: zId });

/** Frees the vehicle and driver without assigning replacements. */
export async function releaseAssignment(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("bookings");
  const parsed = releaseSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { bookingId } = parsed.data;

  const booking = await db.booking.findUnique({ where: { id: bookingId }, select: { status: true } });
  if (!booking) return fail("This booking no longer exists.");
  if (booking.status === "DRIVER_ASSIGNED" || booking.status === "IN_PROGRESS") {
    return fail(
      `This booking is "${STATUS_SHORT[booking.status]}". Move it back to Confirmed before releasing the vehicle, or assign a replacement instead.`,
    );
  }
  await db.bookingAssignment.updateMany({ where: { bookingId, isActive: true }, data: { isActive: false } });
  refresh();
  return ok("Vehicle and driver released.");
}

// ── Price and notes ──────────────────────────────────────────────────────────

const detailsSchema = z.object({
  bookingId: zId,
  finalFare: zOptionalInt("Final price", 0, 10_000_000),
  internalNotes: zNullableText(4000),
});

export async function saveBookingDetails(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("bookings");
  const parsed = detailsSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { bookingId, finalFare, internalNotes } = parsed.data;

  try {
    await db.booking.update({ where: { id: bookingId }, data: { finalFare, internalNotes } });
  } catch (error) {
    if (isNotFoundError(error)) return fail("This booking no longer exists.");
    throw error;
  }
  refresh();
  return ok("Saved.");
}

// ── Payments ─────────────────────────────────────────────────────────────────

const paymentSchema = z.object({
  bookingId: zId,
  amount: zInt("Amount", 1, 10_000_000),
  method: z.enum(PAYMENT_METHODS),
  status: z.enum(PAYMENT_STATUSES),
  reference: zNullableText(120),
  note: zNullableText(500),
  paidAt: zOptionalIstDateTime,
});

export async function recordPayment(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("bookings");
  const parsed = paymentSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { bookingId, paidAt, status, ...rest } = parsed.data;

  const booking = await db.booking.findUnique({ where: { id: bookingId }, select: { id: true } });
  if (!booking) return fail("This booking no longer exists.");
  if (paidAt && paidAt.getTime() > Date.now() + 24 * 3600_000) {
    return fail("The payment date cannot be in the future.", { paidAt: "Cannot be in the future" });
  }

  await db.payment.create({
    data: {
      bookingId,
      status,
      ...rest,
      // A received payment always carries the time it was received.
      paidAt: paidAt ?? (status === "PAID" ? new Date() : null),
    },
  });
  refresh();
  return ok("Payment recorded.");
}

const paymentStatusSchema = z.object({ paymentId: zId, status: z.enum(PAYMENT_STATUSES) });

export async function updatePaymentStatus(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  await requireAdmin("bookings");
  const parsed = paymentStatusSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { paymentId, status } = parsed.data;

  const payment = await db.payment.findUnique({ where: { id: paymentId }, select: { paidAt: true } });
  if (!payment) return fail("This payment no longer exists.");
  await db.payment.update({
    where: { id: paymentId },
    data: { status, paidAt: status === "PAID" && !payment.paidAt ? new Date() : payment.paidAt },
  });
  refresh();
  return ok("Payment updated.");
}
