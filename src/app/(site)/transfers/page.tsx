import type { Metadata } from "next";
import Link from "next/link";
import { Clock4, Luggage, Plane, PlaneLanding, TrainFront } from "lucide-react";
import { PageHero, RouteCard } from "@/components/cards";
import { getRoutes, getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Shirdi airport and railway station transfers",
  description:
    "Pickup and drop between Shirdi and Shirdi Airport, Nashik, Pune and Mumbai airports, Sainagar Shirdi, Kopargaon and Manmad stations. Book in advance with your flight or train number.",
  alternates: { canonical: "/transfers" },
};

export default async function TransfersPage() {
  const [routes, settings] = await Promise.all([getRoutes(["AIRPORT", "RAILWAY"]), getSettings()]);
  const airport = routes.filter((r) => r.kind === "AIRPORT");
  const railway = routes.filter((r) => r.kind === "RAILWAY");
  const { airportFreeWaitingMinutes, railwayFreeWaitingMinutes } = settings.bookingPolicy;

  const promises = [
    { icon: PlaneLanding, title: "We follow your arrival", text: "Give us the flight or train number and the driver adjusts to delays." },
    { icon: Clock4, title: "Free waiting time", text: `${airportFreeWaitingMinutes} minutes at airports and ${railwayFreeWaitingMinutes} minutes at stations, counted from your scheduled arrival.` },
    { icon: Luggage, title: "Room for your bags", text: "Tell us how much luggage you carry and we will match the vehicle." },
  ];

  return (
    <>
      <PageHero
        eyebrow="Airport & railway transfers"
        title={
          <>
            A driver <span className="squiggle">waiting</span> when you arrive
          </>
        }
        intro="Schedule your pickup or drop days in advance. Fares are fixed for nearby stations and calculated per kilometre for city airports."
      >
        <div className="mt-8">
          <Link href="/book?service=TRANSFER" className="btn btn-primary px-7 py-4">
            Schedule a transfer
          </Link>
        </div>
      </PageHero>

      <div className="container-site">
        <ul className="grid gap-6 md:grid-cols-3">
          {promises.map((p) => (
            <li key={p.title} className="card-flat p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lagoon text-teal-deep">
                <p.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-sans text-lg font-semibold text-ink">{p.title}</h2>
              <p className="mt-2 text-sm text-body">{p.text}</p>
            </li>
          ))}
        </ul>

        <div className="grid gap-12 pt-16 lg:grid-cols-2">
          <section aria-labelledby="airport-heading">
            <h2 id="airport-heading" className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
              <Plane className="h-7 w-7 text-coral" aria-hidden="true" />
              Airport transfers
            </h2>
            <ul className="mt-6 grid gap-4">
              {airport.map((r) => (
                <li key={r.slug}>
                  <RouteCard r={r} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="railway-heading">
            <h2 id="railway-heading" className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
              <TrainFront className="h-7 w-7 text-coral" aria-hidden="true" />
              Railway station transfers
            </h2>
            <ul className="mt-6 grid gap-4">
              {railway.map((r) => (
                <li key={r.slug}>
                  <RouteCard r={r} />
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-[1.5rem] bg-lilac/70 p-6">
              <h3 className="font-sans text-base font-semibold text-ink">Arriving somewhere else?</h3>
              <p className="mt-1 text-sm text-body">We also meet trains and flights at other stations and airports on request.</p>
              <Link href="/book?service=TRANSFER&route=custom" className="btn btn-ink btn-sm mt-4">
                Request another pickup point
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
