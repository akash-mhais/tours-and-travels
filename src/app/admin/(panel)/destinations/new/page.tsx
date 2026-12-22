import type { Metadata } from "next";
import { DestinationForm } from "@/components/admin/DestinationForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "New destination" };

export default async function NewDestinationPage() {
  await requireAdmin("catalogue");
  return (
    <>
      <PageHeader
        back={{ href: "/admin/destinations", label: "All destinations" }}
        title="New destination"
        description="Add a place that packages, routes or transfers can use."
      />
      <DestinationForm destination={null} readOnly={false} />
    </>
  );
}
