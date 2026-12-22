import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { PackageType, RouteKind } from "@prisma/client";
import { db } from "./db";
import { haversine, type LatLng } from "./geo";
import { getRouteGeometry } from "./routing";
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type BookingPolicy,
  type CompanySettings,
  type PaymentSettings,
  type SiteSettings,
} from "./settings";

// Cached read models for the public site. Each function is tagged so the admin
// dashboard can invalidate exactly what changed:
//
//   updateTag(TAGS.packages)   after editing packages / stops / package pricing
//   updateTag(TAGS.destinations)
//   updateTag(TAGS.fleet)      vehicles and vehicle categories (rates included)
//   updateTag(TAGS.routes)     routes, route stops, route fares
//   updateTag(TAGS.pricing)    rental plans and pricing rules
//   updateTag(TAGS.settings)
//   updateTag(TAGS.reviews)
export const TAGS = {
  settings: "settings",
  destinations: "destinations",
  packages: "packages",
  fleet: "fleet",
  routes: "routes",
  pricing: "pricing",
  reviews: "reviews",
} as const;

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  const rows = await db.siteSetting.findMany();
  const byKey = new Map(rows.map((r) => [r.key, r.value as Record<string, unknown>]));
  return {
    company: { ...DEFAULT_SETTINGS.company, ...(byKey.get(SETTING_KEYS.company) as Partial<CompanySettings>) },
    bookingPolicy: {
      ...DEFAULT_SETTINGS.bookingPolicy,
      ...(byKey.get(SETTING_KEYS.bookingPolicy) as Partial<BookingPolicy>),
    },
    payment: { ...DEFAULT_SETTINGS.payment, ...(byKey.get(SETTING_KEYS.payment) as Partial<PaymentSettings>) },
  };
}

// ── Vehicles ─────────────────────────────────────────────────────────────────

export async function getVehicleCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.fleet);
  const rows = await db.vehicleCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      vehicles: {
        where: { status: { not: "INACTIVE" } },
        select: { name: true, isAC: true, features: true, imageUrl: true },
      },
    },
  });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    exampleModels: c.exampleModels,
    seats: c.seats,
    luggage: c.luggage,
    artKey: c.artKey,
    perKmRate: c.perKmRate,
    oneWayPerKmRate: c.oneWayPerKmRate,
    minKmPerDay: c.minKmPerDay,
    minKmOneWay: c.minKmOneWay,
    driverAllowancePerDay: c.driverAllowancePerDay,
    tollFactor: c.tollFactor,
    extraKmRate: c.extraKmRate,
    extraHourRate: c.extraHourRate,
    waitingChargePerHour: c.waitingChargePerHour,
    isAC: c.vehicles.length ? c.vehicles.some((v) => v.isAC) : true,
    features: [...new Set(c.vehicles.flatMap((v) => v.features))].slice(0, 6),
    imageUrl: c.vehicles.find((v) => v.imageUrl)?.imageUrl ?? null,
    fleetCount: c.vehicles.length,
  }));
}
export type VehicleCategoryDTO = Awaited<ReturnType<typeof getVehicleCategories>>[number];

// ── Destinations ─────────────────────────────────────────────────────────────

export async function getDestinations() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.destinations, TAGS.packages);
  const rows = await db.destination.findMany({
    where: { isActive: true, isAttraction: true },
    orderBy: [{ sortOrder: "asc" }, { distanceFromShirdiKm: "asc" }],
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      _count: { select: { packageStops: { where: { package: { isActive: true } } } } },
    },
  });
  return rows.map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    category: d.category,
    tagline: d.tagline,
    latitude: d.latitude,
    longitude: d.longitude,
    distanceFromShirdiKm: d.distanceFromShirdiKm,
    travelTimeMinutes: d.travelTimeMinutes,
    visitDurationMinutes: d.visitDurationMinutes,
    artMotif: d.artMotif,
    artPalette: d.artPalette,
    imageUrl: d.images[0]?.url ?? null,
    isFeatured: d.isFeatured,
    packageCount: d._count.packageStops,
  }));
}
export type DestinationDTO = Awaited<ReturnType<typeof getDestinations>>[number];

