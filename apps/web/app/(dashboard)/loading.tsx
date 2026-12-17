export default function DashboardLoading() {
  return (
    <div className="w-full max-w-6xl mx-auto p-4 animate-pulse">
      <div className="rounded-xl bg-[#0a1520] border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/10 bg-[#162a40]/50 flex items-center justify-between gap-4">
          <div className="h-5 w-44 rounded bg-white/10" />
          <div className="flex gap-2">
            <div className="h-9 w-52 rounded-lg bg-white/10" />
            <div className="h-9 w-24 rounded-lg bg-white/10" />
          </div>
        </div>
        <div className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-lg bg-white/5" />
          ))}
        </div>
      </div>
    </div>
  );
}
