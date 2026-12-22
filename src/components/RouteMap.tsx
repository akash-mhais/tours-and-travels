"use client";

// Animated route visualisation.
//
// The route geometry arrives as props (fetched from the directions provider
// ONCE on the server and cached in the database). Everything here — drawing,
// playback, the moving marker, jumping between stops — is computed locally
// from those cached coordinates. No directions request is ever made from the
// browser, and none during animation.
//
// Rendering is a custom SVG layer in Web-Mercator space. When a Google Maps
// browser key is configured, a stripped-down Google map is mounted underneath
// purely as a geographic backdrop and kept in sync with this layer's camera;
// without a key the layer draws its own light graticule and place labels.

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Flag, Maximize2, Pause, Play, RotateCcw } from "lucide-react";
import { decodePolyline, project, unproject } from "@/lib/geo";
import { duration as fmtDuration } from "@/lib/format";

export type MapStop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  subtitle?: string;
  note?: string;
  href?: string;
};

export type MapGeometry = {
  provider: string;
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  legs: { distanceMeters: number; durationSeconds: number; endIndex: number }[];
};

type Camera = { cx: number; cy: number; s: number };
type Size = { w: number; h: number };

const MAX_SCALE = 256 * 2 ** 13.5;
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;

// Low-detail style: no POIs, no transit, no road labels — just land, water,
// faint roads and town names, so the route stays the subject.
const LOW_DETAIL_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f6f1e7" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a8ea8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f6f1e7" }, { weight: 3 }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.neighborhood", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.land_parcel", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ebe3d3" }] },
  { featureType: "road.local", stylers: [{ visibility: "off" }] },
  { featureType: "road.arterial", stylers: [{ visibility: "simplified" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#e3d8c3" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#f1ecdf" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#cfe9e6" }] },
  { featureType: "water", elementType: "labels", stylers: [{ visibility: "off" }] },
];

type GoogleMap = { moveCamera(c: { center: { lat: number; lng: number }; zoom: number }): void };
type GoogleNS = { maps: { Map: new (el: HTMLElement, opts: Record<string, unknown>) => GoogleMap } };

let googleLoader: Promise<GoogleNS> | null = null;
function loadGoogle(key: string): Promise<GoogleNS> {
  if (googleLoader) return googleLoader;
  googleLoader = new Promise((resolve, reject) => {
    const w = window as unknown as { google?: GoogleNS; __stMapsReady?: () => void };
    if (w.google?.maps?.Map) return resolve(w.google);
    w.__stMapsReady = () => resolve(w.google!);
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__stMapsReady`;
    script.async = true;
    script.onerror = () => {
      googleLoader = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.appendChild(script);
  });
  return googleLoader;
}

function buildModel(stops: MapStop[], returnsToStart: boolean, geometry: MapGeometry) {
  const latlngs = decodePolyline(geometry.encodedPolyline);
  const n = latlngs.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const frac = new Float64Array(n);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = project(latlngs[i]);
    xs[i] = x;
    ys[i] = y;
    if (i > 0) total += Math.hypot(x - xs[i - 1], y - ys[i - 1]);
    frac[i] = total;
  }
  for (let i = 0; i < n; i++) frac[i] = total ? frac[i] / total : 0;

  // Waypoints: every stop, plus the start again when the trip loops back.
  const waypoints = returnsToStart ? [...stops, stops[0]] : stops;
  const wpIndex = waypoints.map((_, j) => (j === 0 ? 0 : Math.min(n - 1, geometry.legs[j - 1]?.endIndex ?? n - 1)));
  const wpFrac = wpIndex.map((i) => frac[i]);
  const pins = stops.map((s) => project([s.lat, s.lng]));
  return { n, xs, ys, frac, waypoints, wpIndex, wpFrac, pins };
}
type Model = ReturnType<typeof buildModel>;

function fitCamera(model: Model, size: Size, from: number, to: number, pinIdx: number[], compact: boolean): Camera {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const add = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  for (let i = from; i <= to; i++) add(model.xs[i], model.ys[i]);
  for (const j of pinIdx) add(model.pins[j][0], model.pins[j][1]);
  // Keeps the route clear of the faded edge, the summary card and the controls.
  const padX = compact ? 52 : 88;
  const padTop = compact ? 84 : 108;
  const padBottom = compact ? 96 : 120;
  const bw = Math.max(maxX - minX, 1e-7);
  const bh = Math.max(maxY - minY, 1e-7);
  const s = Math.min((size.w - padX * 2) / bw, (size.h - padTop - padBottom) / bh, MAX_SCALE);
  return {
    cx: (minX + maxX) / 2,
    // Shift the centre so the route sits in the padded box, not the full frame.
    cy: (minY + maxY) / 2 + (padBottom - padTop) / 2 / s,
    s,
  };
}

function pathD(model: Model, cam: Camera, size: Size, from: number, to: number): string {
  if (to <= from) return "";
  const ox = size.w / 2 - cam.cx * cam.s;
  const oy = size.h / 2 - cam.cy * cam.s;
  let d = "";
  for (let i = from; i <= to; i++) {
    d += `${i === from ? "M" : "L"}${(model.xs[i] * cam.s + ox).toFixed(1)} ${(model.ys[i] * cam.s + oy).toFixed(1)}`;
  }
  return d;
}

function pointAt(model: Model, t: number): [number, number] {
  const { frac, xs, ys, n } = model;
  if (t <= 0) return [xs[0], ys[0]];
  if (t >= 1) return [xs[n - 1], ys[n - 1]];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frac[mid] <= t) lo = mid;
    else hi = mid;
  }
  const span = frac[hi] - frac[lo];
  const k = span > 0 ? (t - frac[lo]) / span : 0;
  return [xs[lo] + (xs[hi] - xs[lo]) * k, ys[lo] + (ys[hi] - ys[lo]) * k];
}

const kmText = (m: number) => `${Math.round(m / 1000)} km`;
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export function RouteMap({
  stops,
  returnsToStart,
  geometry,
  context = [],
  startLabel = "Start",
  totals,
}: {
  stops: MapStop[];
  returnsToStart: boolean;
  geometry: MapGeometry;
  context?: { name: string; lat: number; lng: number }[];
  startLabel?: string;
  /** The agency's own published distance and drive time. When given, the map
   *  shows these (legs scaled to match) so it never disagrees with the fare. */
  totals?: { distanceKm?: number | null; durationMinutes?: number | null };
}) {
  const model = useMemo(() => buildModel(stops, returnsToStart, geometry), [stops, returnsToStart, geometry]);
  const lastWp = model.waypoints.length - 1;

  const frameRef = useRef<HTMLDivElement>(null);
  const googleElRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<GoogleMap | null>(null);
  const progressRef = useRef<SVGPathElement>(null);
  const haloRef = useRef<SVGPathElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);

  const tRef = useRef(0);
  const camRef = useRef<Camera | null>(null);
  const sizeRef = useRef<Size | null>(null);
  const dwellRef = useRef(0);
  const reachedRef = useRef(0);
  const startedRef = useRef(false);

  const [size, setSize] = useState<Size | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [reached, setReached] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [googleOn, setGoogleOn] = useState(false);

  // ── Size tracking ──────────────────────────────────────────────────────
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Draw the progress stroke and moving marker (imperative, per frame) ──
  const placeProgress = useCallback(() => {
    const cam = camRef.current;
    const sz = sizeRef.current;
    if (!cam || !sz) return;
    const t = tRef.current;
    const offset = String(1 - t);
    if (progressRef.current) progressRef.current.style.strokeDashoffset = offset;
    if (haloRef.current) haloRef.current.style.strokeDashoffset = offset;
    const [x, y] = pointAt(model, t);
    const sx = (x - cam.cx) * cam.s + sz.w / 2;
    const sy = (y - cam.cy) * cam.s + sz.h / 2;
    if (markerRef.current) {
      markerRef.current.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      markerRef.current.style.opacity = t > 0 && t < 1 ? "1" : "0";
    }
  }, [model]);

  useLayoutEffect(() => {
    camRef.current = camera;
    sizeRef.current = size;
    placeProgress();
    if (camera && googleMapRef.current) {
      const [lat, lng] = unproject([camera.cx, camera.cy]);
      googleMapRef.current.moveCamera({ center: { lat, lng }, zoom: Math.log2(camera.s / 256) });
    }
  }, [camera, size, placeProgress, googleOn]);

  // ── Camera: fit the whole route, or the leg leading to the selected stop ──
  useEffect(() => {
    if (!size) return;
    const compact = size.w < 560;
    let target: Camera;
    if (selected !== null && selected > 0) {
      const from = model.wpIndex[selected - 1];
      const to = model.wpIndex[selected];
      const pinIdx = [selected - 1, selected].map((j) => (j >= stops.length ? 0 : j));
      target = fitCamera(model, size, from, to, pinIdx, compact);
    } else {
      target = fitCamera(model, size, 0, model.n - 1, stops.map((_, j) => j), compact);
    }
    const start = camRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = !start || reduce ? 0 : 650;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = ms ? Math.min(1, (now - t0) / ms) : 1;
      const e = ease(k);
      setCamera(
        start && k < 1
          ? {
              cx: start.cx + (target.cx - start.cx) * e,
              cy: start.cy + (target.cy - start.cy) * e,
              // Interpolate zoom logarithmically so the motion feels even.
              s: Math.exp(Math.log(start.s) + (Math.log(target.s) - Math.log(start.s)) * e),
            }
          : target,
      );
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [size, selected, model, stops]);

  // ── Playback loop ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!playing) return;
    const travelMs = Math.min(17000, Math.max(8000, 6500 + (geometry.distanceMeters / 1000) * 22));
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (now >= dwellRef.current) {
        let t = tRef.current + dt / travelMs;
        const next = reachedRef.current + 1;
        if (next <= lastWp && t >= model.wpFrac[next]) {
          t = model.wpFrac[next];
          reachedRef.current = next;
          setReached(next);
          if (next < lastWp) dwellRef.current = now + 850; // pause briefly at each stop
        }
        tRef.current = Math.min(1, t);
        placeProgress();
        if (tRef.current >= 1) {
          reachedRef.current = lastWp;
          setReached(lastWp);
          setPlaying(false);
          setDone(true);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, model, lastWp, geometry.distanceMeters, placeProgress]);

  // ── Start when scrolled into view (or show the finished route if motion is reduced) ──
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || startedRef.current) return;
        startedRef.current = true;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          tRef.current = 1;
          reachedRef.current = lastWp;
          setReached(lastWp);
          setDone(true);
          placeProgress();
        } else {
          setPlaying(true);
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lastWp, placeProgress]);

  // ── Optional Google base map ───────────────────────────────────────────
  useEffect(() => {
    if (!GOOGLE_KEY || !googleElRef.current) return;
    let cancelled = false;
    loadGoogle(GOOGLE_KEY)
      .then((g) => {
        if (cancelled || !googleElRef.current) return;
        const cam = camRef.current;
        const [lat, lng] = cam ? unproject([cam.cx, cam.cy]) : [stops[0].lat, stops[0].lng];
        googleMapRef.current = new g.maps.Map(googleElRef.current, {
          center: { lat, lng },
          zoom: cam ? Math.log2(cam.s / 256) : 8,
          disableDefaultUI: true,
          gestureHandling: "none",
          keyboardShortcuts: false,
          clickableIcons: false,
          isFractionalZoomEnabled: true,
          backgroundColor: "#f6f1e7",
          ...(GOOGLE_MAP_ID ? { mapId: GOOGLE_MAP_ID } : { styles: LOW_DETAIL_STYLE }),
        });
        setGoogleOn(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [stops]);

  // ── Controls ───────────────────────────────────────────────────────────
  const restart = useCallback(() => {
    tRef.current = 0;
    reachedRef.current = 0;
    dwellRef.current = 0;
    setReached(0);
    setDone(false);
    setSelected(null);
    placeProgress();
    setPlaying(true);
  }, [placeProgress]);

  const toggle = () => {
    if (playing) return setPlaying(false);
    if (done || tRef.current >= 1) return restart();
    setSelected(null);
    setPlaying(true);
  };

  const jumpTo = (j: number) => {
    startedRef.current = true;
    setPlaying(false);
    tRef.current = model.wpFrac[j];
    reachedRef.current = j;
    dwellRef.current = 0;
    setReached(j);
    setDone(j === lastWp);
    setSelected(j);
    placeProgress();
  };

  // ── Derived drawing data ───────────────────────────────────────────────
  const ready = camera && size;
  const toScreen = (x: number, y: number): [number, number] =>
    ready ? [(x - camera.cx) * camera.s + size.w / 2, (y - camera.cy) * camera.s + size.h / 2] : [0, 0];

  const fullD = ready ? pathD(model, camera, size, 0, model.n - 1) : "";
  const legD =
    ready && selected !== null && selected > 0
      ? pathD(model, camera, size, model.wpIndex[selected - 1], model.wpIndex[selected])
      : "";

  // Pins that would overlap (e.g. two temples a kilometre apart) are fanned out sideways.
  const pinPos = model.pins.map(([x, y]) => toScreen(x, y));
  const pinShift = pinPos.map(() => 0);
  if (ready) {
    const used: number[] = [];
    pinPos.forEach(([x, y], j) => {
      const group = used.filter((k) => Math.hypot(pinPos[k][0] - x, pinPos[k][1] - y) < 26);
      if (group.length) {
        const members = [...group, j];
        members.forEach((k, order) => (pinShift[k] = (order - (members.length - 1) / 2) * 30));
      }
      used.push(j);
    });
  }

  const graticule: string[] = [];
  const places: { name: string; x: number; y: number }[] = [];
  if (ready && !googleOn) {
    const [latTop, lngLeft] = unproject([camera.cx - size.w / 2 / camera.s, camera.cy - size.h / 2 / camera.s]);
    const [latBottom, lngRight] = unproject([camera.cx + size.w / 2 / camera.s, camera.cy + size.h / 2 / camera.s]);
    const span = lngRight - lngLeft;
    const stepDeg = span > 6 ? 1 : span > 2.4 ? 0.5 : span > 0.8 ? 0.25 : span > 0.25 ? 0.1 : 0.02;
    for (let lng = Math.ceil(lngLeft / stepDeg) * stepDeg; lng < lngRight; lng += stepDeg) {
      const [x] = toScreen(...project([0, lng]));
      graticule.push(`M${x.toFixed(1)} 0V${size.h}`);
    }
    for (let lat = Math.ceil(latBottom / stepDeg) * stepDeg; lat < latTop; lat += stepDeg) {
      const [, y] = toScreen(...project([lat, 0]));
      graticule.push(`M0 ${y.toFixed(1)}H${size.w}`);
    }
    for (const c of context) {
      const [x, y] = toScreen(...project([c.lat, c.lng]));
      if (x < 16 || x > size.w - 90 || y < 60 || y > size.h - 70) continue;
      if (pinPos.some(([px, py]) => Math.hypot(px - x, py - y) < 54)) continue;
      if (places.some((p) => Math.abs(p.x - x) < 110 && Math.abs(p.y - y) < 18)) continue;
      places.push({ name: c.name.replace(/ \(.*\)| Sai Baba Temple| Railway Station| Temple| Caves/g, ""), x, y });
    }
  }

  const activeStop = selected !== null ? Math.min(selected, lastWp) : null;
  const distScale = totals?.distanceKm && geometry.distanceMeters > 0 ? (totals.distanceKm * 1000) / geometry.distanceMeters : 1;
  const timeScale = totals?.durationMinutes && geometry.durationSeconds > 0 ? (totals.durationMinutes * 60) / geometry.durationSeconds : 1;
  const totalKm = kmText(geometry.distanceMeters * distScale);
  const totalDrive = fmtDuration((geometry.durationSeconds * timeScale) / 60);
  const estimated = geometry.provider === "estimated";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div
        ref={frameRef}
        role="group"
        aria-label={`Route map: ${model.waypoints.map((w) => w.name).join(" to ")}`}
        className="relative h-[26rem] sm:h-[30rem] lg:h-[36rem]"
      >
        {/* Everything that is "map" lives in this layer. Without a Google base map it
            has no frame at all: its edges fade into the page. With one, it keeps a
            plain rounded edge so Google's logo and attribution stay fully visible. */}
        <div className={`absolute inset-0 ${googleOn ? "overflow-hidden rounded-[2rem]" : "map-dissolve"}`}>
        <div ref={googleElRef} className="absolute inset-0" aria-hidden="true" />
        {!googleOn && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#f8f3ea] bg-[radial-gradient(circle_at_20%_24%,#fffaf0_0,transparent_48%),radial-gradient(circle_at_80%_76%,#e6f4f0_0,transparent_46%),radial-gradient(circle_at_70%_18%,#fdeedd_0,transparent_40%)]"
          />
        )}

        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {graticule.length > 0 && <path d={graticule.join("")} stroke="#181E4B" strokeOpacity="0.055" strokeWidth="1" fill="none" />}
          {places.map((p) => (
            <g key={p.name} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
              <circle r="2.6" fill="#8A8EA8" fillOpacity="0.7" />
              <text x="8" y="4" fontSize="11" fill="#8A8EA8" fontFamily="var(--font-sans)">
                {p.name}
              </text>
            </g>
          ))}
          {/* planned route (always visible, faint) */}
          <path d={fullD} fill="none" stroke="#181E4B" strokeOpacity="0.16" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d={fullD} fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.2" strokeDasharray="1 9" strokeLinecap="round" />
          {/* travelled route */}
          <path
            ref={haloRef}
            d={fullD}
            pathLength={1}
            fill="none"
            stroke="#DF6951"
            strokeOpacity="0.22"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: "1 1", strokeDashoffset: 1 }}
          />
          <path
            ref={progressRef}
            d={fullD}
            pathLength={1}
            fill="none"
            stroke="#DF6951"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: "1 1", strokeDashoffset: 1 }}
          />
          {/* highlighted leg for the selected stop */}
          {legD && <path d={legD} fill="none" stroke="#F1A501" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />}
          {legD && <path d={legD} fill="none" stroke="#181E4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>

        {/* moving marker */}
        <div ref={markerRef} className="pointer-events-none absolute left-0 top-0 opacity-0" style={{ willChange: "transform" }} aria-hidden="true">
          <span className="absolute -left-4 -top-4 h-8 w-8 animate-pulse-ring rounded-full bg-amber/60" />
          <span className="absolute -left-[9px] -top-[9px] h-[18px] w-[18px] rounded-full border-[3px] border-white bg-amber shadow-soft" />
        </div>

        {/* stop pins */}
        {ready &&
          stops.map((s, j) => {
            const [x, y] = pinPos[j];
            const isStart = j === 0;
            // Nudge the name label sideways so it never runs into the faded edge.
            const label = s.name.replace(" Sai Baba Temple", "");
            const halfLabel = (label.length * 6.6 + 24) / 2;
            const edge = size.w < 560 ? 30 : 64;
            const px = x + pinShift[j];
            const labelNudge = Math.max(0, edge + halfLabel - px) - Math.max(0, px + halfLabel - (size.w - edge));
            const hit = reached >= j || (isStart && true);
            const current = selected === j || (selected === null && playing && reached === j && j > 0) || (isStart && selected === lastWp && returnsToStart);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpTo(j)}
                aria-label={`${isStart ? startLabel : `Stop ${j}`}: ${s.name}`}
                aria-pressed={selected === j}
                className="group absolute left-0 top-0 -ml-4 -mt-4 outline-offset-4"
                style={{ transform: `translate(${(x + pinShift[j]).toFixed(1)}px, ${y.toFixed(1)}px)`, zIndex: current ? 20 : 10 }}
              >
                {pinShift[j] !== 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-4 h-px bg-ink/40"
                    style={pinShift[j] > 0 ? { right: 16, width: pinShift[j] } : { left: 16, width: -pinShift[j] }}
                  />
                )}
                {current && <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full bg-coral/50" />}
                <span
                  className={`relative grid h-8 w-8 place-items-center rounded-full border-2 text-[0.8rem] font-bold transition-[background-color,color,transform,border-color] duration-300 group-hover:scale-110 ${
                    isStart
                      ? "border-white bg-ink text-white"
                      : hit
                        ? "border-white bg-coral text-white"
                        : "border-ink/25 bg-white text-ink"
                  } ${current ? "scale-110" : ""} shadow-soft`}
                >
                  {isStart ? <Flag className="h-3.5 w-3.5" aria-hidden="true" /> : j}
                </span>
                <span
                  className={`pointer-events-none absolute left-1/2 top-9 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-soft transition-opacity duration-200 ${
                    current || isStart ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                  }`}
                  style={labelNudge ? { marginLeft: labelNudge } : undefined}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* summary */}
        <div className="absolute left-5 top-5 sm:left-8 sm:top-8 flex items-center gap-4 rounded-2xl bg-white/92 px-4 py-2.5 text-sm shadow-soft backdrop-blur">
          <span>
            <span className="block text-[0.68rem] font-medium uppercase tracking-wider text-muted">Distance</span>
            <span className="font-semibold text-ink">{totalKm}</span>
          </span>
          <span className="h-8 w-px bg-line" aria-hidden="true" />
          <span>
            <span className="block text-[0.68rem] font-medium uppercase tracking-wider text-muted">Driving</span>
            <span className="font-semibold text-ink">{totalDrive}</span>
          </span>
        </div>

        {/* playback controls */}
        <div className="absolute inset-x-5 bottom-5 flex items-center gap-2 sm:inset-x-8 sm:bottom-8">
          <button type="button" onClick={toggle} className="btn btn-ink btn-sm h-11 rounded-full px-5">
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {playing ? "Pause" : done ? "Replay" : tRefLabel(reached, selected)}
          </button>
          <button type="button" onClick={restart} aria-label="Replay from the start" className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-soft hover:bg-lilac">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          {selected !== null && (
            <button type="button" onClick={() => setSelected(null)} className="btn btn-sm h-11 rounded-full bg-white px-4 text-ink shadow-soft hover:bg-lilac">
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Whole route
            </button>
          )}
          {estimated && (
            <span className="ml-auto hidden rounded-full bg-white/90 px-3 py-1.5 text-xs text-muted sm:block">Approximate path</span>
          )}
          {geometry.provider === "osrm" && (
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto hidden rounded-full bg-white/90 px-3 py-1.5 text-[0.68rem] text-muted hover:text-ink sm:block"
            >
              Roads © OpenStreetMap
            </a>
          )}
        </div>
      </div>

      {/* Stop list — also the accessible, text version of the route */}
      <ol className="relative self-start" aria-label="Route stops">
        {model.waypoints.map((w, j) => {
          const leg = j > 0 ? geometry.legs[j - 1] : null;
          const isReturn = returnsToStart && j === lastWp;
          const isStart = j === 0;
          const isReached = reached >= j;
          const isActive = activeStop === j;
          return (
            <li key={`${w.id}-${j}`} className="relative pb-2 pl-12 last:pb-0">
              {j < lastWp && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-[15px] top-8 w-0.5 transition-colors duration-500 ${reached > j ? "bg-coral" : "bg-line"}`}
                />
              )}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1 grid h-8 w-8 place-items-center rounded-full text-[0.8rem] font-bold transition-colors duration-300 ${
                  isStart || isReturn ? "bg-ink text-white" : isReached ? "bg-coral text-white" : "border-2 border-line bg-white text-ink"
                }`}
              >
                {isStart || isReturn ? <Flag className="h-3.5 w-3.5" /> : j}
              </span>
              <button
                type="button"
                onClick={() => jumpTo(j)}
                aria-current={isActive ? "step" : undefined}
                className={`block w-full rounded-2xl px-4 py-3 text-left transition-colors ${
                  isActive ? "bg-peach" : "hover:bg-lilac/70"
                }`}
              >
                {leg && (
                  <span className="mb-0.5 block text-xs font-medium text-teal-deep">
                    {kmText(leg.distanceMeters * distScale)} · {fmtDuration((leg.durationSeconds * timeScale) / 60)} drive
                  </span>
                )}
                <span className="block font-semibold text-ink">
                  {isReturn ? `Back to ${w.name.replace(" Sai Baba Temple", "")}` : w.name}
                </span>
                {!isReturn && w.subtitle && <span className="block text-sm text-body">{w.subtitle}</span>}
                {isActive && !isReturn && w.note && <span className="mt-2 block text-sm text-ink-soft">{w.note}</span>}
              </button>
              {isActive && !isReturn && w.href && (
                <Link href={w.href} className="ml-4 inline-block pb-2 text-sm font-medium text-coral hover:underline">
                  About {w.name} →
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function tRefLabel(reached: number, selected: number | null): string {
  return reached > 0 || selected !== null ? "Resume" : "Play route";
}
