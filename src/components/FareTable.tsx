import Link from "next/link";
import { Briefcase, Users } from "lucide-react";
import type { VehicleCategoryDTO } from "@/lib/data";
import { calcRouteFare } from "@/lib/fare";
import { rupees } from "@/lib/format";
import { VehicleArt } from "./VehicleArt";

/** Estimated fares for one route across every vehicle category. */
export function FareTable({
  route,
  categories,
  service,
}: {
  route: {
    slug: string;
    distanceKm: number;
    tollEstimate: number;
    parkingEstimate: number;
    fixedFares: { vehicleCategoryId: string; oneWayFare: number }[];
  };
  categories: VehicleCategoryDTO[];
  service: "INTERCITY" | "TRANSFER";
}) {
  const showRound = service === "INTERCITY";
  return (
    <ul className="grid gap-4">
      {categories.map((c) => {
        const common = {
          category: c,
          distanceKm: route.distanceKm,
          days: 1,
          tollEstimate: route.tollEstimate,
          parkingEstimate: route.parkingEstimate,
          fixedOneWayFare: route.fixedFares.find((f) => f.vehicleCategoryId === c.id)?.oneWayFare ?? null,
        };
        const oneWay = calcRouteFare({ ...common, tripType: "ONE_WAY" });
        const round = calcRouteFare({ ...common, tripType: "ROUND_TRIP" });
        return (
          <li key={c.id} className="card-flat flex flex-col gap-4 p-5 transition-shadow duration-300 hover:shadow-card sm:flex-row sm:items-center">
            <VehicleArt artKey={c.artKey} className="h-14 w-32 shrink-0" />
            <div className="min-w-0 flex-1">
              <h3 className="font-sans text-lg font-semibold text-ink">{c.name}</h3>
              <p className="text-sm text-muted">{c.exampleModels}</p>
              <p className="mt-1.5 flex items-center gap-4 text-sm text-ink-soft">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-coral" aria-hidden="true" /> {c.seats} seats
                </span>
                <span className="flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-coral" aria-hidden="true" /> {c.luggage} bags
                </span>
              </p>
            </div>
            <dl className="flex gap-8 sm:text-right">
              <div>
                <dt className="text-xs text-muted">One-way</dt>
                <dd className="font-sans text-xl font-bold text-ink">{rupees(oneWay.total)}</dd>
              </div>
              {showRound && (
                <div>
                  <dt className="text-xs text-muted">Same-day return</dt>
                  <dd className="font-sans text-xl font-bold text-ink">{rupees(round.total)}</dd>
                </div>
              )}
            </dl>
            <Link
              href={`/book?service=${service}&route=${route.slug}&vehicle=${c.slug}`}
              className="btn btn-outline btn-sm shrink-0 py-3"
              aria-label={`Book ${c.name}`}
            >
              Book
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
