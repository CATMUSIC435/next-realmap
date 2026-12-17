"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import {
  GraduationCap,
  Hospital,
  ShoppingBag,
  Trees,
  Landmark,
  Coffee,
  Sparkles,
  X,
  Loader2,
  MapPin,
} from "lucide-react";
import { haversineDistanceKm } from "@dxmd/shared/utils";

interface NearbyAmenitiesBarProps {
  mapRef: React.MutableRefObject<mapboxgl.Map | null>;
  centerLat: number;
  centerLng: number;
  hiddenOnMobile?: boolean;
}

interface PoiItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

const CATEGORIES = [
  { id: "school", label: "Trường học", query: "trường học", color: "#2563eb", icon: GraduationCap },
  { id: "hospital", label: "Bệnh viện", query: "bệnh viện", color: "#dc2626", icon: Hospital },
  { id: "mall", label: "Siêu thị / TTTM", query: "siêu thị trung tâm thương mại", color: "#ea580c", icon: ShoppingBag },
  { id: "park", label: "Công viên", query: "công viên", color: "#16a34a", icon: Trees },
  { id: "bank", label: "Ngân hàng", query: "ngân hàng", color: "#7c3aed", icon: Landmark },
  { id: "cafe", label: "Cafe", query: "cafe", color: "#92400e", icon: Coffee },
] as const;

export default function NearbyAmenitiesBar({
  mapRef,
  centerLat,
  centerLng,
  hiddenOnMobile = false,
}: NearbyAmenitiesBarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [pois, setPois] = useState<PoiItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const poiMarkersRef = useRef<mapboxgl.Marker[]>([]);

  const clearPoiMarkers = useCallback(() => {
    poiMarkersRef.current.forEach((m) => m.remove());
    poiMarkersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPoiMarkers();
  }, [clearPoiMarkers]);

  const handleSelectCategory = async (categoryId: string) => {
    if (activeCategory === categoryId) {
      setActiveCategory(null);
      setPois([]);
      clearPoiMarkers();
      return;
    }

    const cat = CATEGORIES.find((c) => c.id === categoryId);
    if (!cat) return;

    setActiveCategory(categoryId);
    setIsLoading(true);
    clearPoiMarkers();

    try {
      const res = await fetch(
        `/api/nearby-amenities?lat=${centerLat}&lng=${centerLng}&radius=4000&category=${encodeURIComponent(cat.id)}`
      );
      const json = await res.json();
      const rawItems = Array.isArray(json.items) ? json.items : [];

      const items: PoiItem[] = rawItems.slice(0, 8).map((f: any) => ({
        id: f.id,
        name: f.name,
        address: f.address || "",
        lat: f.lat,
        lng: f.lng,
        distanceKm:
          typeof f.distanceKm === "number"
            ? f.distanceKm
            : haversineDistanceKm(
                { lat: centerLat, lng: centerLng },
                { lat: f.lat, lng: f.lng }
              ),
      }));

      setPois(items);

      const map = mapRef.current;
      if (map && items.length > 0) {
        const bounds = new mapboxgl.LngLatBounds([centerLng, centerLat], [centerLng, centerLat]);

        items.forEach((poi) => {
          const el = document.createElement("div");
          el.className = "cursor-pointer flex flex-col items-center group z-20";

          const dot = document.createElement("div");
          dot.className =
            "w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shadow-lg border-2 border-white transition-transform group-hover:scale-110";
          dot.style.backgroundColor = cat.color;
          dot.innerText = `${poi.distanceKm.toFixed(1)}`;

          const label = document.createElement("div");
          label.className =
            "mt-1 bg-white/95 text-gray-900 text-[10px] font-semibold px-2 py-0.5 rounded-full shadow border border-gray-200 whitespace-nowrap max-w-[140px] truncate";
          label.innerText = poi.name;

          el.appendChild(dot);
          el.appendChild(label);

          const marker = new mapboxgl.Marker({ element: el })
            .setLngLat([poi.lng, poi.lat])
            .addTo(map);
          poiMarkersRef.current.push(marker);
          bounds.extend([poi.lng, poi.lat]);
        });

        map.fitBounds(bounds, {
          padding: { top: 100, bottom: 160, left: 60, right: 60 },
          maxZoom: 15,
          duration: 800,
        });
      }
    } catch (err) {
      console.error("Nearby POI fetch failed:", err);
      setPois([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`absolute top-15 sm:top-16 left-3.5 sm:left-4 z-20 flex-col items-start gap-2 max-w-[calc(100vw-1.75rem)] sm:max-w-[440px] ${
        hiddenOnMobile ? "hidden sm:flex" : "flex"
      }`}
    >
      {!isExpanded ? (
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-white/95 backdrop-blur-md hover:bg-blue-50 text-gray-800 hover:text-blue-700 border border-gray-200/80 shadow-lg rounded-xl h-9 px-3 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          Tiện ích xung quanh
        </button>
      ) : (
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200/80 p-2.5 flex flex-col gap-2 w-full animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              Khám phá tiện ích quanh dự án
            </span>
            <button
              onClick={() => {
                setIsExpanded(false);
                setActiveCategory(null);
                setPois([]);
                clearPoiMarkers();
              }}
              className="text-gray-400 hover:text-gray-700 p-0.5 rounded-full"
              title="Đóng & ẩn ghim tiện ích"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                    isActive
                      ? "text-white border-transparent shadow-sm"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                  style={isActive ? { backgroundColor: cat.color } : undefined}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {cat.label}
                </button>
              );
            })}
          </div>

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-gray-500 px-1 py-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              Đang tìm tiện ích gần dự án...
            </div>
          )}

          {!isLoading && activeCategory && pois.length > 0 && (
            <div className="max-h-40 overflow-y-auto no-scrollbar divide-y divide-gray-100 border-t border-gray-100 pt-1">
              {pois.map((poi) => (
                <button
                  key={poi.id}
                  onClick={() =>
                    mapRef.current?.flyTo({
                      center: [poi.lng, poi.lat],
                      zoom: 16,
                      speed: 1.2,
                    })
                  }
                  className="w-full text-left py-1.5 px-1.5 hover:bg-gray-50 rounded-lg flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="text-xs font-medium text-gray-800 truncate">
                      {poi.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                    {poi.distanceKm.toFixed(1)} km
                  </span>
                </button>
              ))}
            </div>
          )}

          {!isLoading && activeCategory && pois.length === 0 && (
            <p className="text-xs text-gray-500 px-1 py-1">
              Chưa tìm thấy địa điểm thuộc danh mục này trong bán kính 6 km.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
