"use client";

import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useNestedErrors } from "./form";
import { ImageInput } from "./ImageField";

export type ImageRow = { url: string; alt: string; credit: string; license: string; sourceUrl: string };

type Row = ImageRow & { key: number };

const ICON_BUTTON =
  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-line text-ink hover:bg-lilac disabled:cursor-not-allowed disabled:opacity-40";

/** Ordered photo list for a destination; the first image is the cover. */
export function ImagesEditor({ name, initial }: { name: string; initial: ImageRow[] }) {
  const baseId = useId();
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() => initial.map((image, index) => ({ ...image, key: index })));
  const errors = useNestedErrors(name);

  const update = (key: number, patch: Partial<ImageRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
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
    setRows((current) => [...current, { key, url: "", alt: "", credit: "", license: "", sourceUrl: "" }]);
  };

  // Rows left completely blank are ignored rather than reported as errors.
  const payload = rows
    .filter((row) => row.url.trim() !== "" || row.alt.trim() !== "")
    .map((row) => ({
      url: row.url.trim(),
      alt: row.alt.trim(),
      credit: row.credit.trim(),
      license: row.license.trim(),
      sourceUrl: row.sourceUrl.trim(),
    }));
  const messages = [...new Set(errors.map((error) => error.message))];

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
          No photos yet. Until one is added the website shows the built-in illustration chosen above.
        </p>
      ) : (
        <ol className="space-y-3">
          {rows.map((row, index) => {
            const label = `Image ${index + 1}`;
            return (
              <li key={row.key} className="rounded-xl border border-line bg-paper p-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {label}
                      {index === 0 ? " · cover photo" : ""}
                    </p>
                    <ImageInput
                      id={`${baseId}-url-${row.key}`}
                      value={row.url}
                      onChange={(url) => update(row.key, { url })}
                      ariaLabel={`${label} link`}
                    />
                    <input
                      type="text"
                      maxLength={200}
                      value={row.alt}
                      onChange={(event) => update(row.key, { alt: event.target.value })}
                      placeholder="Describe the photo for visitors who cannot see it"
                      aria-label={`${label} description`}
                      className="field py-1.5! text-sm!"
                    />
                    {/* Attribution: needed for photos you did not take yourself (e.g. Creative Commons). */}
                    <div className="grid gap-2 sm:grid-cols-[1.2fr_0.8fr_1.6fr]">
                      <input
                        type="text"
                        maxLength={120}
                        value={row.credit}
                        onChange={(event) => update(row.key, { credit: event.target.value })}
                        placeholder="Photographer / credit"
                        aria-label={`${label} credit`}
                        className="field py-1.5! text-sm!"
                      />
                      <input
                        type="text"
                        maxLength={60}
                        value={row.license}
                        onChange={(event) => update(row.key, { license: event.target.value })}
                        placeholder="Licence, e.g. CC BY-SA 4.0"
                        aria-label={`${label} licence`}
                        className="field py-1.5! text-sm!"
                      />
                      <input
                        type="url"
                        maxLength={600}
                        value={row.sourceUrl}
                        onChange={(event) => update(row.key, { sourceUrl: event.target.value })}
                        placeholder="Link to the original photo"
                        aria-label={`${label} source link`}
                        className="field py-1.5! text-sm!"
                      />
                    </div>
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
                      onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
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
        Add image
      </button>
    </div>
  );
}