export async function getDestinationBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.destinations, TAGS.packages);
  const d = await db.destination.findFirst({
    where: { slug, isActive: true },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!d) return null;
  const [packages, others] = await Promise.all([
    getPackages(),
    db.destination.findMany({
      where: { isActive: true, isAttraction: true, id: { not: d.id } },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    }),
  ]);
  const here: LatLng = [d.latitude, d.longitude];
  // Road route from Shirdi, for the 'getting there' map (skipped for places inside the town).
  const shirdi = await db.destination.findUnique({ where: { slug: "shirdi" } });
  const geometry =
    shirdi && d.distanceFromShirdiKm >= 5 ? await getRouteGeometry([[shirdi.latitude, shirdi.longitude], here]) : null;
  const cabRoute = shirdi
    ? await db.route.findFirst({ where: { originId: shirdi.id, destinationId: d.id, isActive: true }, select: { slug: true } })
    : null;
  const related = others
    .map((o) => ({ o, dist: haversine(here, [o.latitude, o.longitude]) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3)
    .map(({ o, dist }) => ({
      slug: o.slug,
      name: o.name,
      tagline: o.tagline,
      category: o.category,
      artMotif: o.artMotif,
      artPalette: o.artPalette,
      imageUrl: o.images[0]?.url ?? null,
      distanceFromShirdiKm: o.distanceFromShirdiKm,
      travelTimeMinutes: o.travelTimeMinutes,
      kmAway: Math.round((dist * 1.3) / 1000),
    }));
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    category: d.category,
    tagline: d.tagline,
    description: d.description,
    address: d.address,
    latitude: d.latitude,
    longitude: d.longitude,
    distanceFromShirdiKm: d.distanceFromShirdiKm,
    travelTimeMinutes: d.travelTimeMinutes,
    visitDurationMinutes: d.visitDurationMinutes,
    bestTime: d.bestTime,
    googlePlaceId: d.googlePlaceId,
    artMotif: d.artMotif,
    artPalette: d.artPalette,
    images: d.images.map((i) => ({ url: i.url, alt: i.alt, credit: i.credit, license: i.license, sourceUrl: i.sourceUrl })),
    packages: packages.filter((p) => p.stops.some((s) => s.destinationSlug === d.slug)),
    related,
    geometry,
    shirdi: shirdi ? { name: shirdi.name, lat: shirdi.latitude, lng: shirdi.longitude } : null,
    cabRouteSlug: cabRoute?.slug ?? null,
  };
}

/** Every active place (including airports and stations) as light map context. */
export async function getMapContext() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.destinations);
  const rows = await db.destination.findMany({
    where: { isActive: true },
    select: { name: true, latitude: true, longitude: true, category: true },
  });
  return rows.map((r) => ({ name: r.name, lat: r.latitude, lng: r.longitude, category: r.category }));
}

// ── Packages ─────────────────────────────────────────────────────────────────

export async function getPackages(type?: PackageType) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.packages, TAGS.destinations, TAGS.fleet);
  const rows = await db.package.findMany({
    where: { isActive: true, ...(type ? { type } : {}) },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      startLocation: true,
      stops: { orderBy: { sortOrder: "asc" }, include: { destination: true } },
      pricing: { include: { vehicleCategory: true } },
    },
  });
  return rows.map((p) => {
    const base = p.pricing.filter((x) => !x.validFrom && x.vehicleCategory.isActive);
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      type: p.type,
      summary: p.summary,
      durationHours: p.durationHours,
      durationDays: p.durationDays,
      totalDistanceKm: p.totalDistanceKm,
      driveMinutes: p.driveMinutes,
      imageUrl: p.imageUrl,
      artMotif: p.artMotif,
      artPalette: p.artPalette,
      isFeatured: p.isFeatured,
      startName: p.startLocation.name,
      fromPrice: base.length ? Math.min(...base.map((x) => x.price)) : null,
      stops: p.stops.map((s) => ({
        id: s.id,
        name: s.destination.name,
        destinationSlug: s.destination.slug,
        isOptional: s.isOptional,
        extraCharge: s.extraCharge,
      })),
    };
  });
}
export type PackageSummaryDTO = Awaited<ReturnType<typeof getPackages>>[number];

