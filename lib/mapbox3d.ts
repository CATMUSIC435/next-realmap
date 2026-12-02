import type mapboxgl from "mapbox-gl";

export type LightingPreset = "day" | "sunset" | "night";
export type CameraPreset = "2d" | "aerial" | "closeup";

export const LAYER_3D_BUILDINGS = "realmap-3d-buildings";
export const SOURCE_PROJECT_3D = "realmap-project-3d-source";
export const LAYER_PROJECT_3D = "realmap-project-3d-extrusion";
export const SOURCE_RADIUS_RINGS = "realmap-radius-rings-source";
export const LAYER_RADIUS_FILL = "realmap-radius-rings-fill";
export const LAYER_RADIUS_LINE = "realmap-radius-rings-line";
export const LAYER_RADIUS_LABEL = "realmap-radius-rings-label";

/**
 * Creates a GeoJSON circle polygon in WGS84 coordinates around (lng, lat).
 */
function createCircleCoords(
  lng: number,
  lat: number,
  radiusMeters: number,
  steps = 64
): [number, number][] {
  const coords: [number, number][] = [];
  const earthRadius = 6378137;
  const latRad = (lat * Math.PI) / 180;

  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    const dLat = (radiusMeters * Math.cos(angle)) / earthRadius;
    const dLng =
      (radiusMeters * Math.sin(angle)) / (earthRadius * Math.cos(latRad));
    coords.push([lng + (dLng * 180) / Math.PI, lat + (dLat * 180) / Math.PI]);
  }
  return coords;
}

/**
 * Adds or updates real 3D extruded buildings from Mapbox composite vector tiles.
 */
export function apply3DBuildingsLayer(
  map: mapboxgl.Map,
  enabled: boolean,
  lighting: LightingPreset = "day"
) {
  if (!map.isStyleLoaded()) return;

  if (!enabled) {
    if (map.getLayer(LAYER_3D_BUILDINGS)) {
      map.removeLayer(LAYER_3D_BUILDINGS);
    }
    return;
  }

  const colorPalette: Record<LightingPreset, [string, string, string]> = {
    day: ["#dbeafe", "#93c5fd", "#60a5fa"],
    sunset: ["#fed7aa", "#fb923c", "#f97316"],
    night: ["#1e293b", "#334155", "#38bdf8"],
  };
  const [lowColor, midColor, highColor] = colorPalette[lighting];

  if (map.getLayer(LAYER_3D_BUILDINGS)) {
    map.setPaintProperty(LAYER_3D_BUILDINGS, "fill-extrusion-color", [
      "interpolate",
      ["linear"],
      ["get", "height"],
      0,
      lowColor,
      45,
      midColor,
      120,
      highColor,
    ]);
    return;
  }

  if (!map.getSource("composite")) return;

  const layers = map.getStyle()?.layers || [];
  const labelLayerId = layers.find(
    (layer) =>
      layer.type === "symbol" &&
      Boolean((layer.layout as Record<string, unknown> | undefined)?.["text-field"])
  )?.id;

  map.addLayer(
    {
      id: LAYER_3D_BUILDINGS,
      source: "composite",
      "source-layer": "building",
      filter: ["==", "extrude", "true"],
      type: "fill-extrusion",
      minzoom: 12.5,
      paint: {
        "fill-extrusion-color": [
          "interpolate",
          ["linear"],
          ["get", "height"],
          0,
          lowColor,
          45,
          midColor,
          120,
          highColor,
        ],
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          12.5,
          0,
          14,
          ["get", "height"],
        ],
        "fill-extrusion-base": [
          "interpolate",
          ["linear"],
          ["zoom"],
          12.5,
          0,
          14,
          ["get", "min_height"],
        ],
        "fill-extrusion-opacity": 0.78,
        "fill-extrusion-vertical-gradient": true,
      },
    },
    labelLayerId
  );
}

/**
 * Adds a 3D architectural beacon / glowing massing block at the project's coordinates.
 */
export function applyProject3DBeacon(
  map: mapboxgl.Map,
  lng: number,
  lat: number,
  enabled: boolean
) {
  if (!map.isStyleLoaded()) return;

  if (!enabled) {
    if (map.getLayer(LAYER_PROJECT_3D)) map.removeLayer(LAYER_PROJECT_3D);
    if (map.getSource(SOURCE_PROJECT_3D)) map.removeSource(SOURCE_PROJECT_3D);
    return;
  }

  const baseFootprint = createCircleCoords(lng, lat, 36, 6); // Hexagonal 3D architectural podium
  const towerFootprint = createCircleCoords(lng, lat, 18, 6);

  const geojson: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { height: 22, base: 0, color: "#1d4ed8" },
        geometry: { type: "Polygon", coordinates: [baseFootprint] },
      },
      {
        type: "Feature",
        properties: { height: 95, base: 22, color: "#3b82f6" },
        geometry: { type: "Polygon", coordinates: [towerFootprint] },
      },
    ],
  };

  const existing = map.getSource(SOURCE_PROJECT_3D) as mapboxgl.GeoJSONSource | undefined;
  if (existing) {
    existing.setData(geojson);
  } else {
    map.addSource(SOURCE_PROJECT_3D, { type: "geojson", data: geojson });
  }

  if (!map.getLayer(LAYER_PROJECT_3D)) {
    map.addLayer({
      id: LAYER_PROJECT_3D,
      type: "fill-extrusion",
      source: SOURCE_PROJECT_3D,
      paint: {
        "fill-extrusion-color": ["get", "color"],
        "fill-extrusion-height": ["get", "height"],
        "fill-extrusion-base": ["get", "base"],
        "fill-extrusion-opacity": 0.85,
        "fill-extrusion-vertical-gradient": true,
      },
    });
  }
}

