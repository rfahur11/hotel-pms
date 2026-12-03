export default function BookingCodeLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="h-7 w-40 animate-pulse rounded bg-stone-200/80" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-stone-200" />
          </div>
          <div className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-stone-100" />
            ))}
          </div>
          <div className="h-36 animate-pulse rounded-xl bg-stone-100" />
        </div>
      </div>
    </div>
  );
}
