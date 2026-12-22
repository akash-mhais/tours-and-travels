import type { Metadata } from "next";
import { RouteForm } from "@/components/admin/RouteForm";
import { PageHeader } from "@/components/admin/ui";
import { routeFormLookups } from "@/lib/admin/lookups";
import { requireAdmin } from "@/lib/auth";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "New route" };

export default async function NewRoutePage() {
  await requireAdmin("catalogue");
  const { places, categories } = await routeFormLookups();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/routes", label: "All routes" }}
        title="New route"
        description="Each pair of places can have one route. Add the return direction as a separate route if you sell it."
      />
      <RouteForm route={null} places={places} categories={categories} readOnly={false} />
    </>
  );
}
