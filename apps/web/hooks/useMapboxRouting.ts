"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import mapboxgl from "mapbox-gl";
import { formatDuration, isAbortError } from "@dxmd/shared/utils";
import { fetchJson } from "@/lib/http";

interface MapboxDirectionsResponse {
  routes?: Array<{
    geometry: GeoJSON.LineString;
    distance?: number;
    duration?: number;
  }>;
}

interface UseMapboxRoutingOptions {
  mapRef: React.RefObject<mapboxgl.Map | null>;
  getTargetCoords: () => { tLat: number; tLng: number };
  destinationLabel: string;
  routeColor?: string;
}

export function useMapboxRouting({
  mapRef,
  getTargetCoords,
  destinationLabel,
  routeColor = "#2563eb",
}: UseMapboxRoutingOptions) {
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const userLocationRef = useRef<{ lng: number; lat: number } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeAbortRef = useRef<AbortController | null>(null);

  const [isRouting, setIsRouting] = useState(false);
  const [routeDistance, setRouteDistance] = useState<string | null>(null);
  const [routeDuration, setRouteDuration] = useState<string | null>(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      routeAbortRef.current?.abort();
    };
  }, []);

  const clearRoute = useCallback(() => {
    routeAbortRef.current?.abort();
    const map = mapRef.current;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    userLocationRef.current = null;
    setRouteDistance(null);
    setRouteDuration(null);
    setLocationError("");

    if (map) {
      if (map.getLayer("route")) map.removeLayer("route");
      if (map.getSource("route")) map.removeSource("route");
      const { tLat, tLng } = getTargetCoords();
      map.flyTo({ center: [tLng, tLat], zoom: 15, duration: 700 });
    }
  }, [mapRef, getTargetCoords]);

  const renderRouteOnMap = useCallback(
    async (userLng: number, userLat: number) => {
      userLocationRef.current = { lng: userLng, lat: userLat };
      const { tLat, tLng } = getTargetCoords();
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

      routeAbortRef.current?.abort();
      const controller = new AbortController();
      routeAbortRef.current = controller;

      try {
        const json = await fetchJson<MapboxDirectionsResponse>(
          `https://api.mapbox.com/directions/v5/mapbox/driving/${userLng},${userLat};${tLng},${tLat}?steps=true&geometries=geojson&access_token=${token}`,
          { signal: controller.signal, timeoutMs: 10_000 }
        );
        if (!json.routes || json.routes.length === 0) {
          showToast("Không thể tìm thấy đường đi từ vị trí này.");
          return;
        }

        const routeData = json.routes[0];
        const routeGeometry = routeData.geometry;

        if (typeof routeData.distance === "number") {
          setRouteDistance(`${(routeData.distance / 1000).toFixed(1)} km`);
        }
        setRouteDuration(formatDuration(routeData.duration));

        const map = mapRef.current;
        if (map) {
          if (userMarkerRef.current) userMarkerRef.current.remove();

          const userEl = document.createElement("div");
          userEl.className =
            "w-6 h-6 bg-blue-600 rounded-full border-4 border-white shadow-lg shadow-blue-500/50 flex items-center justify-center animate-pulse";
          userMarkerRef.current = new mapboxgl.Marker(userEl)
            .setLngLat([userLng, userLat])
            .addTo(map);

          const existingSource = map.getSource("route") as mapboxgl.GeoJSONSource | undefined;
          if (existingSource) {
            existingSource.setData(routeGeometry);
          } else {
            map.addLayer({
              id: "route",
              type: "line",
              source: {
                type: "geojson",
                data: routeGeometry,
              },
              layout: { "line-join": "round", "line-cap": "round" },
              paint: {
                "line-color": routeColor,
                "line-width": 6,
                "line-opacity": 0.85,
              },
            });
          }

          const bounds = new mapboxgl.LngLatBounds([userLng, userLat], [userLng, userLat]);
          bounds.extend([tLng, tLat]);
          map.fitBounds(bounds, {
            padding: { top: 90, bottom: 150, left: 60, right: 60 },
            speed: 1.2,
          });
        }
      } catch (err) {
        if (isAbortError(err)) return;
        console.error("Failed to fetch Mapbox directions:", err);
        showToast("Không thể tải tuyến đường, vui lòng thử lại sau.");
      }
    },
    [getTargetCoords, mapRef, routeColor, showToast]
  );

  const recalculateIfActive = useCallback(() => {
    if (userLocationRef.current) {
      renderRouteOnMap(userLocationRef.current.lng, userLocationRef.current.lat);
    }
  }, [renderRouteOnMap]);

  const drawMapboxRoute = useCallback(() => {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Trình duyệt không hỗ trợ định vị. Vui lòng tự nhập vị trí.");
      setShowManualInput(true);
      return;
    }

    setIsRouting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await renderRouteOnMap(position.coords.longitude, position.coords.latitude);
        setShowManualInput(false);
        setIsRouting(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        setIsRouting(false);
        setLocationError("Không lấy được vị trí GPS. Bạn có thể nhập điểm xuất phát bên dưới.");
        setShowManualInput(true);
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }, [renderRouteOnMap]);

  const handleLocationSelected = useCallback(
    async (lng: number, lat: number) => {
      setIsRouting(true);
      setLocationError("");
      try {
        await renderRouteOnMap(lng, lat);
        setShowManualInput(false);
      } catch (err) {
        console.error("Routing from suggestion failed:", err);
        setLocationError("Lỗi tìm đường, xin thử lại sau.");
      } finally {
        setIsRouting(false);
      }
    },
    [renderRouteOnMap]
  );

  const openGoogleMaps = useCallback(() => {
    const { tLat, tLng } = getTargetCoords();
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${tLat},${tLng}`,
      "_blank",
      "noopener,noreferrer"
    );
  }, [getTargetCoords]);

  const openGrab = useCallback(() => {
    const { tLat, tLng } = getTargetCoords();
    const destName = encodeURIComponent(destinationLabel || "Dự án");
    window.open(
      `https://app.grab.com/action/open?screenType=BOOKING&dropOffLatitude=${tLat}&dropOffLongitude=${tLng}&dropOffTitle=${destName}`,
      "_blank",
      "noopener,noreferrer"
    );
  }, [getTargetCoords, destinationLabel]);

  const openXanhSM = useCallback(() => {
    showToast("Tính năng đặt xe Xanh SM đang được tích hợp. Bạn có thể dùng Grab hoặc Google Maps!");
  }, [showToast]);

  return {
    isRouting,
    routeDistance,
    routeDuration,
    hasActiveRoute: Boolean(routeDistance),
    showManualInput,
    setShowManualInput,
    locationError,
    toastMessage,
    dismissToast,
    drawMapboxRoute,
    handleLocationSelected,
    recalculateIfActive,
    clearRoute,
    openGoogleMaps,
    openGrab,
    openXanhSM,
  };
}
