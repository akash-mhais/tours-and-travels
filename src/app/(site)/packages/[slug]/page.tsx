import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Check, Clock, MapPin, Minus, Route as RouteIcon, Star, Users } from "lucide-react";
import { Breadcrumbs, PhotoCredit } from "@/components/cards";
import { PageSkeleton } from "@/components/PageSkeleton";
import { RouteMap, type MapStop } from "@/components/RouteMap";
import { PlaceImage } from "@/components/SceneArt";
import { VehicleArt } from "@/components/VehicleArt";
import { getMapContext, getPackageBySlug, getPackages } from "@/lib/data";
import { duration, km, placeName, rupees, tripLength } from "@/lib/format";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function generateStaticParams() {
  const packages = await getPackages();
  return packages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);
  if (!pkg) return {};
  return {
    title: `${pkg.title} — route, itinerary and price`,
    description: pkg.summary,
    alternates: { canonical: `/packages/${pkg.slug}` },
  };
}

function shortDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
}

export default function PackagePage({ params }: PageProps<"/packages/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PackageContent params={params} />
    </Suspense>
  );
}

async function PackageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [pkg, context] = await Promise.all([getPackageBySlug(slug), getMapContext()]);
  if (!pkg) notFound();

  const fixedStops = pkg.stops.filter((s) => !s.isOptional);
  const optionalStops = pkg.stops.filter((s) => s.isOptional);
  const listing = pkg.type === "PILGRIMAGE" ? { href: "/pilgrimage", label: "Pilgrimage" } : { href: "/sightseeing", label: "Sightseeing" };

  const mapStops: MapStop[] = [
    { id: "start", name: pkg.start.name, lat: pkg.start.lat, lng: pkg.start.lng, subtitle: "Pickup from your hotel in Shirdi" },
    ...fixedStops.map((s) => ({
      id: s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      subtitle: `${pkg.durationDays > 1 ? `Day ${s.dayNumber} · ` : ""}about ${duration(s.stayMinutes)} here`,
      note: s.note,
      href: s.isAttraction ? `/destinations/${s.slug}` : undefined,
    })),
  ];

  // Base price per category, with any seasonal rate listed beside it.
  const base = pkg.pricing.filter((p) => !p.validFrom).sort((a, b) => a.sortOrder - b.sortOrder);
  const seasonal = pkg.pricing.filter((p) => p.validFrom && p.validTo);
  const season = seasonal[0];
  const fromPrice = base.length ? Math.min(...base.map((p) => p.price)) : null;
  const distanceKm = pkg.totalDistanceKm || (pkg.geometry ? pkg.geometry.distanceMeters / 1000 : 0);
  const driveMinutes = pkg.driveMinutes || (pkg.geometry ? pkg.geometry.durationSeconds / 60 : 0);
  const closedDays = WEEKDAYS.filter((_, i) => !pkg.availableDays.includes(i));
  const days = [...new Set(fixedStops.map((s) => s.dayNumber))].sort((a, b) => a - b);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: pkg.title,
    description: pkg.summary,
    touristType: pkg.type === "PILGRIMAGE" ? "Pilgrims" : "Sightseers",
    itinerary: fixedStops.map((s) => ({ "@type": "TouristAttraction", name: s.name })),
    ...(fromPrice ? { offers: { "@type": "Offer", price: fromPrice, priceCurrency: "INR" } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute -right-40 -top-56 h-[34rem] w-[40rem] rounded-[45%_55%_60%_40%/55%_45%_55%_45%] bg-peach" />
        <div className="container-site relative grid items-center gap-10 pb-12 pt-8 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Breadcrumbs items={[{ href: "/", label: "Home" }, listing, { label: pkg.title }]} />
            <p className="eyebrow mt-6">{pkg.type === "PILGRIMAGE" ? "Pilgrimage package" : "Sightseeing tour"}</p>
            <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{pkg.title}</h1>
            <p className="mt-5 max-w-xl text-lg text-body">{pkg.summary}</p>
            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              {[
                { icon: Clock, label: "Duration", value: tripLength(pkg.durationDays, pkg.durationHours) },
                { icon: RouteIcon, label: "Distance", value: km(distanceKm) },
                { icon: MapPin, label: "Stops", value: String(fixedStops.length) },
                { icon: Users, label: "Group size", value: `Up to ${pkg.maxPassengers}` },
              ].map((f) => (
                <div key={f.label}>
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted">
                    <f.icon className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    {f.label}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link href={`/book?service=PACKAGE&package=${pkg.slug}`} className="btn btn-primary px-7 py-4 text-base">
                Request this package
              </Link>
              <p className="text-sm text-body">
                From <strong className="text-xl font-bold text-ink">{rupees(fromPrice)}</strong> per vehicle
              </p>
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-[2.5rem_8rem_2.5rem_2.5rem] shadow-card">
            <PlaceImage imageUrl={pkg.imageUrl} motif={pkg.artMotif} palette={pkg.artPalette} alt={pkg.title} className="h-full w-full" sizes="(min-width: 1024px) 36rem, 100vw" eager />
            <PhotoCredit credit={pkg.imageCredit} license={pkg.imageLicense} sourceUrl={pkg.imageSourceUrl} />
          </div>
        </div>
      </section>

      {pkg.geometry && (
        <section className="container-site pt-10" aria-labelledby="route-heading">
          <div className="max-w-2xl">
            <p className="eyebrow">The route</p>
            <h2 id="route-heading" className="mt-2 text-3xl font-bold sm:text-4xl">
              Follow the journey stop by stop
            </h2>
            <p className="mt-3 text-body">
              Press play to trace the drive, or pick a stop to jump to that stretch of road
              {pkg.returnsToStart ? ` and see how you get back to ${placeName(pkg.start.name)}.` : "."}
            </p>
          </div>
          <div className="mt-8">
            <RouteMap
              stops={mapStops}
              returnsToStart={pkg.returnsToStart}
              geometry={pkg.geometry}
              context={context}
              startLabel="Start"
              totals={{ distanceKm, durationMinutes: driveMinutes }}
            />
          </div>
          <p className="mt-4 text-sm text-muted">Driving time excludes darshan queues, meals and halts — allow {driveMinutes ? duration(driveMinutes) : "extra time"} on the road in total.</p>
        </section>
      )}

      <div className="container-site grid grid-cols-1 gap-14 pt-20 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="text-2xl font-bold sm:text-3xl">
              About this trip
            </h2>
            <p className="mt-4 whitespace-pre-line text-body">{pkg.description}</p>
          </section>

          <section aria-labelledby="itinerary-heading">
            <h2 id="itinerary-heading" className="text-2xl font-bold sm:text-3xl">
              Itinerary
            </h2>
            <div className="mt-6 space-y-8">
              {days.map((day) => (
                <div key={day}>
                  {days.length > 1 && <h3 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-coral">Day {day}</h3>}
                  <ol className="mt-3 space-y-3">
                    {fixedStops
                      .filter((s) => s.dayNumber === day)
                      .map((s) => (
                        <li key={s.id} className="card-flat flex gap-4 p-4">
                          <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl">
                            <PlaceImage imageUrl={s.imageUrl} motif={s.artMotif} palette={s.artPalette} alt="" className="h-full w-full" sizes="6rem" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-semibold text-ink">
                              {s.isAttraction ? (
                                <Link href={`/destinations/${s.slug}`} className="hover:text-coral">
                                  {s.name}
                                </Link>
                              ) : (
                                s.name
                              )}
                            </h4>
                            <p className="text-sm text-teal-deep">About {duration(s.stayMinutes)}</p>
                            <p className="mt-1 text-sm text-body">{s.note}</p>
                          </div>
                        </li>
                      ))}
                  </ol>
                </div>
              ))}
            </div>

            {optionalStops.length > 0 && (
              <div className="mt-8 rounded-[1.5rem] bg-lilac/60 p-6">
                <h3 className="font-sans text-base font-semibold text-ink">Optional stops</h3>
                <p className="mt-1 text-sm text-body">Add these when you book. They lengthen the day, so tell us early.</p>
                <ul className="mt-4 space-y-3">
                  {optionalStops.map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-ink">{s.name}</p>
                        <p className="text-sm text-body">{s.note}</p>
                      </div>
                      <span className="chip shrink-0 bg-white">{s.extraCharge ? `+ ${rupees(s.extraCharge)}` : "No extra charge"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="included-heading" className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 id="included-heading" className="text-xl font-bold">
                What’s included
              </h2>
              <ul className="mt-4 space-y-2.5">
                {pkg.inclusions.map((item) => (
                  <li key={item} className="flex gap-3 text-body">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xl font-bold">Not included</h2>
              <ul className="mt-4 space-y-2.5">
                {pkg.exclusions.map((item) => (
                  <li key={item} className="flex gap-3 text-body">
                    <Minus className="mt-1 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {pkg.reviews.length > 0 && (
            <section aria-labelledby="reviews-heading">
              <h2 id="reviews-heading" className="text-2xl font-bold sm:text-3xl">
                From travellers who took this trip
              </h2>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2">
                {pkg.reviews.map((r) => (
                  <li key={r.id} className="card-flat p-6">
                    <p className="flex gap-0.5 text-amber" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "text-line"}`} aria-hidden="true" />
                      ))}
                    </p>
                    <blockquote className="mt-3 text-body">“{r.text}”</blockquote>
                    <p className="mt-3 text-sm font-semibold text-ink">
                      {r.customerName}
                      {r.customerCity && <span className="font-normal text-muted"> · {r.customerCity}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start" aria-labelledby="price-heading">
          <div className="card p-6 sm:p-7">
            <h2 id="price-heading" className="text-xl font-bold">
              Price per vehicle
            </h2>
            {season && (
              <p className="mt-2 rounded-xl bg-peach px-3 py-2 text-sm text-ink-soft">
                {season.seasonLabel}: {shortDate(season.validFrom!)} – {shortDate(season.validTo!)} uses the seasonal rate.
              </p>
            )}
            <ul className="mt-5 divide-y divide-line">
              {base.map((p) => {
                const s = seasonal.find((x) => x.vehicleCategoryId === p.vehicleCategoryId);
                return (
                  <li key={p.vehicleCategoryId} className="flex items-center gap-3 py-3.5">
                    <VehicleArt artKey={p.artKey} className="h-9 w-20 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-tight text-ink">{p.categoryName}</p>
                      <p className="truncate text-xs text-muted">
                        {p.seats} seats · {p.exampleModels}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-ink">{rupees(p.price)}</p>
                      {s && <p className="text-xs text-coral-deep">{rupees(s.price)} in season</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href={`/book?service=PACKAGE&package=${pkg.slug}`} className="btn btn-primary mt-5 w-full py-4">
              Request this package
            </Link>
            <p className="mt-3 text-center text-xs text-muted">No payment now. We confirm availability and the final fare by phone.</p>
          </div>

          <div className="card-flat mt-6 p-6">
            <h2 className="flex items-center gap-2 font-sans text-base font-semibold text-ink">
              <CalendarDays className="h-5 w-5 text-coral" aria-hidden="true" />
              Good to know
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-body">
              <li>
                Departures between {pkg.earliestStart} and {pkg.latestStart}.
              </li>
              <li>Book at least {pkg.minAdvanceHours} hours ahead.</li>
              <li>{closedDays.length ? `Does not run on ${closedDays.join(" or ")}.` : "Runs every day of the week."}</li>
              <li>The price is for the whole vehicle, not per person.</li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
