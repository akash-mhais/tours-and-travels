"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Option } from "@/lib/admin/types";
import { useNestedErrors } from "./form";

export type StopInput = {
  id?: string;
  destinationId: string;
  dayNumber?: number;
  stayMinutes?: number;
  note: string;
  isOptional?: boolean;
  extraCharge?: number;
};

type Row = {
  key: number;
  id?: string;
  destinationId: string;
  dayNumber: string;
  stayMinutes: string;
  note: string;
  isOptional: boolean;
  extraCharge: string;
};

const CONTROL = "field py-1.5! text-sm!";
const ICON_BUTTON =
  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink hover:bg-lilac disabled:cursor-not-allowed disabled:opacity-40";

function toInt(value: string, fallback: number): number {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Ordered list of stops. `package` rows carry day, stay time, optional flag
 * and extra charge; `route` rows are just a place and a note. The list is
 * submitted as JSON in a hidden field and saved in order (1..n).
 */
export function StopsEditor({
  name,
  variant,
  destinations,
  initial,
}: {
  name: string;
  variant: "package" | "route";
  destinations: Option[];
  initial: StopInput[];
}) {
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((stop, index) => ({
      key: index,
      id: stop.id,
      destinationId: stop.destinationId,
      dayNumber: String(stop.dayNumber ?? 1),
      stayMinutes: String(stop.stayMinutes ?? 60),
      note: stop.note,
      isOptional: stop.isOptional ?? false,
      extraCharge: String(stop.extraCharge ?? 0),
    })),
  );
  const errors = useNestedErrors(name);
  const isPackage = variant === "package";

  const update = (key: number, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const remove = (key: number) => setRows((current) => current.filter((row) => row.key !== key));
  const move = (index: number, delta: -1 | 1) =>
    setRows((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  const add = () => {
    const key = nextKey.current++;
    setRows((current) => [
      ...current,
      {
        key,
        destinationId: "",
        dayNumber: current.length ? current[current.length - 1].dayNumber : "1",
        stayMinutes: "60",
        note: "",
        isOptional: false,
        extraCharge: "0",
      },
    ]);
  };

  const payload = isPackage
    ? rows.map((row) => ({
        id: row.id,
        destinationId: row.destinationId,
        dayNumber: toInt(row.dayNumber, 1),
        stayMinutes: toInt(row.stayMinutes, 0),
        note: row.note,
        isOptional: row.isOptional,
        extraCharge: row.isOptional ? toInt(row.extraCharge, 0) : 0,
      }))
    : rows.map((row) => ({ destinationId: row.destinationId, note: row.note }));

  const messages = [
    ...new Set(
      errors.map(({ key, message }) => {
        const index = Number(key.split(".")[1]);
        return Number.isInteger(index) ? `Stop ${index + 1}: ${message}` : message;
      }),
    ),
  ];

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(payload)} />

      {messages.length ? (
        <ul role="alert" className="mb-3 list-disc space-y-0.5 rounded-xl border border-coral/30 bg-[#fdeeea] py-2.5 pl-8 pr-4 text-sm text-coral-deep">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-body">
          {isPackage
            ? "No stops yet. Add the places this package visits, in order."
            : "No intermediate stops. Add places the cab passes through, if any."}
        </p>
      ) : (
        <ol className="space-y-3">
          {rows.map((row, index) => {
            const label = `Stop ${index + 1}`;
            return (
              <li key={row.key} className="rounded-xl border border-line bg-paper p-3">
                <div className="flex flex-wrap items-start gap-3">
                  <span
                    className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <div className={`grid min-w-0 flex-1 gap-3 ${isPackage ? "sm:grid-cols-2 lg:grid-cols-6" : "sm:grid-cols-2"}`}>
                    <label className={isPackage ? "lg:col-span-2" : ""}>
                      <span className="field-label">Place</span>
                      <select
                        value={row.destinationId}
                        onChange={(event) => update(row.key, { destinationId: event.target.value })}
                        aria-label={`${label} place`}
                        className={CONTROL}
                      >
                        <option value="">Choose a place</option>
                        {destinations.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {isPackage ? (
                      <>
                        <label>
                          <span className="field-label">Day</span>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            step={1}
                            inputMode="numeric"
                            value={row.dayNumber}
                            onChange={(event) => update(row.key, { dayNumber: event.target.value })}
                            aria-label={`${label} day number`}
                            className={CONTROL}
                          />
                        </label>
                        <label>
                          <span className="field-label">Stay (min)</span>
                          <input
                            type="number"
                            min={0}
                            step={5}
                            inputMode="numeric"
                            value={row.stayMinutes}
                            onChange={(event) => update(row.key, { stayMinutes: event.target.value })}
                            aria-label={`${label} stay in minutes`}
                            className={CONTROL}
                          />
                        </label>
                        <div>
                          <span className="field-label">Optional</span>
                          <label className="flex h-[2.4rem] cursor-pointer items-center gap-2 text-sm text-ink">
                            <input
                              type="checkbox"
                              checked={row.isOptional}
                              onChange={(event) => update(row.key, { isOptional: event.target.checked })}
                              aria-label={`${label} is an optional add-on`}
                              className="h-4 w-4 accent-amber-deep"
                            />
                            Add-on
                          </label>
                        </div>
                        <label>
                          <span className="field-label">Extra (₹)</span>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            inputMode="numeric"
                            value={row.isOptional ? row.extraCharge : "0"}
                            disabled={!row.isOptional}
                            onChange={(event) => update(row.key, { extraCharge: event.target.value })}
                            aria-label={`${label} extra charge in rupees`}
                            className={`${CONTROL} disabled:bg-lilac/60 disabled:text-muted`}
                          />
                        </label>
                      </>
                    ) : null}
                    <label className={isPackage ? "sm:col-span-2 lg:col-span-6" : ""}>
                      <span className="field-label">Note</span>
                      <input
                        type="text"
                        maxLength={300}
                        value={row.note}
                        onChange={(event) => update(row.key, { note: event.target.value })}
                        placeholder={isPackage ? "e.g. Darshan and aarti, lunch nearby" : "e.g. Tea break, toll plaza"}
                        aria-label={`${label} note`}
                        className={CONTROL}
                      />
                    </label>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" className={ICON_BUTTON} disabled={index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp size={15} aria-hidden />
                      <span className="sr-only">Move {label.toLowerCase()} up</span>
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      disabled={index === rows.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown size={15} aria-hidden />
                      <span className="sr-only">Move {label.toLowerCase()} down</span>
                    </button>
                    <button
                      type="button"
                      className={`${ICON_BUTTON} text-coral-deep! hover:bg-[#fdeeea]!`}
                      onClick={() => remove(row.key)}
                    >
                      <Trash2 size={15} aria-hidden />
                      <span className="sr-only">Remove {label.toLowerCase()}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <button type="button" onClick={add} className="btn btn-sm btn-outline mt-3">
        <Plus size={15} aria-hidden />
        Add stop
      </button>
    </div>
  );
}
