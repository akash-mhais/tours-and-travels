"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Wikimedia serves thumbnails at fixed widths; offer the smaller ones to small screens. */
const WIKIMEDIA_STEPS = [500, 960, 1280, 1920];

function responsiveSources(src: string): string | undefined {
  const match = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/)(\d+)(px-[^/?]+)$/.exec(src);
  if (!match) return undefined;
  const [, head, width, tail] = match;
  const widths = WIKIMEDIA_STEPS.filter((w) => w <= Number(width));
  if (widths.length < 2) return undefined;
  return widths.map((w) => `${head}${w}${tail} ${w}w`).join(", ");
}

/**
 * A photograph graded to sit with the site's palette: slightly warmed, with a
 * soft amber-to-navy wash and a navy fade at the foot (see `.photo-tone`).
 * If the file cannot be loaded, `children` (the built-in illustration) is
 * shown instead of a broken image.
 */
export function ThemedPhoto({
  src,
  alt,
  className,
  sizes = "(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw",
  eager = false,
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // Catches a failure that happened before this component became interactive.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed && children) return <>{children}</>;

  // Files in /public (the photos shipped with the site) go through Next's image
  // optimiser, which resizes them for the screen and serves WebP/AVIF.
  if (src.startsWith("/") && !src.startsWith("//")) {
    return (
      <span className={`photo-tone ${className ?? ""}`}>
        <Image ref={ref} src={src} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} />
      </span>
    );
  }

  const srcSet = responsiveSources(src);
  return (
    <span className={`photo-tone ${className ?? ""}`}>
      {/* Admin-supplied URLs can point at any host, so a plain <img> is used. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
      />
    </span>
  );
}
