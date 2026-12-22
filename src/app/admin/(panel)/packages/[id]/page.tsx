import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/form";
import { PackageForm } from "@/components/admin/PackageForm";
import { ActiveBadge, Notice, PageHeader, Panel } from "@/components/admin/ui";
import { deletePackage } from "@/lib/admin/actions/packages";
import { destinationOptions, vehicleCategoryList } from "@/lib/admin/lookups";
import { first, idParam, type IdParams, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Edit package" };

export default async function EditPackagePage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const id = await idParam(params);
  const created = first((await searchParams).created) === "1";

  const [pkg, destinations, categories] = await Promise.all([
    db.package.findUnique({
      where: { id },
      include: { stops: true, pricing: true, _count: { select: { bookings: true } } },
    }),
    destinationOptions(),
    vehicleCategoryList(),
  ]);
  if (!pkg) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/packages", label: "All packages" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {pkg.title}
            <ActiveBadge active={pkg.isActive} />
          </span>
        }
        description={`/${pkg.slug} · ${pkg._count.bookings} booking${pkg._count.bookings === 1 ? "" : "s"}`}
      />
      {created ? <Notice tone="success">Package created. You can keep editing it here.</Notice> : null}

      <PackageForm pkg={pkg} destinations={destinations} categories={categories} readOnly={!canEdit} />

      {canEdit ? (
        <Panel
          title="Delete package"
          description="Only packages without bookings can be deleted. Otherwise untick Active to hide it from the website."
          className="mt-6"
        >
          <ConfirmButton
            action={deletePackage}
            fields={{ id: pkg.id }}
            confirm={`Delete "${pkg.title}" permanently?`}
            confirmLabel="Yes, delete"
          >
            Delete this package
          </ConfirmButton>
        </Panel>
      ) : null}
    </>
  );
}
