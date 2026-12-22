import type { Metadata } from "next";
import { PackageListing } from "@/components/PackageListing";
import { getPackages } from "@/lib/data";

export const metadata: Metadata = {
  title: "Pilgrimage packages from Shirdi — Shani Shingnapur, Trimbakeshwar, Jyotirlinga tours",
  description:
    "Devotional tours from Shirdi by private cab: Shani Shingnapur darshan, Trimbakeshwar and Nashik, Grishneshwar and Ellora, and multi-day Jyotirlinga yatras.",
  alternates: { canonical: "/pilgrimage" },
};

export default async function PilgrimagePage() {
  const packages = await getPackages("PILGRIMAGE");
  return (
    <PackageListing
      eyebrow="Devotional tours"
      title={
        <>
          Pilgrimage <span className="squiggle">packages</span> from Shirdi
        </>
      }
      intro="Complete your darshan across Maharashtra with a private vehicle and a driver who knows the temple timings, parking and the quietest hours to visit."
      packages={packages}
      other={{ href: "/sightseeing", label: "Sightseeing tours" }}
    />
  );
}
