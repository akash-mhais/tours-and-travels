import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard, type BookingInitial } from "@/components/BookingWizard";
import { getBookingCatalog, getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Book a cab or tour from Shirdi",
  description: "Request a cab, tour package, rental or airport transfer from Shirdi. See the estimated fare before you send your request.",
  alternates: { canonical: "/book" },
};

const KEYS = ["service", "route", "package", "plan", "vehicle", "trip", "date", "custom", "km"] as const;

export default function BookPage({ searchParams }: PageProps<"/book">) {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute -right-40 -top-56 h-[30rem] w-[40rem] rounded-[45%_55%_60%_40%/55%_45%_55%_45%] bg-peach" />
      <div className="container-site relative pb-8 pt-10">
        <p className="eyebrow">Booking request</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Plan your trip</h1>
        <p className="mt-3 max-w-2xl text-body">
          Four short steps. You see the estimated fare before sending, and nothing is charged until we confirm by phone.
        </p>
        <div className="mt-10">
          <Suspense fallback={<div className="card h-[32rem] animate-pulse bg-white/70" aria-busy="true" aria-label="Loading booking form" />}>
            <Wizard searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Wizard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, catalog, settings] = await Promise.all([searchParams, getBookingCatalog(), getSettings()]);
  const initial: BookingInitial = {};
  for (const key of KEYS) {
    const value = params[key];
    if (typeof value === "string") initial[key] = value.slice(0, 200);
  }
  return (
    <BookingWizard
      // Remount when the link parameters change so the form starts from them.
      key={JSON.stringify(initial)}
      catalog={catalog}
      initial={initial}
      company={{ name: settings.company.name, phone: settings.company.phone, whatsapp: settings.company.whatsapp }}
      policyNotes={settings.bookingPolicy.notes}
    />
  );
}
