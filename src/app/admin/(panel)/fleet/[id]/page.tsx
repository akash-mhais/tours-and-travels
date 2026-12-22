import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/form";
import { DataTable, Notice, PageHeader, Panel, RowLink, StatusBadge, Td, Th } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { deleteVehicle } from "@/lib/admin/actions/fleet";
import { vehicleCategoryOptions } from "@/lib/admin/lookups";
import { first, idParam, type IdParams, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Edit vehicle" };

export default async function EditVehiclePage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const canBookings = can(session.role, "bookings");
  const id = await idParam(params);
  const created = first((await searchParams).created) === "1";

  const [vehicle, categories, upcoming] = await Promise.all([
    db.vehicle.findUnique({ where: { id } }),
    vehicleCategoryOptions(),
    db.bookingAssignment.findMany({
      where: { vehicleId: id, isActive: true, endAt: { gt: new Date() } },
      orderBy: { startAt: "asc" },
      take: 50,
      include: {
        booking: { select: { id: true, reference: true, status: true, customer: { select: { name: true } } } },
        driver: { select: { name: true } },
      },
    }),
  ]);
  if (!vehicle) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/fleet", label: "All vehicles" }}
        title={vehicle.name}
        description={vehicle.registrationNumber}
      />
      {created ? <Notice tone="success">Vehicle added.</Notice> : null}

      <VehicleForm vehicle={vehicle} categories={categories} readOnly={!canEdit} />

      <Panel
        title="Upcoming assignments"
        description="Active trips this vehicle is reserved for."
        padded={false}
        className="mt-6"
      >
        {upcoming.length === 0 ? (
          <p className="px-5 py-4 text-sm text-body">This vehicle has no upcoming trips.</p>
        ) : (
          <DataTable
            caption="Upcoming assignments for this vehicle"
            minWidth="40rem"
            head={
              <>
                <Th>Booking</Th>
                <Th>Customer</Th>
                <Th>From (IST)</Th>
                <Th>Until (IST)</Th>
                <Th>Driver</Th>
                <Th>Status</Th>
              </>
            }
          >
            {upcoming.map((a) => (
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
                <Td>{a.driver?.name ?? <span className="text-muted">Not assigned</span>}</Td>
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
          title="Delete vehicle"
          description="A vehicle with trip history cannot be deleted. Set its status to Inactive instead."
          className="mt-6"
        >
          <ConfirmButton
            action={deleteVehicle}
            fields={{ id: vehicle.id }}
            confirm={`Delete ${vehicle.name} (${vehicle.registrationNumber}) permanently?`}
            confirmLabel="Yes, delete"
          >
            Delete this vehicle
          </ConfirmButton>
        </Panel>
      ) : null}
    </>
  );
}
