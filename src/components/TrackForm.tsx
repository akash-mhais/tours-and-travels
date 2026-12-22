"use client";

import { useState } from "react";
import { Car, Check, Loader2, Phone, Search, User } from "lucide-react";
import type { TrackedBooking } from "@/lib/booking";
import { formatDateTime, rupees, SERVICE_LABELS, STATUS_LABELS } from "@/lib/format";

const FLOW = ["PENDING", "CONFIRMED", "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"] as const;

const STATUS_HELP: Record<string, string> = {
  PENDING: "We have your request and will call you to confirm availability and the final fare.",
  CONFIRMED: "Your booking is confirmed. Driver and vehicle details will appear here before the trip.",
  DRIVER_ASSIGNED: "Your driver and vehicle are assigned. The driver will call you before pickup.",
  IN_PROGRESS: "Your trip is under way. Have a safe journey.",
  COMPLETED: "This trip is complete. Thank you for travelling with us.",
  CANCELLED: "This booking was cancelled. Call us if you would like to rebook.",
};

export function TrackForm() {
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<TrackedBooking | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setBooking(null);
    try {
      const res = await fetch("/api/bookings/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, phone }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Something went wrong.");
      else setBooking(data.booking);
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const stage = booking ? FLOW.indexOf(booking.status as (typeof FLOW)[number]) : -1;

  return (
    <div className="mx-auto max-w-2xl">
      <form onSubmit={submit} className="card grid gap-5 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8">
        <div>
          <label htmlFor="reference" className="field-label">
            Booking reference
          </label>
          <input id="reference" className="field uppercase" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="SS-261222-ABCDE" required autoCapitalize="characters" maxLength={24} />
        </div>
        <div>
          <label htmlFor="track-phone" className="field-label">
            Mobile number used to book
          </label>
          <input id="track-phone" type="tel" inputMode="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" required maxLength={16} autoComplete="tel" />
        </div>
        <button type="submit" className="btn btn-primary py-3.5" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
          Track
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="mt-6 rounded-2xl bg-coral/10 px-5 py-4 text-sm font-medium text-coral-deep">{error}</p>}

        {booking && (
          <div className="card mt-8 overflow-hidden">
            <div className="bg-ink px-6 py-5 text-white sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber">{booking.reference}</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{booking.title}</h2>
              <p className="mt-1 text-sm text-white/70">
                {SERVICE_LABELS[booking.serviceType]} · {formatDateTime(booking.startAt)}
              </p>
            </div>
            <div className="p-6 sm:p-8">
              <p className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${booking.status === "CANCELLED" ? "bg-coral/10 text-coral-deep" : "bg-lagoon text-teal-deep"}`}>
                <span className={`h-2 w-2 rounded-full ${booking.status === "CANCELLED" ? "bg-coral" : "bg-teal"}`} aria-hidden="true" />
                {STATUS_LABELS[booking.status]}
              </p>
              <p className="mt-3 text-body">{STATUS_HELP[booking.status]}</p>

              {booking.status !== "CANCELLED" && (
                <ol className="mt-6 flex items-start" aria-label="Booking progress">
                  {FLOW.map((s, i) => (
                    <li key={s} className="flex flex-1 flex-col items-center text-center">
                      <span className="flex w-full items-center">
                        <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : i <= stage ? "bg-teal" : "bg-line"}`} aria-hidden="true" />
                        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= stage ? "bg-teal text-white" : "bg-lilac text-ink-soft"}`}>
                          {i <= stage ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
                        </span>
                        <span className={`h-0.5 flex-1 ${i === FLOW.length - 1 ? "opacity-0" : i < stage ? "bg-teal" : "bg-line"}`} aria-hidden="true" />
                      </span>
                      <span className={`mt-2 px-1 text-[0.7rem] leading-tight ${i <= stage ? "font-semibold text-ink" : "text-muted"}`}>
                        {STATUS_LABELS[s].replace(" confirmation", "")}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              <dl className="mt-8 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Pickup</dt>
                  <dd className="font-medium text-ink">{booking.pickupLocation}</dd>
                </div>
                {booking.dropLocation && (
                  <div>
                    <dt className="text-muted">Drop</dt>
                    <dd className="font-medium text-ink">{booking.dropLocation}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">Vehicle type</dt>
                  <dd className="font-medium text-ink">
                    {booking.vehicleCategory} · {booking.passengers} passenger{booking.passengers > 1 ? "s" : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{booking.finalFare ? "Confirmed fare" : "Estimated fare"}</dt>
                  <dd className="font-medium text-ink">{rupees(booking.finalFare ?? booking.estimatedFare)}</dd>
                </div>
              </dl>

              {(booking.vehicle || booking.driver) && (
                <div className="mt-6 grid gap-3 rounded-2xl bg-peach/60 p-5 text-sm sm:grid-cols-2">
                  {booking.vehicle && (
                    <p className="flex items-center gap-2.5 font-medium text-ink">
                      <Car className="h-4 w-4 text-coral" aria-hidden="true" /> {booking.vehicle}
                    </p>
                  )}
                  {booking.driver && (
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium text-ink">
                      <span className="flex items-center gap-2.5">
                        <User className="h-4 w-4 text-coral" aria-hidden="true" /> {booking.driver.name}
                      </span>
                      <a href={`tel:${booking.driver.phone}`} className="flex items-center gap-1.5 text-coral hover:underline">
                        <Phone className="h-4 w-4" aria-hidden="true" /> {booking.driver.phone}
                      </a>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
