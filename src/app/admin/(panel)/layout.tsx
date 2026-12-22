import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { PageSkeleton } from "@/components/admin/ui";
import { ROLE_LABELS } from "@/lib/admin/constants";
import { navFor } from "@/lib/admin/nav";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/data";

/** Reads the session, so it streams in behind a Suspense boundary. */
async function Navigation() {
  const session = await requireAdmin();
  const settings = await getSettings();
  return (
    <AdminNav
      agency={settings.company.shortName || settings.company.name}
      user={{ name: session.name, email: session.email, roleLabel: ROLE_LABELS[session.role] }}
      items={navFor(session.role)}
    />
  );
}

function NavigationFallback() {
  return (
    <>
      <div className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-ink lg:block" aria-hidden />
      <div className="sticky top-0 z-30 h-16 bg-ink lg:hidden" aria-hidden />
    </>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-soft"
      >
        Skip to content
      </a>
      <Suspense fallback={<NavigationFallback />}>
        <Navigation />
      </Suspense>
      <div className="flex min-h-0 flex-1 flex-col lg:pl-64">
        <main id="admin-main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">
          <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
        </main>
      </div>
    </>
  );
}
