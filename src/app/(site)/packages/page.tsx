import type { Metadata } from "next";
import { PackageListing } from "@/components/PackageListing";
import { getPackages } from "@/lib/data";

export const metadata: Metadata = {
  title: "All tour packages from Shirdi",
  description: "Every sightseeing and pilgrimage package we run from Shirdi, with routes, itineraries and per-vehicle prices.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage() {
  const packages = await getPackages();
  return (
    <PackageListing
      eyebrow="All packages"
      title="Tours and yatras from Shirdi"
      intro="Every ready-made trip we run, from a four-hour local darshan to a four-day pilgrimage circuit."
      packages={packages}
      other={{ href: "/cabs", label: "Outstation cabs" }}
    />
  );
}
