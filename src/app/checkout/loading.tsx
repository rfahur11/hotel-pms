export default function CheckoutLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="h-7 w-56 animate-pulse rounded bg-stone-200/80" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-stone-100" />
            ))}
            <div className="h-12 animate-pulse rounded-lg bg-stone-200" />
          </div>
          <div className="h-80 animate-pulse rounded-2xl border border-stone-200 bg-white p-6" />
        </div>
      </div>
    </div>
  );
}
