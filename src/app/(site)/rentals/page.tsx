import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Check, Snowflake, Users } from "lucide-react";
import { PageHero } from "@/components/cards";
import { VehicleArt } from "@/components/VehicleArt";
import { getRentalPlans, getVehicleCategories } from "@/lib/data";
import { rupees } from "@/lib/format";

export const metadata: Metadata = {
  title: "Rental cabs in Shirdi — hourly, half-day, full-day and outstation",
  description:
    "Hire a car with driver in Shirdi by the hour, half day, full day or for several days. Economy, sedan, SUV, Innova Crysta, luxury cars and Tempo Travellers.",
  alternates: { canonical: "/rentals" },
};

export default async function RentalsPage() {
  const [plans, categories] = await Promise.all([getRentalPlans(), getVehicleCategories()]);
  const localPlans = plans.filter((p) => p.kind !== "OUTSTATION");
  const outstation = plans.find((p) => p.kind === "OUTSTATION");

  return (
    <>
      <PageHero
        eyebrow="Rental cabs"
        title={
          <>
            A car and driver, for <span className="squiggle">as long</span> as you need
          </>
        }
        intro="Keep a vehicle with you in Shirdi for a couple of hours, a full day of darshan and shopping, or a multi-day journey of your own design."
      >
        <div className="mt-8">
          <Link href="/book?service=RENTAL" className="btn btn-primary px-7 py-4">
            Book a rental
          </Link>
        </div>
      </PageHero>

      <div className="container-site">
        <section aria-labelledby="plans-heading">
          <h2 id="plans-heading" className="text-2xl font-bold sm:text-3xl">
            Local rental plans
          </h2>
          <p className="mt-2 max-w-2xl text-body">Prices are per vehicle and include fuel and the driver. Toll and parking are extra.</p>
          <div className="mt-8 overflow-x-auto rounded-[1.5rem] border border-line">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wider text-ink-soft">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">Vehicle</th>
                  {localPlans.map((p) => (
                    <th key={p.id} scope="col" className="px-5 py-4 font-semibold">
                      {p.hours} hrs / {p.includedKm} km
                    </th>
                  ))}
                  <th scope="col" className="px-5 py-4 font-semibold">Extra km / hr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="px-5 py-4 font-normal">
                      <span className="flex items-center gap-3">
                        <VehicleArt artKey={c.artKey} className="h-8 w-16 shrink-0" />
                        <span className="font-semibold text-ink">{c.name}</span>
                      </span>
                    </th>
                    {localPlans.map((p) => (
                      <td key={p.id} className="px-5 py-4 font-semibold text-ink">
                        {rupees(p.prices.find((x) => x.vehicleCategoryId === c.id)?.price ?? null)}
                      </td>
                    ))}
                    <td className="px-5 py-4 text-body">
                      {rupees(c.extraKmRate)} / {rupees(c.extraHourRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {localPlans.map((p) => (
              <li key={p.id} className="card-flat flex flex-col p-5">
                <h3 className="font-sans text-base font-semibold text-ink">{p.name}</h3>
                <p className="mt-2 flex-1 text-sm text-body">{p.description}</p>
                <Link href={`/book?service=RENTAL&plan=${p.slug}`} className="btn btn-ghost btn-sm mt-4 self-start text-coral">
                  Book this plan →
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {outstation && (
          <section className="mt-16 grid items-center gap-8 rounded-[2rem] bg-cream p-8 sm:p-10 lg:grid-cols-[1.4fr_1fr]" aria-labelledby="outstation-heading">
            <div>
              <p className="eyebrow">Multi-day and outstation</p>
              <h2 id="outstation-heading" className="mt-2 text-2xl font-bold sm:text-3xl">
                Take the car out of town
              </h2>
              <p className="mt-3 text-body">{outstation.description}</p>
              <ul className="mt-5 space-y-2 text-sm text-ink-soft">
                {["Daily minimum distance per vehicle, billed per kilometre beyond it", "Driver allowance per day covers the driver’s food and stay", "Toll, parking and state permits at actuals"].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <Link href={`/book?service=RENTAL&plan=${outstation.slug}`} className="btn btn-primary py-4">
                Plan a multi-day rental
              </Link>
              <Link href="/cabs#rates" className="btn btn-outline py-4">
                Per-kilometre rates
              </Link>
            </div>
          </section>
        )}

        <section className="pt-20" aria-labelledby="fleet-heading">
          <h2 id="fleet-heading" className="text-2xl font-bold sm:text-3xl">
            Choose your vehicle
          </h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id} className="card flex flex-col p-6">
                <VehicleArt artKey={c.artKey} className="mx-auto h-28 w-auto" />
                <h3 className="mt-4 font-sans text-xl font-semibold text-ink">{c.name}</h3>
                <p className="text-sm text-muted">{c.exampleModels}</p>
                <p className="mt-3 text-sm text-body">{c.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  <li className="chip">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" /> {c.seats} passengers
                  </li>
                  <li className="chip">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" /> {c.luggage} bags
                  </li>
                  <li className="chip">
                    <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> {c.isAC ? "AC" : "Non-AC"}
                  </li>
                </ul>
                {c.features.length > 0 && (
                  <p className="mt-3 text-xs text-muted">{c.features.filter((f) => f !== "AC").join(" · ")}</p>
                )}
                <div className="mt-auto flex items-center justify-between pt-6">
                  <span className={`text-sm font-medium ${c.fleetCount > 0 ? "text-teal-deep" : "text-muted"}`}>
                    {c.fleetCount > 0 ? `${c.fleetCount} in our fleet` : "On request"}
                  </span>
                  <Link href={`/book?service=RENTAL&vehicle=${c.slug}`} className="btn btn-outline btn-sm">
                    Book
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