/**
 * Adds interactive concentric distance rings (500m, 1km, 2km) around the project.
 */
export function applyRadiusRings(
  map: mapboxgl.Map,
  lng: number,
  lat: number,
  enabled: boolean
) {
  if (!map.isStyleLoaded()) return;

  if (!enabled) {
    if (map.getLayer(LAYER_RADIUS_LABEL)) map.removeLayer(LAYER_RADIUS_LABEL);
    if (map.getLayer(LAYER_RADIUS_LINE)) map.removeLayer(LAYER_RADIUS_LINE);
    if (map.getLayer(LAYER_RADIUS_FILL)) map.removeLayer(LAYER_RADIUS_FILL);
    if (map.getSource(SOURCE_RADIUS_RINGS)) map.removeSource(SOURCE_RADIUS_RINGS);
    return;
  }

  const radii = [
    { meters: 2000, label: "2 km", opacity: 0.04 },
    { meters: 1000, label: "1 km", opacity: 0.06 },
    { meters: 500, label: "500 m", opacity: 0.09 },
  ];

  const features: GeoJSON.Feature[] = [];
  for (const r of radii) {
    const ringCoords = createCircleCoords(lng, lat, r.meters, 72);
    features.push({
      type: "Feature",
      properties: { label: r.label, opacity: r.opacity },
      geometry: { type: "Polygon", coordinates: [ringCoords] },
    });
    // Place label at northernmost point of each ring
    features.push({
      type: "Feature",
      properties: { label: r.label, isLabel: true },
      geometry: { type: "Point", coordinates: ringCoords[0] },
    });
  }

  const geojson: GeoJSON.FeatureCollection = { type: "FeatureCollection", features };
  const existing = map.getSource(SOURCE_RADIUS_RINGS) as mapboxgl.GeoJSONSource | undefined;
  if (existing) {
    existing.setData(geojson);
  } else {
    map.addSource(SOURCE_RADIUS_RINGS, { type: "geojson", data: geojson });
  }

  if (!map.getLayer(LAYER_RADIUS_FILL)) {
    map.addLayer({
      id: LAYER_RADIUS_FILL,
      type: "fill",
      source: SOURCE_RADIUS_RINGS,
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: {
        "fill-color": "#2563eb",
        "fill-opacity": ["get", "opacity"],
      },
    });
  }

  if (!map.getLayer(LAYER_RADIUS_LINE)) {
    map.addLayer({
      id: LAYER_RADIUS_LINE,
      type: "line",
      source: SOURCE_RADIUS_RINGS,
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: {
        "line-color": "#2563eb",
        "line-width": 1.8,
        "line-dasharray": [3, 2],
        "line-opacity": 0.65,
      },
    });
  }

  if (!map.getLayer(LAYER_RADIUS_LABEL)) {
    map.addLayer({
      id: LAYER_RADIUS_LABEL,
      type: "symbol",
      source: SOURCE_RADIUS_RINGS,
      filter: ["==", ["geometry-type"], "Point"],
      layout: {
        "text-field": ["get", "label"],
        "text-size": 11,
        "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"],
        "text-offset": [0, -0.6],
      },
      paint: {
        "text-color": "#1d4ed8",
        "text-halo-color": "#ffffff",
        "text-halo-width": 2,
      },
    });
  }
}

/**
 * Applies realistic atmosphere fog & 3D directional sunlight based on time-of-day preset.
 */
export function applyAtmosphereAndLight(
  map: mapboxgl.Map,
  lighting: LightingPreset,
  enabled: boolean
) {
  if (!map.isStyleLoaded()) return;

  try {
    if (!enabled) {
      map.setFog(null);
      return;
    }

    if (lighting === "day") {
      map.setFog({
        color: "rgb(220, 235, 255)",
        "high-color": "rgb(59, 130, 246)",
        "horizon-blend": 0.08,
        "space-color": "rgb(30, 64, 175)",
        "star-intensity": 0,
      });
      map.setLight({
        anchor: "viewport",
        color: "#ffffff",
        intensity: 0.45,
        position: [1.15, 210, 45],
      });
    } else if (lighting === "sunset") {
      map.setFog({
        color: "rgb(254, 215, 170)",
        "high-color": "rgb(194, 65, 12)",
        "horizon-blend": 0.14,
        "space-color": "rgb(49, 46, 129)",
        "star-intensity": 0.15,
      });
      map.setLight({
        anchor: "viewport",
        color: "#fdba74",
        intensity: 0.65,
        position: [1.5, 260, 20],
      });
    } else {
      map.setFog({
        color: "rgb(15, 23, 42)",
        "high-color": "rgb(30, 41, 59)",
        "horizon-blend": 0.12,
        "space-color": "rgb(2, 6, 23)",
        "star-intensity": 0.75,
      });
      map.setLight({
        anchor: "viewport",
        color: "#7dd3fc",
        intensity: 0.5,
        position: [1.2, 120, 35],
      });
    }
  } catch (err) {
    console.warn("Mapbox atmosphere/light skipped:", err);
  }
}
