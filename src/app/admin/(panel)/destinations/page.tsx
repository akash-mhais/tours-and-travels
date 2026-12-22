import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Plus } from "lucide-react";
import { ToggleSwitch } from "@/components/admin/form";
import { ActiveBadge, Badge, DataTable, EmptyState, Notice, PageHeader, Panel, RowLink, Td, Th } from "@/components/admin/ui";
import { setDestinationFlag } from "@/lib/admin/actions/destinations";
import { humanize } from "@/lib/admin/constants";
import { first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { duration, km } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Destinations" };

export default async function DestinationsPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const deleted = first((await searchParams).deleted) === "1";

  const destinations = await db.destination.findMany({
    orderBy: [{ sortOrder: "asc" }, { distanceFromShirdiKm: "asc" }, { name: "asc" }],
    include: { _count: { select: { packageStops: true, routesFrom: true, routesTo: true, images: true } } },
  });

  return (
    <>
      <PageHeader
        title="Destinations"
        description="Temples, sights, cities, airports and stations. Packages and routes are built from these places."
        actions={
          canEdit ? (
            <Link href="/admin/destinations/new" className="btn btn-sm btn-primary">
              <Plus size={15} aria-hidden />
              New destination
            </Link>
          ) : null
        }
      />
      {deleted ? <Notice tone="success">Destination deleted.</Notice> : null}
      {!canEdit ? <Notice>You have read-only access to the catalogue.</Notice> : null}

      <Panel padded={false}>
        {destinations.length === 0 ? (
          <EmptyState
            icon={<MapPin size={20} />}
            title="No destinations yet"
            action={
              canEdit ? (
                <Link href="/admin/destinations/new" className="btn btn-sm btn-primary">
                  Add the first destination
                </Link>
              ) : undefined
            }
          >
            Start with Shirdi itself, then add the places your cabs travel to.
          </EmptyState>
        ) : (
          <DataTable
            caption="Destinations"
            minWidth="54rem"
            head={
              <>
                <Th>Destination</Th>
                <Th>Category</Th>
                <Th className="text-right">From Shirdi</Th>
                <Th className="text-right">Used in</Th>
                <Th className="text-right">Photos</Th>
                <Th>Featured</Th>
                <Th>Active</Th>
              </>
            }
          >
            {destinations.map((d) => {
              const routes = d._count.routesFrom + d._count.routesTo;
              return (
                <tr key={d.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/destinations/${d.id}`}>{d.name}</RowLink>
                    <span className="block text-xs text-muted">
                      /{d.slug}
                      {d.isAttraction ? "" : " · not listed as an attraction"}
                    </span>
                  </Td>
                  <Td>
                    <Badge>{humanize(d.category)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    {km(d.distanceFromShirdiKm)}
                    <span className="block text-xs text-muted">{duration(d.travelTimeMinutes)}</span>
                  </Td>
                  <Td className="whitespace-nowrap text-right text-xs text-body">
                    {d._count.packageStops} package stop{d._count.packageStops === 1 ? "" : "s"}
                    <span className="block">
                      {routes} route{routes === 1 ? "" : "s"}
                    </span>
                  </Td>
                  <Td className="text-right tabular-nums">{d._count.images}</Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setDestinationFlag}
                        id={d.id}
                        checked={d.isFeatured}
                        extra={{ field: "isFeatured" }}
                        label={`${d.name}: featured`}
                      />
                    ) : (
                      <ActiveBadge active={d.isFeatured} on="Featured" off="No" />
                    )}
                  </Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setDestinationFlag}
                        id={d.id}
                        checked={d.isActive}
                        extra={{ field: "isActive" }}
                        label={`${d.name}: active on the website`}
                      />
                    ) : (
                      <ActiveBadge active={d.isActive} />
                    )}
                  </Td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Panel>
    </>
  );
}
