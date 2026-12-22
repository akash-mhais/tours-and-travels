"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

function istDate(offsetDays: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(Date.now() + offsetDays * 86_400_000),
  );
}

/**
 * Today's date in IST as YYYY-MM-DD (plus an offset). Empty during server
 * rendering so prerendered HTML never bakes in a stale date.
 */
export function useIstDate(offsetDays = 0): string {
  return useSyncExternalStore(
    subscribe,
    () => istDate(offsetDays),
    () => "",
  );
}
