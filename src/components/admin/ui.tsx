import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { BookingStatus } from "@prisma/client";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { STATUS_SHORT } from "@/lib/admin/constants";

// Server-safe presentational primitives for the admin dashboard.

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6">
      {back ? (
        <Link
          href={back.href}
          className="mb-2 inline-flex items-center gap-1 rounded text-sm font-medium text-body hover:text-ink"
        >
          <ChevronLeft size={16} aria-hidden />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight md:text-[1.75rem]">{title}</h1>
          {description ? <p className="mt-1 max-w-3xl text-sm leading-relaxed text-body">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className = "",
  padded = true,
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
  id?: string;
}) {
  return (
    <section id={id} className={`rounded-2xl border border-line bg-paper ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-sans text-[0.95rem] font-semibold text-ink">{title}</h2>
            {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

// ── Tables ───────────────────────────────────────────────────────────────────

/** Scrolls horizontally on small screens instead of squeezing the columns. */
export function DataTable({
  caption,
  head,
  children,
  minWidth = "44rem",
}: {
  caption: string;
  head: ReactNode;
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line bg-lilac/50 text-xs font-semibold uppercase tracking-wide text-body">
            {head}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Th({ children, className = "", ...rest }: ComponentProps<"th">) {
  return (
    <th scope="col" className={`whitespace-nowrap px-4 py-2.5 font-semibold ${className}`} {...rest}>
      {children}
    </th>
  );
}

export function Td({ children, className = "", ...rest }: ComponentProps<"td">) {
  return (
    <td className={`px-4 py-3 align-top text-ink ${className}`} {...rest}>
      {children}
    </td>
  );
}

export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="rounded font-semibold text-ink underline-offset-2 hover:text-coral-deep hover:underline">
      {children}
    </Link>
  );
}

// ── Badges ───────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-peach text-[#8a5a00] ring-amber/40",
  CONFIRMED: "bg-lagoon text-teal-deep ring-teal/30",
  DRIVER_ASSIGNED: "bg-[#e6e9ff] text-[#343a9a] ring-[#343a9a]/20",
  IN_PROGRESS: "bg-sky-100 text-sky-800 ring-sky-600/20",
  COMPLETED: "bg-emerald-100 text-emerald-800 ring-emerald-600/20",
  CANCELLED: "bg-[#fde8e3] text-coral-deep ring-coral/30",
};

const STATUS_DOT: Record<BookingStatus, string> = {
  PENDING: "bg-amber",
  CONFIRMED: "bg-teal",
  DRIVER_ASSIGNED: "bg-[#4b52c4]",
  IN_PROGRESS: "bg-sky-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-coral",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden />
      {STATUS_SHORT[status]}
    </span>
  );
}

export type Tone = "neutral" | "good" | "warn" | "bad" | "info";

const TONES: Record<Tone, string> = {
  neutral: "bg-lilac text-ink-soft ring-ink/10",
  good: "bg-lagoon text-teal-deep ring-teal/30",
  warn: "bg-peach text-[#8a5a00] ring-amber/40",
  bad: "bg-[#fde8e3] text-coral-deep ring-coral/30",
  info: "bg-sky-100 text-sky-800 ring-sky-600/20",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function ActiveBadge({ active, on = "Active", off = "Inactive" }: { active: boolean; on?: string; off?: string }) {
  return <Badge tone={active ? "good" : "neutral"}>{active ? on : off}</Badge>;
}

// ── Feedback ─────────────────────────────────────────────────────────────────

const NOTICE: Record<"info" | "success" | "warn" | "error", string> = {
  info: "border-line bg-lilac/60 text-ink-soft",
  success: "border-teal/30 bg-lagoon text-teal-deep",
  warn: "border-amber/40 bg-peach text-[#8a5a00]",
  error: "border-coral/30 bg-[#fdeeea] text-coral-deep",
};

export function Notice({
  tone = "info",
  children,
  className = "mb-5",
}: {
  tone?: "info" | "success" | "warn" | "error";
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertTriangle;
  return (
    <div
      role={tone === "error" || tone === "warn" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed ${NOTICE[tone]} ${className}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-lilac text-ink-soft" aria-hidden>
          {icon}
        </div>
      ) : null}
      <p className="font-sans text-base font-semibold text-ink">{title}</p>
      {children ? <p className="mt-1 max-w-md text-sm leading-relaxed text-body">{children}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

// ── Stats and details ────────────────────────────────────────────────────────

export function StatCard({
  label,
  value,
  hint,
  icon,
  href,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  href?: string;
  tone?: "neutral" | "amber" | "teal" | "coral";
}) {
  const accent =
    tone === "amber"
      ? "bg-peach text-amber-deep"
      : tone === "teal"
        ? "bg-lagoon text-teal-deep"
        : tone === "coral"
          ? "bg-[#fde8e3] text-coral-deep"
          : "bg-lilac text-ink-soft";
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-body">{label}</p>
        {icon ? (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accent}`} aria-hidden>
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-1 font-sans text-2xl font-bold tabular-nums text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-snug text-muted">{hint}</p> : null}
    </>
  );
  const frame = "block rounded-2xl border border-line bg-paper p-4";
  return href ? (
    <Link href={href} className={`${frame} transition-shadow hover:shadow-soft`}>
      {body}
    </Link>
  ) : (
    <div className={frame}>{body}</div>
  );
}

/** Definition list used on detail pages. */
export function DetailList({ children, columns = 2 }: { children: ReactNode; columns?: 1 | 2 | 3 }) {
  const grid = columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : "";
  return <dl className={`grid gap-x-6 gap-y-4 ${grid}`}>{children}</dl>;
}

export function Detail({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-full" : ""}>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

// ── Pagination ───────────────────────────────────────────────────────────────

export function Pagination({
  basePath,
  params,
  page,
  pageSize,
  total,
}: {
  basePath: string;
  /** Current filters, carried over to the page links. */
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const link = "btn btn-sm btn-ghost border border-line";
  const disabled = "btn btn-sm border border-line text-muted opacity-50 cursor-not-allowed";

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      <p className="text-sm text-body">
        {total === 0 ? "No results" : `Showing ${from}–${to} of ${total}`}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={link} rel="prev">
            <ChevronLeft size={15} aria-hidden />
            Previous
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            <ChevronLeft size={15} aria-hidden />
            Previous
          </span>
        )}
        <span className="text-sm tabular-nums text-body">
          Page {page} of {pageCount}
        </span>
        {page < pageCount ? (
          <Link href={href(page + 1)} className={link} rel="next">
            Next
            <ChevronRight size={15} aria-hidden />
          </Link>
        ) : (
          <span className={disabled} aria-disabled="true">
            Next
            <ChevronRight size={15} aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

/** Label + value progress bar (vehicle utilisation). */
export function Meter({ label, sub, percent }: { label: string; sub?: string; percent: number }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const color = value >= 80 ? "bg-coral" : value >= 45 ? "bg-amber" : "bg-teal";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium text-ink">
          {label}
          {sub ? <span className="ml-2 font-normal text-muted">{sub}</span> : null}
        </span>
        <span className="shrink-0 tabular-nums text-body">{value}%</span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-lilac"
        role="progressbar"
        aria-label={`${label} utilisation`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-lilac ${className}`} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-2 h-8 w-56" />
      <Skeleton className="mb-6 h-4 w-80 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="mt-6 h-72" />
    </div>
  );
}

/** Collapsible block (native <details>) used for inline edit forms. */
export function Disclosure({
  summary,
  meta,
  children,
  open = false,
  tone = "default",
}: {
  summary: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  open?: boolean;
  tone?: "default" | "add";
}) {
  return (
    <details
      open={open}
      className={`group rounded-xl border ${tone === "add" ? "border-dashed border-ink/25 bg-lilac/30" : "border-line bg-paper"}`}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl px-4 py-3 text-sm font-semibold text-ink hover:bg-lilac/40 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <ChevronRight size={16} className="shrink-0 transition-transform group-open:rotate-90" aria-hidden />
          <span className="min-w-0">{summary}</span>
        </span>
        {meta ? <span className="flex flex-wrap items-center gap-2 text-xs font-normal text-body">{meta}</span> : null}
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}
