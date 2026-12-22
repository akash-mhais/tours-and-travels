import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CalendarDays, CircleCheck, Clock, Inbox, IndianRupee, Wallet } from "lucide-react";
import { EmptyState, Meter, Notice, PageHeader, Panel, RowLink, StatCard, StatusBadge } from "@/components/admin/ui";
import { SERVICE_SHORT } from "@/lib/admin/constants";
import { DAY_MS, istDayRange, istMonthRange } from "@/lib/admin/dates";
import { BOOKING_TITLE_INCLUDE, bookingTitle, first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, istDateKey, rupees } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const denied = first((await searchParams).denied) === "1";
  const canBookings = can(session.role, "bookings");

  const now = new Date();
  const today = istDayRange(istDateKey(now));
  const weekEnd = new Date(now.getTime() + 7 * DAY_MS);
  const month = istMonthRange(now);

  const [
    total,
    tripsToday,
    receivedToday,
    upcoming,
    pending,
    confirmed,
    paidThisMonth,
    completedThisMonth,
    vehicles,
    needsAction,
    departures,
  ] = await Promise.all([
    db.booking.count(),
    db.booking.count({ where: { startAt: { gte: today.start, lt: today.end }, status: { not: "CANCELLED" } } }),
    db.booking.count({ where: { createdAt: { gte: today.start, lt: today.end } } }),
    db.booking.count({ where: { startAt: { gte: now, lt: weekEnd }, status: { not: "CANCELLED" } } }),
    db.booking.count({ where: { status: "PENDING" } }),
    db.booking.count({ where: { status: { in: ["CONFIRMED", "DRIVER_ASSIGNED"] } } }),
    db.payment.aggregate({
      _sum: { amount: true },
      _count: true,
      where: {
        status: "PAID",
        OR: [
          { paidAt: { gte: month.start, lt: month.end } },
          { paidAt: null, createdAt: { gte: month.start, lt: month.end } },
        ],
      },
    }),
    db.booking.findMany({
      where: { status: "COMPLETED", endAt: { gte: month.start, lt: month.end } },
      select: { finalFare: true, estimatedFare: true },
    }),
    db.vehicle.findMany({
      where: { status: { not: "INACTIVE" } },
      orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        registrationNumber: true,
        status: true,
        assignments: {
          where: { isActive: true, startAt: { lt: weekEnd }, endAt: { gt: now } },
          select: { startAt: true, endAt: true },
        },
      },
    }),
    db.booking.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 8,
      include: { customer: { select: { name: true, phone: true } }, ...BOOKING_TITLE_INCLUDE },
    }),
    db.booking.findMany({
      where: { startAt: { gte: now }, status: { notIn: ["CANCELLED", "COMPLETED"] } },
      orderBy: { startAt: "asc" },
      take: 8,
      include: {
        customer: { select: { name: true } },
        assignments: {
          where: { isActive: true },
          select: { vehicle: { select: { name: true } }, driver: { select: { name: true } } },
        },
        ...BOOKING_TITLE_INCLUDE,
      },
    }),
  ]);

  const completedValue = completedThisMonth.reduce((sum, b) => sum + (b.finalFare ?? b.estimatedFare ?? 0), 0);
  const windowMs = weekEnd.getTime() - now.getTime();
  const utilisation = vehicles.map((vehicle) => {
    const busy = vehicle.assignments.reduce((sum, a) => {
      const start = Math.max(a.startAt.getTime(), now.getTime());
      const end = Math.min(a.endAt.getTime(), weekEnd.getTime());
      return sum + Math.max(0, end - start);
    }, 0);
    return { ...vehicle, percent: (busy / windowMs) * 100, trips: vehicle.assignments.length };
  });

  return (
    <>
      <PageHeader title={`Namaste, ${session.name.split(" ")[0]}`} description={`Here is where things stand on ${formatDateTime(now)} IST.`} />

      {denied ? (
        <Notice tone="warn">You don&apos;t have permission for that. Ask an owner if you need access.</Notice>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Pending requests"
          value={pending}
          hint="Waiting for confirmation"
          icon={<Inbox size={16} />}
          tone={pending > 0 ? "amber" : "neutral"}
          href={canBookings ? "/admin/bookings?status=PENDING" : undefined}
        />
        <StatCard
          label="Today's trips"
          value={tripsToday}
          hint={`${receivedToday} new request${receivedToday === 1 ? "" : "s"} received today`}
          icon={<CalendarDays size={16} />}
          href={canBookings ? `/admin/bookings?from=${istDateKey(now)}&to=${istDateKey(now)}` : undefined}
        />
        <StatCard
          label="Upcoming trips"
          value={upcoming}
          hint="Next 7 days, not cancelled"
          icon={<Clock size={16} />}
          href={canBookings ? `/admin/bookings?from=${istDateKey(now)}&to=${istDateKey(weekEnd)}` : undefined}
        />
        <StatCard
          label="Confirmed"
          value={confirmed}
          hint="Confirmed or driver assigned"
          icon={<CircleCheck size={16} />}
          tone="teal"
          href={canBookings ? "/admin/bookings?status=CONFIRMED" : undefined}
        />
        <StatCard
          label="Total bookings"
          value={total}
          hint="All time, every status"
          icon={<CalendarCheck size={16} />}
          href={canBookings ? "/admin/bookings" : undefined}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title={`Revenue — ${month.label}`} description="Two different measures; they are not added together.">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lagoon text-teal-deep" aria-hidden>
                <Wallet size={17} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-body">Payments received</p>
                <p className="font-sans text-2xl font-bold tabular-nums text-ink">{rupees(paidThisMonth._sum.amount ?? 0)}</p>
                <p className="text-xs text-muted">
                  {paidThisMonth._count} payment{paidThisMonth._count === 1 ? "" : "s"} marked Paid this month
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-line pt-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-peach text-amber-deep" aria-hidden>
                <IndianRupee size={17} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-body">Value of completed trips</p>
                <p className="font-sans text-2xl font-bold tabular-nums text-ink">{rupees(completedValue)}</p>
                <p className="text-xs text-muted">
                  {completedThisMonth.length} trip{completedThisMonth.length === 1 ? "" : "s"} completed this month — final
                  fare, or the estimate where no final fare was set
                </p>
              </div>
            </div>
          </div>
        </Panel>

        <Panel
          title="Vehicle utilisation"
          description="Share of the next 7 days covered by active assignments."
          className="xl:col-span-2"
        >
          {utilisation.length === 0 ? (
            <EmptyState title="No vehicles yet">Add vehicles under Fleet to see how busy each one is.</EmptyState>
          ) : (
            <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
              {utilisation.map((vehicle) => (
                <Meter
                  key={vehicle.id}
                  label={vehicle.name}
                  sub={`${vehicle.registrationNumber}${vehicle.status === "MAINTENANCE" ? " · maintenance" : ""} · ${vehicle.trips} trip${vehicle.trips === 1 ? "" : "s"}`}
                  percent={vehicle.percent}
                />
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel
          title="Needs action"
          description="Pending requests, oldest first."
          padded={false}
          actions={
            canBookings ? (
              <Link href="/admin/bookings?status=PENDING" className="btn btn-sm btn-ghost border border-line">
                View all
              </Link>
            ) : null
          }
        >
          {needsAction.length === 0 ? (
            <EmptyState icon={<CircleCheck size={20} />} title="All caught up">
              There are no booking requests waiting for confirmation.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {needsAction.map((booking) => (
                <li key={booking.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm">
                      {canBookings ? (
                        <RowLink href={`/admin/bookings/${booking.id}`}>{booking.reference}</RowLink>
                      ) : (
                        <span className="font-semibold text-ink">{booking.reference}</span>
                      )}
                      <span className="ml-2 text-body">{booking.customer.name}</span>
                    </p>
                    <p className="truncate text-xs text-muted">
                      {SERVICE_SHORT[booking.serviceType]} · {bookingTitle(booking)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-body">
                    <p className="font-medium text-ink">{formatDateTime(booking.startAt)}</p>
                    <p className="text-muted">Requested {formatDateTime(booking.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Next departures" description="Upcoming trips that are not cancelled." padded={false}>
          {departures.length === 0 ? (
            <EmptyState icon={<CalendarDays size={20} />} title="No upcoming trips">
              New bookings from the website will appear here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {departures.map((booking) => {
                const crew = booking.assignments[0];
                return (
                  <li key={booking.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm">
                        {canBookings ? (
                          <RowLink href={`/admin/bookings/${booking.id}`}>{booking.reference}</RowLink>
                        ) : (
                          <span className="font-semibold text-ink">{booking.reference}</span>
                        )}
                        <span className="ml-2 text-body">{booking.customer.name}</span>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {bookingTitle(booking)} ·{" "}
                        {crew ? `${crew.vehicle.name}${crew.driver ? `, ${crew.driver.name}` : ", no driver yet"}` : "No vehicle assigned"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p className="text-xs font-medium text-ink">{formatDateTime(booking.startAt)}</p>
                      <StatusBadge status={booking.status} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
