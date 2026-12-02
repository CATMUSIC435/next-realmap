export default function ProjectLoading() {
  return (
    <div className="relative h-screen w-screen bg-gray-100 overflow-hidden flex items-center justify-center">
      {/* Top-left back button skeleton */}
      <div className="absolute top-4 left-4 h-10 w-36 rounded-xl bg-white/80 animate-pulse shadow-sm" />

      {/* Center map spinner */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
        <p className="text-sm font-medium text-gray-500">Đang tải bản đồ dự án...</p>
      </div>

      {/* Bottom floating card skeleton */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[96%] max-w-[480px] h-20 rounded-2xl bg-white/90 animate-pulse shadow-xl border border-gray-100 p-4 flex items-center justify-between gap-3">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-40 bg-gray-200 rounded" />
          <div className="h-3 w-56 bg-gray-100 rounded" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-10 rounded-xl bg-blue-100" />
          <div className="h-10 w-10 rounded-xl bg-gray-100" />
          <div className="h-10 w-10 rounded-xl bg-gray-100" />
        </div>
      </div>
    </div>
  );
}
