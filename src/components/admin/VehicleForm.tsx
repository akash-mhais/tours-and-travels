import Link from "next/link";
import type { Vehicle } from "@prisma/client";
import { saveVehicle } from "@/lib/admin/actions/fleet";
import { VEHICLE_STATUSES, options } from "@/lib/admin/constants";
import type { Option } from "@/lib/admin/types";
import {
  ActionForm,
  CheckboxField,
  FormFooter,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./form";
import { ImageField } from "./ImageField";
import { Panel } from "./ui";

export function VehicleForm({
  vehicle: v,
  categories,
  readOnly,
}: {
  vehicle: Vehicle | null;
  categories: Option[];
  readOnly: boolean;
}) {
  return (
    <ActionForm
      action={saveVehicle}
      hidden={v ? { id: v.id } : undefined}
      readOnly={readOnly}
      className="space-y-6"
      aria-label={v ? "Edit vehicle" : "New vehicle"}
    >
      <Panel title="Vehicle">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TextField
            label="Name"
            name="name"
            required
            maxLength={120}
            defaultValue={v?.name ?? ""}
            hint="Make and model, e.g. Toyota Innova Crysta"
          />
          <SelectField
            label="Category"
            name="categoryId"
            required
            placeholder="Choose a category"
            options={categories}
            defaultValue={v?.categoryId ?? ""}
            hint="Decides which bookings and rates this vehicle serves."
          />
          <TextField
            label="Registration number"
            name="registrationNumber"
            required
            maxLength={20}
            defaultValue={v?.registrationNumber ?? ""}
            hint="e.g. MH 17 AB 1234"
            autoCapitalize="characters"
            spellCheck={false}
          />
          <TextField label="Seats (passengers)" name="seats" type="number" min={1} max={60} required defaultValue={v?.seats ?? 4} />
          <TextField label="Luggage (bags)" name="luggage" type="number" min={0} max={60} required defaultValue={v?.luggage ?? 2} />
          <TextField label="Fuel type" name="fuelType" required maxLength={40} defaultValue={v?.fuelType ?? "Diesel"} />
          <SelectField
            label="Status"
            name="status"
            options={options(VEHICLE_STATUSES)}
            defaultValue={v?.status ?? "AVAILABLE"}
            hint="Only Available vehicles can be assigned to bookings."
          />
          <CheckboxField label="Air-conditioned" name="isAC" defaultChecked={v?.isAC ?? true} className="self-center" />
        </div>
      </Panel>

      <Panel title="Features and photo">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextAreaField
            label="Features"
            name="features"
            rows={5}
            defaultValue={(v?.features ?? []).join("\n")}
            hint="One per line, e.g. Push-back seats, Music system, Carrier."
          />
          <ImageField label="Photo" name="imageUrl" defaultValue={v?.imageUrl} />
          <TextAreaField
            label="Internal notes"
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={v?.notes ?? ""}
            hint="Insurance, permit or service reminders. Not shown on the website."
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <FormFooter>
        <SubmitButton size="md">{v ? "Save vehicle" : "Add vehicle"}</SubmitButton>
        <Link href="/admin/fleet" className="btn btn-ghost">
          Cancel
        </Link>
      </FormFooter>
    </ActionForm>
  );
}