export async function getPackageBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.packages, TAGS.destinations, TAGS.fleet);
  const p = await db.package.findFirst({
    where: { slug, isActive: true },
    include: {
      startLocation: true,
      stops: {
        orderBy: { sortOrder: "asc" },
        include: { destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
      },
      pricing: { include: { vehicleCategory: true }, orderBy: { price: "asc" } },
      reviews: { where: { isPublished: true }, orderBy: { createdAt: "desc" }, take: 4 },
    },
  });
  if (!p) return null;

  // Optional stops are not part of the drawn route; they are offered as add-ons.
  const fixedStops = p.stops.filter((s) => !s.isOptional);
  const waypoints: LatLng[] = [
    [p.startLocation.latitude, p.startLocation.longitude],
    ...fixedStops.map((s): LatLng => [s.destination.latitude, s.destination.longitude]),
  ];
  if (p.returnsToStart) waypoints.push(waypoints[0]);
  const geometry = await getRouteGeometry(waypoints);

  const today = new Date();
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    type: p.type,
    summary: p.summary,
    description: p.description,
    durationHours: p.durationHours,
    durationDays: p.durationDays,
    totalDistanceKm: p.totalDistanceKm,
    driveMinutes: p.driveMinutes,
    returnsToStart: p.returnsToStart,
    inclusions: p.inclusions,
    exclusions: p.exclusions,
    imageUrl: p.imageUrl,
    imageCredit: p.imageCredit,
    imageLicense: p.imageLicense,
    imageSourceUrl: p.imageSourceUrl,
    artMotif: p.artMotif,
    artPalette: p.artPalette,
    minAdvanceHours: p.minAdvanceHours,
    maxPassengers: p.maxPassengers,
    availableDays: p.availableDays,
    earliestStart: p.earliestStart,
    latestStart: p.latestStart,
    start: {
      name: p.startLocation.name,
      slug: p.startLocation.slug,
      lat: p.startLocation.latitude,
      lng: p.startLocation.longitude,
    },
    stops: p.stops.map((s) => ({
      id: s.id,
      sortOrder: s.sortOrder,
      dayNumber: s.dayNumber,
      stayMinutes: s.stayMinutes,
      note: s.note,
      isOptional: s.isOptional,
      extraCharge: s.extraCharge,
      name: s.destination.name,
      slug: s.destination.slug,
      tagline: s.destination.tagline,
      category: s.destination.category,
      lat: s.destination.latitude,
      lng: s.destination.longitude,
      artMotif: s.destination.artMotif,
      artPalette: s.destination.artPalette,
      imageUrl: s.destination.images[0]?.url ?? null,
      isAttraction: s.destination.isAttraction,
    })),
    pricing: p.pricing
      .filter((x) => x.vehicleCategory.isActive)
      .filter((x) => !x.validTo || x.validTo >= today)
      .map((x) => ({
        vehicleCategoryId: x.vehicleCategoryId,
        categoryName: x.vehicleCategory.name,
        categorySlug: x.vehicleCategory.slug,
        seats: x.vehicleCategory.seats,
        exampleModels: x.vehicleCategory.exampleModels,
        artKey: x.vehicleCategory.artKey,
        sortOrder: x.vehicleCategory.sortOrder,
        price: x.price,
        seasonLabel: x.seasonLabel,
        validFrom: x.validFrom?.toISOString().slice(0, 10) ?? null,
        validTo: x.validTo?.toISOString().slice(0, 10) ?? null,
      })),
    reviews: p.reviews.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      customerCity: r.customerCity,
      rating: r.rating,
      text: r.text,
    })),
    geometry,
  };
}
export type PackageDetailDTO = NonNullable<Awaited<ReturnType<typeof getPackageBySlug>>>;

