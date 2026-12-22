import type { Metadata } from "next";
import { PackageListing } from "@/components/PackageListing";
import { getPackages } from "@/lib/data";

export const metadata: Metadata = {
  title: "Sightseeing tours from Shirdi — Ellora, Ajanta, Bhandardara, Nashik",
  description:
    "Day trips and short breaks from Shirdi by private cab: Shirdi local darshan, Ellora and Daulatabad, Bhandardara, Nashik and Ajanta.",
  alternates: { canonical: "/sightseeing" },
};

export default async function SightseeingPage() {
  const packages = await getPackages("SIGHTSEEING");
  return (
    <PackageListing
      eyebrow="Local sightseeing"
      title={
        <>
          <span className="squiggle">Sightseeing</span> tours around Shirdi
        </>
      }
      intro="World Heritage caves, hill forts, lakes and old temple towns — all within a day or two of Shirdi, with the route planned and the price fixed per vehicle."
      packages={packages}
      other={{ href: "/pilgrimage", label: "Pilgrimage packages" }}
    />
  );
}
