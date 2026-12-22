import Link from "next/link";
import type { Driver } from "@prisma/client";
import { saveDriver } from "@/lib/admin/actions/drivers";
import { DRIVER_STATUSES, options } from "@/lib/admin/constants";
import { dateInput } from "@/lib/admin/dates";
import type { Option } from "@/lib/admin/types";
import { ActionForm, FormFooter, SelectField, SubmitButton, TextAreaField, TextField } from "./form";
import { Panel } from "./ui";

export function DriverForm({
  driver: d,
  vehicles,
  readOnly,
}: {
  driver: Driver | null;
  vehicles: Option[];
  readOnly: boolean;
}) {
  return (
    <ActionForm
      action={saveDriver}
      hidden={d ? { id: d.id } : undefined}
      readOnly={readOnly}
      className="space-y-6"
      aria-label={d ? "Edit driver" : "New driver"}
    >
      <Panel title="Driver">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TextField label="Full name" name="name" required maxLength={120} defaultValue={d?.name ?? ""} autoComplete="off" />
          <TextField
            label="Mobile number"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            defaultValue={d?.phone ?? ""}
            hint="10-digit Indian mobile number. Shared with the customer once assigned."
            autoComplete="off"
          />
          <SelectField
            label="Status"
            name="status"
            options={options(DRIVER_STATUSES)}
            defaultValue={d?.status ?? "AVAILABLE"}
            hint="Only Available drivers can be assigned to bookings."
          />
          <TextField
            label="Driving licence number"
            name="licenceNumber"
            required
            maxLength={40}
            defaultValue={d?.licenceNumber ?? ""}
            spellCheck={false}
            autoCapitalize="characters"
          />
          <TextField
            label="Licence expiry"
            name="licenceExpiry"
            type="date"
            defaultValue={dateInput(d?.licenceExpiry)}
            hint="You will see a warning 30 days before it expires."
          />
          <SelectField
            label="Usual vehicle"
            name="assignedVehicleId"
            placeholder="No fixed vehicle"
            options={vehicles}
            defaultValue={d?.assignedVehicleId ?? ""}
          />
          <TextField
            label="Languages"
            name="languages"
            maxLength={120}
            defaultValue={d?.languages ?? "Marathi, Hindi"}
            className="sm:col-span-2 lg:col-span-3"
          />
          <TextAreaField
            label="Internal notes"
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={d?.notes ?? ""}
            className="sm:col-span-2 lg:col-span-3"
          />
        </div>
      </Panel>

      <FormFooter>
        <SubmitButton size="md">{d ? "Save driver" : "Add driver"}</SubmitButton>
        <Link href="/admin/drivers" className="btn btn-ghost">
          Cancel
        </Link>
      </FormFooter>
    </ActionForm>
  );
}
