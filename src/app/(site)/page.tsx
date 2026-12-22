import Link from "next/link";
import {
  ArrowRight,
  BadgeIndianRupee,
  CalendarCheck,
  Car,
  Clock3,
  Landmark,
  MapPinned,
  Mountain,
  Phone,
  Plane,
  Route as RouteIcon,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { BookingSearch } from "@/components/BookingSearch";
import { DestinationCard, PackageCard, PlusGrid, RouteCard, SectionHeading } from "@/components/cards";
import { SceneArt } from "@/components/SceneArt";
import { VehicleArt } from "@/components/VehicleArt";
import {
  getDestinations,
  getPackages,
  getRentalPlans,
  getReviews,
  getRoutes,
  getSettings,
  getVehicleCategories,
} from "@/lib/data";
import { phoneHref, rupees, tripLength } from "@/lib/format";

const SERVICES = [
  {
    href: "/sightseeing",
    icon: Mountain,
    title: "Local sightseeing",
    text: "Day tours to Ellora, Bhandardara, Nashik and the places Sai Baba lived in Shirdi.",
    tint: "bg-lagoon text-teal-deep",
  },
  {
    href: "/pilgrimage",
    icon: Landmark,
    title: "Pilgrimage packages",
    text: "Shani Shingnapur, Trimbakeshwar, Grishneshwar and multi-day Jyotirlinga yatras.",
    tint: "bg-peach text-coral",
  },
  {
    href: "/rentals",
    icon: Clock3,
    title: "Rental cabs",
    text: "A car and driver by the hour, half day, full day or for several days.",
    tint: "bg-lilac text-ink",
  },
  {
    href: "/cabs",
    icon: RouteIcon,
    title: "One-way & round trip",
    text: "Intercity cabs to Pune, Mumbai, Nashik and Chhatrapati Sambhajinagar.",
    tint: "bg-peach text-amber-deep",
  },
  {
    href: "/transfers",
    icon: Plane,
    title: "Airport & railway",
    text: "Timed pickups and drops for Shirdi, Nashik, Pune and Mumbai airports and nearby stations.",
    tint: "bg-lagoon text-teal-deep",
  },
];

const STEPS = [
  {
    icon: MapPinned,
    color: "bg-amber",
    title: "Choose your trip",
    text: "Pick a package, a route or a rental plan, and the date you want to travel.",
  },
  {
    icon: Car,
    color: "bg-coral",
    title: "Pick a vehicle",
    text: "See the estimated fare for every vehicle type before you send the request.",
  },
  {
    icon: CalendarCheck,
    color: "bg-teal",
    title: "We confirm by phone",
    text: "Our team checks availability, confirms the final fare and assigns your driver.",
  },
];

export default async function HomePage() {
  const [settings, destinations, packages, routes, categories, plans, reviews] = await Promise.all([
    getSettings(),
    getDestinations(),
    getPackages(),
    getRoutes(),
    getVehicleCategories(),
    getRentalPlans(),
    getReviews(3),
  ]);
  const { company } = settings;
  const featuredDestinations = destinations.filter((d) => d.isFeatured).slice(0, 8);
  const featuredPackages = packages.filter((p) => p.isFeatured).slice(0, 6);
  const popularRoutes = routes.filter((r) => r.isPopular && r.kind === "INTERCITY" && r.originSlug === "shirdi").slice(0, 6);
  const heroPackage = featuredPackages[0];
  const fleetCount = categories.reduce((sum, c) => sum + c.fleetCount, 0);

  const stats = [
    { value: destinations.length, label: "places to visit" },
    { value: packages.length, label: "ready-made tours" },
    { value: routes.length, label: "fixed-fare routes" },
    { value: fleetCount, label: "vehicles in our fleet" },
  ];

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative -mt-[4.5rem] overflow-hidden pt-[4.5rem]">
        <div
          aria-hidden="true"
          className="absolute -right-40 -top-40 h-[46rem] w-[46rem] rounded-[42%_58%_38%_62%/46%_40%_60%_54%] bg-peach max-lg:-right-64 max-lg:-top-72"
        />
        <div aria-hidden="true" className="absolute -left-40 top-24 h-80 w-80 rounded-full bg-lilac blur-3xl" />
        <div className="container-site relative grid items-center gap-10 pb-10 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-16">
          <div className="animate-rise">
            <p className="eyebrow">Shirdi’s own cabs and tours</p>
            <h1 className="mt-4 text-[2.6rem] font-bold leading-[1.08] sm:text-6xl xl:text-[4.6rem]">
              Darshan, <span className="squiggle">sightseeing</span> and every road out of Shirdi
            </h1>
            <p className="mt-6 max-w-xl text-lg text-body">
              {company.name} runs its own cars and drivers from Shirdi. Book a darshan tour, a day trip to Ellora or
              Bhandardara, or a cab to Pune, Mumbai and the airport — see the route and the fare before you ask.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link href="/book" className="btn btn-primary px-7 py-4 text-base">
                Plan my trip
              </Link>
              <a href={phoneHref(company.phone)} className="group flex items-center gap-3 font-medium text-ink">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-coral text-white shadow-[0_14px_26px_-10px_rgb(223_105_81/0.7)] transition-transform group-hover:scale-105">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs text-muted">Call to book</span>
                  {company.phone}
                </span>
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
            <PlusGrid className="absolute -left-6 top-4 h-24 w-24 text-sand/70" />
            <div className="relative aspect-[1/0.92] overflow-hidden rounded-[46%_54%_42%_58%/52%_44%_56%_48%] shadow-card">
              <SceneArt motif="samadhi" palette="saffron" className="h-full w-full" title="Illustration of the Sai Baba temple at Shirdi" />
            </div>
            {heroPackage && (
              <Link
                href={`/packages/${heroPackage.slug}`}
                className="card absolute -bottom-4 left-0 w-60 animate-float p-4 sm:-left-6 sm:w-64"
              >
                <div className="h-24 overflow-hidden rounded-2xl">
                  <SceneArt motif={heroPackage.artMotif} palette={heroPackage.artPalette} className="h-full w-full" />
                </div>
                <p className="mt-3 text-sm font-semibold leading-snug text-ink">{heroPackage.title}</p>
                <p className="mt-1 flex items-center justify-between text-xs text-body">
                  <span>{tripLength(heroPackage.durationDays, heroPackage.durationHours)}</span>
                  <span className="font-semibold text-ink">from {rupees(heroPackage.fromPrice)}</span>
                </p>
              </Link>
            )}
            <div className="card absolute right-0 top-6 flex items-center gap-3 px-4 py-3 [animation-delay:1.5s] sm:-right-2 animate-float">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-lagoon text-teal-deep">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm leading-tight">
                <span className="block font-semibold text-ink">Own fleet &amp; drivers</span>
                <span className="text-xs text-body">{fleetCount} vehicles, no middlemen</span>
              </span>
            </div>
          </div>
        </div>

        <div className="container-site relative pb-6">
          <BookingSearch
            routes={routes.map((r) => ({ slug: r.slug, originName: r.originName, destinationName: r.destinationName, kind: r.kind }))}
            packages={packages.map((p) => ({ slug: p.slug, title: p.title, type: p.type }))}
            plans={plans.map((p) => ({ slug: p.slug, name: p.name }))}
          />
          <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="text-center sm:text-left">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="font-display text-4xl font-bold text-ink">{s.value}</span>
                  <span className="mt-1 block text-sm text-body">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────────────── */}
      <section className="container-site relative pt-24">
        <PlusGrid className="absolute right-6 top-16 hidden h-28 w-28 text-line md:block" />
        <SectionHeading eyebrow="What we do" title="Five ways to travel with us" />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {SERVICES.map((s) => (
            <li key={s.href} className="group relative">
              <span
                aria-hidden="true"
                className="absolute -bottom-3 -left-3 h-24 w-24 rounded-[1.75rem_0_0.75rem_0] bg-coral opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <Link
                href={s.href}
                className="relative flex h-full flex-col items-center rounded-[2rem] bg-white px-6 py-9 text-center transition-shadow duration-300 group-hover:shadow-card"
              >
                <span className={`grid h-16 w-16 place-items-center rounded-[1.25rem_0.5rem_1.25rem_0.5rem] ${s.tint}`}>
                  <s.icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-6 font-sans text-lg font-semibold text-ink">{s.title}</h3>
                <p className="mt-3 text-sm text-body">{s.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Destinations ─────────────────────────────────────────────────── */}
      <section className="container-site pt-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading align="left" eyebrow="Around Shirdi" title="Top destinations" intro="Temples, caves, forts and lakes within a day’s drive of the Samadhi Mandir." />
          <Link href="/destinations" className="btn btn-outline btn-sm">
            All places <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {featuredDestinations.map((d) => (
            <li key={d.slug}>
              <DestinationCard d={d} />
            </li>
          ))}
        </ul>
      </section>

      {/* ── Packages ─────────────────────────────────────────────────────── */}
      <section className="relative mt-24 bg-cream py-24">
        <div className="container-site">
          <SectionHeading
            eyebrow="Ready-made tours"
            title="Popular packages from Shirdi"
            intro="Each package has a fixed plan, a private vehicle and a price per vehicle. Open one to watch the route stop by stop."
          />
          <ul className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {featuredPackages.map((p) => (
              <li key={p.slug}>
                <PackageCard p={p} />
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/pilgrimage" className="btn btn-ink">
              Pilgrimage packages
            </Link>
            <Link href="/sightseeing" className="btn btn-outline">
              Sightseeing tours
            </Link>
          </div>
        </div>
      </section>

      {/* ── Routes + steps ───────────────────────────────────────────────── */}
      <section className="container-site grid gap-14 pt-24 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading align="left" eyebrow="Outstation cabs" title="Popular routes from Shirdi" intro="One-way drops and round trips with clear per-kilometre pricing." />
          <ul className="mt-8 grid gap-4">
            {popularRoutes.map((r) => (
              <li key={r.slug}>
                <RouteCard r={r} />
              </li>
            ))}
          </ul>
          <Link href="/cabs" className="btn btn-ghost mt-4 text-coral">
            See all routes and fares <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div>
          <SectionHeading align="left" eyebrow="Easy and fast" title="Book your trip in 3 easy steps" />
          <ol className="mt-10 space-y-9">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white ${s.color}`}>
                  <s.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold text-ink">
                    <span className="sr-only">Step {i + 1}: </span>
                    {s.title}
                  </h3>
                  <p className="mt-1 text-body">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="card-flat mt-10 flex items-start gap-4 bg-lilac/60 p-5">
            <BadgeIndianRupee className="mt-0.5 h-6 w-6 shrink-0 text-coral" aria-hidden="true" />
            <p className="text-sm text-ink-soft">
              <strong className="font-semibold text-ink">No payment to request a booking.</strong> You pay an advance
              only after we call to confirm the vehicle and the final fare.
            </p>
          </div>
        </div>
      </section>

      {/* ── Fleet ────────────────────────────────────────────────────────── */}
      <section className="container-site pt-24">
        <SectionHeading eyebrow="Our fleet" title="A vehicle for every group" intro="All vehicles are air-conditioned and driven by our own drivers." />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className="card-flat flex flex-col p-6 transition-shadow duration-300 hover:shadow-card">
              <VehicleArt artKey={c.artKey} className="mx-auto h-24 w-auto" />
              <h3 className="mt-4 font-sans text-lg font-semibold text-ink">{c.name}</h3>
              <p className="text-sm text-muted">{c.exampleModels}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                <span className="flex items-center gap-1.5 font-medium text-ink-soft">
                  <Users className="h-4 w-4 text-coral" aria-hidden="true" /> {c.seats} seats
                </span>
                <span className="text-body">
                  <strong className="font-semibold text-ink">₹{c.perKmRate}</strong>/km outstation
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-8 text-center">
          <Link href="/rentals" className="btn btn-outline">
            Rental plans and rates
          </Link>
        </div>
      </section>

      {/* ── Reviews (only real, published reviews are shown) ─────────────── */}
      {reviews.length > 0 && (
        <section className="container-site pt-24">
          <SectionHeading eyebrow="Travellers say" title="What people say about us" />
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="card p-7">
                <p className="flex gap-0.5 text-amber" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "text-line"}`} aria-hidden="true" />
                  ))}
                </p>
                <blockquote className="mt-4 text-body">“{r.text}”</blockquote>
                <p className="mt-5 font-semibold text-ink">{r.customerName}</p>
                <p className="text-sm text-muted">{[r.customerCity, r.packageTitle].filter(Boolean).join(" · ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Call to action ───────────────────────────────────────────────── */}
      <section className="container-site pt-24">
        <div className="relative overflow-hidden rounded-[8rem_1.5rem_1.5rem_1.5rem] bg-lilac px-6 py-16 text-center sm:px-12">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-[1.5px] border-ink/10" />
          <div aria-hidden="true" className="absolute -right-6 -top-6 h-40 w-40 rounded-full border-[1.5px] border-ink/10" />
          <PlusGrid className="absolute bottom-6 left-8 hidden h-20 w-20 text-ink/15 sm:block" />
          <h2 className="mx-auto max-w-2xl text-2xl font-bold sm:text-4xl">
            Reaching Shirdi soon? Tell us your plan and we’ll have a car waiting.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-soft">
            Airport and station pickups are booked in advance and timed to your flight or train, with free waiting if it runs late.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/book" className="btn btn-primary px-7 py-4">
              Request a booking
            </Link>
            <Link href="/transfers" className="btn btn-outline px-7 py-4">
              Airport &amp; station transfers
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
