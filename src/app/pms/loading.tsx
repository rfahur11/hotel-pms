export default function PmsLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="h-14 border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-9 w-80 max-w-full animate-pulse rounded-lg bg-slate-200/80" />
          <div className="h-9 w-48 animate-pulse rounded-lg bg-slate-200/80" />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-12 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
