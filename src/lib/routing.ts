import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";
import { decodePolyline, encodePolyline, haversine, simplify, type LatLng } from "./geo";

// Road geometry for a sequence of waypoints.
//
// Provider order:  Google Routes API  →  OSRM public demo server  →  estimate.
// Whatever answers first is simplified and stored in `route_geometries`, keyed
// by the ordered waypoint list. After that the directions provider is never
// called again for the same itinerary: pages read the cached row and the
// browser animates locally from the cached coordinates.

export type RouteLeg = { distanceMeters: number; durationSeconds: number; endIndex: number };

export type RouteGeometryData = {
  provider: "google" | "osrm" | "estimated";
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  /** One entry per hop between consecutive waypoints; endIndex points into the decoded path. */
  legs: RouteLeg[];
};

type LegResult = { points: LatLng[]; distanceMeters: number; durationSeconds: number };

const TOLERANCE_DEG = 0.00035; // ≈ 35 m — plenty for an overview animation

function cacheKey(waypoints: LatLng[]): string {
  const text = waypoints.map(([lat, lng]) => `${lat.toFixed(5)},${lng.toFixed(5)}`).join(";");
  return createHash("sha1").update(text).digest("hex");
}

async function fetchGoogle(waypoints: LatLng[], key: string): Promise<LegResult[]> {
  const point = ([latitude, longitude]: LatLng) => ({ location: { latLng: { latitude, longitude } } });
  const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      // Field mask keeps the response (and the billing SKU) minimal.
      "X-Goog-FieldMask": "routes.legs.distanceMeters,routes.legs.duration,routes.legs.polyline.encodedPolyline",
    },
    body: JSON.stringify({
      origin: point(waypoints[0]),
      destination: point(waypoints[waypoints.length - 1]),
      intermediates: waypoints.slice(1, -1).map(point),
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
      polylineQuality: "OVERVIEW",
      regionCode: "IN",
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Google Routes API responded ${res.status}`);
  const data = (await res.json()) as {
    routes?: { legs: { distanceMeters?: number; duration?: string; polyline: { encodedPolyline: string } }[] }[];
  };
  const legs = data.routes?.[0]?.legs;
  if (!legs?.length) throw new Error("Google Routes API returned no route");
  return legs.map((leg) => ({
    points: decodePolyline(leg.polyline.encodedPolyline),
    distanceMeters: leg.distanceMeters ?? 0,
    durationSeconds: parseInt(leg.duration ?? "0", 10) || 0,
  }));
}

async function fetchOsrm(waypoints: LatLng[]): Promise<LegResult[]> {
  const legs: LegResult[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [a, b] = [waypoints[i], waypoints[i + 1]];
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=polyline`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`OSRM responded ${res.status}`);
    const data = (await res.json()) as {
      code: string;
      routes?: { geometry: string; distance: number; duration: number }[];
    };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route) throw new Error("OSRM returned no route");
    legs.push({
      points: decodePolyline(route.geometry),
      distanceMeters: Math.round(route.distance),
      // OSRM's free-flow speeds are optimistic for Maharashtra state highways.
      durationSeconds: Math.round(route.duration * 1.25),
    });
  }
  return legs;
}

/** Gently curved stand-in path used only when no directions provider is reachable. */
function estimateLegs(waypoints: LatLng[]): LegResult[] {
  const legs: LegResult[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [a, b] = [waypoints[i], waypoints[i + 1]];
    const seed = Math.abs(Math.sin(a[0] * 12.9898 + b[1] * 78.233) * 43758.5453) % 1;
    const bend = (seed - 0.5) * 0.24;
    const dLat = b[0] - a[0];
    const dLng = b[1] - a[1];
    const ctrl: LatLng = [(a[0] + b[0]) / 2 - dLng * bend, (a[1] + b[1]) / 2 + dLat * bend];
    const points: LatLng[] = [];
    const steps = 48;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      const wobble = Math.sin(t * Math.PI * 5 + seed * 6) * 0.012 * Math.sin(t * Math.PI);
      points.push([
        u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0] - dLng * wobble,
        u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1] + dLat * wobble,
      ]);
    }
    const distanceMeters = Math.round(haversine(a, b) * 1.28);
    legs.push({ points, distanceMeters, durationSeconds: Math.round(distanceMeters / (48 / 3.6)) });
  }
  return legs;
}

function assemble(provider: RouteGeometryData["provider"], legs: LegResult[]): RouteGeometryData {
  const path: LatLng[] = [];
  const outLegs: RouteLeg[] = [];
  for (const leg of legs) {
    const pts = provider === "estimated" ? leg.points : simplify(leg.points, TOLERANCE_DEG);
    // Skip the first point of later legs — it duplicates the previous leg's end.
    path.push(...(path.length ? pts.slice(1) : pts));
    outLegs.push({ distanceMeters: leg.distanceMeters, durationSeconds: leg.durationSeconds, endIndex: path.length - 1 });
  }
  return {
    provider,
    encodedPolyline: encodePolyline(path),
    distanceMeters: outLegs.reduce((s, l) => s + l.distanceMeters, 0),
    durationSeconds: outLegs.reduce((s, l) => s + l.durationSeconds, 0),
    legs: outLegs,
  };
}

export async function getRouteGeometry(waypoints: LatLng[]): Promise<RouteGeometryData | null> {
  if (waypoints.length < 2) return null;
  const key = cacheKey(waypoints);

  const cached = await db.routeGeometry.findUnique({ where: { cacheKey: key } });
  if (cached) {
    return {
      provider: cached.provider as RouteGeometryData["provider"],
      encodedPolyline: cached.encodedPolyline,
      distanceMeters: cached.distanceMeters,
      durationSeconds: cached.durationSeconds,
      legs: cached.legs as RouteLeg[],
    };
  }

  let result: RouteGeometryData | null = null;
  const googleKey = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (googleKey) {
    try {
      result = assemble("google", await fetchGoogle(waypoints, googleKey));
    } catch (err) {
      console.warn("[routing] Google Routes failed:", (err as Error).message);
    }
  }
  if (!result && process.env.ALLOW_OSRM_FALLBACK !== "0") {
    try {
      result = assemble("osrm", await fetchOsrm(waypoints));
    } catch (err) {
      console.warn("[routing] OSRM failed:", (err as Error).message);
    }
  }
  if (!result) {
    // Not cached: the next request retries the real providers.
    return assemble("estimated", estimateLegs(waypoints));
  }

  await db.routeGeometry
    .upsert({
      where: { cacheKey: key },
      update: {},
      create: {
        cacheKey: key,
        provider: result.provider,
        encodedPolyline: result.encodedPolyline,
        distanceMeters: result.distanceMeters,
        durationSeconds: result.durationSeconds,
        legs: result.legs,
      },
    })
    .catch(() => {});
  return result;
}
