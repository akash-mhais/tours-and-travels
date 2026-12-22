import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { vehicleCategoryOptions } from "@/lib/admin/lookups";
import { requireAdmin } from "@/lib/auth";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Add vehicle" };

export default async function NewVehiclePage() {
  await requireAdmin("catalogue");
  const categories = await vehicleCategoryOptions();
  return (
    <>
      <PageHeader back={{ href: "/admin/fleet", label: "All vehicles" }} title="Add vehicle" />
      <VehicleForm vehicle={null} categories={categories} readOnly={false} />
    </>
  );
}
