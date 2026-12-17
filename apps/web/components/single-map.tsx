"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import dynamic from "next/dynamic";
import { Layers, Box } from "lucide-react";
import BackButton from "./map/BackButton";
import LocationInput from "./map/LocationInput";
import SingleMapCard from "./map/SingleMapCard";
import ProjectShareButton from "./map/ProjectShareButton";
import MapToast from "./map/MapToast";
import NearbyAmenitiesBar from "./map/NearbyAmenitiesBar";
import Project3DControls from "./map/Project3DControls";
import { useMapboxRouting } from "@/hooks/useMapboxRouting";
import {
  apply3DBuildingsLayer,
  applyAtmosphereAndLight,
  applyProject3DBeacon,
  applyRadiusRings,
  type CameraPreset,
  type LightingPreset,
} from "@/lib/mapbox3d";
import { DEFAULT_PROJECT_IMAGE, getOptimizedThumbUrl, parseCoords } from "@dxmd/shared/utils";
import type { NearbyAmenityItem } from "@/app/api/nearby-amenities/route";
import type { ProjectDetail } from "@dxmd/shared/types/project";

const SingleProjectInfoSheet = dynamic(() => import("./map/SingleProjectInfoSheet"), {
  ssr: false,
});
const SingleProjectVideoSheet = dynamic(() => import("./map/SingleProjectVideoSheet"), {
  ssr: false,
});
const VirtualTour360Modal = dynamic(() => import("./map/VirtualTour360Modal"), {
  ssr: false,
});

