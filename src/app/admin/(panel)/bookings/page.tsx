import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Inbox, Search } from "lucide-react";
import { DataTable, EmptyState, PageHeader, Pagination, Panel, RowLink, StatusBadge, Td, Th } from "@/components/admin/ui";
import { BOOKING_STATUSES, SERVICE_SHORT, SERVICE_TYPES, STATUS_SHORT } from "@/lib/admin/constants";
import { istDayRange } from "@/lib/admin/dates";
import { BOOKING_TITLE_INCLUDE, bookingTitle, dateParam, first, pageParam, type SearchParams } from "@/lib/admin/params";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, rupees } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Bookings" };

const PAGE_SIZE = 25;
const CONTROL = "field py-2! text-sm!";

export default async function BookingsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin("bookings");
  const query = await searchParams;

  const q = first(query.q).slice(0, 80);
  const statusRaw = first(query.status);
  const serviceRaw = first(query.service);
  const from = dateParam(query.from);
  const to = dateParam(query.to);
  const page = pageParam(query.page);

  const status = BOOKING_STATUSES.find((s) => s === statusRaw);
  const service = SERVICE_TYPES.find((s) => s === serviceRaw);

  const where: Prisma.BookingWhereInput = {};
  if (status) where.status = status;
  if (service) where.serviceType = service;
  if (from || to) {
    where.startAt = {
      ...(from ? { gte: istDayRange(from).start } : {}),
      ...(to ? { lt: istDayRange(to).end } : {}),
    };
  }
  if (q) {
    const digits = q.replace(/[^\d]/g, "");
    where.OR = [
      { reference: { contains: q, mode: "insensitive" } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
      ...(digits.length >= 3 ? [{ customer: { phone: { contains: digits } } }] : []),
    ];
  }

  const [total, bookings] = await Promise.all([
    db.booking.count({ where }),
    db.booking.findMany({
      where,
      orderBy: [{ startAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { name: true, phone: true } },
        vehicleCategory: { select: { name: true } },
        ...BOOKING_TITLE_INCLUDE,
      },
    }),
  ]);

  const filtered = Boolean(q || status || service || from || to);

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Every request from the website. Confirm, assign a vehicle and driver, and track payments."
      />

      <Panel padded={false}>
        <Form action="/admin/bookings" className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <label htmlFor="filter-q" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="filter-q"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Reference, customer name or phone"
                className={`${CONTROL} pl-9!`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="filter-status" className="field-label">
              Status
            </label>
            <select id="filter-status" name="status" defaultValue={status ?? ""} className={CONTROL}>
              <option value="">All statuses</option>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_SHORT[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-service" className="field-label">
              Service
            </label>
            <select id="filter-service" name="service" defaultValue={service ?? ""} className={CONTROL}>
              <option value="">All services</option>
              {SERVICE_TYPES.map((s) => (
                <option key={s} value={s}>
                  {SERVICE_SHORT[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-from" className="field-label">
              Pickup from
            </label>
            <input id="filter-from" type="date" name="from" defaultValue={from} className={CONTROL} />
          </div>
          <div>
            <label htmlFor="filter-to" className="field-label">
              Pickup to
            </label>
            <input id="filter-to" type="date" name="to" defaultValue={to} className={CONTROL} />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-6">
            <button type="submit" className="btn btn-sm btn-ink">
              Apply filters
            </button>
            {filtered ? (
              <Link href="/admin/bookings" className="btn btn-sm btn-ghost">
                Clear
              </Link>
            ) : null}
          </div>
        </Form>

        {bookings.length === 0 ? (
          <EmptyState
            icon={<Inbox size={20} />}
            title={filtered ? "No bookings match these filters" : "No bookings yet"}
            action={
              filtered ? (
                <Link href="/admin/bookings" className="btn btn-sm btn-outline">
                  Clear filters
                </Link>
              ) : undefined
            }
          >
            {filtered
              ? "Try a different search, status or date range."
              : "Requests made on the website will appear here as soon as they come in."}
          </EmptyState>
        ) : (
          <DataTable
            caption="Bookings"
            minWidth="60rem"
            head={
              <>
                <Th>Reference</Th>
                <Th>Customer</Th>
                <Th>Trip</Th>
                <Th>Pickup (IST)</Th>
                <Th>Vehicle type</Th>
                <Th className="text-right">Fare</Th>
                <Th>Status</Th>
              </>
            }
          >
            {bookings.map((booking) => (
              <tr key={booking.id} className="hover:bg-lilac/30">
                <Td className="whitespace-nowrap">
                  <RowLink href={`/admin/bookings/${booking.id}`}>{booking.reference}</RowLink>
                </Td>
                <Td>
                  <p className="font-medium">{booking.customer.name}</p>
                  <p className="text-xs text-muted">{booking.customer.phone}</p>
                </Td>
                <Td className="max-w-[18rem]">
                  <p className="truncate">{bookingTitle(booking)}</p>
                  <p className="text-xs text-muted">{SERVICE_SHORT[booking.serviceType]}</p>
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(booking.startAt)}</Td>
                <Td>
                  {booking.vehicleCategory.name}
                  <span className="block text-xs text-muted">{booking.passengers} pax</span>
                </Td>
                <Td className="whitespace-nowrap text-right tabular-nums">
                  {rupees(booking.finalFare ?? booking.estimatedFare)}
                  <span className="block text-xs text-muted">{booking.finalFare !== null ? "final" : "estimate"}</span>
                </Td>
                <Td>
                  <StatusBadge status={booking.status} />
                </Td>
              </tr>
            ))}
          </DataTable>
        )}

        <Pagination
          basePath="/admin/bookings"
          params={{ q, status, service, from, to }}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
        />
      </Panel>
    </>
  );
}
