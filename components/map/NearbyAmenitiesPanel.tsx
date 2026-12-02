"use client";
import { useEffect, useMemo, useState } from "react";
import {
  GraduationCap,
  Hospital,
  ShoppingBag,
  Trees,
  Landmark,
  Coffee,
  MapPin,
  Car,
  Footprints,
  ExternalLink,
  Loader2,
  RotateCcw,
  Navigation,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AmenityCategoryId, NearbyAmenityItem } from "@/app/api/nearby-amenities/route";

interface NearbyAmenitiesPanelProps {
  projectTitle: string;
  lat: number;
  lng: number;
  onFocusOnMap?: (item: NearbyAmenityItem) => void;
}

const CATEGORY_CONFIG: Array<{
  id: "all" | AmenityCategoryId;
  label: string;
  color: string;
  bg: string;
  icon?: typeof GraduationCap;
}> = [
  { id: "all", label: "Tất cả", color: "#111827", bg: "bg-gray-100 text-gray-800" },
  {
    id: "school",
    label: "Trường học",
    color: "#2563eb",
    bg: "bg-blue-50 text-blue-700",
    icon: GraduationCap,
  },
  {
    id: "hospital",
    label: "Y tế",
    color: "#dc2626",
    bg: "bg-rose-50 text-rose-700",
    icon: Hospital,
  },
  {
    id: "mall",
    label: "Siêu thị / TTTM",
    color: "#ea580c",
    bg: "bg-orange-50 text-orange-700",
    icon: ShoppingBag,
  },
  {
    id: "park",
    label: "Công viên",
    color: "#16a34a",
    bg: "bg-emerald-50 text-emerald-700",
    icon: Trees,
  },
  {
    id: "bank",
    label: "Ngân hàng",
    color: "#7c3aed",
    bg: "bg-purple-50 text-purple-700",
    icon: Landmark,
  },
  {
    id: "cafe",
    label: "Cafe / Ẩm thực",
    color: "#92400e",
    bg: "bg-amber-50 text-amber-800",
    icon: Coffee,
  },
];

const RADIUS_OPTIONS = [
  { value: 1000, label: "1 km" },
  { value: 3000, label: "3 km" },
  { value: 5000, label: "5 km" },
];

const amenitiesCache = new Map<string, NearbyAmenityItem[]>();

export default function NearbyAmenitiesPanel({
  projectTitle,
  lat,
  lng,
  onFocusOnMap,
}: NearbyAmenitiesPanelProps) {
  const [radius, setRadius] = useState(3000);
  const [selectedCategory, setSelectedCategory] = useState<"all" | AmenityCategoryId>("all");
  const [items, setItems] = useState<NearbyAmenityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}:${radius}`;

  useEffect(() => {
    const cached = amenitiesCache.get(cacheKey);
    if (cached && reloadNonce === 0) {
      setItems(cached);
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    const loadAmenities = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/nearby-amenities?lat=${lat}&lng=${lng}&radius=${radius}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const fetched: NearbyAmenityItem[] = Array.isArray(json.items) ? json.items : [];
        if (fetched.length > 0) {
          amenitiesCache.set(cacheKey, fetched);
        }
        if (!cancelled) {
          setItems(fetched);
        }
      } catch (err) {
        console.error("Failed to fetch nearby amenities:", err);
        if (!cancelled) {
          setError("Không thể tải tiện ích xung quanh lúc này. Vui lòng thử lại.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadAmenities();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, lat, lng, radius, reloadNonce]);

  const countsByCategory = useMemo(() => {
    const map = new Map<AmenityCategoryId, number>();
    for (const item of items) {
      map.set(item.category, (map.get(item.category) || 0) + 1);
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "all") return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const getCategoryMeta = (cat: AmenityCategoryId) =>
    CATEGORY_CONFIG.find((c) => c.id === cat) || CATEGORY_CONFIG[1];

  return (
    <div className="p-6 sm:p-8 max-w-[820px] mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-blue-600 pl-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tiện Ích Xung Quanh</h2>
          <p className="text-blue-600 font-semibold mt-1 text-xs sm:text-sm uppercase">
            Khám phá hạ tầng giáo dục, y tế, mua sắm quanh {projectTitle}
          </p>
        </div>

        {/* Radius Selector */}
        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-fit shrink-0">
          {RADIUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRadius(opt.value)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                radius === opt.value
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_CONFIG.map((cat) => {
          const Icon = cat.icon;
          const count = cat.id === "all" ? items.length : countsByCategory.get(cat.id) || 0;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                active
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{cat.label}</span>
              {!isLoading && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl border border-gray-100 bg-gray-50/70 animate-pulse flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-gray-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
                <div className="h-3 w-2/3 bg-gray-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="py-12 px-4 text-center rounded-2xl border border-rose-100 bg-rose-50/40 flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-rose-600">{error}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="rounded-xl flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Thử lại
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredItems.length === 0 && (
        <div className="py-12 px-4 text-center rounded-2xl border border-gray-100 bg-gray-50/60 flex flex-col items-center gap-2">
          <MapPin className="w-8 h-8 text-gray-300" />
          <p className="text-sm font-semibold text-gray-700">
            Chưa tìm thấy tiện ích thuộc nhóm này trong bán kính {radius / 1000} km
          </p>
          {radius < 5000 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRadius(5000)}
              className="mt-1 rounded-xl text-xs"
            >
              Mở rộng lên 5 km
            </Button>
          )}
        </div>
      )}

      {/* Amenity List */}
      {!isLoading && !error && filteredItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const meta = getCategoryMeta(item.category);
            const Icon = meta.icon || MapPin;
            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl border border-gray-200/80 bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-gray-900 leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full shrink-0">
                        {item.distanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                      {item.categoryLabel}
                      {item.address ? ` · ${item.address}` : ""}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <Car className="w-3.5 h-3.5 text-blue-500" />~{item.driveMinutes} phút
                      </span>
                      {item.walkMinutes <= 25 && (
                        <span className="inline-flex items-center gap-1">
                          <Footprints className="w-3.5 h-3.5 text-emerald-600" />~{item.walkMinutes}{" "}
                          phút đi bộ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  {onFocusOnMap && (
                    <button
                      type="button"
                      onClick={() => onFocusOnMap(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Xem trên bản đồ
                    </button>
                  )}
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${item.lat},${item.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-semibold transition-colors"
                    title="Mở chỉ đường trên Google Maps"
                  >
                    Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
        <Loader2 className={`w-3 h-3 ${isLoading ? "animate-spin" : "hidden"}`} />
        Khoảng cách &amp; thời gian di chuyển ước tính từ vị trí dự án ({lat.toFixed(4)},{" "}
        {lng.toFixed(4)}).
      </p>
    </div>
  );
}
