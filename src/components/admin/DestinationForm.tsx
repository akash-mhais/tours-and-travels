import Link from "next/link";
import type { Destination, DestinationImage } from "@prisma/client";
import { saveDestination } from "@/lib/admin/actions/destinations";
import { ART_MOTIFS, ART_PALETTES, DESTINATION_CATEGORIES, options, optionsWith } from "@/lib/admin/constants";
import {
  ActionForm,
  CheckboxField,
  FormFooter,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "./form";
import { ImagesEditor } from "./ImagesEditor";
import { TitleSlugFields } from "./SlugFields";
import { Panel } from "./ui";

type Props = { destination: (Destination & { images: DestinationImage[] }) | null; readOnly: boolean };

export function DestinationForm({ destination: d, readOnly }: Props) {
  const images = [...(d?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <ActionForm
      action={saveDestination}
      hidden={d ? { id: d.id } : undefined}
      readOnly={readOnly}
      className="space-y-6"
      aria-label={d ? "Edit destination" : "New destination"}
    >
      <Panel title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <TitleSlugFields
            titleLabel="Name"
            titleName="name"
            defaultTitle={d?.name}
            defaultSlug={d?.slug}
            slugHint="Used in the web address: /destinations/your-slug. Changing it breaks old links."
          />
          <SelectField
            label="Category"
            name="category"
            options={options(DESTINATION_CATEGORIES)}
            defaultValue={d?.category ?? "TEMPLE"}
            hint="Airports and railway stations are used for transfers."
          />
          <TextField label="Tagline" name="tagline" maxLength={200} defaultValue={d?.tagline ?? ""} />
          <TextAreaField
            label="Description"
            name="description"
            rows={6}
            maxLength={6000}
            defaultValue={d?.description ?? ""}
            className="sm:col-span-2"
          />
          <TextField
            label="Best time to visit"
            name="bestTime"
            maxLength={200}
            defaultValue={d?.bestTime ?? ""}
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <Panel title="Location" description="Coordinates place the destination on route maps.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="Address"
            name="address"
            maxLength={300}
            defaultValue={d?.address ?? ""}
            className="sm:col-span-2 lg:col-span-4"
          />
          <TextField
            label="Latitude"
            name="latitude"
            type="number"
            min={-90}
            max={90}
            step="any"
            required
            defaultValue={d?.latitude}
            hint="Between -90 and 90, e.g. 19.7662"
          />
          <TextField
            label="Longitude"
            name="longitude"
            type="number"
            min={-180}
            max={180}
            step="any"
            required
            defaultValue={d?.longitude}
            hint="Between -180 and 180, e.g. 74.4770"
          />
          <TextField
            label="Google Place ID"
            name="googlePlaceId"
            maxLength={200}
            defaultValue={d?.googlePlaceId ?? ""}
            hint="Optional."
            className="sm:col-span-2"
          />
          <TextField
            label="Distance from Shirdi (km)"
            name="distanceFromShirdiKm"
            type="number"
            min={0}
            step="0.1"
            required
            defaultValue={d?.distanceFromShirdiKm ?? 0}
          />
          <TextField
            label="Travel time (minutes)"
            name="travelTimeMinutes"
            type="number"
            min={0}
            required
            defaultValue={d?.travelTimeMinutes ?? 0}
          />
          <TextField
            label="Visit duration (minutes)"
            name="visitDurationMinutes"
            type="number"
            min={0}
            required
            defaultValue={d?.visitDurationMinutes ?? 60}
          />
        </div>
      </Panel>

      <Panel title="Photos" description="The first photo is used as the cover.">
        <ImagesEditor name="images" initial={images.map((image) => ({ url: image.url, alt: image.alt, credit: image.credit, license: image.license, sourceUrl: image.sourceUrl ?? "" }))} />
        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <SelectField
            label="Illustration (when there is no photo)"
            name="artMotif"
            options={optionsWith(ART_MOTIFS, d?.artMotif)}
            defaultValue={d?.artMotif ?? "shrine"}
          />
          <SelectField
            label="Colour palette"
            name="artPalette"
            options={optionsWith(ART_PALETTES, d?.artPalette)}
            defaultValue={d?.artPalette ?? "dawn"}
          />
        </div>
      </Panel>

      <Panel title="Visibility">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CheckboxField
            label="Active"
            name="isActive"
            defaultChecked={d?.isActive ?? true}
            hint="Can be used on the website."
          />
          <CheckboxField
            label="Tourist attraction"
            name="isAttraction"
            defaultChecked={d?.isAttraction ?? true}
            hint="Listed on the Destinations page. Untick for plain pickup points."
          />
          <CheckboxField
            label="Featured"
            name="isFeatured"
            defaultChecked={d?.isFeatured ?? false}
            hint="Highlighted on the home page."
          />
          <TextField
            label="Sort order"
            name="sortOrder"
            type="number"
            min={0}
            max={9999}
            required
            defaultValue={d?.sortOrder ?? 0}
            hint="Lower numbers appear first."
          />
        </div>
      </Panel>

      <FormFooter>
        <SubmitButton size="md">{d ? "Save destination" : "Create destination"}</SubmitButton>
        <Link href="/admin/destinations" className="btn btn-ghost">
          Cancel
        </Link>
      </FormFooter>
    </ActionForm>
  );
}
