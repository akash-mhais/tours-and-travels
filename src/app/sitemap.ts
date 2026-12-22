import type { MetadataRoute } from "next";
import { getDestinations, getPackages, getRoutes } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [destinations, packages, routes] = await Promise.all([getDestinations(), getPackages(), getRoutes()]);
  const paths = [
    "",
    "/destinations",
    "/sightseeing",
    "/pilgrimage",
    "/packages",
    "/cabs",
    "/rentals",
    "/transfers",
    "/book",
    "/contact",
    ...destinations.map((d) => `/destinations/${d.slug}`),
    ...packages.map((p) => `/packages/${p.slug}`),
    ...routes.map((r) => `/cabs/${r.slug}`),
  ];
  return paths.map((path) => ({ url: `${base}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.7 }));
}
