import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { CompanySettings } from "@/lib/settings";
import { phoneHref, whatsappHref } from "@/lib/format";
import { BrandMark } from "./Brand";

const COLUMNS = [
  {
    title: "Tours",
    links: [
      { href: "/destinations", label: "Places near Shirdi" },
      { href: "/sightseeing", label: "Sightseeing tours" },
      { href: "/pilgrimage", label: "Pilgrimage packages" },
      { href: "/packages/shirdi-shani-shingnapur-darshan", label: "Shani Shingnapur darshan" },
    ],
  },
  {
    title: "Cabs",
    links: [
      { href: "/cabs", label: "One-way & round trip" },
      { href: "/rentals", label: "Rental cabs" },
      { href: "/transfers", label: "Airport & railway transfers" },
      { href: "/cabs/shirdi-to-pune", label: "Shirdi to Pune cab" },
      { href: "/cabs/shirdi-to-mumbai", label: "Shirdi to Mumbai cab" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/book", label: "Book a cab" },
      { href: "/track", label: "Track my booking" },
      { href: "/contact", label: "Contact us" },
      { href: "/contact#policies", label: "Booking policies" },
      { href: "/credits", label: "Photo credits" },
    ],
  },
];

export function SiteFooter({ company }: { company: CompanySettings }) {
  const social = [
    { href: company.facebook, label: "Facebook" },
    { href: company.instagram, label: "Instagram" },
    { href: company.youtube, label: "YouTube" },
  ].filter((s) => s.href);

  return (
    <footer className="mt-24 bg-ink text-white/75">
      <div className="container-site grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white">
              <BrandMark className="h-8 w-8" />
            </span>
            <span className="font-display text-xl font-bold text-white">{company.name}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{company.tagline}.</p>
          <ul className="mt-6 space-y-3 text-sm">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <a href={company.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {company.address}
              </a>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <a href={phoneHref(company.phone)} className="hover:text-white">
                {company.phone}
              </a>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              <a href={`mailto:${company.email}`} className="hover:text-white">
                {company.email}
              </a>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
              {company.hours}
            </li>
          </ul>
        </div>

        <div className="grid gap-10 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.14em] text-white">{col.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-3 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {company.name}. Fares shown on this site are estimates and are confirmed by our team before travel.
          </p>
          <div className="flex gap-5">
            <a href={whatsappHref(company.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              WhatsApp
            </a>
            {social.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
