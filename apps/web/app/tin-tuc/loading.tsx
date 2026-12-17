import NewsHeader from "@/components/news/NewsHeader";

export default function NewsLoading() {
  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      <NewsHeader />
      <main className="flex-1 max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8 animate-pulse">
        <div className="h-44 sm:h-52 rounded-3xl bg-slate-200/80" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-[420px] rounded-3xl bg-slate-200/80" />
          <div className="lg:col-span-4 flex flex-col gap-3.5">
            <div className="flex-1 min-h-[120px] rounded-2xl bg-slate-200/70" />
            <div className="flex-1 min-h-[120px] rounded-2xl bg-slate-200/70" />
            <div className="flex-1 min-h-[120px] rounded-2xl bg-slate-200/70" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      </main>
    </div>
  );
}
