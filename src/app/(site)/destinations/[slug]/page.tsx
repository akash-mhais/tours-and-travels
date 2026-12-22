import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Clock, ExternalLink, Hourglass, Navigation } from "lucide-react";
import { Breadcrumbs, DestinationCard, PackageCard, PhotoCredit } from "@/components/cards";
import { PageSkeleton } from "@/components/PageSkeleton";
import { RouteMap } from "@/components/RouteMap";
import { PlaceImage } from "@/components/SceneArt";
import { ThemedPhoto } from "@/components/ThemedPhoto";
import { getDestinationBySlug, getDestinations, getMapContext } from "@/lib/data";
import { duration, km, placeName, titleCase } from "@/lib/format";

export async function generateStaticParams() {
  const destinations = await getDestinations();
  return destinations.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = await getDestinationBySlug(slug);
  if (!d) return {};
  const inTown = d.distanceFromShirdiKm < 2;
  return {
    title: inTown ? `${d.name}, Shirdi` : `${d.name} from Shirdi — ${km(d.distanceFromShirdiKm)}, cab and tours`,
    description: `${d.tagline}. ${inTown ? "In Shirdi town." : `${km(d.distanceFromShirdiKm)} and about ${duration(d.travelTimeMinutes)} from Shirdi by road.`} Visiting time, how to get there and tour packages.`,
    alternates: { canonical: `/destinations/${d.slug}` },
  };
}

export default function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DestinationContent params={params} />
    </Suspense>
  );
}

async function DestinationContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [d, context] = await Promise.all([getDestinationBySlug(slug), getMapContext()]);
  if (!d) notFound();

  const inTown = d.distanceFromShirdiKm < 2;
  const mapsUrl = d.googlePlaceId
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.name)}&query_place_id=${d.googlePlaceId}`
    : `https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}`;
  const bookHref = d.cabRouteSlug
    ? `/book?service=INTERCITY&route=${d.cabRouteSlug}&trip=ROUND_TRIP`
    : inTown
      ? "/book?service=RENTAL"
      : `/book?${new URLSearchParams({ service: "INTERCITY", trip: "ROUND_TRIP", custom: d.name, km: String(Math.round(d.distanceFromShirdiKm)) })}`;

  const facts = [
    { icon: Navigation, label: "From Shirdi", value: inTown ? "In town" : km(d.distanceFromShirdiKm) },
    { icon: Clock, label: "Drive time", value: inTown ? "A few minutes" : duration(d.travelTimeMinutes) },
    { icon: Hourglass, label: "Time to visit", value: duration(d.visitDurationMinutes) },
    ...(d.bestTime ? [{ icon: CalendarDays, label: "Best time", value: d.bestTime }] : []),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: d.name,
    description: d.tagline,
    geo: { "@type": "GeoCoordinates", latitude: d.latitude, longitude: d.longitude },
    ...(d.address ? { address: d.address } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute -right-40 -top-56 h-[34rem] w-[40rem] rounded-[45%_55%_60%_40%/55%_45%_55%_45%] bg-peach" />
        <div className="container-site relative grid items-center gap-10 pb-12 pt-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/destinations", label: "Destinations" }, { label: d.name }]} />
            <p className="eyebrow mt-6">{titleCase(d.category)}</p>
            <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{d.name}</h1>
            <p className="mt-4 text-xl text-ink-soft">{d.tagline}</p>
            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted">
                    <f.icon className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    {f.label}
                  </dt>
                  <dd className="mt-1 font-semibold text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={bookHref} className="btn btn-primary px-7 py-4">
                {inTown ? "Book a local cab" : `Book a cab to ${d.name.replace(/ Temple$| Caves$/, "")}`}
              </Link>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline px-6 py-4">
                Open in Google Maps <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem_8rem_2.5rem_2.5rem] shadow-card">
              <PlaceImage imageUrl={d.images[0]?.url} motif={d.artMotif} palette={d.artPalette} alt={d.images[0]?.alt || d.name} className="h-full w-full" sizes="(min-width: 1024px) 36rem, 100vw" eager />
              <PhotoCredit credit={d.images[0]?.credit} license={d.images[0]?.license} sourceUrl={d.images[0]?.sourceUrl} />
            </div>
            {d.images.length > 1 && (
              <ul className="mt-3 grid grid-cols-4 gap-3">
                {d.images.slice(1, 5).map((img) => (
                  <li key={img.url} className="aspect-square overflow-hidden rounded-2xl">
                    <ThemedPhoto src={img.url} alt={img.alt || d.name} className="h-full w-full" sizes="(min-width: 1024px) 9rem, 25vw" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="container-site">
        <section className="max-w-3xl pt-6" aria-labelledby="about-heading">
          <h2 id="about-heading" className="text-2xl font-bold sm:text-3xl">
            About {d.name}
          </h2>
          <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-body">{d.description}</p>
          {d.address && <p className="mt-4 text-sm text-muted">{d.address}</p>}
        </section>

        {d.geometry && d.shirdi && (
          <section className="pt-16" aria-labelledby="route-heading">
            <h2 id="route-heading" className="text-2xl font-bold sm:text-3xl">
              Getting there from Shirdi
            </h2>
            <div className="mt-8">
              <RouteMap
                stops={[
                  { id: "shirdi", name: d.shirdi.name, lat: d.shirdi.lat, lng: d.shirdi.lng, subtitle: "Pickup from your hotel" },
                  { id: d.id, name: d.name, lat: d.latitude, lng: d.longitude, subtitle: `Allow ${duration(d.visitDurationMinutes)} to visit`, note: d.tagline },
                ]}
                returnsToStart={false}
                geometry={d.geometry}
                context={context}
                totals={{ distanceKm: d.distanceFromShirdiKm, durationMinutes: d.travelTimeMinutes }}
              />
            </div>
          </section>
        )}

        {d.packages.length > 0 && (
          <section className="pt-20" aria-labelledby="packages-heading">
            <h2 id="packages-heading" className="text-2xl font-bold sm:text-3xl">
              Tours that include {d.name}
            </h2>
            <ul className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {d.packages.map((p) => (
                <li key={p.slug}>
                  <PackageCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {d.related.length > 0 && (
          <section className="pt-20" aria-labelledby="nearby-heading">
            <h2 id="nearby-heading" className="text-2xl font-bold sm:text-3xl">
              Nearby attractions
            </h2>
            <p className="mt-2 text-body">Closest places to {placeName(d.name)} that combine well in one trip.</p>
            <ul className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {d.related.map((r) => (
                <li key={r.slug}>
                  <DestinationCard d={r} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
