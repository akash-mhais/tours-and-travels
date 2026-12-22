import "server-only";
import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { BookingError, estimateFare, fareRequestSchema } from "./fare-server";
import type { FareEstimate } from "./fare";
import { istDateKey, istDateTime, istWeekday } from "./format";
import { DEFAULT_SETTINGS, SETTING_KEYS, type CompanySettings } from "./settings";

export const bookingRequestSchema = fareRequestSchema.extend({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pickup time"),
  pickupLocation: z.string().trim().min(3, "Tell us where to pick you up").max(200),
  dropLocation: z.string().trim().max(200).optional().default(""),
  customDestination: z.string().trim().max(200).optional(),
  passengers: z.coerce.number().int().min(1, "At least one passenger").max(60),
  luggageCount: z.coerce.number().int().min(0).max(60).default(0),
  travelRef: z.string().trim().max(40).optional(),
  note: z.string().trim().max(1000).optional(),
  customer: z.object({
    name: z.string().trim().min(2, "Enter your full name").max(80),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+91|91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]).optional(),
  }),
  // Honeypot — real visitors never fill this in.
  website: z.string().max(0).optional(),
});

export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `+91${digits.slice(-10)}`;
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeReference(prefix: string, date: Date): string {
  const key = istDateKey(date).replace(/-/g, "").slice(2);
  let code = "";
  for (let i = 0; i < 5; i++) code += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `${prefix}-${key}-${code}`;
}

const HOUR = 3600_000;

export type CreatedBooking = {
  reference: string;
  status: "PENDING";
  estimate: FareEstimate;
  startAt: string;
};

/**
 * Validates and stores a booking REQUEST. Bookings always start as PENDING —
 * the agency confirms availability and the final fare from the admin dashboard.
 */
export async function createBooking(input: BookingRequest): Promise<CreatedBooking> {
  const startAt = istDateTime(input.date, input.time);
  if (Number.isNaN(startAt.getTime())) throw new BookingError("Choose a valid date and time.", "date");
  const now = Date.now();
  if (startAt.getTime() < now + 2 * HOUR) {
    throw new BookingError("Pickup must be at least 2 hours from now. For urgent trips please call us.", "time");
  }
  if (startAt.getTime() > now + 365 * 24 * HOUR) {
    throw new BookingError("Bookings open up to one year in advance.", "date");
  }

  const category = await db.vehicleCategory.findFirst({ where: { id: input.vehicleCategoryId, isActive: true } });
  if (!category) throw new BookingError("Please choose a vehicle type.", "vehicleCategoryId");
  if (input.passengers > category.seats) {
    throw new BookingError(
      `${category.name} seats up to ${category.seats} passengers. Choose a larger vehicle or reduce the passenger count.`,
      "passengers",
    );
  }

  let days = input.days ?? 1;
  let endAt: Date;
  let packageId: string | null = null;
  let routeId: string | null = null;
  let rentalPlanId: string | null = null;
  let dropLocation = input.dropLocation ?? "";
  let optionalStopIds: string[] = [];

  if (input.serviceType === "SIGHTSEEING" || input.serviceType === "PILGRIMAGE") {
    const pkg = input.packageId
      ? await db.package.findFirst({
          where: { id: input.packageId, isActive: true },
          include: { stops: { where: { isOptional: true } }, startLocation: true },
        })
      : null;
    if (!pkg) throw new BookingError("Please choose a package.", "packageId");
    if (!pkg.availableDays.includes(istWeekday(input.date))) {
      throw new BookingError("This package does not depart on the selected day. Please pick another date.", "date");
    }
    if (startAt.getTime() < now + pkg.minAdvanceHours * HOUR) {
      throw new BookingError(`This package needs at least ${pkg.minAdvanceHours} hours' notice.`, "date");
    }
    if (input.time < pkg.earliestStart || input.time > pkg.latestStart) {
      throw new BookingError(`Departures for this package are between ${pkg.earliestStart} and ${pkg.latestStart}.`, "time");
    }
    if (input.passengers > pkg.maxPassengers) {
      throw new BookingError(`This package takes up to ${pkg.maxPassengers} passengers per booking.`, "passengers");
    }
    const valid = new Set(pkg.stops.map((s) => s.id));
    optionalStopIds = (input.optionalStopIds ?? []).filter((id) => valid.has(id));
    packageId = pkg.id;
    days = pkg.durationDays;
    const hours = pkg.durationDays > 1 ? (pkg.durationDays - 1) * 24 + 14 : pkg.durationHours;
    endAt = new Date(startAt.getTime() + hours * HOUR);
    if (!dropLocation) dropLocation = pkg.returnsToStart ? input.pickupLocation : "";
  } else if (input.serviceType === "RENTAL") {
    const plan = input.rentalPlanId
      ? await db.rentalPlan.findFirst({ where: { id: input.rentalPlanId, isActive: true } })
      : null;
    if (!plan) throw new BookingError("Please choose a rental plan.", "rentalPlanId");
    rentalPlanId = plan.id;
    const multiDay = plan.kind === "OUTSTATION" || (plan.kind === "FULL_DAY" && days > 1);
    if (!multiDay) days = 1;
    endAt = new Date(startAt.getTime() + (multiDay ? (days - 1) * 24 + 14 : Math.max(plan.hours, 1)) * HOUR);
  } else {
    const tripType = input.serviceType === "TRANSFER" ? "ONE_WAY" : (input.tripType ?? "ONE_WAY");
    let driveMinutes = 0;
    if (input.routeId) {
      const route = await db.route.findFirst({
        where: { id: input.routeId, isActive: true },
        include: { origin: true, destination: true },
      });
      if (!route) throw new BookingError("Please choose a route.", "routeId");
      routeId = route.id;
      driveMinutes = route.durationMinutes;
      if (!dropLocation) dropLocation = route.destination.name;
    } else {
      if (!input.customDestination) {
        throw new BookingError("Choose a route or tell us your destination.", "routeId");
      }
      driveMinutes = Math.round(((input.approxDistanceKm ?? 150) / 45) * 60);
      if (!dropLocation) dropLocation = input.customDestination;
    }
    if (tripType === "ONE_WAY") {
      days = 1;
      // The vehicle also has to get back before it can be assigned again.
      endAt = new Date(startAt.getTime() + (driveMinutes * 2 + 60) * 60_000);
    } else if (days <= 1) {
      days = 1;
      endAt = new Date(startAt.getTime() + (driveMinutes * 2 + 180) * 60_000);
    } else {
      endAt = new Date(startAt.getTime() + ((days - 1) * 24 + 14) * HOUR);
    }
  }

  // The fare is always recalculated on the server; client-sent totals are ignored.
  const estimate = await estimateFare({ ...input, days });

  const phone = normalisePhone(input.customer.phone);
  const companyRow = await db.siteSetting.findUnique({ where: { key: SETTING_KEYS.company } });
  const prefix =
    (companyRow?.value as Partial<CompanySettings> | null)?.bookingPrefix || DEFAULT_SETTINGS.company.bookingPrefix;

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = makeReference(prefix, new Date());
    try {
      await db.$transaction(async (tx) => {
        const customer = await tx.customer.upsert({
          where: { phone },
          update: { name: input.customer.name, ...(input.customer.email ? { email: input.customer.email } : {}) },
          create: { phone, name: input.customer.name, email: input.customer.email || null },
        });
        await tx.booking.create({
          data: {
            reference,
            serviceType: input.serviceType,
            status: "PENDING",
            customerId: customer.id,
            packageId,
            routeId,
            rentalPlanId,
            vehicleCategoryId: category.id,
            tripType:
              input.serviceType === "INTERCITY"
                ? (input.tripType ?? "ONE_WAY")
                : input.serviceType === "TRANSFER"
                  ? "ONE_WAY"
                  : null,
            pickupLocation: input.pickupLocation,
            dropLocation,
            customDestination: routeId ? null : input.customDestination || null,
            approxDistanceKm: routeId ? null : (input.approxDistanceKm ?? null),
            optionalStopIds,
            startAt,
            endAt,
            days,
            passengers: input.passengers,
            luggageCount: input.luggageCount,
            travelRef: input.travelRef || null,
            estimatedFare: estimate.total,
            fareBreakdown: estimate as unknown as Prisma.InputJsonValue,
            customerNote: input.note || null,
            passengerList: { create: { name: input.customer.name, isLead: true } },
            statusHistory: { create: { toStatus: "PENDING", note: "Booking request received from website" } },
          },
        });
      });
      return { reference, status: "PENDING", estimate, startAt: startAt.toISOString() };
    } catch (err) {
      const duplicateRef =
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002" &&
        String(err.meta?.target ?? "").includes("reference");
      if (!duplicateRef) throw err;
    }
  }
  throw new BookingError("We could not create your booking just now. Please try again.");
}

