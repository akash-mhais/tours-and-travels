import type { Metadata } from "next";
import { PackageForm } from "@/components/admin/PackageForm";
import { PageHeader } from "@/components/admin/ui";
import { destinationOptions, vehicleCategoryList } from "@/lib/admin/lookups";
import { requireAdmin } from "@/lib/auth";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "New package" };

export default async function NewPackagePage() {
  await requireAdmin("catalogue");
  const [destinations, categories] = await Promise.all([destinationOptions(), vehicleCategoryList()]);
  return (
    <>
      <PageHeader
        back={{ href: "/admin/packages", label: "All packages" }}
        title="New package"
        description="Describe the tour, list its stops in order and set a price for each vehicle type."
      />
      <PackageForm pkg={null} destinations={destinations} categories={categories} readOnly={false} />
    </>
  );
}
