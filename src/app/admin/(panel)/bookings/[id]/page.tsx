import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { ActionButton, ActionForm, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/admin/form";
import {
  Badge,
  DataTable,
  Detail,
  DetailList,
  Notice,
  PageHeader,
  Panel,
  StatusBadge,
  Td,
  Th,
} from "@/components/admin/ui";
import {
  assignVehicleAndDriver,
  recordPayment,
  releaseAssignment,
  saveBookingDetails,
  updateBookingStatus,
  updatePaymentStatus,
} from "@/lib/admin/actions/bookings";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  STATUS_SHORT,
  TRANSITION_VERB,
  TRANSITIONS,
  humanize,
  options,
} from "@/lib/admin/constants";
import { istInput } from "@/lib/admin/dates";
import { bookingTitle, idParam, type IdParams } from "@/lib/admin/params";
import type { Option, OptionGroup } from "@/lib/admin/types";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { FareEstimate } from "@/lib/fare";
import {
  SERVICE_LABELS,
  STATUS_LABELS,
  TRIP_LABELS,
  formatDateTime,
  phoneHref,
  rupees,
  whatsappHref,
} from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Booking" };

/** The stored breakdown is JSON written by the public site; read it defensively. */
function readBreakdown(value: unknown): Pick<FareEstimate, "lines" | "notes"> | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { lines?: unknown; notes?: unknown };
  const lines = Array.isArray(raw.lines)
    ? raw.lines.flatMap((line) => {
        const l = line as { label?: unknown; amount?: unknown; hint?: unknown };
        return typeof l?.label === "string" && typeof l.amount === "number"
          ? [{ label: l.label, amount: l.amount, hint: typeof l.hint === "string" ? l.hint : undefined }]
          : [];
      })
    : [];
  const notes = Array.isArray(raw.notes) ? raw.notes.filter((n): n is string => typeof n === "string") : [];
  return { lines, notes };
}

