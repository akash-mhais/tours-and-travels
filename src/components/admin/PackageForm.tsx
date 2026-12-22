import Link from "next/link";
import type { Package, PackagePricing, PackageStop } from "@prisma/client";
import { savePackage } from "@/lib/admin/actions/packages";
import {
  ART_MOTIFS,
  ART_PALETTES,
  PACKAGE_TYPES,
  WEEKDAYS,
  options,
  optionsWith,
} from "@/lib/admin/constants";
import { dateInput } from "@/lib/admin/dates";
import type { Option } from "@/lib/admin/types";
import {
  ActionForm,
  CheckboxField,
  CheckboxGroup,
  FormFooter,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./form";
import { ImageField } from "./ImageField";
import { PackagePricingEditor, type SeasonInput } from "./PackagePricingEditor";
import { TitleSlugFields } from "./SlugFields";
import { StopsEditor } from "./StopsEditor";
import { Panel } from "./ui";

type Props = {
  pkg: (Package & { stops: PackageStop[]; pricing: PackagePricing[] }) | null;
  destinations: Option[];
  categories: { id: string; name: string; seats: number; isActive: boolean }[];
  readOnly: boolean;
};

/** Groups seasonal price rows (one per category) back into seasons. */
function groupSeasons(rows: PackagePricing[]): SeasonInput[] {
  const seasons = new Map<string, SeasonInput>();
  for (const row of rows) {
    if (!row.validFrom || !row.validTo) continue;
    const validFrom = dateInput(row.validFrom);
    const validTo = dateInput(row.validTo);
    const key = `${row.seasonLabel ?? ""}|${validFrom}|${validTo}`;
    const season = seasons.get(key) ?? { label: row.seasonLabel ?? "", validFrom, validTo, prices: {} };
    season.prices[row.vehicleCategoryId] = row.price;
    seasons.set(key, season);
  }
  return [...seasons.values()].sort((a, b) => a.validFrom.localeCompare(b.validFrom));
}

export function PackageForm({ pkg, destinations, categories, readOnly }: Props) {
  const base: Record<string, number> = {};
  for (const row of pkg?.pricing ?? []) if (!row.validFrom) base[row.vehicleCategoryId] = row.price;
  const stops = [...(pkg?.stops ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <ActionForm
      action={savePackage}
      hidden={pkg ? { id: pkg.id } : undefined}
      readOnly={readOnly}
      className="space-y-6"
      aria-label={pkg ? "Edit package" : "New package"}
    >
      <Panel title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <TitleSlugFields
            titleLabel="Title"
            titleName="title"
            defaultTitle={pkg?.title}
            defaultSlug={pkg?.slug}
            slugHint="Used in the web address: /packages/your-slug. Changing it breaks old links."
          />
          <SelectField label="Type" name="type" options={options(PACKAGE_TYPES)} defaultValue={pkg?.type ?? "PILGRIMAGE"} />
          <SelectField
            label="Starts from"
            name="startLocationId"
            required
            placeholder="Choose a place"
            options={destinations}
            defaultValue={pkg?.startLocationId ?? ""}
          />
          <TextField
            label="Summary"
            name="summary"
            maxLength={300}
            defaultValue={pkg?.summary ?? ""}
            hint="One or two lines shown on package cards."
            className="sm:col-span-2"
          />
          <TextAreaField
            label="Description"
            name="description"
            rows={6}
            maxLength={6000}
            defaultValue={pkg?.description ?? ""}
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <Panel title="Duration and distance">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="Duration (hours)"
            name="durationHours"
            type="number"
            min={1}
            max={24}
            required
            defaultValue={pkg?.durationHours ?? 8}
            hint="For one-day trips."
          />
          <TextField
            label="Duration (days)"
            name="durationDays"
            type="number"
            min={1}
            max={30}
            required
            defaultValue={pkg?.durationDays ?? 1}
            hint="More than 1 makes it a multi-day tour."
          />
          <TextField
            label="Total distance (km)"
            name="totalDistanceKm"
            type="number"
            min={0}
            step="0.1"
            required
            defaultValue={pkg?.totalDistanceKm ?? 0}
          />
          <TextField
            label="Driving time (minutes)"
            name="driveMinutes"
            type="number"
            min={0}
            required
            defaultValue={pkg?.driveMinutes ?? 0}
          />
          <CheckboxField
            label="Returns to the starting point"
            name="returnsToStart"
            defaultChecked={pkg?.returnsToStart ?? true}
            hint="Untick for one-way circuits that end elsewhere."
            className="sm:col-span-2 lg:col-span-4"
          />
        </div>
      </Panel>

      <Panel title="Itinerary" description="Stops are visited in this order. Optional stops are offered to customers as paid add-ons.">
        <StopsEditor
          name="stops"
          variant="package"
          destinations={destinations}
          initial={stops.map((stop) => ({
            id: stop.id,
            destinationId: stop.destinationId,
            dayNumber: stop.dayNumber,
            stayMinutes: stop.stayMinutes,
            note: stop.note,
            isOptional: stop.isOptional,
            extraCharge: stop.extraCharge,
          }))}
        />
      </Panel>

      <Panel title="Pricing">
        <PackagePricingEditor
          name="pricing"
          categories={categories}
          initialBase={base}
          initialSeasons={groupSeasons(pkg?.pricing ?? [])}
        />
      </Panel>

      <Panel title="What is included">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextAreaField
            label="Inclusions"
            name="inclusions"
            rows={6}
            defaultValue={(pkg?.inclusions ?? []).join("\n")}
            hint="One per line."
          />
          <TextAreaField
            label="Exclusions"
            name="exclusions"
            rows={6}
            defaultValue={(pkg?.exclusions ?? []).join("\n")}
            hint="One per line."
          />
        </div>
      </Panel>

      <Panel title="Photo and illustration" description="The illustration is used wherever no photo has been added.">
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField label="Photo" name="imageUrl" defaultValue={pkg?.imageUrl} className="sm:col-span-2" />
          <TextField
            label="Photo credit"
            name="imageCredit"
            defaultValue={pkg?.imageCredit ?? ""}
            maxLength={120}
            hint="Photographer or source. Needed for photos you did not take yourself."
          />
          <TextField label="Photo licence" name="imageLicense" defaultValue={pkg?.imageLicense ?? ""} maxLength={60} hint="For example CC BY-SA 4.0." />
          <TextField
            label="Link to the original photo"
            name="imageSourceUrl"
            type="url"
            defaultValue={pkg?.imageSourceUrl ?? ""}
            className="sm:col-span-2"
          />
          <SelectField
            label="Illustration"
            name="artMotif"
            options={optionsWith(ART_MOTIFS, pkg?.artMotif)}
            defaultValue={pkg?.artMotif ?? "shrine"}
          />
          <SelectField
            label="Colour palette"
            name="artPalette"
            options={optionsWith(ART_PALETTES, pkg?.artPalette)}
            defaultValue={pkg?.artPalette ?? "dawn"}
          />
        </div>
      </Panel>

      <Panel title="Booking rules">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="Minimum notice (hours)"
            name="minAdvanceHours"
            type="number"
            min={0}
            max={720}
            required
            defaultValue={pkg?.minAdvanceHours ?? 6}
          />
          <TextField
            label="Maximum passengers"
            name="maxPassengers"
            type="number"
            min={1}
            max={60}
            required
            defaultValue={pkg?.maxPassengers ?? 17}
          />
          <TextField
            label="Earliest start (IST)"
            name="earliestStart"
            type="time"
            required
            defaultValue={pkg?.earliestStart ?? "05:00"}
          />
          <TextField
            label="Latest start (IST)"
            name="latestStart"
            type="time"
            required
            defaultValue={pkg?.latestStart ?? "14:00"}
          />
          <CheckboxGroup
            legend="Available on"
            name="availableDays"
            options={WEEKDAYS.map((day, index) => ({ value: String(index), label: day }))}
            defaultValues={(pkg?.availableDays ?? [0, 1, 2, 3, 4, 5, 6]).map(String)}
            className="sm:col-span-2 lg:col-span-4"
          />
        </div>
      </Panel>

      <Panel title="Visibility">
        <div className="grid gap-4 sm:grid-cols-3">
          <CheckboxField
            label="Active"
            name="isActive"
            defaultChecked={pkg?.isActive ?? true}
            hint="Shown on the website and bookable."
          />
          <CheckboxField
            label="Featured"
            name="isFeatured"
            defaultChecked={pkg?.isFeatured ?? false}
            hint="Highlighted on the home page."
          />
          <TextField
            label="Sort order"
            name="sortOrder"
            type="number"
            min={0}
            max={9999}
            required
            defaultValue={pkg?.sortOrder ?? 0}
            hint="Lower numbers appear first."
          />
        </div>
      </Panel>

      <FormFooter>
        <SubmitButton size="md">{pkg ? "Save package" : "Create package"}</SubmitButton>
        <Link href="/admin/packages" className="btn btn-ghost">
          Cancel
        </Link>
      </FormFooter>
    </ActionForm>
  );
}
