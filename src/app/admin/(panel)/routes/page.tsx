import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Route as RouteIcon } from "lucide-react";
import { ToggleSwitch } from "@/components/admin/form";
import { ActiveBadge, Badge, DataTable, EmptyState, Notice, PageHeader, Panel, RowLink, Td, Th } from "@/components/admin/ui";
import { setRouteFlag } from "@/lib/admin/actions/routes";
import { humanize } from "@/lib/admin/constants";
import { first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { duration, km, rupees } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Routes" };

export default async function RoutesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const deleted = first((await searchParams).deleted) === "1";

  const routes = await db.route.findMany({
    orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { distanceKm: "asc" }],
    include: {
      origin: { select: { name: true } },
      destination: { select: { name: true } },
      _count: { select: { stops: true, fares: true, bookings: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Routes"
        description="Fixed intercity, airport and railway routes with their distance, tolls and optional fixed fares."
        actions={
          canEdit ? (
            <Link href="/admin/routes/new" className="btn btn-sm btn-primary">
              <Plus size={15} aria-hidden />
              New route
            </Link>
          ) : null
        }
      />
      {deleted ? <Notice tone="success">Route deleted.</Notice> : null}
      {!canEdit ? <Notice>You have read-only access to the catalogue.</Notice> : null}

      <Panel padded={false}>
        {routes.length === 0 ? (
          <EmptyState
            icon={<RouteIcon size={20} />}
            title="No routes yet"
            action={
              canEdit ? (
                <Link href="/admin/routes/new" className="btn btn-sm btn-primary">
                  Create the first route
                </Link>
              ) : undefined
            }
          >
            Routes let customers book a cab between two places at a known fare.
          </EmptyState>
        ) : (
          <DataTable
            caption="Routes"
            minWidth="58rem"
            head={
              <>
                <Th>Route</Th>
                <Th>Kind</Th>
                <Th className="text-right">Distance</Th>
                <Th className="text-right">Toll / parking</Th>
                <Th className="text-right">Stops</Th>
                <Th>Fares</Th>
                <Th className="text-right">Bookings</Th>
                <Th>Popular</Th>
                <Th>Active</Th>
              </>
            }
          >
            {routes.map((route) => {
              const name = `${route.origin.name} → ${route.destination.name}`;
              return (
                <tr key={route.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/routes/${route.id}`}>{name}</RowLink>
                    <span className="block text-xs text-muted">/{route.slug}</span>
                  </Td>
                  <Td>
                    <Badge tone={route.kind === "INTERCITY" ? "neutral" : "info"}>{humanize(route.kind)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    {km(route.distanceKm)}
                    <span className="block text-xs text-muted">{duration(route.durationMinutes)}</span>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    {rupees(route.tollEstimate)}
                    <span className="block text-xs text-muted">{rupees(route.parkingEstimate)} parking</span>
                  </Td>
                  <Td className="text-right tabular-nums">{route._count.stops}</Td>
                  <Td className="text-xs text-body">
                    {route._count.fares ? `${route._count.fares} fixed` : "Calculated per km"}
                  </Td>
                  <Td className="text-right tabular-nums">{route._count.bookings}</Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setRouteFlag}
                        id={route.id}
                        checked={route.isPopular}
                        extra={{ field: "isPopular" }}
                        label={`${name}: popular`}
                      />
                    ) : (
                      <ActiveBadge active={route.isPopular} on="Popular" off="No" />
                    )}
                  </Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setRouteFlag}
                        id={route.id}
                        checked={route.isActive}
                        extra={{ field: "isActive" }}
                        label={`${name}: active on the website`}
                      />
                    ) : (
                      <ActiveBadge active={route.isActive} />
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
