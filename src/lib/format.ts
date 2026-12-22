// Display helpers. All customer-facing times are Indian Standard Time.
export const IST = "Asia/Kolkata";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function rupees(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "On request";
  return `₹${inr.format(Math.round(amount))}`;
}

export function km(value: number): string {
  return `${inr.format(Math.round(value))} km`;
}

export function duration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round((minutes % 60) / 5) * 5;
  if (m === 60) return `${h + 1} hr`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function tripLength(days: number, hours: number): string {
  if (days > 1) return `${days} days`;
  return `${hours} hours`;
}

export function formatDate(value: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatTime(value: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

export function formatDateTime(value: Date | string): string {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

/** Builds a Date from an IST calendar date (YYYY-MM-DD) and time (HH:mm). */
export function istDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+05:30`);
}

/** YYYY-MM-DD for a Date as seen in IST. */
export function istDateKey(value: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(value);
}

/** Day of week (0 = Sunday) for an IST calendar date. */
export function istWeekday(date: string): number {
  return new Date(`${date}T12:00:00+05:30`).getUTCDay();
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const SERVICE_LABELS = {
  SIGHTSEEING: "Sightseeing tour",
  PILGRIMAGE: "Pilgrimage package",
  RENTAL: "Rental cab",
  INTERCITY: "Intercity cab",
  TRANSFER: "Airport / station transfer",
} as const;

export const STATUS_LABELS = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  DRIVER_ASSIGNED: "Driver assigned",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
} as const;

export const TRIP_LABELS = {
  ONE_WAY: "One-way",
  ROUND_TRIP: "Round trip",
  MULTI_DAY: "Multi-day",
} as const;

/** "Shirdi Sai Baba Temple" reads better as "Shirdi" in route names. */
export function placeName(name: string): string {
  return name.replace(" Sai Baba Temple", "");
}