export default async function BookingDetailPage({ params }: { params: IdParams }) {
  await requireAdmin("bookings");
  const id = await idParam(params);

  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      customer: true,
      vehicleCategory: { select: { name: true, seats: true } },
      package: {
        select: {
          id: true,
          title: true,
          stops: { where: { isOptional: true }, select: { id: true, destination: { select: { name: true } } } },
        },
      },
      route: {
        select: {
          id: true,
          distanceKm: true,
          origin: { select: { name: true } },
          destination: { select: { name: true } },
        },
      },
      rentalPlan: { select: { name: true, hours: true, includedKm: true } },
      passengerList: { orderBy: [{ isLead: "desc" }, { createdAt: "asc" }] },
      assignments: {
        orderBy: { createdAt: "desc" },
        include: {
          vehicle: { select: { id: true, name: true, registrationNumber: true } },
          driver: { select: { id: true, name: true, phone: true } },
          assignedBy: { select: { name: true } },
        },
      },
      statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { name: true } } } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!booking) notFound();

  const active = booking.assignments.find((a) => a.isActive) ?? null;
  const past = booking.assignments.filter((a) => !a.isActive);
  const isOpen = booking.status !== "COMPLETED" && booking.status !== "CANCELLED";
  const windowStart = active?.startAt ?? booking.startAt;
  const windowEnd = active?.endAt ?? booking.endAt;

  const [vehicles, drivers, clashes] = isOpen
    ? await Promise.all([
        db.vehicle.findMany({
          where: { status: "AVAILABLE" },
          orderBy: [{ seats: "asc" }, { name: "asc" }],
          select: { id: true, name: true, registrationNumber: true, seats: true, category: { select: { name: true } } },
        }),
        db.driver.findMany({
          where: { status: "AVAILABLE" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, assignedVehicle: { select: { name: true } } },
        }),
        db.bookingAssignment.findMany({
          where: { isActive: true, bookingId: { not: id }, startAt: { lt: windowEnd }, endAt: { gt: windowStart } },
          select: { vehicleId: true, driverId: true, booking: { select: { reference: true } } },
        }),
      ])
    : [[], [], []];

  const vehicleBusy = new Map(clashes.map((c) => [c.vehicleId, c.booking.reference]));
  const driverBusy = new Map(clashes.flatMap((c) => (c.driverId ? [[c.driverId, c.booking.reference] as const] : [])));

  const vehicleGroups: OptionGroup[] = [
    { label: "Free for this trip", options: [] },
    { label: "Busy during this trip", options: [] },
    { label: "Too few seats", options: [] },
  ];
  for (const v of vehicles) {
    const label = `${v.name} · ${v.registrationNumber} · ${v.seats} seats (${v.category.name})`;
    const busyWith = vehicleBusy.get(v.id);
    if (v.seats < booking.passengers) vehicleGroups[2].options.push({ value: v.id, label, disabled: true });
    else if (busyWith) vehicleGroups[1].options.push({ value: v.id, label: `${label} — busy with ${busyWith}` });
    else vehicleGroups[0].options.push({ value: v.id, label });
  }
  const driverGroups: OptionGroup[] = [
    { label: "Free for this trip", options: [] },
    { label: "Busy during this trip", options: [] },
  ];
  for (const d of drivers) {
    const label = d.assignedVehicle ? `${d.name} (usually drives ${d.assignedVehicle.name})` : d.name;
    const busyWith = driverBusy.get(d.id);
    if (busyWith) driverGroups[1].options.push({ value: d.id, label: `${label} — busy with ${busyWith}` });
    else driverGroups[0].options.push({ value: d.id, label });
  }
  const freeVehicles = vehicleGroups[0].options.length;
  const freeDrivers = driverGroups[0].options.length;

  const breakdown = readBreakdown(booking.fareBreakdown);
  const fare = booking.finalFare ?? booking.estimatedFare;
  const paid = booking.payments.filter((p) => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0);
  const refunded = booking.payments.filter((p) => p.status === "REFUNDED").reduce((sum, p) => sum + p.amount, 0);
  const balance = fare === null ? null : fare - paid;

  const chosenStops = booking.package
    ? booking.package.stops.filter((s) => booking.optionalStopIds.includes(s.id)).map((s) => s.destination.name)
    : [];
  const nextStatuses = TRANSITIONS[booking.status];
  const forward = nextStatuses.filter((s) => s !== "CANCELLED");
  const canCancel = nextStatuses.includes("CANCELLED");
  const paymentStatusOptions: Option[] = options(PAYMENT_STATUSES);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/bookings", label: "All bookings" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="font-sans">{booking.reference}</span>
            <StatusBadge status={booking.status} />
          </span>
        }
        description={`${SERVICE_LABELS[booking.serviceType]} · ${bookingTitle(booking)} · requested ${formatDateTime(booking.createdAt)}`}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Trip details">
            <DetailList columns={3}>
              <Detail label="Service">{SERVICE_LABELS[booking.serviceType]}</Detail>
              <Detail label="Trip">
                {booking.package ? (
                  <Link href={`/admin/packages/${booking.package.id}`} className="underline underline-offset-2 hover:text-coral-deep">
                    {booking.package.title}
                  </Link>
                ) : booking.route ? (
                  <Link href={`/admin/routes/${booking.route.id}`} className="underline underline-offset-2 hover:text-coral-deep">
                    {bookingTitle(booking)}
                  </Link>
                ) : (
                  bookingTitle(booking)
                )}
              </Detail>
              <Detail label="Trip type">{booking.tripType ? TRIP_LABELS[booking.tripType] : "—"}</Detail>
              <Detail label="Pickup time (IST)">{formatDateTime(booking.startAt)}</Detail>
              <Detail label="Expected end (IST)">{formatDateTime(booking.endAt)}</Detail>
              <Detail label="Days">{booking.days}</Detail>
              <Detail label="Pickup location">{booking.pickupLocation}</Detail>
              <Detail label="Drop location">{booking.dropLocation || "—"}</Detail>
              <Detail label="Vehicle type requested">
                {booking.vehicleCategory.name} (up to {booking.vehicleCategory.seats} seats)
              </Detail>
              <Detail label="Passengers">{booking.passengers}</Detail>
              <Detail label="Luggage">
                {booking.luggageCount} bag{booking.luggageCount === 1 ? "" : "s"}
              </Detail>
              <Detail label="Flight / train">{booking.travelRef || "—"}</Detail>
              {booking.rentalPlan ? (
                <Detail label="Rental plan">
                  {booking.rentalPlan.name} ({booking.rentalPlan.hours} hrs, {booking.rentalPlan.includedKm} km)
                </Detail>
              ) : null}
              {booking.customDestination ? <Detail label="Custom destination">{booking.customDestination}</Detail> : null}
              {booking.approxDistanceKm !== null ? (
                <Detail label="Approx. distance">{Math.round(booking.approxDistanceKm)} km (customer estimate)</Detail>
              ) : booking.route ? (
                <Detail label="Route distance">{Math.round(booking.route.distanceKm)} km one way</Detail>
              ) : null}
              {chosenStops.length ? <Detail label="Optional stops chosen">{chosenStops.join(", ")}</Detail> : null}
              {booking.passengerList.length ? (
                <Detail label="Passenger names" wide>
                  {booking.passengerList
                    .map((p) => `${p.name}${p.age ? ` (${p.age})` : ""}${p.isLead ? " — lead" : ""}`)
                    .join(", ")}
                </Detail>
              ) : null}
              <Detail label="Note from customer" wide>
                {booking.customerNote ? <span className="whitespace-pre-line">{booking.customerNote}</span> : "—"}
              </Detail>
            </DetailList>
          </Panel>

          <Panel
            title="Vehicle and driver"
            description={
              isOpen
                ? `${freeVehicles} suitable vehicle${freeVehicles === 1 ? "" : "s"} and ${freeDrivers} driver${freeDrivers === 1 ? "" : "s"} free for ${formatDateTime(windowStart)} – ${formatDateTime(windowEnd)}.`
                : "This booking is closed; the assignment history is kept below."
            }
          >
            {active ? (
              <div className="mb-5 rounded-xl border border-teal/30 bg-lagoon/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <DetailList columns={3}>
                    <Detail label="Vehicle">
                      <Link href={`/admin/fleet/${active.vehicle.id}`} className="font-semibold underline underline-offset-2">
                        {active.vehicle.name}
                      </Link>
                      <span className="block text-xs text-body">{active.vehicle.registrationNumber}</span>
                    </Detail>
                    <Detail label="Driver">
                      {active.driver ? (
                        <>
                          <Link href={`/admin/drivers/${active.driver.id}`} className="font-semibold underline underline-offset-2">
                            {active.driver.name}
                          </Link>
                          <span className="block text-xs text-body">{active.driver.phone}</span>
                        </>
                      ) : (
                        <Badge tone="warn">No driver yet</Badge>
                      )}
                    </Detail>
                    <Detail label="Reserved (IST)">
                      {formatDateTime(active.startAt)}
                      <span className="block text-xs text-body">to {formatDateTime(active.endAt)}</span>
                    </Detail>
                  </DetailList>
                  {isOpen ? (
                    <ActionButton
                      action={releaseAssignment}
                      fields={{ bookingId: booking.id }}
                      confirm="Release this vehicle and driver?"
                      confirmLabel="Yes, release"
                      tone="danger"
                    >
                      Release
                    </ActionButton>
                  ) : null}
                </div>
              </div>
            ) : isOpen ? (
              <Notice tone="warn">No vehicle is assigned to this booking yet.</Notice>
            ) : null}

            {isOpen ? (
              <ActionForm
                action={assignVehicleAndDriver}
                hidden={{ bookingId: booking.id }}
                className="grid gap-4 md:grid-cols-2"
                aria-label="Assign vehicle and driver"
              >
                <SelectField
                  label="Vehicle"
                  name="vehicleId"
                  required
                  placeholder="Choose a vehicle"
                  groups={vehicleGroups}
                  defaultValue={active?.vehicle.id ?? ""}
                  hint={`Only vehicles marked Available are listed. This booking needs ${booking.passengers} seat${booking.passengers === 1 ? "" : "s"}.`}
                />
                <SelectField
                  label="Driver"
                  name="driverId"
                  placeholder="Decide later"
                  groups={driverGroups}
                  defaultValue={active?.driver?.id ?? ""}
                  hint="Only drivers marked Available are listed."
                />
                <TextField
                  label="Reserve from (IST)"
                  name="startAt"
                  type="datetime-local"
                  required
                  defaultValue={istInput(windowStart)}
                />
                <TextField
                  label="Reserve until (IST)"
                  name="endAt"
                  type="datetime-local"
                  required
                  defaultValue={istInput(windowEnd)}
                  hint="Include the time the vehicle needs to get back."
                />
                <div className="md:col-span-2">
                  <SubmitButton>{active ? "Change assignment" : "Assign"}</SubmitButton>
                </div>
              </ActionForm>
            ) : null}

            {past.length ? (
              <div className="mt-5 border-t border-line pt-4">
                <h3 className="mb-2 font-sans text-xs font-semibold uppercase tracking-wide text-muted">
                  Earlier assignments
                </h3>
                <ul className="space-y-1.5 text-sm text-body">
                  {past.map((a) => (
                    <li key={a.id}>
                      <span className="font-medium text-ink">{a.vehicle.name}</span> ({a.vehicle.registrationNumber})
                      {a.driver ? `, ${a.driver.name}` : ", no driver"} — {formatDateTime(a.startAt)} to{" "}
                      {formatDateTime(a.endAt)}
                      {a.assignedBy ? ` · assigned by ${a.assignedBy.name}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Panel>

          <Panel title="Fare" description="The estimate shown to the customer when they booked.">
            {breakdown && breakdown.lines.length ? (
              <table className="w-full text-sm">
                <caption className="sr-only">Fare breakdown</caption>
                <tbody className="divide-y divide-line">
                  {breakdown.lines.map((line, index) => (
                    <tr key={`${line.label}-${index}`}>
                      <th scope="row" className="py-2 pr-4 text-left font-normal text-ink">
                        {line.label}
                        {line.hint ? <span className="block text-xs text-muted">{line.hint}</span> : null}
                      </th>
                      <td className="py-2 text-right align-top tabular-nums text-ink">
                        {line.amount < 0 ? `− ${rupees(Math.abs(line.amount))}` : rupees(line.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-line">
                    <th scope="row" className="py-2.5 pr-4 text-left font-semibold text-ink">
                      Estimated total
                    </th>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-ink">{rupees(booking.estimatedFare)}</td>
                  </tr>
                  {booking.finalFare !== null ? (
                    <tr>
                      <th scope="row" className="py-1 pr-4 text-left font-semibold text-teal-deep">
                        Final price
                      </th>
                      <td className="py-1 text-right font-semibold tabular-nums text-teal-deep">{rupees(booking.finalFare)}</td>
                    </tr>
                  ) : null}
                </tfoot>
              </table>
            ) : (
              <p className="text-sm text-body">
                {booking.estimatedFare === null
                  ? "This trip was quoted on request — there is no automatic estimate. Set the final price once you have agreed it with the customer."
                  : `Estimated total ${rupees(booking.estimatedFare)}. No line-by-line breakdown was stored.`}
              </p>
            )}
            {breakdown?.notes.length ? (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-relaxed text-body">
                {breakdown.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
          </Panel>

          <Panel
            title="Payments"
            description="Record advances and balance payments as they are received."
            padded={false}
          >
            <div className="grid gap-4 border-b border-line p-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {booking.finalFare !== null ? "Final price" : "Estimated fare"}
                </p>
                <p className="font-sans text-xl font-bold tabular-nums text-ink">{rupees(fare)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Total paid</p>
                <p className="font-sans text-xl font-bold tabular-nums text-teal-deep">{rupees(paid)}</p>
                {refunded > 0 ? <p className="text-xs text-muted">{rupees(refunded)} refunded</p> : null}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {balance !== null && balance < 0 ? "Overpaid" : "Balance due"}
                </p>
                <p className={`font-sans text-xl font-bold tabular-nums ${balance !== null && balance > 0 ? "text-coral-deep" : "text-ink"}`}>
                  {balance === null ? "—" : rupees(Math.abs(balance))}
                </p>
              </div>
            </div>

            {booking.payments.length ? (
              <DataTable
                caption="Payments for this booking"
                minWidth="40rem"
                head={
                  <>
                    <Th>Date (IST)</Th>
                    <Th className="text-right">Amount</Th>
                    <Th>Method</Th>
                    <Th>Reference / note</Th>
                    <Th>Status</Th>
                  </>
                }
              >
                {booking.payments.map((payment) => (
                  <tr key={payment.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(payment.paidAt ?? payment.createdAt)}</Td>
                    <Td className="text-right tabular-nums">{rupees(payment.amount)}</Td>
                    <Td>{humanize(payment.method)}</Td>
                    <Td>
                      {payment.reference || "—"}
                      {payment.note ? <span className="block text-xs text-muted">{payment.note}</span> : null}
                    </Td>
                    <Td>
                      <ActionForm
                        action={updatePaymentStatus}
                        hidden={{ paymentId: payment.id }}
                        messagePosition="bottom"
                        className="flex flex-wrap items-center gap-2"
                        aria-label="Change payment status"
                      >
                        <label className="sr-only" htmlFor={`pay-${payment.id}`}>
                          Payment status
                        </label>
                        <select
                          id={`pay-${payment.id}`}
                          name="status"
                          defaultValue={payment.status}
                          className="field w-auto! py-1.5! text-sm!"
                        >
                          {paymentStatusOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <SubmitButton variant="ghost" className="border border-line">
                          Update
                        </SubmitButton>
                      </ActionForm>
                    </Td>
                  </tr>
                ))}
              </DataTable>
            ) : (
              <p className="px-5 py-4 text-sm text-body">No payments recorded yet.</p>
            )}

            <div className="border-t border-line p-5">
              <h3 className="mb-3 font-sans text-sm font-semibold text-ink">Record a payment</h3>
              <ActionForm
                action={recordPayment}
                hidden={{ bookingId: booking.id }}
                resetOnSuccess
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                aria-label="Record a payment"
              >
                <TextField
                  label="Amount (₹)"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  required
                  defaultValue={balance !== null && balance > 0 ? balance : undefined}
                />
                <SelectField label="Method" name="method" options={options(PAYMENT_METHODS)} defaultValue="CASH" />
                <SelectField label="Status" name="status" options={paymentStatusOptions} defaultValue="PAID" />
                <TextField
                  label="Received at (IST)"
                  name="paidAt"
                  type="datetime-local"
                  hint="Leave blank for now."
                />
                <TextField
                  label="Reference"
                  name="reference"
                  maxLength={120}
                  hint="UPI / bank transaction id"
                  className="sm:col-span-2"
                />
                <TextField label="Note" name="note" maxLength={500} className="sm:col-span-2" />
                <div className="sm:col-span-2 lg:col-span-4">
                  <SubmitButton>Record payment</SubmitButton>
                </div>
              </ActionForm>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Status" description={STATUS_LABELS[booking.status]}>
            {nextStatuses.length === 0 ? (
              <p className="text-sm text-body">
                This booking is {STATUS_SHORT[booking.status].toLowerCase()}. No further status changes are possible.
              </p>
            ) : (
              <ActionForm action={updateBookingStatus} hidden={{ bookingId: booking.id }} className="space-y-3" aria-label="Update status">
                <TextAreaField
                  label="Note"
                  name="note"
                  rows={2}
                  maxLength={500}
                  hint={canCancel ? "Optional — but required when cancelling." : "Optional. Saved in the timeline."}
                />
                <div className="flex flex-wrap gap-2">
                  {forward.map((status) => (
                    <SubmitButton
                      key={status}
                      name="to"
                      value={status}
                      variant={status === "CONFIRMED" && booking.status === "DRIVER_ASSIGNED" ? "outline" : "primary"}
                      pendingLabel="Updating…"
                    >
                      {status === "CONFIRMED" && booking.status === "DRIVER_ASSIGNED"
                        ? "Back to confirmed"
                        : TRANSITION_VERB[status]}
                    </SubmitButton>
                  ))}
                  {canCancel ? (
                    <SubmitButton name="to" value="CANCELLED" variant="coral" pendingLabel="Updating…">
                      {TRANSITION_VERB.CANCELLED}
                    </SubmitButton>
                  ) : null}
                </div>
                {booking.status === "CONFIRMED" && !active?.driver ? (
                  <p className="text-xs leading-snug text-muted">
                    Assign a vehicle and driver before marking the driver as assigned.
                  </p>
                ) : null}
              </ActionForm>
            )}
          </Panel>

          <Panel title="Customer">
            <p className="text-sm font-semibold text-ink">
              <Link href={`/admin/customers/${booking.customer.id}`} className="underline underline-offset-2 hover:text-coral-deep">
                {booking.customer.name}
              </Link>
            </p>
            <p className="mt-0.5 text-sm text-body">{booking.customer.phone}</p>
            {booking.customer.email ? <p className="break-all text-sm text-body">{booking.customer.email}</p> : null}
            {booking.customer.city ? <p className="text-sm text-body">{booking.customer.city}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={phoneHref(booking.customer.phone)} className="btn btn-sm btn-ghost border border-line">
                <Phone size={14} aria-hidden />
                Call
              </a>
              <a
                href={whatsappHref(booking.customer.phone, `Namaste ${booking.customer.name}, regarding your booking ${booking.reference}:`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-ghost border border-line"
              >
                <MessageCircle size={14} aria-hidden />
                WhatsApp
              </a>
            </div>
            {booking.customer.notes ? (
              <p className="mt-3 whitespace-pre-line rounded-lg bg-lilac/60 p-3 text-xs leading-relaxed text-ink-soft">
                {booking.customer.notes}
              </p>
            ) : null}
          </Panel>

          <Panel title="Final price and internal notes" description="Notes are never shown to the customer.">
            <ActionForm action={saveBookingDetails} hidden={{ bookingId: booking.id }} className="space-y-4" aria-label="Final price and notes">
              <TextField
                label="Final price (₹)"
                name="finalFare"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={booking.finalFare ?? undefined}
                hint={`Leave blank to keep using the estimate (${rupees(booking.estimatedFare)}).`}
              />
              <TextAreaField
                label="Internal notes"
                name="internalNotes"
                rows={5}
                maxLength={4000}
                defaultValue={booking.internalNotes ?? ""}
              />
              <SubmitButton>Save</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Timeline">
            <ol className="relative space-y-4 border-l-2 border-line pl-5">
              {booking.statusHistory.map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[1.7rem] top-1 h-3 w-3 rounded-full border-2 border-paper bg-ink-soft" aria-hidden />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={entry.toStatus} />
                    {entry.fromStatus ? <span className="text-xs text-muted">from {STATUS_SHORT[entry.fromStatus]}</span> : null}
                  </div>
                  <p className="mt-1 text-xs text-body">
                    {formatDateTime(entry.createdAt)}
                    {entry.changedBy ? ` · ${entry.changedBy.name}` : ""}
                  </p>
                  {entry.note ? <p className="mt-1 whitespace-pre-line text-sm text-ink">{entry.note}</p> : null}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
