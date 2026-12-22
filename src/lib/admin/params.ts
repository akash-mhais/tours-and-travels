import "server-only";
import { notFound } from "next/navigation";
import { UUID_RE } from "./constants";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type IdParams = Promise<{ id: string }>;

/** First value of a query parameter, trimmed; "" when absent. */
export function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

/** Reads the `[id]` route parameter, answering 404 for anything that is not a UUID. */
export async function idParam(params: IdParams): Promise<string> {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  return id;
}

/** A YYYY-MM-DD query value that is a real calendar date, otherwise "". */
export function dateParam(value: string | string[] | undefined): string {
  const text = first(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "";
  const parsed = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text ? text : "";
}

/** 1-based page number from the query string. */
export function pageParam(value: string | string[] | undefined): number {
  const page = Number.parseInt(first(value), 10);
  return Number.isFinite(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

/** Human title for a booking: package, route, rental plan or custom destination. */
export function bookingTitle(booking: {
  package?: { title: string } | null;
  route?: { origin: { name: string }; destination: { name: string } } | null;
  rentalPlan?: { name: string } | null;
  customDestination?: string | null;
  pickupLocation?: string;
}): string {
  if (booking.package) return booking.package.title;
  if (booking.route) return `${booking.route.origin.name} → ${booking.route.destination.name}`;
  if (booking.rentalPlan) return booking.rentalPlan.name;
  if (booking.customDestination) return `To ${booking.customDestination}`;
  return "Cab booking";
}

/** Prisma `include` matching what `bookingTitle` needs. */
export const BOOKING_TITLE_INCLUDE = {
  package: { select: { title: true } },
  route: { select: { origin: { select: { name: true } }, destination: { select: { name: true } } } },
  rentalPlan: { select: { name: true } },
} as const;
