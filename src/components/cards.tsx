import Link from "next/link";
import { ArrowRight, Clock, MapPin, Navigation, Route as RouteIcon } from "lucide-react";
import type { DestinationDTO, PackageSummaryDTO, RouteDTO } from "@/lib/data";
import { duration, km, rupees, titleCase, tripLength } from "@/lib/format";
import { PlaceImage } from "./SceneArt";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "center",
  as: Tag = "h2",
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "center" | "left";
  as?: "h1" | "h2";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="eyebrow">{eyebrow}</p>
      <Tag className={`mt-2 font-bold ${Tag === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-[2.6rem]"}`}>{title}</Tag>
      {intro && <p className="mt-4 text-body">{intro}</p>}
    </div>
  );
}

export function DestinationCard({ d }: { d: Pick<DestinationDTO, "slug" | "name" | "category" | "tagline" | "distanceFromShirdiKm" | "travelTimeMinutes" | "artMotif" | "artPalette" | "imageUrl"> }) {
  return (
    <Link
      href={`/destinations/${d.slug}`}
      className="group card flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1.5"
    >
      <div className="relative aspect-[4/3.6] overflow-hidden">
        <PlaceImage
          imageUrl={d.imageUrl}
          motif={d.artMotif}
          palette={d.artPalette}
          alt={d.name}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <span className="chip absolute left-4 top-4 bg-white/90 backdrop-blur">{titleCase(d.category)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-sans text-lg font-semibold text-ink">{d.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-body">{d.tagline}</p>
        <div className="mt-auto flex items-center gap-4 pt-4 text-sm font-medium text-ink-soft">
          <span className="flex items-center gap-1.5">
            <Navigation className="h-4 w-4 text-coral" aria-hidden="true" />
            {d.distanceFromShirdiKm < 2 ? "In Shirdi" : km(d.distanceFromShirdiKm)}
          </span>
          {d.travelTimeMinutes > 10 && (
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-coral" aria-hidden="true" />
              {duration(d.travelTimeMinutes)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function PackageCard({ p }: { p: PackageSummaryDTO }) {
  const fixed = p.stops.filter((s) => !s.isOptional);
  return (
    <article className="group card flex flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1.5">
      <Link href={`/packages/${p.slug}`} className="relative block aspect-[16/10] overflow-hidden" tabIndex={-1} aria-hidden="true">
        <PlaceImage
          imageUrl={p.imageUrl}
          motif={p.artMotif}
          palette={p.artPalette}
          alt=""
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <span className="chip absolute left-4 top-4 bg-white/90 backdrop-blur">
          {p.type === "PILGRIMAGE" ? "Pilgrimage" : "Sightseeing"}
        </span>
        <span className="chip absolute right-4 top-4 bg-ink text-white">{tripLength(p.durationDays, p.durationHours)}</span>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-sans text-lg font-semibold leading-snug text-ink">
          <Link href={`/packages/${p.slug}`} className="hover:text-coral">
            {p.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-body">{p.summary}</p>
        <ol className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-ink-soft" aria-label="Stops">
          <li className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-coral" aria-hidden="true" /> Shirdi
          </li>
          {fixed.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="text-muted">
                →
              </span>
              {s.name.replace(/ Temple$| Caves$/, "")}
            </li>
          ))}
        </ol>
        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <div>
            <p className="text-xs text-muted">From, per vehicle</p>
            <p className="font-sans text-xl font-bold text-ink">{rupees(p.fromPrice)}</p>
          </div>
          <Link href={`/packages/${p.slug}`} className="btn btn-ghost btn-sm text-coral">
            View route <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function RouteCard({ r, base = "/cabs" }: { r: RouteDTO; base?: string }) {
  return (
    <Link
      href={`${base}/${r.slug}`}
      className="card-flat group flex items-center gap-4 p-4 transition-[box-shadow,border-color] duration-300 hover:border-transparent hover:shadow-card sm:p-5"
    >
      <div className="hidden h-16 w-20 shrink-0 overflow-hidden rounded-2xl sm:block">
        <PlaceImage imageUrl={null} motif={r.artMotif} palette={r.artPalette} alt="" className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-sans text-base font-semibold text-ink">
          {r.originName.replace(" Sai Baba Temple", "")} <span className="text-coral">→</span>{" "}
          {r.destinationName.replace(" Sai Baba Temple", "")}
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-body">
          <span className="flex items-center gap-1.5">
            <RouteIcon className="h-4 w-4 text-teal" aria-hidden="true" />
            {km(r.distanceKm)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-teal" aria-hidden="true" />
            {duration(r.durationMinutes)}
          </span>
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted">One-way from</p>
        <p className="font-sans text-lg font-bold text-ink">{rupees(r.fromFare)}</p>
      </div>
      <ArrowRight className="hidden h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-coral sm:block" aria-hidden="true" />
    </Link>
  );
}

/** Decorative dotted grid from the reference template. */
export function PlusGrid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const x = 12 + (i % 5) * 24;
        const y = 12 + Math.floor(i / 5) * 24;
        return <path key={i} d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />;
      })}
    </svg>
  );
}

export function PageHero({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute -right-32 -top-48 h-[30rem] w-[36rem] rounded-[45%_55%_60%_40%/55%_45%_55%_45%] bg-peach"
      />
      <PlusGrid className="absolute right-[38%] top-10 hidden h-24 w-24 text-sand/60 lg:block" />
      <div className="container-site relative pb-12 pt-10 sm:pt-16">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold sm:text-5xl lg:text-[3.4rem]">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-lg text-body">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-coral">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Small attribution line laid over the foot of a photo. Renders nothing when there is no credit. */
export function PhotoCredit({ credit, license, sourceUrl }: { credit?: string | null; license?: string | null; sourceUrl?: string | null }) {
  if (!credit && !license) return null;
  const text = ["Photo", credit ? `: ${credit}` : "", license ? ` · ${license}` : ""].join("");
  const cls = "absolute bottom-3 right-4 z-10 max-w-[80%] truncate rounded-full bg-ink/55 px-3 py-1 text-[0.68rem] font-medium text-white/90 backdrop-blur-sm";
  return sourceUrl ? (
    <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className={`${cls} hover:bg-ink/80 hover:text-white`}>
      {text}
    </a>
  ) : (
    <span className={cls}>{text}</span>
  );
}
