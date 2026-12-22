import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { DriverForm } from "@/components/admin/DriverForm";
import { ConfirmButton } from "@/components/admin/form";
import { Badge, DataTable, Notice, PageHeader, Panel, RowLink, StatusBadge, Td, Th } from "@/components/admin/ui";
import { deleteDriver } from "@/lib/admin/actions/drivers";
import { licenceState } from "@/lib/admin/licence";
import { first, idParam, type IdParams, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Edit driver" };

export default async function EditDriverPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const canBookings = can(session.role, "bookings");
  const id = await idParam(params);
  const created = first((await searchParams).created) === "1";

  const [driver, vehicles, history] = await Promise.all([
    db.driver.findUnique({ where: { id } }),
    db.vehicle.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, registrationNumber: true, status: true } }),
    db.bookingAssignment.findMany({
      where: { driverId: id },
      orderBy: { startAt: "desc" },
      take: 100,
      include: {
        booking: { select: { id: true, reference: true, status: true, customer: { select: { name: true } } } },
        vehicle: { select: { name: true, registrationNumber: true } },
      },
    }),
  ]);
  if (!driver) notFound();

  const licence = licenceState(driver.licenceExpiry, new Date());
  const vehicleOptions = vehicles
    .filter((v) => v.status !== "INACTIVE" || v.id === driver.assignedVehicleId)
    .map((v) => ({ value: v.id, label: `${v.name} · ${v.registrationNumber}` }));

  return (
    <>
      <PageHeader
        back={{ href: "/admin/drivers", label: "All drivers" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {driver.name}
            <Badge tone={licence.tone}>
              {licence.tone === "bad" || licence.tone === "warn" ? <AlertTriangle size={12} aria-hidden /> : null}
              Licence: {licence.label}
            </Badge>
          </span>
        }
        description={driver.phone}
      />
      {created ? <Notice tone="success">Driver added.</Notice> : null}
      {licence.tone === "bad" ? (
        <Notice tone="error">This driver&apos;s licence has expired. Update the expiry date once it is renewed.</Notice>
      ) : null}

      <DriverForm driver={driver} vehicles={vehicleOptions} readOnly={!canEdit} />

      <Panel title="Trip history" description="Every assignment, newest first." padded={false} className="mt-6">
        {history.length === 0 ? (
          <p className="px-5 py-4 text-sm text-body">This driver has not been assigned to any trips yet.</p>
        ) : (
          <DataTable
            caption="Trip assignment history for this driver"
            minWidth="44rem"
            head={
              <>
                <Th>Booking</Th>
                <Th>Customer</Th>
                <Th>From (IST)</Th>
                <Th>Until (IST)</Th>
                <Th>Vehicle</Th>
                <Th>Assignment</Th>
                <Th>Booking status</Th>
              </>
            }
          >
            {history.map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap">
                  {canBookings ? (
                    <RowLink href={`/admin/bookings/${a.booking.id}`}>{a.booking.reference}</RowLink>
                  ) : (
                    a.booking.reference
                  )}
                </Td>
                <Td>{a.booking.customer.name}</Td>
                <Td className="whitespace-nowrap">{formatDateTime(a.startAt)}</Td>
                <Td className="whitespace-nowrap">{formatDateTime(a.endAt)}</Td>
                <Td>
                  {a.vehicle.name}
                  <span className="block text-xs text-muted">{a.vehicle.registrationNumber}</span>
                </Td>
                <Td>
                  <Badge tone={a.isActive ? "good" : "neutral"}>{a.isActive ? "Active" : "Released"}</Badge>
                </Td>
                <Td>
                  <StatusBadge status={a.booking.status} />
                </Td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>

      {canEdit ? (
        <Panel
          title="Delete driver"
          description="A driver with trip history cannot be deleted. Set the status to Inactive instead."
          className="mt-6"
        >
          <ConfirmButton
            action={deleteDriver}
            fields={{ id: driver.id }}
            confirm={`Delete ${driver.name} permanently?`}
            confirmLabel="Yes, delete"
          >
            Delete this driver
          </ConfirmButton>
        </Panel>
      ) : null}
    </>
  );
}