// ── Routes ───────────────────────────────────────────────────────────────────

export async function getRoutes(kinds?: RouteKind[]) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.routes, TAGS.destinations, TAGS.fleet);
  const [rows, categories] = await Promise.all([
    db.route.findMany({
      where: { isActive: true, ...(kinds ? { kind: { in: kinds } } : {}) },
      orderBy: [{ sortOrder: "asc" }, { distanceKm: "asc" }],
      include: { origin: true, destination: true, fares: true },
    }),
    db.vehicleCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return rows.map((r) => {
    // Cheapest one-way fare across categories, for "from ₹…" labels.
    const fares = categories.map((c) => {
      const fixed = r.fares.find((f) => f.vehicleCategoryId === c.id)?.oneWayFare;
      if (fixed) return fixed + Math.round(r.tollEstimate * c.tollFactor) + r.parkingEstimate;
      return (
        Math.round(Math.max(r.distanceKm, c.minKmOneWay) * c.oneWayPerKmRate) +
        c.driverAllowancePerDay +
        Math.round(r.tollEstimate * c.tollFactor) +
        r.parkingEstimate
      );
    });
    return {
      id: r.id,
      slug: r.slug,
      kind: r.kind,
      originName: r.origin.name,
      originSlug: r.origin.slug,
      destinationName: r.destination.name,
      destinationSlug: r.destination.slug,
      destinationCategory: r.destination.category,
      originCategory: r.origin.category,
      artMotif: r.destination.slug === "shirdi" ? r.origin.artMotif : r.destination.artMotif,
      artPalette: r.destination.slug === "shirdi" ? r.origin.artPalette : r.destination.artPalette,
      distanceKm: r.distanceKm,
      durationMinutes: r.durationMinutes,
      tollEstimate: r.tollEstimate,
      description: r.description,
      isPopular: r.isPopular,
      fromFare: fares.length ? Math.round(Math.min(...fares) / 10) * 10 : null,
    };
  });
}
export type RouteDTO = Awaited<ReturnType<typeof getRoutes>>[number];

export async function getRouteBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.routes, TAGS.destinations, TAGS.fleet);
  const r = await db.route.findFirst({
    where: { slug, isActive: true },
    include: {
      origin: true,
      destination: true,
      stops: { orderBy: { sortOrder: "asc" }, include: { destination: true } },
      fares: true,
    },
  });
  if (!r) return null;
  const waypoints: LatLng[] = [
    [r.origin.latitude, r.origin.longitude],
    ...r.stops.map((s): LatLng => [s.destination.latitude, s.destination.longitude]),
    [r.destination.latitude, r.destination.longitude],
  ];
  const geometry = await getRouteGeometry(waypoints);
  const reverse = await db.route.findFirst({
    where: { originId: r.destinationId, destinationId: r.originId, isActive: true },
    select: { slug: true },
  });
  return {
    id: r.id,
    slug: r.slug,
    kind: r.kind,
    distanceKm: r.distanceKm,
    durationMinutes: r.durationMinutes,
    tollEstimate: r.tollEstimate,
    parkingEstimate: r.parkingEstimate,
    description: r.description,
    reverseSlug: reverse?.slug ?? null,
    origin: { name: r.origin.name, slug: r.origin.slug, lat: r.origin.latitude, lng: r.origin.longitude, category: r.origin.category },
    destination: {
      name: r.destination.name,
      slug: r.destination.slug,
      lat: r.destination.latitude,
      lng: r.destination.longitude,
      category: r.destination.category,
      tagline: r.destination.tagline,
      artMotif: r.destination.artMotif,
      artPalette: r.destination.artPalette,
      isAttraction: r.destination.isAttraction,
    },
    stops: r.stops.map((s) => ({
      id: s.id,
      name: s.destination.name,
      slug: s.destination.slug,
      note: s.note,
      lat: s.destination.latitude,
      lng: s.destination.longitude,
    })),
    fixedFares: r.fares.map((f) => ({ vehicleCategoryId: f.vehicleCategoryId, oneWayFare: f.oneWayFare })),
    geometry,
  };
}
export type RouteDetailDTO = NonNullable<Awaited<ReturnType<typeof getRouteBySlug>>>;

