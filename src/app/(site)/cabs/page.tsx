import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, RouteCard } from "@/components/cards";
import { VehicleArt } from "@/components/VehicleArt";
import { getRoutes, getVehicleCategories } from "@/lib/data";
import { rupees } from "@/lib/format";

export const metadata: Metadata = {
  title: "Shirdi outstation cabs — one-way and round-trip fares",
  description:
    "One-way and round-trip cabs from Shirdi to Pune, Mumbai, Nashik, Chhatrapati Sambhajinagar and Trimbakeshwar. Per-kilometre rates, tolls and driver allowance shown up front.",
  alternates: { canonical: "/cabs" },
};

export default async function CabsPage() {
  const [routes, categories] = await Promise.all([getRoutes(["INTERCITY"]), getVehicleCategories()]);
  const fromShirdi = routes.filter((r) => r.originSlug === "shirdi");
  const toShirdi = routes.filter((r) => r.originSlug !== "shirdi");

  return (
    <>
      <PageHero
        eyebrow="Outstation cabs"
        title={
          <>
            One-way and <span className="squiggle">round-trip</span> cabs from Shirdi
          </>
        }
        intro="Pay for a one-way drop, keep the car for a same-day return, or take it for several days. Every fare is built from the rates below — no surprises at the end of the trip."
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/book?service=INTERCITY" className="btn btn-primary px-7 py-4">
            Get a fare for my trip
          </Link>
          <Link href="#rates" className="btn btn-outline px-6 py-4">
            See per-km rates
          </Link>
        </div>
      </PageHero>

      <div className="container-site">
        <div className="grid gap-12 lg:grid-cols-2">
          <section aria-labelledby="from-shirdi">
            <h2 id="from-shirdi" className="text-2xl font-bold sm:text-3xl">
              From Shirdi
            </h2>
            <ul className="mt-6 grid gap-4">
              {fromShirdi.map((r) => (
                <li key={r.slug}>
                  <RouteCard r={r} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="to-shirdi">
            <h2 id="to-shirdi" className="text-2xl font-bold sm:text-3xl">
              To Shirdi
            </h2>
            <ul className="mt-6 grid gap-4">
              {toShirdi.map((r) => (
                <li key={r.slug}>
                  <RouteCard r={r} />
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-[1.5rem] bg-lilac/70 p-6">
              <h3 className="font-sans text-base font-semibold text-ink">Going somewhere else?</h3>
              <p className="mt-1 text-sm text-body">
                We drive anywhere in Maharashtra and to neighbouring states. Tell us the destination and we will send the
                fare.
              </p>
              <Link href="/book?service=INTERCITY&route=custom" className="btn btn-ink btn-sm mt-4">
                Request a custom route
              </Link>
            </div>
          </section>
        </div>

        <section id="rates" className="scroll-mt-28 pt-20" aria-labelledby="rates-heading">
          <h2 id="rates-heading" className="text-2xl font-bold sm:text-3xl">
            Per-kilometre rates
          </h2>
          <p className="mt-2 max-w-2xl text-body">
            Round trips and multi-day hire are billed on the distance driven, with a minimum per day. One-way drops use
            the one-way rate, which covers the empty return.
          </p>
          <div className="mt-8 overflow-x-auto rounded-[1.5rem] border border-line">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wider text-ink-soft">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">Vehicle</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Seats</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Round trip / km</th>
                  <th scope="col" className="px-5 py-4 font-semibold">One-way / km</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Minimum / day</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Driver allowance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="px-5 py-4 font-normal">
                      <span className="flex items-center gap-3">
                        <VehicleArt artKey={c.artKey} className="h-8 w-16 shrink-0" />
                        <span>
                          <span className="block font-semibold text-ink">{c.name}</span>
                          <span className="text-xs text-muted">{c.exampleModels}</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-5 py-4 text-ink">{c.seats}</td>
                    <td className="px-5 py-4 font-semibold text-ink">{rupees(c.perKmRate)}</td>
                    <td className="px-5 py-4 font-semibold text-ink">{rupees(c.oneWayPerKmRate)}</td>
                    <td className="px-5 py-4 text-ink">{c.minKmPerDay} km</td>
                    <td className="px-5 py-4 text-ink">{rupees(c.driverAllowancePerDay)} / day</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-6 grid gap-x-10 gap-y-2 text-sm text-body sm:grid-cols-2">
            <li>• Toll and parking are added at the estimated amount and settled on actual receipts.</li>
            <li>• Waiting beyond the plan is charged per hour at the vehicle’s rate.</li>
            <li>• Multi-day trips are billed for at least the daily minimum distance.</li>
            <li>• Seasonal adjustments, if any, are shown as a separate line in your fare.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
