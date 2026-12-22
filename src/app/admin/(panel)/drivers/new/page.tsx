import type { Metadata } from "next";
import { DriverForm } from "@/components/admin/DriverForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Add driver" };

export default async function NewDriverPage() {
  await requireAdmin("catalogue");
  const vehicles = await db.vehicle.findMany({
    where: { status: { not: "INACTIVE" } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, registrationNumber: true },
  });
  return (
    <>
      <PageHeader back={{ href: "/admin/drivers", label: "All drivers" }} title="Add driver" />
      <DriverForm
        driver={null}
        vehicles={vehicles.map((v) => ({ value: v.id, label: `${v.name} · ${v.registrationNumber}` }))}
        readOnly={false}
      />
    </>
  );
}
