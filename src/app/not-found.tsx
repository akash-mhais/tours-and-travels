import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">This road doesn’t go anywhere</h1>
        <p className="mx-auto mt-4 max-w-md text-body">The page you were looking for has moved or no longer exists.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Back to home
          </Link>
          <Link href="/destinations" className="btn btn-outline">
            Places near Shirdi
          </Link>
        </div>
      </div>
    </main>
  );
}
