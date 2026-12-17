"use client";
import { CrossZoneLink } from "@dxmd/ui/cross-zone-link";
import { DxmdLogo } from "@dxmd/ui/dxmd-logo";
import { FallbackImage } from "@dxmd/ui/fallback-image";
import { useMapStore } from "@/hooks/useMapStore";
import { Button } from "@dxmd/ui/button";
import { Input } from "@dxmd/ui/input";
import {
  Sparkles,
  X,
  RotateCcw,
  MapPin,
  PanelLeftOpen,
  PanelLeftClose,
  Heart,
  Scale,
  Navigation,
  Loader2,
  View,
  Ticket,
  Newspaper,
} from "lucide-react";
import { DEFAULT_PROJECT_IMAGE, haversineDistanceKm, getOptimizedThumbUrl } from "@dxmd/shared/utils";
import type { ProjectListItem } from "@dxmd/shared/types/project";

interface ProjectSidebarProps {
  filteredProjects: ProjectListItem[];
  totalCount: number;
  regions: string[];
  intentTags: string[];
  isLoading: boolean;
  isLocating: boolean;
  error: string | null;
  onRetry: () => void;
  onRequestNearMe: () => void;
}

const SMART_SUGGESTIONS = ["Ven sông", "Có 360°", "Nhà mẫu", "Bình Dương"];

