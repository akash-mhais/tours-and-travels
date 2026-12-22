import type { Metadata } from "next";
import Link from "next/link";
import { CarFront, Plus } from "lucide-react";
import { Badge, DataTable, EmptyState, Notice, PageHeader, Panel, RowLink, Td, Th, type Tone } from "@/components/admin/ui";
import { humanize } from "@/lib/admin/constants";
import { first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Fleet" };

const STATUS_TONE: Record<string, Tone> = { AVAILABLE: "good", MAINTENANCE: "warn", INACTIVE: "neutral" };

export default async function FleetPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const deleted = first((await searchParams).deleted) === "1";
  const now = new Date();

  const vehicles = await db.vehicle.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
    include: {
      category: { select: { name: true } },
      drivers: { select: { name: true } },
      assignments: {
        where: { isActive: true, endAt: { gt: now } },
        orderBy: { startAt: "asc" },
        take: 1,
        select: { startAt: true, booking: { select: { reference: true } } },
      },
      _count: { select: { assignments: { where: { isActive: true, endAt: { gt: now } } } } },
    },
  });

  return (
    <>
      <PageHeader
        title="Fleet"
        description="Your own vehicles. Each one belongs to a category that sets its rates."
        actions={
          canEdit ? (
            <Link href="/admin/fleet/new" className="btn btn-sm btn-primary">
              <Plus size={15} aria-hidden />
              Add vehicle
            </Link>
          ) : null
        }
      />
      {deleted ? <Notice tone="success">Vehicle deleted.</Notice> : null}
      {!canEdit ? <Notice>You have read-only access to the catalogue.</Notice> : null}

      <Panel padded={false}>
        {vehicles.length === 0 ? (
          <EmptyState
            icon={<CarFront size={20} />}
            title="No vehicles yet"
            action={
              canEdit ? (
                <Link href="/admin/fleet/new" className="btn btn-sm btn-primary">
                  Add the first vehicle
                </Link>
              ) : undefined
            }
          >
            Add each cab you own so it can be assigned to bookings.
          </EmptyState>
        ) : (
          <DataTable
            caption="Vehicles"
            minWidth="56rem"
            head={
              <>
                <Th>Vehicle</Th>
                <Th>Category</Th>
                <Th className="text-right">Seats</Th>
                <Th>Details</Th>
                <Th>Usual driver</Th>
                <Th>Upcoming trips</Th>
                <Th>Status</Th>
              </>
            }
          >
            {vehicles.map((v) => {
              const next = v.assignments[0];
              return (
                <tr key={v.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/fleet/${v.id}`}>{v.name}</RowLink>
                    <span className="block whitespace-nowrap text-xs text-muted">{v.registrationNumber}</span>
                  </Td>
                  <Td>{v.category.name}</Td>
                  <Td className="text-right tabular-nums">{v.seats}</Td>
                  <Td className="whitespace-nowrap text-xs text-body">
                    {v.isAC ? "AC" : "Non-AC"} · {v.fuelType} · {v.luggage} bag{v.luggage === 1 ? "" : "s"}
                  </Td>
                  <Td>{v.drivers.length ? v.drivers.map((d) => d.name).join(", ") : <span className="text-muted">—</span>}</Td>
                  <Td className="text-xs text-body">
                    {next ? (
                      <>
                        <span className="font-medium text-ink">{v._count.assignments}</span> · next {next.booking.reference}
                        <span className="block whitespace-nowrap">{formatDateTime(next.startAt)}</span>
                      </>
                    ) : (
                      <span className="text-muted">None</span>
                    )}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONE[v.status]}>{humanize(v.status)}</Badge>
                  </Td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Panel>
    </>
  );
}
