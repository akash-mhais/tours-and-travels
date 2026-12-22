import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

/** Signed-in users have no business on the login page. */
async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session) redirect("/admin");
  return null;
}

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-amber" aria-hidden>
            <ShieldCheck size={24} />
          </span>
          <h1 className="text-2xl font-bold">Admin sign in</h1>
          <p className="mt-1 text-sm text-body">For agency staff only.</p>
        </div>
        <div className="rounded-2xl border border-line bg-paper p-6 shadow-soft">
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-xs text-muted">
          Forgotten your password? Ask an owner to reset it from Settings → Team.
        </p>
      </div>
    </main>
  );
}
