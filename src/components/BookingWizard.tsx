"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarDays,
  Car,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Minus,
  Plane,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import type { BookingCatalog } from "@/lib/data";
import type { FareEstimate } from "@/lib/fare";
import { duration, formatDate, km, placeName, rupees, tripLength, whatsappHref } from "@/lib/format";
import { useIstDate } from "./useToday";
import { VehicleArt } from "./VehicleArt";

type Service = "INTERCITY" | "PACKAGE" | "RENTAL" | "TRANSFER";

export type BookingInitial = {
  service?: string;
  route?: string;
  package?: string;
  plan?: string;
  vehicle?: string;
  trip?: string;
  date?: string;
  custom?: string;
  km?: string;
};

type Form = {
  service: Service;
  packageId: string;
  routeId: string; // "" = custom destination
  tripType: "ONE_WAY" | "ROUND_TRIP" | "MULTI_DAY";
  days: number;
  rentalPlanId: string;
  customDestination: string;
  approxDistanceKm: string;
  optionalStopIds: string[];
  date: string;
  time: string;
  vehicleCategoryId: string;
  passengers: number;
  luggageCount: number;
  pickupLocation: string;
  dropLocation: string;
  travelRef: string;
  name: string;
  phone: string;
  email: string;
  note: string;
  website: string;
};

type Errors = Partial<Record<string, string>>;
type FareState = { estimate?: FareEstimate; error?: string };
type Confirmation = { reference: string; estimate: FareEstimate; startAt: string };

const SERVICES: { id: Service; label: string; hint: string; icon: typeof Car }[] = [
  { id: "INTERCITY", label: "Outstation cab", hint: "One-way, round trip or multi-day", icon: Car },
  { id: "PACKAGE", label: "Tour package", hint: "Sightseeing and pilgrimage", icon: Sparkles },
  { id: "RENTAL", label: "Rental cab", hint: "Hourly, daily or outstation", icon: Clock3 },
  { id: "TRANSFER", label: "Airport / station", hint: "Timed pickup or drop", icon: Plane },
];

