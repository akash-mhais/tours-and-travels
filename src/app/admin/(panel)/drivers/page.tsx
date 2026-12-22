import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, IdCard, Plus } from "lucide-react";
import { Badge, DataTable, EmptyState, Notice, PageHeader, Panel, RowLink, Td, Th, type Tone } from "@/components/admin/ui";
import { humanize } from "@/lib/admin/constants";
import { licenceState } from "@/lib/admin/licence";
import { first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Drivers" };

const STATUS_TONE: Record<string, Tone> = { AVAILABLE: "good", OFF_DUTY: "warn", INACTIVE: "neutral" };

export default async function DriversPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const deleted = first((await searchParams).deleted) === "1";
  const now = new Date();

  const drivers = await db.driver.findMany({
    orderBy: [{ status: "asc" }, { name: "asc" }],
    include: {
      assignedVehicle: { select: { name: true, registrationNumber: true } },
      _count: { select: { assignments: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Drivers"
        description="Your drivers, their licences and the trips they have been assigned."
        actions={
          canEdit ? (
            <Link href="/admin/drivers/new" className="btn btn-sm btn-primary">
              <Plus size={15} aria-hidden />
              Add driver
            </Link>
          ) : null
        }
      />
      {deleted ? <Notice tone="success">Driver deleted.</Notice> : null}
      {!canEdit ? <Notice>You have read-only access to the catalogue.</Notice> : null}

      <Panel padded={false}>
        {drivers.length === 0 ? (
          <EmptyState
            icon={<IdCard size={20} />}
            title="No drivers yet"
            action={
              canEdit ? (
                <Link href="/admin/drivers/new" className="btn btn-sm btn-primary">
                  Add the first driver
                </Link>
              ) : undefined
            }
          >
            Add your drivers so they can be assigned to bookings.
          </EmptyState>
        ) : (
          <DataTable
            caption="Drivers"
            minWidth="52rem"
            head={
              <>
                <Th>Driver</Th>
                <Th>Licence</Th>
                <Th>Usual vehicle</Th>
                <Th>Languages</Th>
                <Th className="text-right">Trips</Th>
                <Th>Status</Th>
              </>
            }
          >
            {drivers.map((d) => {
              const licence = licenceState(d.licenceExpiry, now);
              return (
                <tr key={d.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/drivers/${d.id}`}>{d.name}</RowLink>
                    <span className="block whitespace-nowrap text-xs text-muted">{d.phone}</span>
                  </Td>
                  <Td>
                    <span className="block text-xs text-body">{d.licenceNumber}</span>
                    <Badge tone={licence.tone}>
                      {licence.tone === "bad" || licence.tone === "warn" ? <AlertTriangle size={12} aria-hidden /> : null}
                      {licence.label}
                    </Badge>
                  </Td>
                  <Td>
                    {d.assignedVehicle ? (
                      <>
                        {d.assignedVehicle.name}
                        <span className="block text-xs text-muted">{d.assignedVehicle.registrationNumber}</span>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </Td>
                  <Td className="text-xs text-body">{d.languages || "—"}</Td>
                  <Td className="text-right tabular-nums">{d._count.assignments}</Td>
                  <Td>
                    <Badge tone={STATUS_TONE[d.status]}>{humanize(d.status)}</Badge>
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
