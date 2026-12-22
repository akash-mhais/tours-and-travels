import "server-only";
import { z } from "zod";
import { db } from "./db";
import {
  calcPackageFare,
  calcRentalFare,
  calcRouteFare,
  onRequest,
  type FareEstimate,
  type Rule,
} from "./fare";

export const fareRequestSchema = z.object({
  serviceType: z.enum(["SIGHTSEEING", "PILGRIMAGE", "RENTAL", "INTERCITY", "TRANSFER"]),
  vehicleCategoryId: z.string().uuid(),
  /** IST calendar date, YYYY-MM-DD */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  packageId: z.string().uuid().optional(),
  optionalStopIds: z.array(z.string().uuid()).max(20).optional(),
  routeId: z.string().uuid().optional(),
  tripType: z.enum(["ONE_WAY", "ROUND_TRIP", "MULTI_DAY"]).optional(),
  days: z.coerce.number().int().min(1).max(30).optional(),
  rentalPlanId: z.string().uuid().optional(),
  approxDistanceKm: z.coerce.number().min(1).max(3000).optional(),
});

export type FareRequest = z.infer<typeof fareRequestSchema>;

export class BookingError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

async function activeRules(serviceType: FareRequest["serviceType"], categoryId: string, date: string): Promise<Rule[]> {
  const day = new Date(`${date}T00:00:00Z`);
  const rules = await db.pricingRule.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startDate: null }, { startDate: { lte: day } }] },
        { OR: [{ endDate: null }, { endDate: { gte: day } }] },
        { OR: [{ vehicleCategoryId: null }, { vehicleCategoryId: categoryId }] },
      ],
    },
    orderBy: { createdAt: "asc" },
  });
  return rules
    .filter((r) => r.serviceTypes.length === 0 || r.serviceTypes.includes(serviceType))
    .map((r) => ({ name: r.name, adjustment: r.adjustment, value: r.value }));
}

/**
 * Calculates the fare estimate for a request, entirely from database
 * configuration. Throws BookingError when the request refers to something
 * that does not exist or is not bookable.
 */
export async function estimateFare(req: FareRequest): Promise<FareEstimate> {
  const category = await db.vehicleCategory.findFirst({
    where: { id: req.vehicleCategoryId, isActive: true },
  });
  if (!category) throw new BookingError("Please choose a vehicle type.", "vehicleCategoryId");

  const rules = await activeRules(req.serviceType, category.id, req.date);
  const day = new Date(`${req.date}T00:00:00Z`);

  if (req.serviceType === "SIGHTSEEING" || req.serviceType === "PILGRIMAGE") {
    if (!req.packageId) throw new BookingError("Please choose a package.", "packageId");
    const pkg = await db.package.findFirst({
      where: { id: req.packageId, isActive: true },
      include: {
        pricing: { where: { vehicleCategoryId: category.id } },
        stops: { where: { isOptional: true }, include: { destination: true } },
      },
    });
    if (!pkg) throw new BookingError("This package is not available.", "packageId");

    const seasonal = pkg.pricing.find(
      (p) => p.validFrom && p.validTo && p.validFrom <= day && p.validTo >= day,
    );
    const base = pkg.pricing.find((p) => !p.validFrom && !p.validTo);
    const row = seasonal ?? base ?? null;
    const chosen = new Set(req.optionalStopIds ?? []);
    return calcPackageFare({
      basePrice: row ? row.price : null,
      seasonLabel: seasonal?.seasonLabel,
      days: pkg.durationDays,
      optionalStops: pkg.stops
        .filter((s) => chosen.has(s.id) && s.extraCharge > 0)
        .map((s) => ({ label: s.destination.name, amount: s.extraCharge })),
      rules,
    });
  }

  if (req.serviceType === "RENTAL") {
    if (!req.rentalPlanId) throw new BookingError("Please choose a rental plan.", "rentalPlanId");
    const plan = await db.rentalPlan.findFirst({
      where: { id: req.rentalPlanId, isActive: true },
      include: { prices: { where: { vehicleCategoryId: category.id } } },
    });
    if (!plan) throw new BookingError("This rental plan is not available.", "rentalPlanId");
    return calcRentalFare({
      category,
      plan,
      planPrice: plan.prices[0]?.price ?? null,
      days: req.days ?? 1,
      rules,
    });
  }

  // INTERCITY and TRANSFER
  const tripType = req.serviceType === "TRANSFER" ? "ONE_WAY" : (req.tripType ?? "ONE_WAY");
  if (req.routeId) {
    const route = await db.route.findFirst({
      where: { id: req.routeId, isActive: true },
      include: { fares: { where: { vehicleCategoryId: category.id } } },
    });
    if (!route) throw new BookingError("This route is not available.", "routeId");
    return calcRouteFare({
      category,
      distanceKm: route.distanceKm,
      tripType,
      days: req.days ?? 1,
      tollEstimate: route.tollEstimate,
      parkingEstimate: route.parkingEstimate,
      fixedOneWayFare: route.fares[0]?.oneWayFare ?? null,
      rules,
    });
  }

  // Custom destination: priced only when the customer gave an approximate distance.
  if (!req.approxDistanceKm) {
    return onRequest(
      ["We will work out the distance for your destination and send you the fare before confirming."],
      req.days ?? 1,
    );
  }
  const estimate = calcRouteFare({
    category,
    distanceKm: req.approxDistanceKm,
    tripType,
    days: req.days ?? 1,
    tollEstimate: 0,
    parkingEstimate: 0,
    rules,
  });
  estimate.notes.unshift("Based on the approximate distance you entered. Toll and parking are extra.");
  return estimate;
}
