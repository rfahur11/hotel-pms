export default function BookingLookupLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-xl px-6 py-16">
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="h-6 w-48 animate-pulse rounded bg-stone-200/80" />
          <div className="h-4 w-72 animate-pulse rounded bg-stone-100" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-stone-100" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-stone-100" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-stone-200" />
        </div>
      </div>
    </div>
  );
}
