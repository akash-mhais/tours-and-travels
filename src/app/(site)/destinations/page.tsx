import type { Metadata } from "next";
import { PageHero } from "@/components/cards";
import { DestinationExplorer } from "@/components/DestinationExplorer";
import { getDestinations } from "@/lib/data";

export const metadata: Metadata = {
  title: "Places to visit near Shirdi — distance, travel time and tours",
  description:
    "Attractions around Shirdi with distance and drive time: Shani Shingnapur, Trimbakeshwar, Nashik, Saptashrungi, Bhandardara, Ellora, Grishneshwar and Ajanta.",
  alternates: { canonical: "/destinations" },
};

export default async function DestinationsPage() {
  const destinations = await getDestinations();
  const shirdi = destinations.find((d) => d.slug === "shirdi");
  return (
    <>
      <PageHero
        eyebrow="Around Shirdi"
        title={
          <>
            Places to visit <span className="squiggle">near Shirdi</span>
          </>
        }
        intro="Distances and drive times are measured from the Samadhi Mandir. Open a place to see the road there, or combine several into one trip."
      />
      <div className="container-site">
        <DestinationExplorer
          destinations={destinations}
          origin={[shirdi?.latitude ?? 19.7662, shirdi?.longitude ?? 74.477]}
        />
      </div>
    </>
  );
}
