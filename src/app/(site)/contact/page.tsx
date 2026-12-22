import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone, Wallet } from "lucide-react";
import { PageHero } from "@/components/cards";
import { getSettings } from "@/lib/data";
import { phoneHref, whatsappHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Call, WhatsApp or visit our Shirdi office to book cabs, tours and airport transfers.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { company, bookingPolicy, payment } = await getSettings();
  const channels = [
    { icon: Phone, label: "Call us", value: company.phone, href: phoneHref(company.phone) },
    { icon: MessageCircle, label: "WhatsApp", value: company.whatsapp, href: whatsappHref(company.whatsapp, "Hello, I would like to book a cab from Shirdi.") },
    { icon: Mail, label: "Email", value: company.email, href: `mailto:${company.email}` },
  ];

  return (
    <>
      <PageHero eyebrow="Contact" title={`Talk to ${company.shortName || company.name}`} intro="Our Shirdi office handles every booking directly — you speak to the people who run the cars." />
      <div className="container-site">
        <ul className="grid gap-6 md:grid-cols-3">
          {channels.map((c) => (
            <li key={c.label}>
              <a href={c.href} className="card-flat flex h-full items-center gap-4 p-6 transition-shadow duration-300 hover:shadow-card" {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-peach text-coral">
                  <c.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium uppercase tracking-wider text-muted">{c.label}</span>
                  <span className="block break-words font-semibold text-ink">{c.value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="grid gap-10 pt-14 lg:grid-cols-2">
          <section aria-labelledby="office-heading" className="card p-8">
            <h2 id="office-heading" className="text-2xl font-bold">
              Our office
            </h2>
            <ul className="mt-5 space-y-4 text-body">
              <li className="flex gap-3">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-coral" aria-hidden="true" />
                {company.address}
              </li>
              <li className="flex gap-3">
                <Clock className="mt-1 h-5 w-5 shrink-0 text-coral" aria-hidden="true" />
                {company.hours}
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={company.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                Get directions
              </a>
              <Link href="/book" className="btn btn-primary">
                Book online
              </Link>
            </div>
          </section>

          <section aria-labelledby="payment-heading" className="card-flat p-8">
            <h2 id="payment-heading" className="flex items-center gap-3 text-2xl font-bold">
              <Wallet className="h-6 w-6 text-coral" aria-hidden="true" />
              Payment
            </h2>
            <p className="mt-4 text-body">{payment.note}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {payment.acceptedMethods.map((m) => (
                <li key={m} className="chip">
                  {m}
                </li>
              ))}
            </ul>
            {payment.upiId && (
              <p className="mt-4 text-sm text-ink-soft">
                UPI: <strong className="font-semibold text-ink">{payment.upiId}</strong>
                {payment.payeeName && ` (${payment.payeeName})`}
              </p>
            )}
            {bookingPolicy.advancePercent > 0 && (
              <p className="mt-3 text-sm text-ink-soft">Advance to confirm: {bookingPolicy.advancePercent}% of the final fare.</p>
            )}
          </section>
        </div>

        <section id="policies" className="scroll-mt-28 pt-16" aria-labelledby="policies-heading">
          <h2 id="policies-heading" className="text-2xl font-bold sm:text-3xl">
            Booking policies
          </h2>
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <ul className="space-y-3 text-body">
              {bookingPolicy.notes.map((n) => (
                <li key={n} className="flex gap-3">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
            <div className="space-y-4 text-body">
              <p>
                <strong className="font-semibold text-ink">Cancellation.</strong> {bookingPolicy.cancellation}
              </p>
              <p>
                <strong className="font-semibold text-ink">Waiting time.</strong> Airport pickups include{" "}
                {bookingPolicy.airportFreeWaitingMinutes} minutes of free waiting and railway pickups{" "}
                {bookingPolicy.railwayFreeWaitingMinutes} minutes, counted from the scheduled arrival.
              </p>
              <p>
                <strong className="font-semibold text-ink">Confirmation.</strong> A booking sent from this website is a
                request. It is confirmed only when our team calls you with the vehicle and the final fare.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
