"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useNestedErrors } from "./form";

type Category = { id: string; name: string; seats: number; isActive: boolean };

export type SeasonInput = { label: string; validFrom: string; validTo: string; prices: Record<string, number> };

type Season = { key: number; label: string; validFrom: string; validTo: string; prices: Record<string, string> };

const CONTROL = "field py-1.5! text-sm!";

function toStrings(prices: Record<string, number>): Record<string, string> {
  return Object.fromEntries(Object.entries(prices).map(([id, value]) => [id, String(value)]));
}

/** Blank inputs mean "not offered / quoted on request" and are sent as null. */
function toAmounts(categories: Category[], prices: Record<string, string>): Record<string, number | null> {
  return Object.fromEntries(
    categories.map((category) => {
      const raw = (prices[category.id] ?? "").trim();
      const amount = Number(raw);
      return [category.id, raw !== "" && Number.isFinite(amount) ? Math.round(amount) : null];
    }),
  );
}

function PriceGrid({
  categories,
  prices,
  onChange,
  group,
}: {
  categories: Category[];
  prices: Record<string, string>;
  onChange: (categoryId: string, value: string) => void;
  group: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {categories.map((category) => (
        <label key={category.id}>
          <span className="field-label">
            {category.name}
            <span className="font-normal text-muted">
              {" "}
              · {category.seats} seats{category.isActive ? "" : " · inactive"}
            </span>
          </span>
          <span className="relative block">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden>
              ₹
            </span>
            <input
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={prices[category.id] ?? ""}
              onChange={(event) => onChange(category.id, event.target.value)}
              placeholder="On request"
              aria-label={`${group} price for ${category.name} in rupees`}
              className={`${CONTROL} pl-7!`}
            />
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Package price table: one base price per vehicle category plus any number of
 * dated seasons that override it. Submitted as JSON in a hidden field.
 */
export function PackagePricingEditor({
  name,
  categories,
  initialBase,
  initialSeasons,
}: {
  name: string;
  categories: Category[];
  initialBase: Record<string, number>;
  initialSeasons: SeasonInput[];
}) {
  const nextKey = useRef(initialSeasons.length);
  const [base, setBase] = useState<Record<string, string>>(() => toStrings(initialBase));
  const [seasons, setSeasons] = useState<Season[]>(() =>
    initialSeasons.map((season, index) => ({ ...season, key: index, prices: toStrings(season.prices) })),
  );
  const errors = useNestedErrors(name);

  const updateSeason = (key: number, patch: Partial<Season>) =>
    setSeasons((current) => current.map((season) => (season.key === key ? { ...season, ...patch } : season)));
  const addSeason = () => {
    const key = nextKey.current++;
    setSeasons((current) => [...current, { key, label: "", validFrom: "", validTo: "", prices: { ...base } }]);
  };

  const payload = {
    base: toAmounts(categories, base),
    seasons: seasons.map((season) => ({
      label: season.label,
      validFrom: season.validFrom,
      validTo: season.validTo,
      prices: toAmounts(categories, season.prices),
    })),
  };

  const messages = [
    ...new Set(
      errors.map(({ key, message }) => {
        const parts = key.split(".");
        const index = parts[1] === "seasons" ? Number(parts[2]) : Number.NaN;
        return Number.isInteger(index) ? `Season ${index + 1}: ${message}` : message;
      }),
    ),
  ];

  if (categories.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-body">
        Add vehicle categories under Pricing before setting package prices.
      </p>
    );
  }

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

      <h3 className="mb-1 font-sans text-sm font-semibold text-ink">Base price per vehicle</h3>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        Price for the whole vehicle, not per person. Leave a box blank if that vehicle type is quoted on request.
      </p>
      <PriceGrid
        categories={categories}
        prices={base}
        group="Base"
        onChange={(categoryId, value) => setBase((current) => ({ ...current, [categoryId]: value }))}
      />

      <h3 className="mb-1 mt-6 font-sans text-sm font-semibold text-ink">Seasonal prices</h3>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        During a season&apos;s dates its prices replace the base price for trips starting on those days.
      </p>

      {seasons.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-body">
          No seasonal prices. The base price applies all year.
        </p>
      ) : (
        <ol className="space-y-3">
          {seasons.map((season, index) => {
            const group = season.label.trim() || `Season ${index + 1}`;
            return (
              <li key={season.key} className="rounded-xl border border-line bg-paper p-4">
                <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <label>
                    <span className="field-label">Season name</span>
                    <input
                      type="text"
                      maxLength={80}
                      value={season.label}
                      onChange={(event) => updateSeason(season.key, { label: event.target.value })}
                      placeholder="e.g. Diwali week, Ram Navami"
                      className={CONTROL}
                    />
                  </label>
                  <label>
                    <span className="field-label">From</span>
                    <input
                      type="date"
                      value={season.validFrom}
                      onChange={(event) => updateSeason(season.key, { validFrom: event.target.value })}
                      aria-label={`${group} start date`}
                      className={CONTROL}
                    />
                  </label>
                  <label>
                    <span className="field-label">To</span>
                    <input
                      type="date"
                      value={season.validTo}
                      min={season.validFrom || undefined}
                      onChange={(event) => updateSeason(season.key, { validTo: event.target.value })}
                      aria-label={`${group} end date`}
                      className={CONTROL}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setSeasons((current) => current.filter((s) => s.key !== season.key))}
                    className="btn btn-sm btn-ghost border border-line text-coral-deep!"
                  >
                    <Trash2 size={14} aria-hidden />
                    Remove<span className="sr-only"> {group}</span>
                  </button>
                </div>
                <PriceGrid
                  categories={categories}
                  prices={season.prices}
                  group={group}
                  onChange={(categoryId, value) =>
                    updateSeason(season.key, { prices: { ...season.prices, [categoryId]: value } })
                  }
                />
              </li>
            );
          })}
        </ol>
      )}

      <button type="button" onClick={addSeason} className="btn btn-sm btn-outline mt-3">
        <Plus size={15} aria-hidden />
        Add season
      </button>
    </div>
  );
}
