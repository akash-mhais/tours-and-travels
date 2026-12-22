"use client";

import { useId, useRef, useState } from "react";
import { ImageIcon, Loader2, Upload } from "lucide-react";
import { FormField, useFieldError } from "./form";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
/** Uploading is offered only when both Cloudinary settings are present. */
const UPLOADS_ENABLED = Boolean(CLOUD_NAME && UPLOAD_PRESET);
const MAX_BYTES = 8 * 1024 * 1024;

/** Unsigned upload straight from the browser to Cloudinary; resolves to the hosted URL. */
async function uploadToCloudinary(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file (JPG, PNG or WebP).");
  if (file.size > MAX_BYTES) throw new Error("That image is larger than 8 MB. Please choose a smaller one.");
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET ?? "");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body });
  const json = (await response.json().catch(() => null)) as { secure_url?: unknown; error?: { message?: unknown } } | null;
  if (!response.ok || typeof json?.secure_url !== "string") {
    const reason = typeof json?.error?.message === "string" ? json.error.message : "The upload did not complete.";
    throw new Error(`Upload failed: ${reason}`);
  }
  return json.secure_url;
}

function isPreviewable(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url) || url.startsWith("/");
}

type ImageInputProps = {
  id: string;
  value: string;
  onChange: (url: string) => void;
  name?: string;
  invalid?: boolean;
  describedBy?: string;
  ariaLabel?: string;
};

/** URL box with an optional upload button and a small preview. */
export function ImageInput({ id, value, onChange, name, invalid, describedBy, ariaLabel }: ImageInputProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const trimmed = value.trim();
  const showPreview = isPreviewable(trimmed) && brokenUrl !== trimmed;

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      onChange(await uploadToCloudinary(file));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The upload did not complete.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="flex items-start gap-3">
        <div
          className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-lilac/60 text-muted"
          aria-hidden={!showPreview}
        >
          {showPreview ? (
            // Admin-entered URLs can point at any host, so next/image's allow-list does not apply here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={trimmed}
              alt="Preview of the selected image"
              className="h-full w-full object-cover"
              onError={() => setBrokenUrl(trimmed)}
            />
          ) : (
            <ImageIcon size={20} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <input
            id={id}
            name={name}
            type="url"
            inputMode="url"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://…"
            aria-label={ariaLabel}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            className="field py-2! text-sm!"
          />
          {UPLOADS_ENABLED ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(event) => void handleFile(event.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="btn btn-sm btn-ghost border border-line"
              >
                {uploading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Upload size={14} aria-hidden />}
                {uploading ? "Uploading…" : "Upload a photo"}
              </button>
              <span className="text-xs text-muted">or paste a link above</span>
            </div>
          ) : null}
          {uploadError ? (
            <p role="alert" className="field-error">
              {uploadError}
            </p>
          ) : null}
          {brokenUrl === trimmed && trimmed ? (
            <p className="mt-1 text-xs text-muted">This link did not load as an image. Check the address.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Form field for a single image URL (packages, vehicles). */
export function ImageField({
  label,
  name,
  defaultValue = "",
  hint,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  hint?: string;
  className?: string;
}) {
  const id = useId();
  const error = useFieldError(name);
  const [url, setUrl] = useState(defaultValue ?? "");
  return (
    <FormField label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <ImageInput
        id={id}
        name={name}
        value={url}
        onChange={setUrl}
        invalid={Boolean(error)}
        describedBy={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
    </FormField>
  );
}
