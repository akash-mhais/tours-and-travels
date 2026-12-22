// Option lists and labels used by admin forms. Safe to import from client components
// (types only from Prisma, no runtime import).
import type {
  AdminRole,
  BookingStatus,
  DestinationCategory,
  DriverStatus,
  PackageType,
  PaymentMethod,
  PaymentStatus,
  PricingAdjustment,
  RentalPlanKind,
  RouteKind,
  ServiceType,
  VehicleStatus,
} from "@prisma/client";
import type { Option } from "./types";

export const ART_MOTIFS = [
  "samadhi",
  "shrine",
  "shikhara",
  "hilltemple",
  "ghat",
  "caves",
  "fort",
  "maqbara",
  "lake",
  "garden",
  "city",
  "airport",
  "station",
] as const;

export const ART_PALETTES = ["saffron", "dawn", "dusk", "forest", "lagoon", "sandstone"] as const;

export const ART_KEYS = ["hatchback", "sedan", "suv", "premium", "luxury", "van"] as const;

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "DRIVER_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const satisfies readonly BookingStatus[];

/** Allowed status moves. COMPLETED and CANCELLED are terminal. */
export const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["DRIVER_ASSIGNED", "CANCELLED"],
  DRIVER_ASSIGNED: ["IN_PROGRESS", "CONFIRMED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const STATUS_SHORT: Record<BookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  DRIVER_ASSIGNED: "Driver assigned",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Button wording for a status move, keyed by the target status. */
export const TRANSITION_VERB: Record<BookingStatus, string> = {
  PENDING: "Move to pending",
  CONFIRMED: "Confirm booking",
  DRIVER_ASSIGNED: "Mark driver assigned",
  IN_PROGRESS: "Start trip",
  COMPLETED: "Complete trip",
  CANCELLED: "Cancel booking",
};

export const SERVICE_TYPES = [
  "SIGHTSEEING",
  "PILGRIMAGE",
  "RENTAL",
  "INTERCITY",
  "TRANSFER",
] as const satisfies readonly ServiceType[];

export const SERVICE_SHORT: Record<ServiceType, string> = {
  SIGHTSEEING: "Sightseeing",
  PILGRIMAGE: "Pilgrimage",
  RENTAL: "Rental",
  INTERCITY: "Intercity",
  TRANSFER: "Transfer",
};

export const DESTINATION_CATEGORIES = [
  "TEMPLE",
  "HERITAGE",
  "NATURE",
  "CITY",
  "AIRPORT",
  "RAILWAY",
] as const satisfies readonly DestinationCategory[];

export const PACKAGE_TYPES = ["SIGHTSEEING", "PILGRIMAGE"] as const satisfies readonly PackageType[];
export const ROUTE_KINDS = ["INTERCITY", "AIRPORT", "RAILWAY"] as const satisfies readonly RouteKind[];
export const RENTAL_KINDS = [
  "HOURLY",
  "HALF_DAY",
  "FULL_DAY",
  "OUTSTATION",
] as const satisfies readonly RentalPlanKind[];
export const VEHICLE_STATUSES = ["AVAILABLE", "MAINTENANCE", "INACTIVE"] as const satisfies readonly VehicleStatus[];
export const DRIVER_STATUSES = ["AVAILABLE", "OFF_DUTY", "INACTIVE"] as const satisfies readonly DriverStatus[];
export const PAYMENT_METHODS = [
  "CASH",
  "UPI",
  "CARD",
  "BANK_TRANSFER",
  "ONLINE",
] as const satisfies readonly PaymentMethod[];
export const PAYMENT_STATUSES = ["PAID", "PENDING", "REFUNDED", "FAILED"] as const satisfies readonly PaymentStatus[];
export const ADJUSTMENTS = ["PERCENT", "FLAT"] as const satisfies readonly PricingAdjustment[];
export const ROLES = ["OWNER", "MANAGER", "STAFF"] as const satisfies readonly AdminRole[];

export const ROLE_LABELS: Record<AdminRole, string> = { OWNER: "Owner", MANAGER: "Manager", STAFF: "Staff" };

export const ROLE_HINTS: Record<AdminRole, string> = {
  OWNER: "Everything, including settings and the team",
  MANAGER: "Bookings, catalogue, fleet and pricing",
  STAFF: "Bookings and customers; catalogue is read-only",
};

export function humanize(value: string): string {
  const lower = value.toLowerCase().replace(/_/g, " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Turns a list of enum-like strings into select options. */
export function options(values: readonly string[], labels?: Record<string, string>): Option[] {
  return values.map((value) => ({ value, label: labels?.[value] ?? humanize(value) }));
}

/** Same as `options`, but keeps a stored value that is no longer in the list selectable. */
export function optionsWith(values: readonly string[], current?: string | null): Option[] {
  const list = options(values);
  if (current && !values.includes(current)) list.unshift({ value: current, label: `${humanize(current)} (current)` });
  return list;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
