export default function BallroomLoading() {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <div className="h-16 border-b border-stone-200/80 bg-white/90" />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="aspect-[16/9] w-full animate-pulse rounded-3xl bg-stone-200/80" />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-stone-200 bg-white"
            />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
