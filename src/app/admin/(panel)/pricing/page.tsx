import type { Metadata } from "next";
import { ConfirmButton, ToggleSwitch } from "@/components/admin/form";
import { CategoryCreateForm, CategoryEditForm, PricingRuleForm, RentalPlanForm } from "@/components/admin/PricingForms";
import { ActiveBadge, Badge, DataTable, Disclosure, PageHeader, Panel, Td, Th } from "@/components/admin/ui";
import { deletePricingRule, setPricingRuleActive, setRentalPlanActive } from "@/lib/admin/actions/pricing";
import { SERVICE_SHORT, humanize } from "@/lib/admin/constants";
import { formatDateOnly } from "@/lib/admin/dates";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/format";

// Every admin page reads the signed-in session, so it renders per request
// instead of from a prefetched shell (see Next.js `instant` segment config).
export const instant = false;

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  await requireAdmin("pricing");

  const [categories, plans, rules] = await Promise.all([
    db.vehicleCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { vehicles: true } } },
    }),
    db.rentalPlan.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { prices: true } }),
    db.pricingRule.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: { vehicleCategory: { select: { name: true } } },
    }),
  ]);
  const categoryRefs = categories.map((c) => ({ id: c.id, name: c.name, isActive: c.isActive }));
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.isActive ? c.name : `${c.name} (inactive)` }));

  return (
    <>
      <PageHeader
        title="Pricing"
        description="Rates used to calculate every fare estimate on the website. Changes apply to new estimates immediately; existing bookings keep the fare they were quoted."
      />

      <div className="space-y-6">
        <Panel
          title="Vehicle category rates"
          description="Per-kilometre rates, minimum billing, driver allowance and local-rental overage for each vehicle type."
          padded={false}
        >
          {categories.length ? (
            <DataTable
              caption="Vehicle category rates"
              minWidth="62rem"
              head={
                <>
                  <Th>Category</Th>
                  <Th className="text-right">Seats</Th>
                  <Th className="text-right">Round trip</Th>
                  <Th className="text-right">One way</Th>
                  <Th className="text-right">Min km/day</Th>
                  <Th className="text-right">Min km one-way</Th>
                  <Th className="text-right">Driver/day</Th>
                  <Th className="text-right">Extra km</Th>
                  <Th className="text-right">Extra hr</Th>
                  <Th className="text-right">Waiting/hr</Th>
                  <Th>Status</Th>
                </>
              }
            >
              {categories.map((c) => (
                <tr key={c.id}>
                  <Td>
                    <span className="font-semibold">{c.name}</span>
                    <span className="block text-xs text-muted">
                      {c._count.vehicles} vehicle{c._count.vehicles === 1 ? "" : "s"} · {c.exampleModels || c.slug}
                    </span>
                  </Td>
                  <Td className="text-right tabular-nums">{c.seats}</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">₹{c.perKmRate}/km</Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">₹{c.oneWayPerKmRate}/km</Td>
                  <Td className="text-right tabular-nums">{c.minKmPerDay}</Td>
                  <Td className="text-right tabular-nums">{c.minKmOneWay}</Td>
                  <Td className="text-right tabular-nums">{rupees(c.driverAllowancePerDay)}</Td>
                  <Td className="text-right tabular-nums">₹{c.extraKmRate}</Td>
                  <Td className="text-right tabular-nums">₹{c.extraHourRate}</Td>
                  <Td className="text-right tabular-nums">₹{c.waitingChargePerHour}</Td>
                  <Td>
                    <ActiveBadge active={c.isActive} />
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <p className="px-5 py-4 text-sm text-body">No vehicle categories yet. Add the first one below.</p>
          )}
          <div className="space-y-3 border-t border-line p-5">
            {categories.map((c) => (
              <Disclosure key={c.id} summary={`Edit ${c.name}`} meta={`₹${c.perKmRate}/km · ₹${c.oneWayPerKmRate}/km one way`}>
                <CategoryEditForm category={c} />
              </Disclosure>
            ))}
            <Disclosure summary="Add a vehicle category" tone="add">
              <CategoryCreateForm />
            </Disclosure>
          </div>
        </Panel>

        <Panel
          title="Rental plans"
          description="Local hourly, half-day and full-day packages with a fixed price per vehicle category."
          padded={false}
        >
          {plans.length ? (
            <DataTable
              caption="Rental plans"
              minWidth="48rem"
              head={
                <>
                  <Th>Plan</Th>
                  <Th>Kind</Th>
                  <Th className="text-right">Hours</Th>
                  <Th className="text-right">Km</Th>
                  {categories.map((c) => (
                    <Th key={c.id} className="text-right">
                      {c.name}
                    </Th>
                  ))}
                  <Th>Active</Th>
                </>
              }
            >
              {plans.map((plan) => {
                const prices = new Map(plan.prices.map((p) => [p.vehicleCategoryId, p.price]));
                return (
                  <tr key={plan.id}>
                    <Td>
                      <span className="font-semibold">{plan.name}</span>
                      <span className="block text-xs text-muted">/{plan.slug}</span>
                    </Td>
                    <Td>
                      <Badge>{humanize(plan.kind)}</Badge>
                    </Td>
                    <Td className="text-right tabular-nums">{plan.hours}</Td>
                    <Td className="text-right tabular-nums">{plan.includedKm}</Td>
                    {categories.map((c) => (
                      <Td key={c.id} className="whitespace-nowrap text-right tabular-nums">
                        {plan.kind === "OUTSTATION" ? (
                          <span className="text-xs text-muted">per km</span>
                        ) : prices.has(c.id) ? (
                          rupees(prices.get(c.id))
                        ) : (
                          <span className="text-xs text-muted">on request</span>
                        )}
                      </Td>
                    ))}
                    <Td>
                      <ToggleSwitch
                        action={setRentalPlanActive}
                        id={plan.id}
                        checked={plan.isActive}
                        label={`${plan.name}: active on the website`}
                      />
                    </Td>
                  </tr>
                );
              })}
            </DataTable>
          ) : (
            <p className="px-5 py-4 text-sm text-body">No rental plans yet. Add the first one below.</p>
          )}
          <div className="space-y-3 border-t border-line p-5">
            {plans.map((plan) => (
              <Disclosure key={plan.id} summary={`Edit ${plan.name}`} meta={`${plan.hours} hrs · ${plan.includedKm} km`}>
                <RentalPlanForm plan={plan} categories={categoryRefs} />
              </Disclosure>
            ))}
            <Disclosure summary="Add a rental plan" tone="add">
              <RentalPlanForm plan={null} categories={categoryRefs} />
            </Disclosure>
          </div>
        </Panel>

        <Panel
          title="Pricing rules"
          description="Seasonal surcharges and discounts added on top of the calculated fare for trips starting within the rule's dates."
          padded={false}
        >
          {rules.length ? (
            <DataTable
              caption="Pricing rules"
              minWidth="52rem"
              head={
                <>
                  <Th>Rule</Th>
                  <Th className="text-right">Adjustment</Th>
                  <Th>Applies to</Th>
                  <Th>Dates</Th>
                  <Th>Active</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </>
              }
            >
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <Td>
                    <span className="font-semibold">{rule.name}</span>
                    {rule.description ? <span className="block text-xs text-muted">{rule.description}</span> : null}
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">
                    <Badge tone={rule.value < 0 ? "good" : "warn"}>
                      {rule.adjustment === "PERCENT"
                        ? `${rule.value > 0 ? "+" : ""}${rule.value}%`
                        : `${rule.value < 0 ? "− " : "+ "}${rupees(Math.abs(rule.value))}`}
                    </Badge>
                  </Td>
                  <Td className="text-xs text-body">
                    {rule.serviceTypes.length ? rule.serviceTypes.map((s) => SERVICE_SHORT[s]).join(", ") : "All services"}
                    <span className="block">{rule.vehicleCategory?.name ?? "All vehicle categories"}</span>
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-body">
                    {rule.startDate || rule.endDate
                      ? `${rule.startDate ? formatDateOnly(rule.startDate) : "Any time"} – ${rule.endDate ? formatDateOnly(rule.endDate) : "onwards"}`
                      : "Always"}
                  </Td>
                  <Td>
                    <ToggleSwitch
                      action={setPricingRuleActive}
                      id={rule.id}
                      checked={rule.isActive}
                      label={`${rule.name}: active`}
                    />
                  </Td>
                  <Td>
                    <ConfirmButton
                      action={deletePricingRule}
                      fields={{ id: rule.id }}
                      confirm={`Delete "${rule.name}"?`}
                      confirmLabel="Yes, delete"
                    >
                      Delete
                    </ConfirmButton>
                  </Td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <p className="px-5 py-4 text-sm text-body">No pricing rules. Fares are calculated from the rates above only.</p>
          )}
          <div className="space-y-3 border-t border-line p-5">
            {rules.map((rule) => (
              <Disclosure key={rule.id} summary={`Edit ${rule.name}`}>
                <PricingRuleForm rule={rule} categories={categoryOptions} />
              </Disclosure>
            ))}
            <Disclosure summary="Add a pricing rule" tone="add">
              <PricingRuleForm rule={null} categories={categoryOptions} />
            </Disclosure>
          </div>
        </Panel>
      </div>
    </>
  );
}
