import type { Metadata } from "next";
import { PageHero } from "@/components/cards";
import { TrackForm } from "@/components/TrackForm";

export const metadata: Metadata = {
  title: "Track my booking",
  description: "Check the status of your cab or tour booking with your reference and mobile number.",
  robots: { index: false },
};

export default function TrackPage() {
  return (
    <>
      <PageHero
        eyebrow="Booking status"
        title="Track my booking"
        intro="Enter the reference we showed you after booking, along with the mobile number you used."
      />
      <div className="container-site">
        <TrackForm />
      </div>
    </>
  );
}
