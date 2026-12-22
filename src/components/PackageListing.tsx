import Link from "next/link";
import { PackageCard, PageHero } from "@/components/cards";
import type { PackageSummaryDTO } from "@/lib/data";

export function PackageListing({
  eyebrow,
  title,
  intro,
  packages,
  other,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  packages: PackageSummaryDTO[];
  other: { href: string; label: string };
}) {
  const dayTrips = packages.filter((p) => p.durationDays === 1);
  const multiDay = packages.filter((p) => p.durationDays > 1);
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} intro={intro} />
      <div className="container-site">
        {dayTrips.length > 0 && (
          <section aria-labelledby="day-trips">
            <h2 id="day-trips" className="text-2xl font-bold sm:text-3xl">
              Same-day trips
            </h2>
            <ul className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {dayTrips.map((p) => (
                <li key={p.slug}>
                  <PackageCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {multiDay.length > 0 && (
          <section aria-labelledby="multi-day" className="pt-16">
            <h2 id="multi-day" className="text-2xl font-bold sm:text-3xl">
              Multi-day journeys
            </h2>
            <ul className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {multiDay.map((p) => (
                <li key={p.slug}>
                  <PackageCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {packages.length === 0 && <p className="text-body">New packages are being added. Please call us for a custom plan.</p>}

        <div className="mt-16 flex flex-col items-start justify-between gap-5 rounded-[1.75rem] bg-lilac/70 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Want a different plan?</h2>
            <p className="mt-1 text-body">Combine any places you like — we will price the route for you.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/destinations#plan" className="btn btn-ink">
              Build my own itinerary
            </Link>
            <Link href={other.href} className="btn btn-outline">
              {other.label}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
