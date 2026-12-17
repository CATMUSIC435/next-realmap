"use client";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Layers, Compass, Box, ArrowRight, X, MapPin, Scale } from "lucide-react";
import { useProjects } from "@/hooks/useProjects";
import { useMapStore } from "@/hooks/useMapStore";
import { runSmartProjectSearch } from "@dxmd/shared/smart-search";
import { apply3DBuildingsLayer, applyAtmosphereAndLight } from "@/lib/mapbox3d";
import { getOptimizedThumbUrl, haversineDistanceKm } from "@dxmd/shared/utils";
import type { ProjectListItem } from "@dxmd/shared/types/project";
import ProjectSidebar from "./map/ProjectSidebar";
import MapToast from "./map/MapToast";
import { Button } from "@dxmd/ui/button";

const ProjectSheet = dynamic(() => import("./map/ProjectSheet"), { ssr: false });
const ProjectCompareModal = dynamic(() => import("./map/ProjectCompareModal"), {
  ssr: false,
});

interface MarkerRecord {
  marker: mapboxgl.Marker;
  elContainer: HTMLDivElement;
  id: number;
}

interface MapBoxProps {
  lat: number;
  lng: number;
  initialProjects?: ProjectListItem[];
}

const MAP_STYLES = {
  streets: "mapbox://styles/mapbox/streets-v12",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export default function MapBox({ lat, lng, initialProjects }: MapBoxProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<MarkerRecord[]>([]);

  const [mapStyle, setMapStyle] = useState<"streets" | "satellite">("streets");
  const [is3D, setIs3D] = useState(false);
  const is3DRef = useRef(false);
  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const {
    searchQuery,
    setSearchQuery,
    selectedRegion,
    only360,
    onlyFavorites,
    sortByDistance,
    setSortByDistance,
    userCoords,
    setUserCoords,
    favoriteIds,
    hydrateFavorites,
    compareIds,
    toggleCompare,
    clearCompare,
    setIsSidebarOpen,
    isSheetOpen,
    setIsSheetOpen,
    selectedProject,
    setSelectedProject,
    highlightedId,
    setHighlightedId,
  } = useMapStore();

  const { projects, isLoading, error, retry } = useProjects(initialProjects);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  }, []);

  // Hydrate saved favorites & sync `/?q=...` SearchAction param on mount
  useEffect(() => {
    hydrateFavorites();
    if (typeof window !== "undefined") {
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
      const urlQuery = new URLSearchParams(window.location.search).get("q");
      if (urlQuery) {
        setSearchQuery(urlQuery);
      }
    }
  }, [hydrateFavorites, setIsSidebarOpen, setSearchQuery]);

  const requestUserLocation = useCallback(() => {
    if (sortByDistance && userCoords) {
      setSortByDistance(false);
      return;
    }
    if (!navigator.geolocation) {
      showToast("Trình duyệt không hỗ trợ định vị GPS.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setSortByDistance(true);
        setIsLocating(false);
        mapRef.current?.flyTo({
          center: [coords.lng, coords.lat],
          zoom: 12,
          speed: 1.2,
        });
      },
      () => {
        setIsLocating(false);
        showToast("Bạn đã từ chối quyền GPS. Hãy bật định vị để sắp xếp dự án gần nhất.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [sortByDistance, userCoords, setSortByDistance, setUserCoords, showToast]);

  const availableRegions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      counts.set(p.region, (counts.get(p.region) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
    return ["Tất cả", ...sorted];
  }, [projects]);

  const smartSearch = useMemo(
    () => runSmartProjectSearch(projects, searchQuery),
    [projects, searchQuery]
  );

  // Trigger GPS automatically if user types "gần tôi"
  useEffect(() => {
    if (!smartSearch.wantsNearMe || userCoords || isLocating) return;
    const timer = window.setTimeout(() => {
      requestUserLocation();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [smartSearch.wantsNearMe, userCoords, isLocating, requestUserLocation]);

  const filteredProjects = useMemo(() => {
    const favSet = new Set(favoriteIds);
    let list = smartSearch.results.filter((p) => {
      if (selectedRegion !== "Tất cả" && p.region !== selectedRegion) return false;
      if (only360 && !p.has360) return false;
      if (onlyFavorites && !favSet.has(p.id)) return false;
      return true;
    });

    if (sortByDistance && userCoords) {
      list = [...list].sort(
        (a, b) =>
          haversineDistanceKm(userCoords, { lat: a.lat, lng: a.lng }) -
          haversineDistanceKm(userCoords, { lat: b.lat, lng: b.lng })
      );
    }

    return list;
  }, [
    smartSearch.results,
    selectedRegion,
    only360,
    onlyFavorites,
    favoriteIds,
    sortByDistance,
    userCoords,
  ]);

  const comparedProjects = useMemo(
    () => projects.filter((p) => compareIds.includes(p.id)),
    [projects, compareIds]
  );

  const handleFitAll = useCallback(() => {
    const map = mapRef.current;
    const list = filteredProjects.length > 0 ? filteredProjects : projects;
    if (!map || list.length === 0) return;

    const bounds = new mapboxgl.LngLatBounds();
    list.forEach((p) => bounds.extend([p.lng, p.lat]));
    map.fitBounds(bounds, {
      padding: { top: 80, bottom: 80, left: window.innerWidth >= 768 ? 340 : 40, right: 60 },
      maxZoom: 14,
      duration: 900,
    });
  }, [filteredProjects, projects]);

  const toggleMapStyle = useCallback(() => {
    const next = mapStyle === "streets" ? "satellite" : "streets";
    setMapStyle(next);
    mapRef.current?.setStyle(MAP_STYLES[next]);
  }, [mapStyle]);

  const toggle3D = useCallback(() => {
    const next = !is3D;
    setIs3D(next);
    const map = mapRef.current;
    if (!map) return;
    apply3DBuildingsLayer(map, next, "day");
    applyAtmosphereAndLight(map, "day", next);
    map.easeTo({
      pitch: next ? 58 : 0,
      bearing: next ? -15 : 0,
      zoom: next ? Math.max(map.getZoom(), 13.8) : map.getZoom(),
      duration: 750,
    });
  }, [is3D]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES.streets,
      center: [lng, lat],
      zoom: 11.5,
      attributionControl: false,
    });

    if (window.innerWidth >= 640) {
      map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "bottom-right");
      map.addControl(
        new mapboxgl.GeolocateControl({
          positionOptions: { enableHighAccuracy: true },
          trackUserLocation: false,
          showUserHeading: true,
        }),
        "bottom-right"
      );
    }

    map.on("style.load", () => {
      if (is3DRef.current) {
        apply3DBuildingsLayer(map, true, "day");
        applyAtmosphereAndLight(map, "day", true);
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || projects.length === 0) return;

    const addMarkers = () => {
      markersRef.current.forEach((m) => m.marker.remove());
      markersRef.current = [];

      projects.forEach((estate) => {
        const elContainer = document.createElement("div");
        elContainer.className = "realmap-marker relative w-12 h-12 cursor-pointer z-10 hover:z-30";

        const innerEl = document.createElement("div");
        innerEl.className =
          "realmap-marker-inner w-full h-full rounded-full bg-white border-2 border-white shadow-md overflow-hidden";
        const thumbUrl = getOptimizedThumbUrl(estate.image, 128, 75);
        innerEl.style.backgroundImage = `url("${thumbUrl}")`;
        innerEl.style.backgroundSize = "cover";
        innerEl.style.backgroundPosition = "center";

        if (estate.has360) {
          const badge360 = document.createElement("span");
          badge360.className =
            "absolute -bottom-1 -right-1 bg-emerald-700 text-white text-[8px] font-extrabold px-1 py-0.5 rounded-full border border-white shadow-sm leading-none pointer-events-none";
          badge360.innerText = "360°";
          elContainer.appendChild(badge360);
        }

        const tooltipEl = document.createElement("div");
        tooltipEl.className =
          "realmap-marker-tooltip absolute -top-9 left-1/2 whitespace-nowrap bg-gray-900/90 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-lg border border-white/20 max-w-[190px] truncate";
        tooltipEl.innerText = estate.title;

        elContainer.appendChild(innerEl);
        elContainer.appendChild(tooltipEl);

        elContainer.addEventListener("click", (e) => {
          e.stopPropagation();
          setHighlightedId(estate.id);
          setSelectedProject(estate);
          if (window.innerWidth >= 768) {
            setIsSheetOpen(true);
          }
        });

        const marker = new mapboxgl.Marker({ element: elContainer })
          .setLngLat([estate.lng, estate.lat])
          .addTo(map);

        markersRef.current.push({ marker, elContainer, id: estate.id });
      });
    };

    if (map.isStyleLoaded()) {
      addMarkers();
    } else {
      map.once("load", addMarkers);
    }
  }, [projects, setHighlightedId, setSelectedProject, setIsSheetOpen]);

  useEffect(() => {
    const visibleIds = new Set(filteredProjects.map((p) => p.id));
    markersRef.current.forEach(({ elContainer, id }) => {
      const isVisible = visibleIds.has(id);
      elContainer.style.display = isVisible ? "block" : "none";
      if (!isVisible) {
        elContainer.style.zIndex = "10";
      }
    });
  }, [filteredProjects]);

  useEffect(() => {
    markersRef.current.forEach(({ elContainer, id }) => {
      const isActive = id === highlightedId;
      elContainer.dataset.active = isActive ? "true" : "false";
      elContainer.style.zIndex = isActive ? "40" : "10";
    });

    if (highlightedId && mapRef.current) {
      const target = projects.find((p) => p.id === highlightedId);
      if (target) {
        mapRef.current.flyTo({
          center: [target.lng, target.lat],
          zoom: 14,
          speed: 1.25,
          essential: true,
        });
      }
    }
  }, [highlightedId, projects]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mapContainerRef} className="h-full w-full" />

      <MapToast message={toastMsg} onDismiss={() => setToastMsg(null)} />

      {/* Top-right Map Controls Toolbar */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={toggleMapStyle}
          title={mapStyle === "streets" ? "Chuyển bản đồ Vệ tinh" : "Chuyển bản đồ Đường phố"}
          className={`h-10 w-10 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all ${
            mapStyle === "satellite"
              ? "bg-blue-600 text-white border-blue-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Layers className="w-4 h-4" />
        </button>

        <button
          onClick={toggle3D}
          title={is3D ? "Chế độ 2D" : "Góc nhìn nghiêng 3D"}
          className={`h-10 w-10 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all text-xs font-bold ${
            is3D
              ? "bg-blue-600 text-white border-blue-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Box className="w-4 h-4" />
        </button>

        <button
          onClick={handleFitAll}
          title="Xem toàn bộ dự án"
          className="h-10 w-10 rounded-xl bg-white/95 text-gray-700 border border-gray-200/80 shadow-lg backdrop-blur-md flex items-center justify-center hover:bg-gray-50 transition-all"
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      <ProjectSidebar
        filteredProjects={filteredProjects}
        totalCount={projects.length}
        regions={availableRegions}
        intentTags={smartSearch.intentTags}
        isLoading={isLoading}
        isLocating={isLocating}
        error={error}
        onRetry={retry}
        onRequestNearMe={requestUserLocation}
      />

      {/* Floating Compare Pill when user picks >= 1 project */}
      {compareIds.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-24px)] animate-in slide-in-from-bottom-4 duration-200">
          <div className="bg-gray-900/95 backdrop-blur-md text-white px-3.5 py-2 rounded-full shadow-2xl border border-white/15 flex items-center gap-2 sm:gap-2.5">
            <Scale className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
              {compareIds.length}/3 dự án
            </span>
            <Button
              size="sm"
              onClick={() => setIsCompareOpen(true)}
              className="h-7 px-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0"
            >
              So sánh ngay
            </Button>
            <button
              onClick={clearCompare}
              className="text-gray-400 hover:text-white p-0.5 shrink-0"
              title="Bỏ chọn so sánh"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Mini-Preview Card */}
      {selectedProject && !isSheetOpen && compareIds.length === 0 && (
        <div className="md:hidden absolute bottom-3.5 inset-x-3 z-20 animate-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-100 p-3 flex items-center gap-3">
            <div
              onClick={() => setIsSheetOpen(true)}
              className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-gray-100 cursor-pointer"
            >
              <Image
                src={selectedProject.image}
                alt={selectedProject.title}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>

            <div
              onClick={() => setIsSheetOpen(true)}
              className="flex-1 min-w-0 cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm text-gray-900 truncate">
                  {selectedProject.title}
                </h3>
                {selectedProject.has360 && (
                  <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded shrink-0">
                    360°
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 truncate flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 shrink-0 text-blue-500" />
                <span className="truncate">{selectedProject.location}</span>
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsSheetOpen(true);
                  }}
                  className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg"
                >
                  Xem nhanh
                </button>
                <Link
                  href={`/du-an/${selectedProject.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[11px] font-semibold text-white bg-blue-600 px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                >
                  Chi tiết <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setSelectedProject(null);
                setHighlightedId(null);
              }}
              className="h-8 w-8 rounded-full shrink-0 text-gray-400 self-start"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <ProjectSheet />

      <ProjectCompareModal
        open={isCompareOpen}
        onOpenChange={setIsCompareOpen}
        projects={comparedProjects}
        userCoords={userCoords}
        onRemove={toggleCompare}
        onClear={clearCompare}
      />
    </div>
  );
}
