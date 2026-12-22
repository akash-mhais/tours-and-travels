import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-paper p-8 text-center">
      <h1 className="text-xl font-bold">Not found</h1>
      <p className="mt-2 text-sm leading-relaxed text-body">
        This record does not exist, or it has been deleted.
      </p>
      <Link href="/admin" className="btn btn-sm btn-ink mt-5">
        Back to overview
      </Link>
    </div>
  );
}
