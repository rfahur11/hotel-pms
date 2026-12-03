export default function RoomsLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="space-y-3">
          <div className="h-3.5 w-32 animate-pulse rounded bg-stone-200/80" />
          <div className="h-9 w-72 animate-pulse rounded bg-stone-200/80" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-stone-200/70" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-4">
          <div className="h-12 animate-pulse rounded-lg bg-stone-100 sm:col-span-2" />
          <div className="h-12 animate-pulse rounded-lg bg-stone-100" />
          <div className="h-12 animate-pulse rounded-lg bg-stone-200" />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
            >
              <div className="aspect-[4/3] w-full animate-pulse bg-stone-200/80" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-44 animate-pulse rounded bg-stone-200/80" />
                <div className="h-3.5 w-full animate-pulse rounded bg-stone-100" />
                <div className="h-3.5 w-4/5 animate-pulse rounded bg-stone-100" />
                <div className="flex items-center justify-between pt-3">
                  <div className="h-6 w-28 animate-pulse rounded bg-stone-200/80" />
                  <div className="h-9 w-24 animate-pulse rounded-lg bg-stone-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
