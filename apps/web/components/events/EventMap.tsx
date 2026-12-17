"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Layers, Box } from "lucide-react";
import BackButton from "../map/BackButton";
import LocationInput from "../map/LocationInput";
import EventMapCard from "./EventMapCard";
import ProjectShareButton from "../map/ProjectShareButton";
import MapToast from "../map/MapToast";
import { useMapboxRouting } from "@/hooks/useMapboxRouting";
import { apply3DBuildingsLayer, applyAtmosphereAndLight } from "@/lib/mapbox3d";
import { DEFAULT_PROJECT_IMAGE, getOptimizedThumbUrl } from "@dxmd/shared/utils";
import type { EventMapProps } from "./EventMapDynamic";

const MAP_STYLES = {
  streets: "mapbox://styles/mapbox/streets-v12",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export default function EventMap({ project, event, lat, lng }: EventMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);

  const [mapStyle, setMapStyle] = useState<"streets" | "satellite">("streets");
  const [is3D, setIs3D] = useState(true);
  const is3DRef = useRef(true);
  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);

  const getTargetCoords = useCallback(() => ({ tLat: lat, tLng: lng }), [lat, lng]);

  const routing = useMapboxRouting({
    mapRef,
    getTargetCoords,
    destinationLabel: event.name_event || "Sự kiện",
    routeColor: "#e11d48",
  });

  const markerThumb = getOptimizedThumbUrl(
    event.banner_event?.url || project.acf?.logo || DEFAULT_PROJECT_IMAGE,
    128,
    75
  );
  const markerLabel = event.time_event || "Sự kiện";

  useEffect(() => {
    if (!mapContainerRef.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES.streets,
      center: [lng, lat],
      zoom: 16,
      pitch: 52,
      bearing: -12,
      attributionControl: false,
    });

    if (window.innerWidth >= 640) {
      map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "bottom-right");
    }

    map.on("style.load", () => {
      apply3DBuildingsLayer(map, is3DRef.current, "day");
      applyAtmosphereAndLight(map, "day", is3DRef.current);
      routing.recalculateIfActive();
    });

    mapRef.current = map;

    const addMarker = () => {
      markerRef.current?.remove();

      const elContainer = document.createElement("div");
      elContainer.className =
        "relative w-20 h-20 cursor-pointer z-30 flex items-center justify-center flex-col group animate-bounce-slow";

      const innerEl = document.createElement("div");
      innerEl.className =
        "w-14 h-14 rounded-full bg-rose-50 border-[3px] border-rose-500 shadow-xl overflow-hidden transition-transform duration-300 group-hover:scale-110 flex items-center justify-center";
      innerEl.style.backgroundImage = `url("${markerThumb}")`;
      innerEl.style.backgroundSize = "cover";
      innerEl.style.backgroundPosition = "center";

      const labelEl = document.createElement("div");
      labelEl.className =
        "absolute -bottom-6 whitespace-nowrap bg-rose-600/95 backdrop-blur-md text-white px-3 py-1 text-[11px] font-bold rounded-full shadow-lg border-2 border-white uppercase tracking-wider transition-transform duration-300 group-hover:-translate-y-1 max-w-[160px] truncate";
      labelEl.innerText = markerLabel;

      elContainer.appendChild(innerEl);
      elContainer.appendChild(labelEl);

      markerRef.current = new mapboxgl.Marker({ element: elContainer })
        .setLngLat([lng, lat])
        .addTo(map);
    };

    if (map.isStyleLoaded()) {
      addMarker();
    } else {
      map.once("load", addMarker);
    }

    return () => {
      markerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, markerThumb, markerLabel]);

  const toggleMapStyle = () => {
    const next = mapStyle === "streets" ? "satellite" : "streets";
    setMapStyle(next);
    mapRef.current?.setStyle(MAP_STYLES[next]);
  };

  const toggle3D = () => {
    const next = !is3D;
    setIs3D(next);
    const map = mapRef.current;
    if (!map) return;
    apply3DBuildingsLayer(map, next, "day");
    applyAtmosphereAndLight(map, "day", next);
    map.easeTo({ pitch: next ? 55 : 0, duration: 700 });
  };

  return (
    <div className="relative w-full h-full bg-gray-50 overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full" />

      <MapToast message={routing.toastMessage} onDismiss={routing.dismissToast} />

      <BackButton url={`/du-an/${project.slug}`} text={`Về dự án ${project.title}`} />

      <div className="absolute top-4 right-16 sm:right-[70px] z-20 flex items-center gap-2">
        <button
          onClick={toggleMapStyle}
          title={mapStyle === "streets" ? "Bản đồ Vệ tinh" : "Bản đồ Đường phố"}
          className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all ${
            mapStyle === "satellite"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          onClick={toggle3D}
          title={is3D ? "Góc nhìn 2D" : "Góc nhìn 3D"}
          className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all ${
            is3D
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Box className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      <LocationInput
        show={routing.showManualInput}
        onClose={() => routing.setShowManualInput(false)}
        onLocationSelected={routing.handleLocationSelected}
        isRouting={routing.isRouting}
        error={routing.locationError}
      />

      <EventMapCard
        projectSlug={project.slug}
        projectName={project.title}
        event={event}
        distance={routing.routeDistance}
        duration={routing.routeDuration}
        hasActiveRoute={routing.hasActiveRoute}
        isRouting={routing.isRouting}
        onDrawRoute={routing.drawMapboxRoute}
        onToggleManualInput={() => routing.setShowManualInput((v) => !v)}
        onClearRoute={routing.clearRoute}
        onOpenGoogleMaps={routing.openGoogleMaps}
        onOpenGrab={routing.openGrab}
        onOpenXanhSM={routing.openXanhSM}
      />

      <ProjectShareButton
        slug={`${project.slug}/${event.slug}`}
        title={event.name_event || "Sự kiện"}
      />
    </div>
  );
}
