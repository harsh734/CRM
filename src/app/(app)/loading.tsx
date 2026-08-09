export default function AppLoading() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading page" role="status">
      <section className="border-b border-[#e5e8ef] pb-4">
        <div className="h-3 w-28 rounded-full bg-[#e5ebf3]" />
        <div className="mt-3 h-9 w-64 max-w-[70%] rounded-lg bg-[#dce5f0]" />
        <div className="mt-3 h-4 w-[32rem] max-w-full rounded-full bg-[#edf1f6]" />
      </section>

      <section className="rounded-[10px] border border-[var(--line)] bg-white p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-20 rounded-lg bg-[#f1f4f8]" />
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="flex items-center justify-between gap-4">
          <div className="h-7 w-48 rounded-lg bg-[#e5ebf3]" />
          <div className="h-9 w-32 rounded-lg bg-[#edf1f6]" />
        </div>
        <div className="mt-4 space-y-2">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-14 rounded-lg bg-[#f3f5f8]" />
          ))}
        </div>
      </section>
      <span className="sr-only">Loading the selected workspace</span>
    </div>
  );
}
