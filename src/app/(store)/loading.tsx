export default function StoreLoading() {
  return (
    <div className="container-page animate-pulse py-5 lg:py-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading page…</span>
      <div className="h-3 w-52 rounded bg-ink-100" />
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <div key={index} className="rounded-xl border border-ink-100 bg-white p-3">
            <div className="aspect-square rounded-lg bg-ink-100" />
            <div className="mt-3 h-3 w-4/5 rounded bg-ink-100" />
            <div className="mt-2 h-3 w-1/2 rounded bg-ink-100" />
            <div className="mt-3 h-8 rounded-lg bg-ink-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
