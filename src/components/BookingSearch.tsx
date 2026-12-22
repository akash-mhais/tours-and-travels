"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CalendarDays, Car, Clock3, MapPin, Navigation, Plane, Repeat, Search, Sparkles } from "lucide-react";
import { placeName } from "@/lib/format";
import { useIstDate } from "./useToday";

type RouteOption = { slug: string; originName: string; destinationName: string; kind: string };
type PackageOption = { slug: string; title: string; type: string };
type PlanOption = { slug: string; name: string };

const TABS = [
  { id: "INTERCITY", label: "Outstation cab", icon: Car },
  { id: "PACKAGE", label: "Tour package", icon: Sparkles },
  { id: "RENTAL", label: "Local rental", icon: Clock3 },
  { id: "TRANSFER", label: "Airport / station", icon: Plane },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Segment({
  icon: Icon,
  label,
  children,
  htmlFor,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
      <Icon className="h-5 w-5 shrink-0 text-coral" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <label htmlFor={htmlFor} className="block text-xs font-medium text-muted">
          {label}
        </label>
        {children}
      </div>
    </div>
  );
}

const control =
  "w-full truncate bg-transparent py-0.5 text-[0.95rem] font-semibold text-ink focus:outline-none cursor-pointer";

export function BookingSearch({
  routes,
  packages,
  plans,
}: {
  routes: RouteOption[];
  packages: PackageOption[];
  plans: PlanOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("INTERCITY");
  const intercity = useMemo(() => routes.filter((r) => r.kind === "INTERCITY"), [routes]);
  const transfers = useMemo(() => routes.filter((r) => r.kind !== "INTERCITY"), [routes]);
  const origins = useMemo(() => [...new Set(intercity.map((r) => r.originName))], [intercity]);

  const [origin, setOrigin] = useState(origins[0] ?? "");
  const destinations = intercity.filter((r) => r.originName === origin);
  const [routeSlug, setRouteSlug] = useState(destinations[0]?.slug ?? "custom");
  const [trip, setTrip] = useState("ONE_WAY");
  const [pkg, setPkg] = useState(packages[0]?.slug ?? "");
  const [plan, setPlan] = useState(plans[0]?.slug ?? "");
  const [transfer, setTransfer] = useState(transfers[0]?.slug ?? "");
  const [date, setDate] = useState("");
  const minDate = useIstDate();
  const maxDate = useIstDate(365);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (tab === "INTERCITY") {
      q.set("service", "INTERCITY");
      q.set("trip", trip);
      if (routeSlug !== "custom") q.set("route", routeSlug);
    } else if (tab === "PACKAGE") {
      q.set("service", "PACKAGE");
      q.set("package", pkg);
    } else if (tab === "RENTAL") {
      q.set("service", "RENTAL");
      q.set("plan", plan);
    } else {
      q.set("service", "TRANSFER");
      q.set("route", transfer);
    }
    if (date) q.set("date", date);
    router.push(`/book?${q.toString()}`);
  }

  const pilgrimage = packages.filter((p) => p.type === "PILGRIMAGE");
  const sightseeing = packages.filter((p) => p.type === "SIGHTSEEING");

  return (
    <form onSubmit={submit} className="card p-3 sm:p-4" aria-label="Plan a trip">
      <div role="tablist" aria-label="Service" className="flex gap-1 overflow-x-auto pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id ? "bg-ink text-white" : "text-ink hover:bg-lilac"
            }`}
          >
            <t.icon className="h-4 w-4" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
        <div className="flex flex-1 flex-col divide-y divide-line rounded-2xl border border-line md:flex-row md:divide-x md:divide-y-0">
          {tab === "INTERCITY" && (
            <>
              <Segment icon={MapPin} label="From" htmlFor="bs-from">
                <select
                  id="bs-from"
                  className={control}
                  value={origin}
                  onChange={(e) => {
                    setOrigin(e.target.value);
                    setRouteSlug(intercity.find((r) => r.originName === e.target.value)?.slug ?? "custom");
                  }}
                >
                  {origins.map((o) => (
                    <option key={o} value={o}>
                      {placeName(o)}
                    </option>
                  ))}
                </select>
              </Segment>
              <Segment icon={Navigation} label="To" htmlFor="bs-to">
                <select id="bs-to" className={control} value={routeSlug} onChange={(e) => setRouteSlug(e.target.value)}>
                  {destinations.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {placeName(r.destinationName)}
                    </option>
                  ))}
                  <option value="custom">Another destination…</option>
                </select>
              </Segment>
              <Segment icon={Repeat} label="Trip" htmlFor="bs-trip">
                <select id="bs-trip" className={control} value={trip} onChange={(e) => setTrip(e.target.value)}>
                  <option value="ONE_WAY">One-way</option>
                  <option value="ROUND_TRIP">Round trip</option>
                  <option value="MULTI_DAY">Multi-day</option>
                </select>
              </Segment>
            </>
          )}
          {tab === "PACKAGE" && (
            <Segment icon={Sparkles} label="Package" htmlFor="bs-pkg">
              <select id="bs-pkg" className={control} value={pkg} onChange={(e) => setPkg(e.target.value)}>
                <optgroup label="Pilgrimage">
                  {pilgrimage.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Sightseeing">
                  {sightseeing.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </Segment>
          )}
          {tab === "RENTAL" && (
            <Segment icon={Clock3} label="Rental plan" htmlFor="bs-plan">
              <select id="bs-plan" className={control} value={plan} onChange={(e) => setPlan(e.target.value)}>
                {plans.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Segment>
          )}
          {tab === "TRANSFER" && (
            <Segment icon={Plane} label="Transfer" htmlFor="bs-transfer">
              <select id="bs-transfer" className={control} value={transfer} onChange={(e) => setTransfer(e.target.value)}>
                {transfers.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {placeName(r.originName)} → {placeName(r.destinationName)}
                  </option>
                ))}
              </select>
            </Segment>
          )}
          <Segment icon={CalendarDays} label="Travel date" htmlFor="bs-date">
            <input
              id="bs-date"
              type="date"
              className={control}
              min={minDate || undefined}
              max={maxDate || undefined}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Segment>
        </div>
        <button type="submit" className="btn btn-primary px-8 py-4 text-base lg:self-stretch">
          <Search className="h-5 w-5" aria-hidden="true" />
          Get fare
        </button>
      </div>
    </form>
  );
}
