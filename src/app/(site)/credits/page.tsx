import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageHero } from "@/components/cards";
import { ThemedPhoto } from "@/components/ThemedPhoto";
import { getPhotoCredits } from "@/lib/data";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Photographers and licences for the photographs used on this website.",
};

export default async function CreditsPage() {
  const photos = await getPhotoCredits();
  return (
    <>
      <PageHero
        eyebrow="Thank you"
        title="Photo credits"
        intro="The photographs of temples, caves and forts on this site were shared by the photographers below under open licences. Each one has been colour-toned to suit the site; nothing else about it has been changed."
      />
      <div className="container-site pt-16">
        {photos.length === 0 ? (
          <p className="text-body">No credited photographs are in use at the moment.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => (
              <li key={p.url} className="card-flat flex gap-4 p-4">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-2xl">
                  <ThemedPhoto src={p.url} alt="" className="h-full w-full" sizes="6rem" />
                </div>
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-ink">
                    {p.href ? (
                      <Link href={p.href} className="hover:text-coral">
                        {p.subject}
                      </Link>
                    ) : (
                      p.subject
                    )}
                  </p>
                  <p className="mt-1 text-body">
                    {p.credit ? `Photo by ${p.credit}` : "Photographer not recorded"}
                    {p.license ? ` · ${p.license}` : ""}
                  </p>
                  {p.sourceUrl && (
                    <a
                      href={p.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-medium text-coral hover:underline"
                    >
                      Original photo <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-10 max-w-3xl text-sm text-body">
          Photographs marked CC BY or CC BY-SA are used under Creative Commons licences, which ask that the photographer is
          credited and, for BY-SA, that adapted versions are shared under the same licence. If a photograph of yours appears
          here and the credit is wrong, please <Link href="/contact" className="font-medium text-coral hover:underline">tell us</Link> and
          we will correct it.
        </p>
        <p className="mt-4 max-w-3xl text-sm text-body">
          The road routes drawn on our maps come from{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="font-medium text-coral hover:underline">
            OpenStreetMap
          </a>{" "}
          data, © OpenStreetMap contributors, routed with the OSRM project.
        </p>
      </div>
    </>
  );
}