export default function ProjectSidebar({
  filteredProjects,
  totalCount,
  regions,
  intentTags,
  isLoading,
  isLocating,
  error,
  onRetry,
  onRequestNearMe,
}: ProjectSidebarProps) {
  const {
    searchQuery,
    setSearchQuery,
    selectedRegion,
    setSelectedRegion,
    only360,
    setOnly360,
    onlyFavorites,
    setOnlyFavorites,
    sortByDistance,
    userCoords,
    favoriteIds,
    toggleFavorite,
    compareIds,
    toggleCompare,
    isSidebarOpen,
    setIsSidebarOpen,
    highlightedId,
    setHighlightedId,
    setSelectedProject,
    setIsSheetOpen,
  } = useMapStore();

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedRegion !== "Tất cả" ||
    only360 ||
    onlyFavorites;

  return (
    <>
      {/* Nút mở Sidebar khi bị ẩn */}
      <div
        className={`absolute top-4 left-4 z-10 transition-all duration-300 transform ${
          !isSidebarOpen
            ? "scale-100 opacity-100"
            : "scale-75 opacity-0 pointer-events-none"
        }`}
      >
        <Button
          variant="outline"
          className="bg-white/95 backdrop-blur-md shadow-lg rounded-xl h-11 px-3.5 border-gray-200/80 flex items-center gap-2 font-semibold text-gray-800"
          onClick={() => setIsSidebarOpen(true)}
          title="Hiện danh sách dự án"
        >
          <PanelLeftOpen className="w-4 h-4 text-blue-600" />
          <span className="text-xs sm:text-sm">
            Dự án {totalCount > 0 ? `(${filteredProjects.length})` : ""}
          </span>
        </Button>
      </div>

      {/* Mobile Dim Backdrop when Sidebar Drawer is open */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 z-20 bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Sidebar danh sách dự án */}
      <div
        className={`absolute inset-x-3 top-3 bottom-3 md:inset-x-auto md:top-4 md:left-4 md:bottom-4 md:w-[330px] z-30 transition-all duration-300 ease-in-out origin-left ${
          isSidebarOpen
            ? "translate-x-0 opacity-100"
            : "-translate-x-8 opacity-0 pointer-events-none scale-95"
        }`}
      >
        <div className="h-full bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-white/70">
          {/* Header + Smart Search */}
          <div className="p-3 sm:p-3.5 border-b border-gray-200/70 bg-white/70 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <DxmdLogo
                  variant="horizontal"
                  alt="DXMD Vietnam — Bản Đồ Bất Động Sản"
                  imgClassName="h-6 sm:h-7"
                />
                {!isLoading && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                    {filteredProjects.length}/{totalCount}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-8 w-8 text-gray-500 rounded-lg hover:bg-gray-200/60"
                onClick={() => setIsSidebarOpen(false)}
                title="Thu gọn danh sách"
              >
                <PanelLeftClose className="w-4 h-4" />
              </Button>
            </div>

            {/* AI Smart Search Input */}
            <div className="relative">
              <Sparkles className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                placeholder="VD: căn hộ ven sông Bình Dương, có 360..."
                className="pl-9 pr-8 bg-white shadow-sm border-gray-200 h-9 text-xs sm:text-sm rounded-xl"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  title="Xóa từ khóa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Detected AI Search Intent Tags or Quick Suggestions */}
            {intentTags.length > 0 ? (
              <div className="flex items-center gap-1 flex-wrap">
                {intentTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-full"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            ) : !searchQuery ? (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {SMART_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSearchQuery(s)}
                    className="whitespace-nowrap text-[10px] font-medium text-gray-500 bg-gray-100/80 hover:bg-blue-50 hover:text-blue-600 px-2 py-0.5 rounded-md transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Feature Action Pills: Near Me, 360°, Favorites */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={onRequestNearMe}
                disabled={isLocating}
                className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold border transition-colors ${
                  sortByDistance
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-blue-50 hover:text-blue-600"
                }`}
                title="Sắp xếp theo khoảng cách từ vị trí hiện tại"
              >
                {isLocating ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Navigation className="w-3 h-3" />
                )}
                Gần tôi
              </button>

              <button
                onClick={() => setOnly360(!only360)}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                  only360
                    ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
                title="Chỉ hiện dự án có Tour 360°"
              >
                <View className="w-3 h-3" />
                360°
              </button>

              <button
                onClick={() => setOnlyFavorites(!onlyFavorites)}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                  onlyFavorites
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-rose-50 hover:text-rose-600"
                }`}
                title="Dự án đã lưu"
              >
                <Heart className={`w-3 h-3 ${onlyFavorites ? "fill-current" : ""}`} />
                {favoriteIds.length > 0 ? favoriteIds.length : "Lưu"}
              </button>
            </div>

            {/* Region Filter Chips */}
            {regions.length > 2 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {regions.map((region) => {
                  const active = selectedRegion === region;
                  return (
                    <button
                      key={region}
                      onClick={() => setSelectedRegion(region)}
                      className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                        active
                          ? "bg-gray-900 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200/80"
                      }`}
                    >
                      {region}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Project List Body */}
          <div className="flex-1 overflow-y-auto no-scrollbar scroll-smooth">
            {isLoading && (
              <div className="p-3 space-y-3">
                {Array.from({ length: 7 }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-3 animate-pulse">
                    <div className="w-16 h-12 rounded-lg bg-gray-200 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 bg-gray-200 rounded" />
                      <div className="h-3 w-1/2 bg-gray-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isLoading && error && (
              <div className="p-6 text-center flex flex-col items-center gap-3">
                <p className="text-sm text-rose-600 font-medium">{error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onRetry}
                  className="rounded-xl flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Thử lại
                </Button>
              </div>
            )}

            {!isLoading && !error && filteredProjects.length === 0 && (
              <div className="p-6 text-center flex flex-col items-center gap-2.5">
                <MapPin className="w-8 h-8 text-gray-300" />
                <p className="text-sm font-semibold text-gray-700">
                  Không tìm thấy dự án phù hợp
                </p>
                <p className="text-xs text-gray-400">
                  Thử từ khóa khác hoặc bỏ bớt bộ lọc hiện tại.
                </p>
                {hasActiveFilter && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedRegion("Tất cả");
                      setOnly360(false);
                      setOnlyFavorites(false);
                    }}
                    className="mt-1 rounded-xl text-xs"
                  >
                    Đặt lại bộ lọc
                  </Button>
                )}
              </div>
            )}

            {!isLoading &&
              !error &&
              filteredProjects.map((project) => {
                const isSelected = highlightedId === project.id;
                const isFav = favoriteIds.includes(project.id);
                const isCompared = compareIds.includes(project.id);
                const distanceKm = userCoords
                  ? haversineDistanceKm(userCoords, { lat: project.lat, lng: project.lng })
                  : null;

                return (
                  <div
                    key={project.id}
                    className={`flex items-center gap-2.5 p-2.5 border-b border-gray-100/80 cursor-pointer transition-all hover:bg-gray-50/90 ${
                      isSelected
                        ? "bg-blue-50/80 border-l-4 border-l-blue-600"
                        : "border-l-4 border-l-transparent"
                    }`}
                    onClick={() => {
                      setHighlightedId(project.id);
                      setSelectedProject(project);
                      if (window.innerWidth < 768) {
                        setIsSidebarOpen(false);
                      } else {
                        setIsSheetOpen(true);
                      }
                    }}
                  >
                    <div className="relative w-[58px] h-[44px] sm:w-[64px] sm:h-[48px] rounded-lg overflow-hidden shrink-0 shadow-sm border border-gray-100 bg-gray-100">
                      {isSidebarOpen && (
                        <FallbackImage
                          src={getOptimizedThumbUrl(project.image, 160, 72)}
                          fallbackSrcs={[
                            project.image?.startsWith("http")
                              ? project.image.replace(/^http:\/\//i, "https://")
                              : null,
                            DEFAULT_PROJECT_IMAGE,
                          ]}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          width={64}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {project.has360 && (
                        <span className="absolute bottom-0.5 right-0.5 bg-emerald-700 text-white text-[8px] font-extrabold px-1 rounded leading-tight">
                          360°
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3
                        className={`font-semibold text-[13px] sm:text-sm truncate transition-colors ${
                          isSelected ? "text-blue-700" : "text-gray-800"
                        }`}
                      >
                        {project.title}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">
                        {project.location.split(",")[0]}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-medium text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded">
                          {project.region}
                        </span>
                        {distanceKm !== null && (
                          <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                            {distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick Save & Compare actions */}
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(project.id);
                        }}
                        className={`p-1 rounded-lg transition-colors ${
                          isFav
                            ? "text-rose-500 bg-rose-50"
                            : "text-gray-300 hover:text-rose-500 hover:bg-gray-100"
                        }`}
                        title={isFav ? "Bỏ lưu" : "Lưu dự án"}
                        aria-label={isFav ? "Bỏ lưu dự án" : "Lưu dự án"}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompare(project.id);
                        }}
                        className={`p-1 rounded-lg transition-colors ${
                          isCompared
                            ? "text-blue-600 bg-blue-100"
                            : "text-gray-300 hover:text-blue-600 hover:bg-gray-100"
                        }`}
                        title={isCompared ? "Bỏ so sánh" : "Thêm vào so sánh"}
                        aria-label="So sánh dự án"
                      >
                        <Scale className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Quick Links matching SiteHeader order */}
          <div className="p-2 border-t border-gray-200/70 bg-gray-50/90 grid grid-cols-3 gap-1 shrink-0">
            <CrossZoneLink
              href="/tin-tuc"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              title="Tin tức thị trường & dự án DXMD Vietnam"
            >
              <Newspaper className="w-3.5 h-3.5 text-emerald-600" />
              <span className="truncate">Tin tức</span>
            </CrossZoneLink>
            <CrossZoneLink
              href="/avatar"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              title="Tạo Avatar Chiến dịch"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span className="truncate">Avatar</span>
            </CrossZoneLink>
            <CrossZoneLink
              href="/invitations"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              title="Tạo Thư Mời Sự Kiện"
            >
              <Ticket className="w-3.5 h-3.5 text-indigo-600" />
              <span className="truncate">Thư mời</span>
            </CrossZoneLink>
          </div>
        </div>
      </div>
    </>
  );
}