const STEPS = ["Trip", "Vehicle", "Your details", "Review"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function initialForm(catalog: BookingCatalog, init: BookingInitial): Form {
  const asked = init.service === "SIGHTSEEING" || init.service === "PILGRIMAGE" || (!init.service && init.package) ? "PACKAGE" : init.service;
  const service: Service = (["INTERCITY", "PACKAGE", "RENTAL", "TRANSFER"] as const).includes(asked as Service)
    ? (asked as Service)
    : "INTERCITY";
  const route = catalog.routes.find((r) => r.slug === init.route);
  const wantsCustom = init.route === "custom" || Boolean(init.custom);
  const firstRoute = catalog.routes.find((r) => (service === "TRANSFER" ? r.kind !== "INTERCITY" : r.kind === "INTERCITY"));
  const pkg = catalog.packages.find((p) => p.slug === init.package) ?? catalog.packages[0];
  const plan = catalog.rentalPlans.find((p) => p.slug === init.plan) ?? catalog.rentalPlans.find((p) => p.kind === "FULL_DAY") ?? catalog.rentalPlans[0];
  const trip = (["ONE_WAY", "ROUND_TRIP", "MULTI_DAY"] as const).includes(init.trip as Form["tripType"])
    ? (init.trip as Form["tripType"])
    : "ONE_WAY";
  return {
    service,
    packageId: pkg?.id ?? "",
    routeId: wantsCustom ? "" : (route?.id ?? firstRoute?.id ?? ""),
    tripType: trip,
    days: trip === "MULTI_DAY" ? 2 : 1,
    rentalPlanId: plan?.id ?? "",
    customDestination: init.custom ?? "",
    approxDistanceKm: init.km && /^\d+$/.test(init.km) ? init.km : "",
    optionalStopIds: [],
    date: /^\d{4}-\d{2}-\d{2}$/.test(init.date ?? "") ? init.date! : "",
    time: "07:00",
    vehicleCategoryId: catalog.categories.find((c) => c.slug === init.vehicle)?.id ?? "",
    passengers: 2,
    luggageCount: 1,
    pickupLocation: "",
    dropLocation: "",
    travelRef: "",
    name: "",
    phone: "",
    email: "",
    note: "",
    website: "",
  };
}

function Counter({
  label,
  value,
  min,
  max,
  onChange,
  icon: Icon,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  icon: typeof Users;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line px-4 py-3">
      <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
        <Icon className="h-5 w-5 text-coral" aria-hidden="true" />
        {label}
      </span>
      <span className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Fewer ${label.toLowerCase()}`}
          className="grid h-9 w-9 place-items-center rounded-full bg-lilac text-ink transition-colors hover:bg-peach disabled:opacity-40"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="w-6 text-center text-lg font-bold text-ink" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`More ${label.toLowerCase()}`}
          className="grid h-9 w-9 place-items-center rounded-full bg-lilac text-ink transition-colors hover:bg-peach disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="field-error" role="alert" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function BookingWizard({
  catalog,
  initial,
  company,
  policyNotes,
}: {
  catalog: BookingCatalog;
  initial: BookingInitial;
  company: { name: string; phone: string; whatsapp: string };
  policyNotes: string[];
}) {
  const [form, setForm] = useState<Form>(() => initialForm(catalog, initial));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [fares, setFares] = useState<Record<string, FareState>>({});
  const [faresLoading, setFaresLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const minDate = useIstDate();
  const maxDate = useIstDate(365);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const pkg = catalog.packages.find((p) => p.id === form.packageId);
  const route = catalog.routes.find((r) => r.id === form.routeId);
  const plan = catalog.rentalPlans.find((p) => p.id === form.rentalPlanId);
  const category = catalog.categories.find((c) => c.id === form.vehicleCategoryId);
  const routeChoices = catalog.routes.filter((r) => (form.service === "TRANSFER" ? r.kind !== "INTERCITY" : r.kind === "INTERCITY"));
  const needsDays =
    (form.service === "INTERCITY" && form.tripType === "MULTI_DAY") ||
    (form.service === "RENTAL" && (plan?.kind === "OUTSTATION" || plan?.kind === "FULL_DAY"));

  // The trip portion of the request — everything the fare depends on.
  const tripPayload = useMemo(() => {
    const base = { date: form.date, days: needsDays ? form.days : 1 };
    if (form.service === "PACKAGE") {
      return { ...base, serviceType: pkg?.type ?? "SIGHTSEEING", packageId: form.packageId, optionalStopIds: form.optionalStopIds };
    }
    if (form.service === "RENTAL") return { ...base, serviceType: "RENTAL", rentalPlanId: form.rentalPlanId };
    return {
      ...base,
      serviceType: form.service,
      tripType: form.service === "TRANSFER" ? "ONE_WAY" : form.tripType,
      ...(form.routeId
        ? { routeId: form.routeId }
        : { ...(form.approxDistanceKm ? { approxDistanceKm: Number(form.approxDistanceKm) } : {}) }),
    };
  }, [form.service, form.date, form.days, form.packageId, form.optionalStopIds, form.rentalPlanId, form.tripType, form.routeId, form.approxDistanceKm, needsDays, pkg?.type]);

  // Fetch server-calculated fares for every vehicle type once the trip is known.
  const tripKey = JSON.stringify(tripPayload);
  useEffect(() => {
    if (step < 1 || !form.date) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setFaresLoading(true);
      const results = await Promise.all(
        catalog.categories.map(async (c): Promise<[string, FareState]> => {
          try {
            const res = await fetch("/api/fare-estimate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...JSON.parse(tripKey), vehicleCategoryId: c.id }),
              signal: controller.signal,
            });
            const data = await res.json();
            return [c.id, res.ok ? { estimate: data.estimate } : { error: data.error ?? "Unavailable" }];
          } catch {
            return [c.id, { error: "Unavailable" }];
          }
        }),
      );
      if (!controller.signal.aborted) {
        setFares(Object.fromEntries(results));
        setFaresLoading(false);
      }
    }, 200);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [tripKey, step, form.date, catalog.categories]);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, confirmation]);

  function validate(target: number): Errors {
    const e: Errors = {};
    if (target >= 0) {
      if (form.service === "PACKAGE" && !pkg) e.packageId = "Choose a package.";
      if (form.service === "RENTAL" && !plan) e.rentalPlanId = "Choose a rental plan.";
      if ((form.service === "INTERCITY" || form.service === "TRANSFER") && !form.routeId && form.customDestination.trim().length < 3) {
        e.customDestination = "Tell us where you want to go.";
      }
      if (!form.date) e.date = "Choose your travel date.";
      else if (minDate && form.date < minDate) e.date = "Choose a date from today onwards.";
      if (!/^\d{2}:\d{2}$/.test(form.time)) e.time = "Choose a pickup time.";
      if (form.service === "PACKAGE" && pkg && form.date) {
        const weekday = new Date(`${form.date}T12:00:00+05:30`).getUTCDay();
        if (!pkg.availableDays.includes(weekday)) e.date = `This package does not run on ${WEEKDAYS[weekday]}s. Pick another day.`;
        if (form.time < pkg.earliestStart || form.time > pkg.latestStart) {
          e.time = `Departures are between ${pkg.earliestStart} and ${pkg.latestStart}.`;
        }
      }
    }
    if (target >= 1) {
      if (!category) e.vehicleCategoryId = "Choose a vehicle.";
      else if (form.passengers > category.seats) e.vehicleCategoryId = `${category.name} seats ${category.seats}. Choose a larger vehicle.`;
      if (form.service === "PACKAGE" && pkg && form.passengers > pkg.maxPassengers) e.passengers = `Up to ${pkg.maxPassengers} passengers for this package.`;
    }
    if (target >= 2) {
      if (form.pickupLocation.trim().length < 3) e.pickupLocation = "Enter your pickup address or hotel name.";
      if (form.name.trim().length < 2) e.name = "Enter your full name.";
      if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, ""))) e.phone = "Enter a valid 10-digit mobile number.";
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address.";
    }
    return e;
  }

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => Math.min(3, s + 1));
  }

  async function submit() {
    const e = validate(2);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...tripPayload,
          vehicleCategoryId: form.vehicleCategoryId,
          time: form.time,
          pickupLocation: form.pickupLocation,
          dropLocation: form.dropLocation,
          customDestination: form.routeId ? undefined : form.customDestination || undefined,
          passengers: form.passengers,
          luggageCount: form.luggageCount,
          travelRef: form.travelRef || undefined,
          note: form.note || undefined,
          customer: { name: form.name, phone: form.phone, email: form.email },
          website: form.website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const fieldErrors: Errors = {};
        for (const [k, v] of Object.entries((data.fieldErrors ?? {}) as Record<string, string>)) {
          fieldErrors[k.replace("customer.", "")] = v;
        }
        setErrors(fieldErrors);
        setSubmitError(data.error ?? "Something went wrong.");
        // Jump back to the step that owns the first problem field.
        const keys = Object.keys(fieldErrors);
        if (keys.some((k) => ["date", "time", "packageId", "routeId", "rentalPlanId", "customDestination"].includes(k))) setStep(0);
        else if (keys.some((k) => ["vehicleCategoryId", "passengers"].includes(k))) setStep(1);
        else if (keys.length) setStep(2);
        return;
      }
      setConfirmation(data.booking);
    } catch {
      setSubmitError("We could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const fare = fares[form.vehicleCategoryId]?.estimate;
  const tripTitle =
    form.service === "PACKAGE"
      ? (pkg?.title ?? "Tour package")
      : form.service === "RENTAL"
        ? (plan?.name ?? "Rental cab")
        : route
          ? `${placeName(route.originName)} → ${placeName(route.destinationName)}`
          : form.customDestination || "Custom destination";
  const tripMeta =
    form.service === "PACKAGE" && pkg
      ? tripLength(pkg.durationDays, pkg.durationHours)
      : route
        ? `${km(route.distanceKm)} · ${duration(route.durationMinutes)}${form.service === "INTERCITY" ? ` · ${form.tripType === "ONE_WAY" ? "One-way" : form.tripType === "ROUND_TRIP" ? "Round trip" : `${form.days} days`}` : ""}`
        : form.service === "RENTAL" && needsDays && form.days > 1
          ? `${form.days} days`
          : "";

  // ── Confirmation ─────────────────────────────────────────────────────────
  if (confirmation) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card p-8 text-center sm:p-12">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lagoon text-teal-deep">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>
          <h1 ref={headingRef} tabIndex={-1} className="mt-6 text-3xl font-bold outline-none sm:text-4xl">
            Request received
          </h1>
          <p className="mt-3 text-body">
            Thank you, {form.name.split(" ")[0]}. Your booking request is with our team.
          </p>
          <div className="mx-auto mt-8 max-w-sm rounded-2xl bg-peach px-6 py-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-coral-deep">Booking reference</p>
            <p className="mt-1 font-sans text-2xl font-bold tracking-wide text-ink">{confirmation.reference}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-amber-deep">
              <span className="h-2 w-2 rounded-full bg-amber" aria-hidden="true" /> Pending confirmation
            </p>
          </div>
          <dl className="mx-auto mt-6 max-w-sm space-y-2 text-left text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Trip</dt>
              <dd className="text-right font-medium text-ink">{tripTitle}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Pickup</dt>
              <dd className="text-right font-medium text-ink">
                {formatDate(confirmation.startAt)}, {form.time}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Estimated fare</dt>
              <dd className="text-right font-medium text-ink">{rupees(confirmation.estimate.total)}</dd>
            </div>
          </dl>
          <div className="mt-8 rounded-2xl border border-line p-5 text-left text-sm text-body">
            <p className="font-semibold text-ink">What happens next</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>We check that a vehicle is free for your date and time.</li>
              <li>We call you on {form.phone} to confirm the final fare.</li>
              <li>Your booking is confirmed only after that call. No payment is due until then.</li>
            </ol>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/track" className="btn btn-ink">
              Track this booking
            </Link>
            <a
              href={whatsappHref(company.whatsapp, `Hello, I just sent booking request ${confirmation.reference}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              Message us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ── Wizard ───────────────────────────────────────────────────────────────
  return (
    <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
      <div>
        <ol className="flex items-center gap-2" aria-label="Booking steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 items-center gap-2" aria-current={i === step ? "step" : undefined}>
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
                  i < step ? "bg-teal text-white" : i === step ? "bg-ink text-white" : "bg-lilac text-ink-soft"
                }`}
              >
                {i < step ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
              </span>
              <span className={`hidden text-sm font-medium sm:block ${i === step ? "text-ink" : "text-muted"}`}>{label}</span>
              {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${i < step ? "bg-teal" : "bg-line"}`} aria-hidden="true" />}
            </li>
          ))}
        </ol>

        <div className="card mt-6 p-6 sm:p-8">
          {step === 0 && (
            <section aria-labelledby="step-heading">
              <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
                Where would you like to go?
              </h2>
              <div role="radiogroup" aria-label="Service" className="mt-6 grid gap-3 sm:grid-cols-2">
                {SERVICES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={form.service === s.id}
                    onClick={() => {
                      const first = catalog.routes.find((r) => (s.id === "TRANSFER" ? r.kind !== "INTERCITY" : r.kind === "INTERCITY"));
                      setForm((f) => ({
                        ...f,
                        service: s.id,
                        routeId: s.id === "TRANSFER" || s.id === "INTERCITY" ? (first?.id ?? "") : f.routeId,
                        customDestination: "",
                      }));
                      setErrors({});
                    }}
                    className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors ${
                      form.service === s.id ? "border-amber bg-peach/50" : "border-line hover:border-sand"
                    }`}
                  >
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${form.service === s.id ? "bg-amber text-white" : "bg-lilac text-ink"}`}>
                      <s.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-semibold text-ink">{s.label}</span>
                      <span className="text-xs text-body">{s.hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-6 grid gap-5">
                {form.service === "PACKAGE" && (
                  <>
                    <Field id="packageId" label="Package" error={errors.packageId}>
                      <select id="packageId" className="field" value={form.packageId} onChange={(e) => setForm((f) => ({ ...f, packageId: e.target.value, optionalStopIds: [] }))}>
                        <optgroup label="Pilgrimage">
                          {catalog.packages.filter((p) => p.type === "PILGRIMAGE").map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title} ({tripLength(p.durationDays, p.durationHours)})
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Sightseeing">
                          {catalog.packages.filter((p) => p.type === "SIGHTSEEING").map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title} ({tripLength(p.durationDays, p.durationHours)})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </Field>
                    {pkg && pkg.optionalStops.length > 0 && (
                      <fieldset>
                        <legend className="field-label">Optional stops</legend>
                        <div className="grid gap-2">
                          {pkg.optionalStops.map((s) => (
                            <label key={s.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm hover:border-sand">
                              <span className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 accent-[#F1A501]"
                                  checked={form.optionalStopIds.includes(s.id)}
                                  onChange={(e) =>
                                    set("optionalStopIds", e.target.checked ? [...form.optionalStopIds, s.id] : form.optionalStopIds.filter((x) => x !== s.id))
                                  }
                                />
                                <span className="font-medium text-ink">{s.name}</span>
                              </span>
                              <span className="text-body">{s.extraCharge ? `+ ${rupees(s.extraCharge)}` : "No extra charge"}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {pkg && (
                      <p className="rounded-xl bg-lilac/70 px-4 py-3 text-sm text-ink-soft">
                        Departs between {pkg.earliestStart} and {pkg.latestStart}
                        {pkg.availableDays.length < 7 && ` · not on ${WEEKDAYS.filter((_, i) => !pkg.availableDays.includes(i)).join(" or ")}`} ·{" "}
                        <Link href={`/packages/${pkg.slug}`} className="font-medium text-coral hover:underline">
                          see the route
                        </Link>
                      </p>
                    )}
                  </>
                )}

                {form.service === "RENTAL" && (
                  <Field id="rentalPlanId" label="Rental plan" error={errors.rentalPlanId} hint={plan?.description}>
                    <select id="rentalPlanId" className="field" value={form.rentalPlanId} onChange={(e) => set("rentalPlanId", e.target.value)}>
                      {catalog.rentalPlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                {(form.service === "INTERCITY" || form.service === "TRANSFER") && (
                  <>
                    <Field id="routeId" label={form.service === "TRANSFER" ? "Transfer" : "Route"}>
                      <select id="routeId" className="field" value={form.routeId} onChange={(e) => set("routeId", e.target.value)}>
                        {routeChoices.map((r) => (
                          <option key={r.id} value={r.id}>
                            {placeName(r.originName)} → {placeName(r.destinationName)} ({km(r.distanceKm)})
                          </option>
                        ))}
                        <option value="">Another destination…</option>
                      </select>
                    </Field>
                    {!form.routeId && (
                      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
                        <Field id="customDestination" label="Destination" error={errors.customDestination} hint="City, town or the places you want to cover">
                          <input
                            id="customDestination"
                            className="field"
                            value={form.customDestination}
                            onChange={(e) => set("customDestination", e.target.value)}
                            placeholder="e.g. Kolhapur"
                            aria-invalid={Boolean(errors.customDestination)}
                            maxLength={200}
                          />
                        </Field>
                        <Field id="approxDistanceKm" label="One-way distance (km)" hint="Optional — for an instant estimate">
                          <input
                            id="approxDistanceKm"
                            className="field"
                            inputMode="numeric"
                            value={form.approxDistanceKm}
                            onChange={(e) => set("approxDistanceKm", e.target.value.replace(/\D/g, "").slice(0, 4))}
                            placeholder="e.g. 350"
                          />
                        </Field>
                      </div>
                    )}
                    {form.service === "INTERCITY" && (
                      <fieldset>
                        <legend className="field-label">Trip type</legend>
                        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Trip type">
                          {(
                            [
                              ["ONE_WAY", "One-way"],
                              ["ROUND_TRIP", "Round trip"],
                              ["MULTI_DAY", "Multi-day"],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              role="radio"
                              aria-checked={form.tripType === id}
                              onClick={() => setForm((f) => ({ ...f, tripType: id, days: id === "MULTI_DAY" ? Math.max(2, f.days) : 1 }))}
                              className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-colors ${
                                form.tripType === id ? "border-amber bg-peach/50 text-ink" : "border-line text-ink-soft hover:border-sand"
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    )}
                  </>
                )}

                {needsDays && (
                  <Counter label="Days" icon={CalendarDays} value={form.days} min={form.service === "INTERCITY" ? 2 : 1} max={30} onChange={(v) => set("days", v)} />
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="date" label="Travel date" error={errors.date}>
                    <input
                      id="date"
                      type="date"
                      className="field"
                      min={minDate || undefined}
                      max={maxDate || undefined}
                      value={form.date}
                      onChange={(e) => set("date", e.target.value)}
                      aria-invalid={Boolean(errors.date)}
                    />
                  </Field>
                  <Field id="time" label="Pickup time" error={errors.time} hint="Indian Standard Time">
                    <input id="time" type="time" className="field" step={900} value={form.time} onChange={(e) => set("time", e.target.value)} aria-invalid={Boolean(errors.time)} />
                  </Field>
                </div>
              </div>
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby="step-heading">
              <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
                Who is travelling, and in what?
              </h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Counter label="Passengers" icon={Users} value={form.passengers} min={1} max={30} onChange={(v) => set("passengers", v)} />
                <Counter label="Bags" icon={Briefcase} value={form.luggageCount} min={0} max={30} onChange={(v) => set("luggageCount", v)} />
              </div>
              {errors.passengers && (
                <p className="field-error" role="alert">
                  {errors.passengers}
                </p>
              )}

              <div role="radiogroup" aria-label="Vehicle type" className="mt-6 grid gap-3">
                {catalog.categories.map((c) => {
                  const tooSmall = form.passengers > c.seats;
                  const state = fares[c.id];
                  const selected = form.vehicleCategoryId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={tooSmall}
                      onClick={() => set("vehicleCategoryId", c.id)}
                      className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors ${
                        selected ? "border-amber bg-peach/50" : "border-line hover:border-sand"
                      } disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line`}
                    >
                      <VehicleArt artKey={c.artKey} className="hidden h-12 w-28 shrink-0 sm:block" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{c.name}</span>
                        <span className="block truncate text-xs text-muted">{c.exampleModels}</span>
                        <span className="mt-1 flex items-center gap-3 text-xs text-ink-soft">
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-coral" aria-hidden="true" /> {c.seats}
                          </span>
                          <span className="flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5 text-coral" aria-hidden="true" /> {c.luggage}
                          </span>
                          {tooSmall && <span className="font-medium text-coral-deep">Too small for {form.passengers}</span>}
                          {!tooSmall && form.luggageCount > c.luggage && <span className="text-amber-deep">Tight for {form.luggageCount} bags</span>}
                        </span>
                      </span>
                      <span className="text-right">
                        {faresLoading && !state ? (
                          <Loader2 className="h-5 w-5 animate-spin text-muted" aria-label="Calculating fare" />
                        ) : (
                          <>
                            <span className="block text-lg font-bold text-ink">{state?.estimate ? rupees(state.estimate.total) : "—"}</span>
                            <span className="text-xs text-muted">{state?.estimate?.total === null ? "We will quote" : "estimated"}</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.vehicleCategoryId && (
                <p className="field-error" role="alert">
                  {errors.vehicleCategoryId}
                </p>
              )}
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="step-heading">
              <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
                Pickup and contact details
              </h2>
              <div className="mt-6 grid gap-5">
                <Field id="pickupLocation" label="Pickup address" error={errors.pickupLocation} hint="Hotel name, landmark or full address">
                  <input
                    id="pickupLocation"
                    className="field"
                    value={form.pickupLocation}
                    onChange={(e) => set("pickupLocation", e.target.value)}
                    placeholder={form.service === "TRANSFER" && route && route.originCategory !== "TEMPLE" ? `e.g. Arrivals gate, ${placeName(route.originName)}` : "e.g. your hotel name, Nagar-Manmad Road, Shirdi"}
                    aria-invalid={Boolean(errors.pickupLocation)}
                    autoComplete="street-address"
                    maxLength={200}
                  />
                </Field>
                {(form.service === "INTERCITY" || form.service === "TRANSFER") && (
                  <Field id="dropLocation" label="Drop address" hint="Optional — we can take this on the call">
                    <input id="dropLocation" className="field" value={form.dropLocation} onChange={(e) => set("dropLocation", e.target.value)} maxLength={200} />
                  </Field>
                )}
                {form.service === "TRANSFER" && (
                  <Field id="travelRef" label="Flight or train number" hint="Optional — lets the driver follow delays">
                    <input id="travelRef" className="field" value={form.travelRef} onChange={(e) => set("travelRef", e.target.value.toUpperCase())} placeholder="e.g. 6E 7112 or 12131" maxLength={40} />
                  </Field>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="name" label="Full name" error={errors.name}>
                    <input id="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.name)} maxLength={80} />
                  </Field>
                  <Field id="phone" label="Mobile number" error={errors.phone} hint="We call this number to confirm">
                    <input id="phone" type="tel" inputMode="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" placeholder="10-digit mobile" aria-invalid={Boolean(errors.phone)} maxLength={16} />
                  </Field>
                </div>
                <Field id="email" label="Email (optional)" error={errors.email}>
                  <input id="email" type="email" className="field" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email)} />
                </Field>
                <Field id="note" label="Anything we should know? (optional)">
                  <textarea id="note" rows={3} className="field resize-y" value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Elderly passengers, child seat, extra stops…" maxLength={1000} />
                </Field>
                {/* Honeypot: hidden from people, tempting to bots. */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
                </div>
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="step-heading">
              <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">
                Review your request
              </h2>
              <dl className="mt-6 divide-y divide-line text-sm">
                {[
                  ["Trip", `${tripTitle}${tripMeta ? ` · ${tripMeta}` : ""}`],
                  ["Pickup", `${form.date ? formatDate(`${form.date}T12:00:00+05:30`) : ""}, ${form.time} · ${form.pickupLocation}`],
                  ...(form.dropLocation ? [["Drop", form.dropLocation]] : []),
                  ...(form.travelRef ? [["Flight / train", form.travelRef]] : []),
                  ["Vehicle", category ? `${category.name} (${category.exampleModels})` : ""],
                  ["Travellers", `${form.passengers} passenger${form.passengers > 1 ? "s" : ""}, ${form.luggageCount} bag${form.luggageCount === 1 ? "" : "s"}`],
                  ["Contact", `${form.name} · ${form.phone}${form.email ? ` · ${form.email}` : ""}`],
                  ...(form.note ? [["Note", form.note]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-4 py-3">
                    <dt className="w-28 shrink-0 text-muted">{k}</dt>
                    <dd className="min-w-0 flex-1 break-words font-medium text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 rounded-2xl bg-lilac/70 p-5 text-sm text-ink-soft">
                <p className="font-semibold text-ink">This is a booking request, not a confirmed booking.</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {policyNotes.slice(0, 3).map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
              {submitError && (
                <p className="mt-4 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral-deep" role="alert">
                  {submitError}
                </p>
              )}
            </section>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="btn btn-ghost" disabled={submitting}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
              </button>
            ) : (
              <span />
            )}
            {step < 3 ? (
              <button type="button" onClick={next} className="btn btn-primary px-7">
                Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={submitting} className="btn btn-primary px-7">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? "Sending…" : "Send booking request"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Summary ───────────────────────────────────────────────────────── */}
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Trip summary">
        <div className="card overflow-hidden">
          <div className="bg-ink px-6 py-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber">Your trip</p>
            <p className="mt-1 font-display text-xl font-bold leading-snug">{tripTitle}</p>
            {tripMeta && <p className="mt-1 text-sm text-white/70">{tripMeta}</p>}
          </div>
          <div className="space-y-3 px-6 py-5 text-sm">
            <p className="flex items-center gap-2.5 text-ink-soft">
              <CalendarDays className="h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              {form.date ? `${formatDate(`${form.date}T12:00:00+05:30`)}, ${form.time}` : "Choose a date"}
            </p>
            <p className="flex items-center gap-2.5 text-ink-soft">
              <Car className="h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              {category ? category.name : "Choose a vehicle"}
            </p>
            {form.pickupLocation && (
              <p className="flex items-start gap-2.5 text-ink-soft">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                <span className="break-words">{form.pickupLocation}</span>
              </p>
            )}
          </div>
          <div className="border-t border-line px-6 py-5">
            {fare ? (
              <>
                <ul className="space-y-2 text-sm">
                  {fare.lines.map((l) => (
                    <li key={l.label} className="flex justify-between gap-3">
                      <span className="text-body">
                        {l.label}
                        {l.hint && <span className="block text-xs text-muted">{l.hint}</span>}
                      </span>
                      <span className="font-medium text-ink">{rupees(l.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex items-end justify-between border-t border-dashed border-line pt-4">
                  <span className="text-sm font-semibold text-ink">Estimated fare</span>
                  <span className="font-sans text-2xl font-bold text-ink">{rupees(fare.total)}</span>
                </p>
                <ul className="mt-3 space-y-1 text-xs text-muted">
                  {fare.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-body">Pick a date and a vehicle to see the estimated fare.</p>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-body">
          Prefer to talk?{" "}
          <a href={`tel:${company.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-coral hover:underline">
            Call {company.phone}
          </a>
        </p>
      </aside>
    </div>
  );
}
