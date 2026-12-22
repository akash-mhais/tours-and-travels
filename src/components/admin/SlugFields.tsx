"use client";

import { useState } from "react";
import { slugify } from "@/lib/admin/constants";
import { SelectField, TextField } from "./form";

/**
 * Name/title input with a slug that follows it until the slug is edited by
 * hand. Existing records keep their slug unless it is changed deliberately.
 */
export function TitleSlugFields({
  titleLabel,
  titleName,
  defaultTitle = "",
  defaultSlug = "",
  slugHint,
  titleClassName,
  slugClassName,
}: {
  titleLabel: string;
  titleName: string;
  defaultTitle?: string;
  defaultSlug?: string;
  slugHint: string;
  titleClassName?: string;
  slugClassName?: string;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [slug, setSlug] = useState(defaultSlug);
  const [auto, setAuto] = useState(defaultSlug === "");

  return (
    <>
      <TextField
        label={titleLabel}
        name={titleName}
        required
        maxLength={140}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          if (auto) setSlug(slugify(event.target.value));
        }}
        className={titleClassName}
      />
      <TextField
        label="Slug"
        name="slug"
        required
        maxLength={120}
        value={slug}
        onChange={(event) => {
          setAuto(false);
          setSlug(event.target.value);
        }}
        onBlur={() => setSlug((current) => slugify(current))}
        hint={slugHint}
        spellCheck={false}
        autoCapitalize="none"
        className={slugClassName}
      />
    </>
  );
}

type Place = { id: string; name: string; slug: string };

/** Origin + destination selects with an automatic `<origin>-to-<destination>` slug. */
export function RouteEndpointFields({
  places,
  defaultOriginId = "",
  defaultDestinationId = "",
  defaultSlug = "",
}: {
  places: Place[];
  defaultOriginId?: string;
  defaultDestinationId?: string;
  defaultSlug?: string;
}) {
  const [originId, setOriginId] = useState(defaultOriginId);
  const [destinationId, setDestinationId] = useState(defaultDestinationId);
  const [slug, setSlug] = useState(defaultSlug);
  const [auto, setAuto] = useState(defaultSlug === "");

  const bySlug = (id: string) => places.find((p) => p.id === id)?.slug;
  const derive = (origin: string, destination: string) => {
    const from = bySlug(origin);
    const to = bySlug(destination);
    return from && to ? `${from}-to-${to}` : "";
  };
  const placeOptions = places.map((p) => ({ value: p.id, label: p.name }));

  return (
    <>
      <SelectField
        label="From"
        name="originId"
        required
        placeholder="Choose a place"
        options={placeOptions}
        value={originId}
        onChange={(event) => {
          setOriginId(event.target.value);
          if (auto) setSlug(derive(event.target.value, destinationId));
        }}
      />
      <SelectField
        label="To"
        name="destinationId"
        required
        placeholder="Choose a place"
        options={placeOptions}
        value={destinationId}
        onChange={(event) => {
          setDestinationId(event.target.value);
          if (auto) setSlug(derive(originId, event.target.value));
        }}
      />
      <TextField
        label="Slug"
        name="slug"
        required
        maxLength={120}
        value={slug}
        onChange={(event) => {
          setAuto(false);
          setSlug(event.target.value);
        }}
        onBlur={() => setSlug((current) => slugify(current))}
        hint="Used in the web address. Filled in from the two places; edit only if needed."
        spellCheck={false}
        autoCapitalize="none"
        className="sm:col-span-2"
      />
    </>
  );
}
