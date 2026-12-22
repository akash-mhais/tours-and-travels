import "server-only";
import { db } from "@/lib/db";
import type { Option } from "./types";

/** Destinations as select options. Inactive places stay selectable but are labelled. */
export async function destinationOptions(): Promise<Option[]> {
  const rows = await db.destination.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: { id: true, name: true, isActive: true },
  });
  return rows.map((d) => ({ value: d.id, label: d.isActive ? d.name : `${d.name} (inactive)` }));
}

export async function vehicleCategoryList() {
  return db.vehicleCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, seats: true, isActive: true },
  });
}

export async function vehicleCategoryOptions(): Promise<Option[]> {
  const rows = await vehicleCategoryList();
  return rows.map((c) => ({ value: c.id, label: c.isActive ? `${c.name} · ${c.seats} seats` : `${c.name} (inactive)` }));
}

/** Everything the route form needs: places with slugs and categories with their one-way rate. */
export async function routeFormLookups() {
  const [places, categories] = await Promise.all([
    db.destination.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isActive: true },
    }),
    db.vehicleCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, seats: true, isActive: true, oneWayPerKmRate: true },
    }),
  ]);
  return {
    places: places.map((p) => ({ id: p.id, slug: p.slug, name: p.isActive ? p.name : `${p.name} (inactive)` })),
    categories,
  };
}
