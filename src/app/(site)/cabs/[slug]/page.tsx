import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftRight, Clock, Receipt, Route as RouteIcon } from "lucide-react";
import { Breadcrumbs } from "@/components/cards";
import { FareTable } from "@/components/FareTable";
import { PageSkeleton } from "@/components/PageSkeleton";
import { RouteMap, type MapStop } from "@/components/RouteMap";
import { getMapContext, getRouteBySlug, getRoutes, getSettings, getVehicleCategories } from "@/lib/data";
import { duration, km, placeName, rupees } from "@/lib/format";

export async function generateStaticParams() {
  const routes = await getRoutes();
  return routes.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cabs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await getRouteBySlug(slug);
  if (!r) return {};
  const from = placeName(r.origin.name);
  const to = placeName(r.destination.name);
  return {
    title: `${from} to ${to} cab — ${km(r.distanceKm)}, fares by vehicle`,
    description: `Book a ${from} to ${to} taxi. ${km(r.distanceKm)}, about ${duration(r.durationMinutes)} by road. One-way and round-trip fares for sedan, SUV, Innova and Tempo Traveller.`,
    alternates: { canonical: `/cabs/${r.slug}` },
  };
}

export default function RoutePage({ params }: PageProps<"/cabs/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RouteContent params={params} />
    </Suspense>
  );
}

async function RouteContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [r, categories, context, settings] = await Promise.all([
    getRouteBySlug(slug),
    getVehicleCategories(),
    getMapContext(),
    getSettings(),
  ]);
  if (!r) notFound();

  const from = placeName(r.origin.name);
  const to = placeName(r.destination.name);
  const isTransfer = r.kind !== "INTERCITY";
  const service = isTransfer ? "TRANSFER" : "INTERCITY";
  const listing = isTransfer ? { href: "/transfers", label: "Airport & station transfers" } : { href: "/cabs", label: "Outstation cabs" };
  const freeWait = r.kind === "AIRPORT" ? settings.bookingPolicy.airportFreeWaitingMinutes : settings.bookingPolicy.railwayFreeWaitingMinutes;

  const stops: MapStop[] = [
    { id: "origin", name: r.origin.name, lat: r.origin.lat, lng: r.origin.lng, subtitle: "Pickup" },
    ...r.stops.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, subtitle: "On the way", note: s.note })),
    { id: "destination", name: r.destination.name, lat: r.destination.lat, lng: r.destination.lng, subtitle: "Drop", note: r.destination.tagline },
  ];

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute -right-40 -top-56 h-[30rem] w-[40rem] rounded-[45%_55%_60%_40%/55%_45%_55%_45%] bg-peach" />
        <div className="container-site relative pb-10 pt-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, listing, { label: `${from} to ${to}` }]} />
          <p className="eyebrow mt-6">{isTransfer ? (r.kind === "AIRPORT" ? "Airport transfer" : "Railway transfer") : "Outstation cab"}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold sm:text-5xl">
            {from} to {to} cab
          </h1>
          {r.description && <p className="mt-5 max-w-2xl text-lg text-body">{r.description}</p>}
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {[
              { icon: RouteIcon, label: "Distance", value: km(r.distanceKm) },
              { icon: Clock, label: "Drive time", value: duration(r.durationMinutes) },
              { icon: Receipt, label: "Toll (est.)", value: r.tollEstimate ? rupees(r.tollEstimate) : "None" },
            ].map((f) => (
              <div key={f.label}>
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted">
                  <f.icon className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                  {f.label}
                </dt>
                <dd className="mt-1 text-lg font-semibold text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/book?service=${service}&route=${r.slug}`} className="btn btn-primary px-7 py-4">
              Book this cab
            </Link>
            {r.reverseSlug && (
              <Link href={`/cabs/${r.reverseSlug}`} className="btn btn-outline px-6 py-4">
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                {to} to {from}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container-site">
        {r.geometry && (
          <section aria-labelledby="route-heading">
            <h2 id="route-heading" className="sr-only">
              Route map
            </h2>
            <RouteMap stops={stops} returnsToStart={false} geometry={r.geometry} context={context} startLabel="Pickup" totals={{ distanceKm: r.distanceKm, durationMinutes: r.durationMinutes }} />
          </section>
        )}

        <section className="pt-16" aria-labelledby="fares-heading">
          <h2 id="fares-heading" className="text-2xl font-bold sm:text-3xl">
            Fares by vehicle
          </h2>
          <p className="mt-2 max-w-2xl text-body">
            Estimates include {r.tollEstimate ? "toll, " : ""}driver allowance{r.parkingEstimate ? " and parking" : ""}. We
            confirm the final fare when we call you.
          </p>
          <div className="mt-8">
            <FareTable route={r} categories={categories} service={service} />
          </div>
          {isTransfer && (
            <p className="mt-6 rounded-2xl bg-lagoon/70 px-5 py-4 text-sm text-ink-soft">
              <strong className="font-semibold text-ink">Waiting policy:</strong> the first {freeWait} minutes after your
              scheduled {r.kind === "AIRPORT" ? "landing" : "arrival"} are free. Share your {r.kind === "AIRPORT" ? "flight" : "train"}{" "}
              number when booking so the driver can follow delays.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