/** Customer-facing lookup: the reference alone is not enough, the phone must match. */
export async function trackBooking(reference: string, phone: string) {
  const booking = await db.booking.findUnique({
    where: { reference: reference.trim().toUpperCase() },
    include: {
      customer: true,
      package: { select: { title: true, slug: true } },
      route: { include: { origin: { select: { name: true } }, destination: { select: { name: true } } } },
      rentalPlan: { select: { name: true } },
      vehicleCategory: { select: { name: true } },
      assignments: {
        where: { isActive: true },
        include: {
          vehicle: { select: { name: true, registrationNumber: true } },
          driver: { select: { name: true, phone: true } },
        },
      },
      statusHistory: { orderBy: { createdAt: "asc" }, select: { toStatus: true, createdAt: true } },
    },
  });
  if (!booking) return null;
  if (booking.customer.phone.slice(-10) !== phone.replace(/\D/g, "").slice(-10)) return null;

  const assignment = booking.assignments[0];
  // Driver contact is only shared once the agency has assigned and confirmed.
  const showCrew = booking.status === "DRIVER_ASSIGNED" || booking.status === "IN_PROGRESS";
  return {
    reference: booking.reference,
    status: booking.status,
    serviceType: booking.serviceType,
    title:
      booking.package?.title ??
      (booking.route
        ? `${booking.route.origin.name} → ${booking.route.destination.name}`
        : (booking.rentalPlan?.name ?? booking.customDestination ?? "Cab booking")),
    tripType: booking.tripType,
    customerName: booking.customer.name,
    vehicleCategory: booking.vehicleCategory.name,
    pickupLocation: booking.pickupLocation,
    dropLocation: booking.dropLocation,
    startAt: booking.startAt.toISOString(),
    passengers: booking.passengers,
    estimatedFare: booking.estimatedFare,
    finalFare: booking.finalFare,
    vehicle: showCrew && assignment ? `${assignment.vehicle.name} · ${assignment.vehicle.registrationNumber}` : null,
    driver: showCrew && assignment?.driver ? { name: assignment.driver.name, phone: assignment.driver.phone } : null,
    history: booking.statusHistory.map((h) => ({ status: h.toStatus, at: h.createdAt.toISOString() })),
  };
}

export type TrackedBooking = NonNullable<Awaited<ReturnType<typeof trackBooking>>>;
