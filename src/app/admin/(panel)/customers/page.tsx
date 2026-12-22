import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search, Users } from "lucide-react";
import { DataTable, EmptyState, PageHeader, Pagination, Panel, RowLink, Td, Th } from "@/components/admin/ui";
import { first, pageParam, type SearchParams } from "@/lib/admin/params";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Customers" };

const PAGE_SIZE = 25;

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin("bookings");
  const query = await searchParams;
  const q = first(query.q).slice(0, 80);
  const page = pageParam(query.page);

  const where: Prisma.CustomerWhereInput = {};
  if (q) {
    const digits = q.replace(/[^\d]/g, "");
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
    ];
  }

  const [total, customers] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: { select: { bookings: true } },
        bookings: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, reference: true, createdAt: true } },
      },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has made a booking request. Customers are created automatically from their phone number."
      />

      <Panel padded={false}>
        <Form action="/admin/customers" className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="min-w-[14rem] flex-1">
            <label htmlFor="customer-q" className="field-label">
              Search
            </label>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input
                id="customer-q"
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Name, phone or email"
                className="field py-2! pl-9! text-sm!"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-sm btn-ink">
            Search
          </button>
          {q ? (
            <Link href="/admin/customers" className="btn btn-sm btn-ghost">
              Clear
            </Link>
          ) : null}
        </Form>

        {customers.length === 0 ? (
          <EmptyState icon={<Users size={20} />} title={q ? "No customers match that search" : "No customers yet"}>
            {q ? "Check the spelling or try the last few digits of the phone number." : "Customers appear here after their first booking request."}
          </EmptyState>
        ) : (
          <DataTable
            caption="Customers"
            minWidth="44rem"
            head={
              <>
                <Th>Customer</Th>
                <Th>Phone</Th>
                <Th>Email / city</Th>
                <Th className="text-right">Bookings</Th>
                <Th>Last booking</Th>
              </>
            }
          >
            {customers.map((customer) => {
              const last = customer.bookings[0];
              return (
                <tr key={customer.id} className="hover:bg-lilac/30">
                  <Td>
                    <RowLink href={`/admin/customers/${customer.id}`}>{customer.name}</RowLink>
                    {customer.notes ? <span className="block max-w-[16rem] truncate text-xs text-muted">{customer.notes}</span> : null}
                  </Td>
                  <Td className="whitespace-nowrap">{customer.phone}</Td>
                  <Td className="text-xs text-body">
                    <span className="block break-all">{customer.email || "—"}</span>
                    {customer.city ? <span className="block">{customer.city}</span> : null}
                  </Td>
                  <Td className="text-right tabular-nums">{customer._count.bookings}</Td>
                  <Td className="whitespace-nowrap">
                    {last ? (
                      <>
                        <RowLink href={`/admin/bookings/${last.id}`}>{last.reference}</RowLink>
                        <span className="block text-xs text-muted">{formatDate(last.createdAt)}</span>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </Td>
                </tr>
              );
            })}
          </DataTable>
        )}

        <Pagination basePath="/admin/customers" params={{ q }} page={page} pageSize={PAGE_SIZE} total={total} />
      </Panel>
    </>
  );
}
