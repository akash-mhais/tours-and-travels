import { DAY_MS, formatDateOnly } from "./dates";

export type LicenceState = { tone: "bad" | "warn" | "good" | "neutral"; label: string };

/** Warning state for a driving licence: expired, or expiring within 30 days. */
export function licenceState(expiry: Date | null, now: Date): LicenceState {
  if (!expiry) return { tone: "neutral", label: "No expiry recorded" };
  // Date-only values are stored as UTC midnight; the licence is valid through that day.
  const days = Math.ceil((expiry.getTime() + DAY_MS - now.getTime()) / DAY_MS);
  if (days <= 0) return { tone: "bad", label: `Expired ${formatDateOnly(expiry)}` };
  if (days <= 30) return { tone: "warn", label: `Expires in ${days} day${days === 1 ? "" : "s"}` };
  return { tone: "good", label: `Valid to ${formatDateOnly(expiry)}` };
}
