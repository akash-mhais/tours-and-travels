"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { BrandMark } from "./Brand";

const NAV = [
  { href: "/destinations", label: "Destinations" },
  { href: "/sightseeing", label: "Sightseeing" },
  { href: "/pilgrimage", label: "Pilgrimage" },
  { href: "/cabs", label: "Outstation cabs" },
  { href: "/rentals", label: "Rentals" },
  { href: "/transfers", label: "Airport & station" },
];

export function SiteHeader({ name, phone, phoneHref }: { name: string; phone: string; phoneHref: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ${
        scrolled || open ? "bg-white/95 shadow-soft backdrop-blur" : "bg-transparent"
      }`}
    >
      <div className="container-site flex h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <BrandMark className="h-9 w-9" />
          <span className="whitespace-nowrap font-display text-lg font-bold leading-tight text-ink">{name}</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.9rem] font-medium transition-colors ${
                isActive(item.href) ? "text-coral" : "text-ink hover:text-coral"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href={phoneHref} className="hidden items-center gap-2 whitespace-nowrap px-2 text-sm font-semibold text-ink md:flex" aria-label={`Call ${phone}`}>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-peach text-coral">
              <Phone className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="xl:max-2xl:hidden">{phone}</span>
          </a>
          <Link href="/book" className="btn btn-outline btn-sm hidden sm:inline-flex">
            Book now
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl text-ink xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="fixed inset-x-0 bottom-0 top-[4.5rem] overflow-y-auto bg-white xl:hidden">
          <nav aria-label="Mobile" className="container-site flex flex-col py-4">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`border-b border-line py-4 font-display text-xl ${
                  isActive(item.href) ? "text-coral" : "text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/track" onClick={() => setOpen(false)} className="border-b border-line py-4 text-ink">
              Track my booking
            </Link>
            <Link href="/contact" onClick={() => setOpen(false)} className="border-b border-line py-4 text-ink">
              Contact
            </Link>
            <div className="mt-6 grid gap-3">
              <Link href="/book" onClick={() => setOpen(false)} className="btn btn-primary">
                Book a cab
              </Link>
              <a href={phoneHref} className="btn btn-outline">
                <Phone className="h-4 w-4" aria-hidden="true" /> Call {phone}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
