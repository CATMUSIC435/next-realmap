export default function InvitationLoading() {
  return (
    <main className="min-h-[calc(100dvh-4rem)] max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 animate-pulse">
      <div className="max-w-2xl mx-auto flex flex-col items-center gap-3 mb-10">
        <div className="h-7 w-44 rounded-full bg-white/10" />
        <div className="h-10 w-80 max-w-full rounded-xl bg-white/10" />
        <div className="h-4 w-96 max-w-full rounded bg-white/5" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl overflow-hidden bg-[#0e1e2e] border border-white/10 p-3 space-y-3"
          >
            <div className="aspect-square rounded-xl bg-white/5" />
            <div className="h-4 w-3/4 rounded bg-white/10" />
            <div className="h-3 w-1/2 rounded bg-white/5" />
          </div>
        ))}
      </div>
    </main>
  );
}
