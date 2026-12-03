export default function RoomDetailLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="h-4 w-48 animate-pulse rounded bg-stone-200/80" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-stone-200/80" />
            <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-6">
              <div className="h-7 w-64 animate-pulse rounded bg-stone-200/80" />
              <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-stone-100" />
            </div>
          </div>
          <div className="h-96 animate-pulse rounded-2xl border border-stone-200 bg-white p-6" />
        </div>
      </div>
    </div>
  );
}
