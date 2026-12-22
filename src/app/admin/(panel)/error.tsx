"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-paper p-8 text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#fde8e3] text-coral-deep" aria-hidden>
        <AlertTriangle size={20} />
      </span>
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm leading-relaxed text-body">
        This page could not be loaded. Nothing was changed. Try again, and if it keeps happening check that the
        database is running.
      </p>
      <button type="button" onClick={() => retry()} className="btn btn-sm btn-ink mt-5">
        Try again
      </button>
    </div>
  );
}
