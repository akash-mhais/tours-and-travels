/** Placeholder shown while a detail page's content streams in. */
export function PageSkeleton() {
  return (
    <div className="container-site animate-pulse pb-24 pt-10" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-48 rounded-full bg-line" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <div className="h-3 w-32 rounded-full bg-peach" />
          <div className="mt-4 h-12 w-4/5 rounded-2xl bg-line" />
          <div className="mt-3 h-12 w-3/5 rounded-2xl bg-line" />
          <div className="mt-6 h-4 w-full rounded-full bg-line/70" />
          <div className="mt-3 h-4 w-11/12 rounded-full bg-line/70" />
          <div className="mt-8 h-14 w-56 rounded-xl bg-peach" />
        </div>
        <div className="aspect-[4/3] rounded-[2.5rem] bg-peach/70" />
      </div>
      <div className="mt-14 h-[26rem] rounded-[2rem] bg-line/50" />
    </div>
  );
}
