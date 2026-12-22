import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationForm } from "@/components/admin/DestinationForm";
import { ConfirmButton } from "@/components/admin/form";
import { ActiveBadge, Notice, PageHeader, Panel } from "@/components/admin/ui";
import { deleteDestination } from "@/lib/admin/actions/destinations";
import { first, idParam, type IdParams, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Edit destination" };

export default async function EditDestinationPage({
  params,
  searchParams,
}: {
  params: IdParams;
  searchParams: SearchParams;
}) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const id = await idParam(params);
  const created = first((await searchParams).created) === "1";

  const destination = await db.destination.findUnique({ where: { id }, include: { images: true } });
  if (!destination) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/destinations", label: "All destinations" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {destination.name}
            <ActiveBadge active={destination.isActive} />
          </span>
        }
        description={`/${destination.slug}`}
      />
      {created ? <Notice tone="success">Destination created. You can keep editing it here.</Notice> : null}

      <DestinationForm destination={destination} readOnly={!canEdit} />

      {canEdit ? (
        <Panel
          title="Delete destination"
          description="A destination used by a package or route cannot be deleted. Untick Active to hide it instead."
          className="mt-6"
        >
          <ConfirmButton
            action={deleteDestination}
            fields={{ id: destination.id }}
            confirm={`Delete "${destination.name}" permanently?`}
            confirmLabel="Yes, delete"
          >
            Delete this destination
          </ConfirmButton>
        </Panel>
      ) : null}
    </>
  );
}
