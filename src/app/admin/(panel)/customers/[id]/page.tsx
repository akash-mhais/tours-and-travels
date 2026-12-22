import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { ActionForm, SubmitButton, TextAreaField } from "@/components/admin/form";
import { DataTable, Detail, DetailList, PageHeader, Panel, RowLink, StatusBadge, Td, Th } from "@/components/admin/ui";
import { saveCustomerNotes } from "@/lib/admin/actions/customers";
import { SERVICE_SHORT } from "@/lib/admin/constants";
import { BOOKING_TITLE_INCLUDE, bookingTitle, idParam, type IdParams } from "@/lib/admin/params";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, phoneHref, rupees, whatsappHref } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerDetailPage({ params }: { params: IdParams }) {
  await requireAdmin("bookings");
  const id = await idParam(params);

  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      bookings: {
        orderBy: { startAt: "desc" },
        take: 200,
        include: { payments: { where: { status: "PAID" }, select: { amount: true } }, ...BOOKING_TITLE_INCLUDE },
      },
    },
  });
  if (!customer) notFound();

  const completed = customer.bookings.filter((b) => b.status === "COMPLETED");
  const cancelled = customer.bookings.filter((b) => b.status === "CANCELLED").length;
  const paid = customer.bookings.reduce((sum, b) => sum + b.payments.reduce((s, p) => s + p.amount, 0), 0);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/customers", label: "All customers" }}
        title={customer.name}
        description={`Customer since ${formatDate(customer.createdAt)}`}
        actions={
          <>
            <a href={phoneHref(customer.phone)} className="btn btn-sm btn-ghost border border-line">
              <Phone size={14} aria-hidden />
              Call
            </a>
            <a
              href={whatsappHref(customer.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-ghost border border-line"
            >
              <MessageCircle size={14} aria-hidden />
              WhatsApp
            </a>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Panel title="Contact">
            <DetailList columns={1}>
              <Detail label="Phone">{customer.phone}</Detail>
              <Detail label="Email">{customer.email || "—"}</Detail>
              <Detail label="City">{customer.city || "—"}</Detail>
            </DetailList>
          </Panel>

          <Panel title="Summary">
            <DetailList columns={2}>
              <Detail label="Bookings">{customer.bookings.length}</Detail>
              <Detail label="Completed">{completed.length}</Detail>
              <Detail label="Cancelled">{cancelled}</Detail>
              <Detail label="Total paid">{rupees(paid)}</Detail>
            </DetailList>
          </Panel>

          <Panel title="Notes" description="Private. Preferences, special requests, anything worth remembering.">
            <ActionForm action={saveCustomerNotes} hidden={{ id: customer.id }} className="space-y-3" aria-label="Customer notes">
              <TextAreaField label="Notes" name="notes" rows={6} maxLength={4000} defaultValue={customer.notes ?? ""} />
              <SubmitButton>Save notes</SubmitButton>
            </ActionForm>
          </Panel>
        </div>

        <Panel title="Booking history" description="Newest trips first." padded={false} className="self-start xl:col-span-2">
          {customer.bookings.length === 0 ? (
            <p className="px-5 py-4 text-sm text-body">No bookings on record.</p>
          ) : (
            <DataTable
              caption={`Bookings made by ${customer.name}`}
              minWidth="42rem"
              head={
                <>
                  <Th>Reference</Th>
                  <Th>Trip</Th>
                  <Th>Pickup (IST)</Th>
                  <Th className="text-right">Fare</Th>
                  <Th>Status</Th>
                </>
              }
            >
              {customer.bookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-lilac/30">
                  <Td className="whitespace-nowrap">
                    <RowLink href={`/admin/bookings/${booking.id}`}>{booking.reference}</RowLink>
                  </Td>
                  <Td className="max-w-[16rem]">
                    <p className="truncate">{bookingTitle(booking)}</p>
                    <p className="text-xs text-muted">{SERVICE_SHORT[booking.serviceType]}</p>
                  </Td>
                  <Td className="whitespace-nowrap">{formatDateTime(booking.startAt)}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    {rupees(booking.finalFare ?? booking.estimatedFare)}
                  </Td>
                  <Td>
                    <StatusBadge status={booking.status} />
                  </Td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
      </div>
    </>
  );
}
