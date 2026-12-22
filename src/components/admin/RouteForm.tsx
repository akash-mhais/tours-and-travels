import Link from "next/link";
import type { Route, RouteFare, RouteStop } from "@prisma/client";
import { saveRoute } from "@/lib/admin/actions/routes";
import { ROUTE_KINDS, options } from "@/lib/admin/constants";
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
import { RouteEndpointFields } from "./SlugFields";
import { StopsEditor } from "./StopsEditor";
import { Panel } from "./ui";

type Props = {
  route: (Route & { stops: RouteStop[]; fares: RouteFare[] }) | null;
  places: { id: string; name: string; slug: string }[];
  categories: { id: string; name: string; seats: number; isActive: boolean; oneWayPerKmRate: number }[];
  readOnly: boolean;
};

export function RouteForm({ route, places, categories, readOnly }: Props) {
  const stops = [...(route?.stops ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const fares = new Map((route?.fares ?? []).map((fare) => [fare.vehicleCategoryId, fare.oneWayFare]));
  const placeOptions: Option[] = places.map((p) => ({ value: p.id, label: p.name }));

  return (
    <ActionForm
      action={saveRoute}
      hidden={route ? { id: route.id } : undefined}
      readOnly={readOnly}
      className="space-y-6"
      aria-label={route ? "Edit route" : "New route"}
    >
      <Panel title="Route">
        <div className="grid gap-4 sm:grid-cols-2">
          <RouteEndpointFields
            places={places}
            defaultOriginId={route?.originId}
            defaultDestinationId={route?.destinationId}
            defaultSlug={route?.slug}
          />
          <SelectField
            label="Kind"
            name="kind"
            options={options(ROUTE_KINDS, { INTERCITY: "Intercity", AIRPORT: "Airport transfer", RAILWAY: "Railway transfer" })}
            defaultValue={route?.kind ?? "INTERCITY"}
            hint="Airport and railway routes appear under Transfers."
          />
          <TextField
            label="Distance (km, one way)"
            name="distanceKm"
            type="number"
            min={1}
            step="0.1"
            required
            defaultValue={route?.distanceKm}
          />
          <TextField
            label="Driving time (minutes, one way)"
            name="durationMinutes"
            type="number"
            min={1}
            required
            defaultValue={route?.durationMinutes}
          />
          <TextField
            label="Toll estimate (₹, one way)"
            name="tollEstimate"
            type="number"
            min={0}
            required
            defaultValue={route?.tollEstimate ?? 0}
            hint="For a car; larger vehicles use their category's toll factor."
          />
          <TextField
            label="Parking estimate (₹)"
            name="parkingEstimate"
            type="number"
            min={0}
            required
            defaultValue={route?.parkingEstimate ?? 0}
          />
          <TextAreaField
            label="Description"
            name="description"
            rows={3}
            maxLength={2000}
            defaultValue={route?.description ?? ""}
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <Panel title="Stops along the way" description="Optional. Intermediate places, in travelling order.">
        <StopsEditor
          name="stops"
          variant="route"
          destinations={placeOptions}
          initial={stops.map((stop) => ({ destinationId: stop.destinationId, note: stop.note }))}
        />
      </Panel>

      <Panel
        title="Fixed one-way fares"
        description="Optional. Leave a box blank and the fare is calculated from the distance and that category's per-km rate."
      >
        {categories.length === 0 ? (
          <p className="text-sm text-body">Add vehicle categories under Pricing first.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((category) => (
              <TextField
                key={category.id}
                label={`${category.name}${category.isActive ? "" : " (inactive)"}`}
                name={`fare:${category.id}`}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                placeholder="Calculated"
                defaultValue={fares.get(category.id) ?? ""}
                hint={`${category.seats} seats · otherwise ₹${category.oneWayPerKmRate}/km one way`}
              />
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Visibility">
        <div className="grid gap-4 sm:grid-cols-3">
          <CheckboxField label="Active" name="isActive" defaultChecked={route?.isActive ?? true} hint="Bookable on the website." />
          <CheckboxField
            label="Popular"
            name="isPopular"
            defaultChecked={route?.isPopular ?? false}
            hint="Shown among the popular routes."
          />
          <TextField
            label="Sort order"
            name="sortOrder"
            type="number"
            min={0}
            max={9999}
            required
            defaultValue={route?.sortOrder ?? 0}
            hint="Lower numbers appear first."
          />
        </div>
      </Panel>

      <FormFooter>
        <SubmitButton size="md">{route ? "Save route" : "Create route"}</SubmitButton>
        <Link href="/admin/routes" className="btn btn-ghost">
          Cancel
        </Link>
      </FormFooter>
    </ActionForm>
  );
}
