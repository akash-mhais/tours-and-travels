import { MessageCircle } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/lib/data";
import { phoneHref, whatsappHref } from "@/lib/format";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { company } = await getSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader name={company.shortName || company.name} phone={company.phone} phoneHref={phoneHref(company.phone)} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter company={company} />
      <a
        href={whatsappHref(company.whatsapp, "Hello, I would like to book a cab from Shirdi.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#1FA855] text-white shadow-card transition-transform hover:scale-105"
      >
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </a>
    </>
  );
}