const MAP_STYLES = {
  streets: "mapbox://styles/mapbox/streets-v12",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

interface SingleMapProps {
  project: ProjectDetail;
  lat: number;
  lng: number;
}

export default function SingleMap({ project, lat, lng }: SingleMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const modelMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const focusedPoiMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const orbitFrameRef = useRef<number | null>(null);

  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [mapStyle, setMapStyle] = useState<"streets" | "satellite">("streets");
  const [is3DPanelOpen, setIs3DPanelOpen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("aerial");
  const [lighting, setLighting] = useState<LightingPreset>("day");
  const [showRadiusRings, setShowRadiusRings] = useState(false);
  const [isOrbiting, setIsOrbiting] = useState(false);

  // Refs to keep latest 3D settings accessible inside Mapbox `style.load` callback
  const stateRef = useRef({
    cameraPreset: "aerial" as CameraPreset,
    lighting: "day" as LightingPreset,
    showRadiusRings: false,
  });
  stateRef.current = { cameraPreset, lighting, showRadiusRings };

  const [routeType, setRouteTypeState] = useState<"project" | "model">(
    searchParams.get("dest") === "model" ? "model" : "project"
  );

  const setRouteType = useCallback(
    (type: "project" | "model") => {
      setRouteTypeState(type);
      window.history.replaceState(null, "", `${pathname}?dest=${type}`);
    },
    [pathname]
  );

  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [is360Open, setIs360Open] = useState(false);

  const modelCoordsStr = project.acf?.["vị_tri_nha_mẫu"];
  const projectCoordsStr = project.acf?.["vị_tri"];
  const markerThumb = getOptimizedThumbUrl(
    project.acf?.banner_img || project.acf?.logo || DEFAULT_PROJECT_IMAGE,
    128,
    75
  );

  const getTargetCoords = useCallback(() => {
    if (routeType === "model" && modelCoordsStr) {
      const parsed = parseCoords(modelCoordsStr);
      if (parsed) return { tLat: parsed.lat, tLng: parsed.lng };
    }
    return { tLat: lat, tLng: lng };
  }, [routeType, modelCoordsStr, lat, lng]);

  const routing = useMapboxRouting({
    mapRef,
    getTargetCoords,
    destinationLabel: project.title || "Dự án",
    routeColor: "#2563eb",
  });

  useEffect(() => {
    routing.recalculateIfActive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeType]);

  const stopOrbit = useCallback(() => {
    if (orbitFrameRef.current !== null) {
      cancelAnimationFrame(orbitFrameRef.current);
      orbitFrameRef.current = null;
    }
    setIsOrbiting(false);
  }, []);

  // Sync 3D visual layers on any style load or state change
  const sync3DLayers = useCallback(
    (map: mapboxgl.Map) => {
      const { cameraPreset: cam, lighting: light, showRadiusRings: rings } = stateRef.current;
      const is3DEnabled = cam !== "2d";
      apply3DBuildingsLayer(map, is3DEnabled, light);
      applyProject3DBeacon(map, lng, lat, is3DEnabled);
      applyAtmosphereAndLight(map, light, is3DEnabled);
      applyRadiusRings(map, lng, lat, rings);
    },
    [lat, lng]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    sync3DLayers(map);
  }, [cameraPreset, lighting, showRadiusRings, sync3DLayers]);

  // Smooth 360° Auto-Orbit loop
  useEffect(() => {
    const map = mapRef.current;
    if (!isOrbiting || !map) return;

    const { tLat, tLng } = getTargetCoords();
    map.easeTo({
      center: [tLng, tLat],
      pitch: Math.max(map.getPitch(), 60),
      zoom: Math.max(map.getZoom(), 15.8),
      duration: 600,
    });

    let lastTime = performance.now();
    const rotate = (now: number) => {
      const currentMap = mapRef.current;
      if (!currentMap) return;
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;
      // Rotate ~12 degrees per second smoothly
      currentMap.setBearing((currentMap.getBearing() + deltaSec * 12) % 360);
      orbitFrameRef.current = requestAnimationFrame(rotate);
    };

    orbitFrameRef.current = requestAnimationFrame(rotate);

    return () => {
      if (orbitFrameRef.current !== null) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
    };
  }, [isOrbiting, getTargetCoords]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES.streets,
      center: [lng, lat],
      zoom: 15.6,
      pitch: 55,
      bearing: -18,
      attributionControl: false,
    });

    if (window.innerWidth >= 640) {
      map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "bottom-right");
    }
    mapRef.current = map;

    // Immediately pause Auto-Orbit if the user manually interacts with the map
    const handleUserInteract = () => {
      if (orbitFrameRef.current !== null) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
        setIsOrbiting(false);
      }
    };
    map.on("dragstart", handleUserInteract);
    map.on("touchstart", handleUserInteract);
    map.on("wheel", handleUserInteract);

    const handleStyleLoad = () => {
      sync3DLayers(map);
      // Re-draw active route if user toggled Satellite/Streets while routing
      routing.recalculateIfActive();
    };
    map.on("style.load", handleStyleLoad);

    const addMarkers = () => {
      markerRef.current?.remove();
      modelMarkerRef.current?.remove();

      const parsedModel = parseCoords(modelCoordsStr);
      const isSameLocation = Boolean(modelCoordsStr && modelCoordsStr === projectCoordsStr);

      const elContainer = document.createElement("div");
      elContainer.className =
        "relative w-14 h-14 sm:w-16 sm:h-16 cursor-pointer z-30 flex items-center justify-center flex-col group";

      const innerEl = document.createElement("div");
      innerEl.className =
        "w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white border-[3px] border-blue-600 shadow-xl overflow-hidden transition-transform duration-300 group-hover:scale-110 group-hover:shadow-2xl";
      innerEl.style.backgroundImage = `url("${markerThumb}")`;
      innerEl.style.backgroundSize = "cover";
      innerEl.style.backgroundPosition = "center";

      const labelEl = document.createElement("div");
      labelEl.className =
        "absolute -bottom-7 whitespace-nowrap bg-blue-600/95 backdrop-blur-md text-white px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full shadow-lg border-2 border-white uppercase tracking-wider";
      labelEl.innerText = "Vị Trí Dự Án";

      elContainer.appendChild(innerEl);
      elContainer.appendChild(labelEl);
      elContainer.addEventListener("click", () => setIsInfoOpen(true));

      markerRef.current = new mapboxgl.Marker({ element: elContainer })
        .setLngLat([lng, lat])
        .addTo(map);

      if (parsedModel) {
        const modelContainer = document.createElement("div");
        modelContainer.className =
          "relative w-14 h-14 sm:w-16 sm:h-16 cursor-pointer z-20 flex items-center justify-center flex-col group";

        const innerModelEl = document.createElement("div");
        innerModelEl.className =
          "w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border-[3px] border-rose-500 shadow-xl flex items-center justify-center text-rose-500 font-bold transition-transform duration-300 group-hover:scale-110";
        innerModelEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>`;

        const labelModelEl = document.createElement("div");
        labelModelEl.className =
          "absolute -bottom-7 whitespace-nowrap bg-rose-600/95 backdrop-blur-md text-white px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full shadow-lg border-2 border-white uppercase tracking-wider";
        labelModelEl.innerText = "Nhà Mẫu";

        modelContainer.appendChild(innerModelEl);
        modelContainer.appendChild(labelModelEl);
        modelContainer.addEventListener("click", () => setIsInfoOpen(true));

        const pointOffset: mapboxgl.PointLike = isSameLocation ? [68, 0] : [0, 0];

        modelMarkerRef.current = new mapboxgl.Marker({
          element: modelContainer,
          offset: pointOffset,
        })
          .setLngLat([parsedModel.lng, parsedModel.lat])
          .addTo(map);

        if (!isSameLocation) {
          const bounds = new mapboxgl.LngLatBounds([lng, lat], [lng, lat]);
          bounds.extend([parsedModel.lng, parsedModel.lat]);
          map.fitBounds(bounds, {
            padding: { top: 90, bottom: 170, left: 50, right: 50 },
            maxZoom: 15.5,
            pitch: 50,
          });
        }
      }
    };

    if (map.isStyleLoaded()) {
      addMarkers();
      sync3DLayers(map);
    } else {
      map.once("load", () => {
        addMarkers();
        sync3DLayers(map);
      });
    }

    return () => {
      if (orbitFrameRef.current !== null) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
      markerRef.current?.remove();
      modelMarkerRef.current?.remove();
      focusedPoiMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, lat, lng, modelCoordsStr, projectCoordsStr, markerThumb]);

  const handleSelectCameraPreset = (preset: CameraPreset) => {
    stopOrbit();
    setCameraPreset(preset);
    const map = mapRef.current;
    if (!map) return;
    const { tLat, tLng } = getTargetCoords();

    if (preset === "2d") {
      map.easeTo({ center: [tLng, tLat], pitch: 0, bearing: 0, zoom: 15, duration: 750 });
    } else if (preset === "aerial") {
      map.easeTo({ center: [tLng, tLat], pitch: 58, bearing: -18, zoom: 15.8, duration: 850 });
    } else {
      map.easeTo({ center: [tLng, tLat], pitch: 72, bearing: 25, zoom: 17.2, duration: 900 });
    }
  };

  const handleRotateStep = (deltaDeg: number) => {
    stopOrbit();
    const map = mapRef.current;
    if (!map) return;
    if (cameraPreset === "2d") {
      setCameraPreset("aerial");
      map.easeTo({ pitch: 58, bearing: map.getBearing() + deltaDeg, duration: 550 });
    } else {
      map.easeTo({ bearing: map.getBearing() + deltaDeg, duration: 500 });
    }
  };

  const toggleMapStyle = () => {
    const next = mapStyle === "streets" ? "satellite" : "streets";
    setMapStyle(next);
    mapRef.current?.setStyle(MAP_STYLES[next]);
  };

  const handleFocusAmenityOnMap = useCallback(
    (amenity: NearbyAmenityItem) => {
      stopOrbit();
      const map = mapRef.current;
      if (!map) return;

      focusedPoiMarkerRef.current?.remove();

      const el = document.createElement("div");
      el.className = "flex flex-col items-center cursor-pointer z-40";

      const badge = document.createElement("div");
      badge.className =
        "bg-indigo-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xl border-2 border-white whitespace-nowrap max-w-[200px] truncate";
      badge.innerText = `${amenity.name} (${amenity.distanceKm.toFixed(1)} km)`;

      const pin = document.createElement("div");
      pin.className =
        "mt-1 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white shadow-lg animate-pulse";

      el.appendChild(badge);
      el.appendChild(pin);

      focusedPoiMarkerRef.current = new mapboxgl.Marker({ element: el })
        .setLngLat([amenity.lng, amenity.lat])
        .addTo(map);

      const bounds = new mapboxgl.LngLatBounds([lng, lat], [lng, lat]);
      bounds.extend([amenity.lng, amenity.lat]);
      map.fitBounds(bounds, {
        padding: { top: 100, bottom: 180, left: 60, right: 60 },
        maxZoom: 16,
        duration: 900,
      });
    },
    [lat, lng, stopOrbit]
  );

  return (
    <div className="relative w-full h-full bg-gray-50 overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full" />

      <MapToast message={routing.toastMessage} onDismiss={routing.dismissToast} />

      <BackButton />

      {/* Local Discovery: Nearby Schools, Hospitals, Malls, Parks, Banks */}
      <NearbyAmenitiesBar
        mapRef={mapRef}
        centerLat={lat}
        centerLng={lng}
        hiddenOnMobile={is3DPanelOpen}
      />

      {/* Top-right Map Style & 3D Studio Toggle */}
      <div className="absolute top-3.5 sm:top-4 right-16 sm:right-[70px] z-20 flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={toggleMapStyle}
          title={mapStyle === "streets" ? "Bản đồ Vệ tinh" : "Bản đồ Đường phố"}
          className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center transition-all ${
            mapStyle === "satellite"
              ? "bg-blue-600 text-white border-blue-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          onClick={() => setIs3DPanelOpen((v) => !v)}
          title="Mở bảng tương tác dự án 3D"
          className={`h-9 px-2.5 sm:h-11 sm:px-3 rounded-xl shadow-lg border backdrop-blur-md flex items-center justify-center gap-1 text-xs font-bold transition-all ${
            is3DPanelOpen || isOrbiting || cameraPreset !== "2d"
              ? "bg-blue-600 text-white border-blue-500"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50"
          }`}
        >
          <Box className="w-4 h-4" />
          <span>3D</span>
        </button>
      </div>

      {/* Interactive 3D Project Studio Panel */}
      <Project3DControls
        isOpen={is3DPanelOpen}
        onToggleOpen={() => setIs3DPanelOpen((v) => !v)}
        cameraPreset={cameraPreset}
        onSelectCameraPreset={handleSelectCameraPreset}
        isOrbiting={isOrbiting}
        onToggleOrbit={() => {
          if (!isOrbiting && cameraPreset === "2d") {
            setCameraPreset("aerial");
          }
          setIsOrbiting((v) => !v);
        }}
        onRotateStep={handleRotateStep}
        lighting={lighting}
        onSelectLighting={(preset) => {
          if (cameraPreset === "2d") setCameraPreset("aerial");
          setLighting(preset);
        }}
        showRadiusRings={showRadiusRings}
        onToggleRadiusRings={() => setShowRadiusRings((v) => !v)}
      />

      <LocationInput
        show={routing.showManualInput}
        onClose={() => routing.setShowManualInput(false)}
        onLocationSelected={(uLng, uLat) => {
          stopOrbit();
          routing.handleLocationSelected(uLng, uLat);
        }}
        isRouting={routing.isRouting}
        error={routing.locationError}
      />

      <SingleMapCard
        project={project}
        distance={routing.routeDistance}
        duration={routing.routeDuration}
        hasActiveRoute={routing.hasActiveRoute}
        isRouting={routing.isRouting}
        routeType={routeType}
        onRouteTypeChange={(t) => {
          stopOrbit();
          setRouteType(t);
        }}
        onDrawRoute={() => {
          stopOrbit();
          routing.drawMapboxRoute();
        }}
        onToggleManualInput={() => routing.setShowManualInput((v) => !v)}
        onClearRoute={routing.clearRoute}
        onOpenGoogleMaps={routing.openGoogleMaps}
        onOpenGrab={routing.openGrab}
        onOpenXanhSM={routing.openXanhSM}
        onOpenInfo={() => setIsInfoOpen(true)}
        onOpenVideo={() => setIsVideoOpen(true)}
        onOpen360={() => setIs360Open(true)}
      />

      <SingleProjectInfoSheet
        projectData={project}
        lat={lat}
        lng={lng}
        isOpen={isInfoOpen}
        onOpenChange={setIsInfoOpen}
        onFocusAmenityOnMap={handleFocusAmenityOnMap}
      />

      <SingleProjectVideoSheet
        slug={project.slug}
        isOpen={isVideoOpen}
        onOpenChange={setIsVideoOpen}
        projectData={project}
      />

      <VirtualTour360Modal
        open={is360Open}
        onOpenChange={setIs360Open}
        url={project.tour360Url}
        projectTitle={project.title}
      />

      <ProjectShareButton
        slug={project.slug}
        title={project.title || "Dự án"}
        urlSyncKey={routeType}
      />
    </div>
  );
}
