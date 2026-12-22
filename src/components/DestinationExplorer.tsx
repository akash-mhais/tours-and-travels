"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Plus, Route as RouteIcon, X } from "lucide-react";
import type { DestinationDTO } from "@/lib/data";
import { haversine, type LatLng } from "@/lib/geo";
import { DestinationCard } from "./cards";

const FILTERS = [
  { id: "ALL", label: "All places" },
  { id: "TEMPLE", label: "Temples" },
  { id: "HERITAGE", label: "Heritage" },
  { id: "NATURE", label: "Nature" },
  { id: "CITY", label: "Cities" },
] as const;

/** Visiting order by nearest neighbour from Shirdi, and the approximate loop length by road. */
function planLoop(origin: LatLng, picks: DestinationDTO[]) {
  const remaining = [...picks];
  const order: DestinationDTO[] = [];
  let here = origin;
  let metres = 0;
  while (remaining.length) {
    let best = 0;
    let bestDist = Infinity;
    remaining.forEach((d, i) => {
      const dist = haversine(here, [d.latitude, d.longitude]);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    const [next] = remaining.splice(best, 1);
    metres += bestDist;
    here = [next.latitude, next.longitude];
    order.push(next);
  }
  metres += haversine(here, origin);
  // Roads in this region run about 30% longer than the straight line.
  return { order, km: Math.round((metres * 1.3) / 10000) * 10 };
}

export function DestinationExplorer({ destinations, origin }: { destinations: DestinationDTO[]; origin: LatLng }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("ALL");
  const [picked, setPicked] = useState<string[]>([]);

  const visible = destinations.filter((d) => filter === "ALL" || d.category === filter);
  const plan = useMemo(
    () => planLoop(origin, destinations.filter((d) => picked.includes(d.slug))),
    [destinations, picked, origin],
  );
  const toggle = (slug: string) =>
    setPicked((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : cur.length < 6 ? [...cur, slug] : cur));

  const bookHref = `/book?${new URLSearchParams({
    service: "INTERCITY",
    trip: plan.km > 320 ? "MULTI_DAY" : "ROUND_TRIP",
    custom: plan.order.map((d) => d.name).join(", "),
    km: String(Math.max(1, Math.round(plan.km / 2))),
  }).toString()}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter places">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              filter === f.id ? "bg-ink text-white" : "bg-lilac text-ink hover:bg-peach"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <p id="plan" className="mt-6 scroll-mt-28 rounded-2xl bg-peach/60 px-5 py-4 text-sm text-ink-soft">
        <strong className="font-semibold text-ink">Build your own itinerary:</strong> tap “Add to plan” on up to six
        places and we will work out a round trip from Shirdi for you.
      </p>

      <ul className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((d) => {
          const on = picked.includes(d.slug);
          const isShirdi = d.distanceFromShirdiKm < 2;
          return (
            <li key={d.slug} className="relative">
              <DestinationCard d={d} />
              {!isShirdi && (
                <button
                  type="button"
                  onClick={() => toggle(d.slug)}
                  aria-pressed={on}
                  aria-label={on ? `Remove ${d.name} from my plan` : `Add ${d.name} to my plan`}
                  className={`absolute right-4 top-4 flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold shadow-soft transition-colors ${
                    on ? "bg-coral text-white" : "bg-white text-ink hover:bg-peach"
                  }`}
                >
                  {on ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                  {on ? "In plan" : "Add to plan"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {picked.length > 0 && (
        <div className="sticky bottom-4 z-20 mt-10" role="region" aria-label="My itinerary" aria-live="polite">
          <div className="card mx-auto flex max-w-4xl flex-col gap-4 border border-line p-4 sm:flex-row sm:items-center sm:p-5">
            <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lagoon text-teal-deep sm:grid">
              <RouteIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                Shirdi → {plan.order.map((d) => d.name.replace(/ Temple$| Caves$/, "")).join(" → ")} → Shirdi
              </p>
              <p className="text-sm text-body">
                About {plan.km} km by road · {plan.km > 320 ? "best over two or more days" : "possible as a day trip"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => setPicked([])} className="btn btn-ghost btn-sm" aria-label="Clear my plan">
                <X className="h-4 w-4" aria-hidden="true" /> Clear
              </button>
              <Link href={bookHref} className="btn btn-primary btn-sm px-5 py-3">
                Get a quote
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
