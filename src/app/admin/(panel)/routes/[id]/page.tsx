import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/form";
import { RouteForm } from "@/components/admin/RouteForm";
import { ActiveBadge, Notice, PageHeader, Panel } from "@/components/admin/ui";
import { deleteRoute } from "@/lib/admin/actions/routes";
import { routeFormLookups } from "@/lib/admin/lookups";
import { first, idParam, type IdParams, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Edit route" };

export default async function EditRoutePage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const id = await idParam(params);
  const created = first((await searchParams).created) === "1";

  const [route, lookups] = await Promise.all([
    db.route.findUnique({
      where: { id },
      include: {
        stops: true,
        fares: true,
        origin: { select: { name: true } },
        destination: { select: { name: true } },
        _count: { select: { bookings: true } },
      },
    }),
    routeFormLookups(),
  ]);
  if (!route) notFound();
  const name = `${route.origin.name} → ${route.destination.name}`;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/routes", label: "All routes" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {name}
            <ActiveBadge active={route.isActive} />
          </span>
        }
        description={`/${route.slug} · ${route._count.bookings} booking${route._count.bookings === 1 ? "" : "s"}`}
      />
      {created ? <Notice tone="success">Route created. You can keep editing it here.</Notice> : null}

      <RouteForm route={route} places={lookups.places} categories={lookups.categories} readOnly={!canEdit} />

      {canEdit ? (
        <Panel
          title="Delete route"
          description="Only routes without bookings can be deleted. Otherwise untick Active to hide it from the website."
          className="mt-6"
        >
          <ConfirmButton
            action={deleteRoute}
            fields={{ id: route.id }}
            confirm={`Delete the route ${name} permanently?`}
            confirmLabel="Yes, delete"
          >
            Delete this route
          </ConfirmButton>
        </Panel>
      ) : null}
    </>
  );
}
