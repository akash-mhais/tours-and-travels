import type { Metadata } from "next";
import Link from "next/link";
import { Package as PackageIcon, Plus } from "lucide-react";
import { ToggleSwitch } from "@/components/admin/form";
import { ActiveBadge, Badge, DataTable, EmptyState, Notice, PageHeader, Panel, RowLink, Td, Th } from "@/components/admin/ui";
import { setPackageFlag } from "@/lib/admin/actions/packages";
import { humanize } from "@/lib/admin/constants";
import { first, type SearchParams } from "@/lib/admin/params";
import { can, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees, tripLength } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Packages" };

export default async function PackagesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireAdmin();
  const canEdit = can(session.role, "catalogue");
  const deleted = first((await searchParams).deleted) === "1";

  const packages = await db.package.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      _count: { select: { stops: true, bookings: true } },
      pricing: { where: { validFrom: null }, select: { price: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Packages"
        description="Sightseeing tours and pilgrimage packages offered on the website."
        actions={
          canEdit ? (
            <Link href="/admin/packages/new" className="btn btn-sm btn-primary">
              <Plus size={15} aria-hidden />
              New package
            </Link>
          ) : null
        }
      />
      {deleted ? <Notice tone="success">Package deleted.</Notice> : null}
      {!canEdit ? <Notice>You have read-only access to the catalogue.</Notice> : null}

      <Panel padded={false}>
        {packages.length === 0 ? (
          <EmptyState
            icon={<PackageIcon size={20} />}
            title="No packages yet"
            action={
              canEdit ? (
                <Link href="/admin/packages/new" className="btn btn-sm btn-primary">
                  Create the first package
                </Link>
              ) : undefined
            }
          >
            Packages combine destinations into a ready-made tour with a price per vehicle.
          </EmptyState>
        ) : (
          <DataTable
            caption="Packages"
            minWidth="56rem"
            head={
              <>
                <Th>Package</Th>
                <Th>Type</Th>
                <Th>Duration</Th>
                <Th className="text-right">Stops</Th>
                <Th className="text-right">From</Th>
                <Th className="text-right">Bookings</Th>
                <Th>Featured</Th>
                <Th>Active</Th>
              </>
            }
          >
            {packages.map((pkg) => {
              const fromPrice = pkg.pricing.length ? Math.min(...pkg.pricing.map((p) => p.price)) : null;
              return (
                <tr key={pkg.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/packages/${pkg.id}`}>{pkg.title}</RowLink>
                    <span className="block text-xs text-muted">/{pkg.slug}</span>
                  </Td>
                  <Td>
                    <Badge tone={pkg.type === "PILGRIMAGE" ? "warn" : "info"}>{humanize(pkg.type)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap">{tripLength(pkg.durationDays, pkg.durationHours)}</Td>
                  <Td className="text-right tabular-nums">{pkg._count.stops}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">{rupees(fromPrice)}</Td>
                  <Td className="text-right tabular-nums">{pkg._count.bookings}</Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setPackageFlag}
                        id={pkg.id}
                        checked={pkg.isFeatured}
                        extra={{ field: "isFeatured" }}
                        label={`${pkg.title}: featured`}
                      />
                    ) : (
                      <ActiveBadge active={pkg.isFeatured} on="Featured" off="No" />
                    )}
                  </Td>
                  <Td>
                    {canEdit ? (
                      <ToggleSwitch
                        action={setPackageFlag}
                        id={pkg.id}
                        checked={pkg.isActive}
                        extra={{ field: "isActive" }}
                        label={`${pkg.title}: active on the website`}
                      />
                    ) : (
                      <ActiveBadge active={pkg.isActive} />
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