// ── Rentals, reviews ─────────────────────────────────────────────────────────

export async function getRentalPlans() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.pricing, TAGS.fleet);
  const rows = await db.rentalPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { prices: true },
  });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    kind: p.kind,
    hours: p.hours,
    includedKm: p.includedKm,
    description: p.description,
    prices: p.prices.map((x) => ({ vehicleCategoryId: x.vehicleCategoryId, price: x.price })),
  }));
}
export type RentalPlanDTO = Awaited<ReturnType<typeof getRentalPlans>>[number];

export async function getReviews(limit = 6) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.reviews);
  const rows = await db.review.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { package: { select: { title: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    customerName: r.customerName,
    customerCity: r.customerCity,
    rating: r.rating,
    text: r.text,
    packageTitle: r.package?.title ?? null,
  }));
}

/** Everything the booking form needs, in one cached read. */
export async function getBookingCatalog() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.packages, TAGS.routes, TAGS.fleet, TAGS.pricing, TAGS.destinations);
  const [categories, packages, routes, rentalPlans] = await Promise.all([
    getVehicleCategories(),
    db.package.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      include: {
        stops: { where: { isOptional: true }, orderBy: { sortOrder: "asc" }, include: { destination: true } },
        pricing: { where: { validFrom: null } },
      },
    }),
    getRoutes(),
    getRentalPlans(),
  ]);
  return {
    categories,
    packages: packages.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      type: p.type,
      durationHours: p.durationHours,
      durationDays: p.durationDays,
      maxPassengers: p.maxPassengers,
      availableDays: p.availableDays,
      earliestStart: p.earliestStart,
      latestStart: p.latestStart,
      minAdvanceHours: p.minAdvanceHours,
      prices: p.pricing.map((x) => ({ vehicleCategoryId: x.vehicleCategoryId, price: x.price })),
      optionalStops: p.stops.map((s) => ({ id: s.id, name: s.destination.name, extraCharge: s.extraCharge })),
    })),
    routes,
    rentalPlans,
  };
}
export type BookingCatalog = Awaited<ReturnType<typeof getBookingCatalog>>;

/** Every credited photo on the site, for the photo credits page. */
export async function getPhotoCredits() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.destinations, TAGS.packages);
  const [images, packages] = await Promise.all([
    db.destinationImage.findMany({
      where: { destination: { isActive: true } },
      orderBy: [{ destination: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: { destination: { select: { name: true, slug: true, isAttraction: true } } },
    }),
    db.package.findMany({ where: { isActive: true, imageUrl: { not: null } }, orderBy: { sortOrder: "asc" } }),
  ]);
  const seen = new Set<string>();
  const rows: { url: string; subject: string; href: string | null; credit: string; license: string; sourceUrl: string | null }[] = [];
  for (const i of images) {
    if (seen.has(i.url) || !(i.credit || i.license || i.sourceUrl)) continue;
    seen.add(i.url);
    rows.push({ url: i.url, subject: i.alt || i.destination.name, href: i.destination.isAttraction ? `/destinations/${i.destination.slug}` : null, credit: i.credit, license: i.license, sourceUrl: i.sourceUrl });
  }
  for (const p of packages) {
    if (!p.imageUrl || seen.has(p.imageUrl) || !(p.imageCredit || p.imageLicense || p.imageSourceUrl)) continue;
    seen.add(p.imageUrl);
    rows.push({ url: p.imageUrl, subject: p.title, href: `/packages/${p.slug}`, credit: p.imageCredit, license: p.imageLicense, sourceUrl: p.imageSourceUrl });
  }
  return rows;
}
