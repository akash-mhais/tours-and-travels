import type { PricingRule, RentalPlan, RentalPlanPrice, VehicleCategory } from "@prisma/client";
import {
  createVehicleCategory,
  savePricingRule,
  saveRentalPlan,
  updateVehicleCategory,
} from "@/lib/admin/actions/pricing";
import { ADJUSTMENTS, ART_KEYS, RENTAL_KINDS, SERVICE_SHORT, SERVICE_TYPES, options } from "@/lib/admin/constants";
import { dateInput } from "@/lib/admin/dates";
import type { Option } from "@/lib/admin/types";
import {
  ActionForm,
  CheckboxField,
  CheckboxGroup,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./form";
import { TitleSlugFields } from "./SlugFields";

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-4";

// ── Vehicle category rates ───────────────────────────────────────────────────

function RateFields({ c }: { c: VehicleCategory | null }) {
  return (
    <>
      <TextField label="Seats" name="seats" type="number" min={1} max={60} required defaultValue={c?.seats ?? 4} />
      <TextField label="Luggage (bags)" name="luggage" type="number" min={0} max={60} required defaultValue={c?.luggage ?? 2} />
      <TextField
        label="Example models"
        name="exampleModels"
        maxLength={200}
        defaultValue={c?.exampleModels ?? ""}
        hint="e.g. Swift Dzire, Etios"
        className="sm:col-span-2"
      />
      <TextField
        label="Description"
        name="description"
        maxLength={300}
        defaultValue={c?.description ?? ""}
        className="sm:col-span-2 lg:col-span-4"
      />
      <TextField
        label="Round-trip rate (₹/km)"
        name="perKmRate"
        type="number"
        min={1}
        required
        defaultValue={c?.perKmRate}
        hint="Round trips, multi-day and outstation."
      />
      <TextField
        label="One-way rate (₹/km)"
        name="oneWayPerKmRate"
        type="number"
        min={1}
        required
        defaultValue={c?.oneWayPerKmRate}
        hint="One-way drops and transfers."
      />
      <TextField
        label="Minimum km per day"
        name="minKmPerDay"
        type="number"
        min={0}
        required
        defaultValue={c?.minKmPerDay ?? 300}
        hint="Billed even if the trip is shorter."
      />
      <TextField
        label="Minimum km one-way"
        name="minKmOneWay"
        type="number"
        min={0}
        required
        defaultValue={c?.minKmOneWay ?? 80}
      />
      <TextField
        label="Driver allowance (₹/day)"
        name="driverAllowancePerDay"
        type="number"
        min={0}
        required
        defaultValue={c?.driverAllowancePerDay ?? 300}
      />
      <TextField
        label="Toll factor"
        name="tollFactor"
        type="number"
        min={0}
        max={10}
        step="0.05"
        required
        defaultValue={c?.tollFactor ?? 1}
        hint="1 for cars; higher for vehicles that pay more toll."
      />
      <TextField
        label="Extra km (₹/km)"
        name="extraKmRate"
        type="number"
        min={0}
        required
        defaultValue={c?.extraKmRate ?? 12}
        hint="Beyond a local rental plan."
      />
      <TextField
        label="Extra hour (₹/hr)"
        name="extraHourRate"
        type="number"
        min={0}
        required
        defaultValue={c?.extraHourRate ?? 150}
        hint="Beyond a local rental plan."
      />
      <TextField
        label="Waiting charge (₹/hr)"
        name="waitingChargePerHour"
        type="number"
        min={0}
        required
        defaultValue={c?.waitingChargePerHour ?? 150}
      />
      <TextField
        label="Sort order"
        name="sortOrder"
        type="number"
        min={0}
        max={9999}
        required
        defaultValue={c?.sortOrder ?? 0}
      />
      <CheckboxField
        label="Active"
        name="isActive"
        defaultChecked={c?.isActive ?? true}
        hint="Offered to customers when booking."
        className="self-center sm:col-span-2"
      />
    </>
  );
}

export function CategoryEditForm({ category }: { category: VehicleCategory }) {
  return (
    <ActionForm
      action={updateVehicleCategory}
      hidden={{ id: category.id }}
      className={GRID}
      aria-label={`Edit rates for ${category.name}`}
    >
      <TextField
        label="Name"
        name="name"
        required
        maxLength={80}
        defaultValue={category.name}
        className="sm:col-span-2 lg:col-span-4"
      />
      <RateFields c={category} />
      <div className="col-span-full">
        <SubmitButton>Save rates</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function CategoryCreateForm() {
  return (
    <ActionForm action={createVehicleCategory} resetOnSuccess className={GRID} aria-label="Add a vehicle category">
      <TitleSlugFields
        titleLabel="Name"
        titleName="name"
        slugHint="Short id used in web addresses, e.g. suv-7-seater. Cannot be changed later."
        titleClassName="sm:col-span-2"
      />
      <SelectField
        label="Icon"
        name="artKey"
        options={options(ART_KEYS)}
        defaultValue="sedan"
        hint="Vehicle drawing used on the website."
      />
      <RateFields c={null} />
      <div className="col-span-full">
        <SubmitButton>Add category</SubmitButton>
      </div>
    </ActionForm>
  );
}

// ── Rental plans ─────────────────────────────────────────────────────────────

type CategoryRef = { id: string; name: string; isActive: boolean };

export function RentalPlanForm({
  plan,
  categories,
}: {
  plan: (RentalPlan & { prices: RentalPlanPrice[] }) | null;
  categories: CategoryRef[];
}) {
  const prices = new Map((plan?.prices ?? []).map((p) => [p.vehicleCategoryId, p.price]));
  return (
    <ActionForm
      action={saveRentalPlan}
      hidden={plan ? { id: plan.id } : undefined}
      resetOnSuccess={!plan}
      className={GRID}
      aria-label={plan ? `Edit ${plan.name}` : "Add a rental plan"}
    >
      <TitleSlugFields
        titleLabel="Name"
        titleName="name"
        defaultTitle={plan?.name}
        defaultSlug={plan?.slug}
        slugHint="Short id used in web addresses."
        titleClassName="sm:col-span-2"
      />
      <SelectField
        label="Kind"
        name="kind"
        options={options(RENTAL_KINDS)}
        defaultValue={plan?.kind ?? "HOURLY"}
        hint="Outstation plans are billed per km, not by the prices below."
      />
      <TextField label="Hours included" name="hours" type="number" min={0} required defaultValue={plan?.hours ?? 4} />
      <TextField label="Km included" name="includedKm" type="number" min={0} required defaultValue={plan?.includedKm ?? 40} />
      <TextField label="Sort order" name="sortOrder" type="number" min={0} max={9999} required defaultValue={plan?.sortOrder ?? 0} />
      <CheckboxField label="Active" name="isActive" defaultChecked={plan?.isActive ?? true} className="self-center" />
      <TextField
        label="Description"
        name="description"
        maxLength={300}
        defaultValue={plan?.description ?? ""}
        className="sm:col-span-2 lg:col-span-4"
      />
      <fieldset className="col-span-full">
        <legend className="field-label">Price per vehicle category (₹)</legend>
        <p className="mb-3 text-xs text-muted">Leave blank where the plan is quoted on request.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <TextField
              key={category.id}
              label={`${category.name}${category.isActive ? "" : " (inactive)"}`}
              name={`price:${category.id}`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder="On request"
              defaultValue={prices.get(category.id) ?? ""}
            />
          ))}
        </div>
      </fieldset>
      <div className="col-span-full">
        <SubmitButton>{plan ? "Save plan" : "Add plan"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

// ── Pricing rules ────────────────────────────────────────────────────────────

export function PricingRuleForm({ rule, categories }: { rule: PricingRule | null; categories: Option[] }) {
  return (
    <ActionForm
      action={savePricingRule}
      hidden={rule ? { id: rule.id } : undefined}
      resetOnSuccess={!rule}
      className={GRID}
      aria-label={rule ? `Edit ${rule.name}` : "Add a pricing rule"}
    >
      <TextField
        label="Name"
        name="name"
        required
        maxLength={80}
        defaultValue={rule?.name ?? ""}
        hint="Shown to customers as a line in the fare, e.g. Festival surcharge."
        className="sm:col-span-2"
      />
      <SelectField
        label="Type"
        name="adjustment"
        options={options(ADJUSTMENTS, { PERCENT: "Percentage of the fare", FLAT: "Flat amount in ₹" })}
        defaultValue={rule?.adjustment ?? "PERCENT"}
      />
      <TextField
        label="Value"
        name="value"
        type="number"
        step={1}
        required
        defaultValue={rule?.value}
        hint="Use a negative number for a discount, e.g. -10."
      />
      <CheckboxGroup
        legend="Applies to services"
        name="serviceTypes"
        options={options(SERVICE_TYPES, SERVICE_SHORT)}
        defaultValues={rule?.serviceTypes ?? []}
        hint="Tick none to apply the rule to every service."
        className="col-span-full"
      />
      <SelectField
        label="Vehicle category"
        name="vehicleCategoryId"
        placeholder="All categories"
        options={categories}
        defaultValue={rule?.vehicleCategoryId ?? ""}
        className="sm:col-span-2"
      />
      <TextField
        label="Starts on"
        name="startDate"
        type="date"
        defaultValue={dateInput(rule?.startDate)}
        hint="Blank = no start limit."
      />
      <TextField
        label="Ends on"
        name="endDate"
        type="date"
        defaultValue={dateInput(rule?.endDate)}
        hint="Blank = no end limit."
      />
      <TextAreaField
        label="Internal description"
        name="description"
        rows={2}
        maxLength={300}
        defaultValue={rule?.description ?? ""}
        className="sm:col-span-2 lg:col-span-3"
      />
      <CheckboxField label="Active" name="isActive" defaultChecked={rule?.isActive ?? true} className="self-center" />
      <div className="col-span-full">
        <SubmitButton>{rule ? "Save rule" : "Add rule"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
