import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
import {
  GeoJSONSource,
  MapLibreMap as Map,
  setWorkerUrl,
  type DataDrivenPropertyValueSpecification,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection } from "geojson";
import { parseAnalyticsScopeFromSearchParams } from "@/features/analytics";
import {
  useAccidentMapPoints,
  useGeographicBoundary,
} from "../hooks/useAccidentMapPoints";
import type { GeographicBoundaryScope } from "../services/mapService";
import type { MapGeographicBoundaryResponseDTO } from "../dtos";

setWorkerUrl(maplibreWorkerUrl);

const EMPTY_BOUNDARY_COLLECTION: FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

const SEVERITY_COLOR_EXPRESSION: DataDrivenPropertyValueSpecification<string> = [
  "match",
  ["get", "accidentClassification"],
  "Fatal",
  "#FF312A",
  "Grave",
  "#F54B01",
  "Leve",
  "#FF9300",
  ["Sem Vítimas", "Sem vítimas"],
  "#FFC309",
  "#FF4E01",
];

const PULSE_CYCLE_MS = 2200;

function toBoundaryFeatureCollection(
  boundary: MapGeographicBoundaryResponseDTO | null,
): FeatureCollection {
  if (!boundary?.feature) {
    return EMPTY_BOUNDARY_COLLECTION;
  }

  return {
    type: "FeatureCollection",
    features: [boundary.feature],
  };
}

export function MapView() {
  const [searchParams] = useSearchParams();
  const parsedScope = useMemo(
    () => parseAnalyticsScopeFromSearchParams(searchParams),
    [searchParams],
  );
  const boundaryTarget = useMemo<{
    scope: GeographicBoundaryScope;
    id: string;
  } | null>(() => {
    const searchId = parsedScope.filters.searchId?.trim() ?? "";
    if (!searchId) return null;

    if (
      parsedScope.filters.searchType === "STATES" ||
      parsedScope.filters.searchType === "CITIES"
    ) {
      return {
        scope: parsedScope.filters.searchType,
        id: searchId,
      };
    }

    return null;
  }, [parsedScope.filters.searchId, parsedScope.filters.searchType]);

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const mapPoints = useAccidentMapPoints(parsedScope.filters);
  const { data: selectedBoundary } = useGeographicBoundary(
    boundaryTarget?.scope ?? null,
    boundaryTarget?.id ?? "",
    Boolean(boundaryTarget),
  );

  const mapPointsRef = useRef(mapPoints);
  const selectedBoundaryRef = useRef(selectedBoundary);

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new Map({
      container: mapContainer.current,
      style:
        "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json?key=cb1_5cm1_1_d8432d13b8720c8b070b1b4c",
      center: [-46.5333, -23.4628],
      zoom: 10,
    });

    mapRef.current = map;

    map.on("error", (event) => {
      console.error("MapLibre error:", event.error);
    });

    map.on("load", () => {
      if (!mapPointsRef.current) return;

      map.addSource("accidents", {
        type: "geojson",
        data: mapPointsRef.current,
      });

      map.addSource("selected-boundary", {
        type: "geojson",
        data: toBoundaryFeatureCollection(selectedBoundaryRef.current),
      });

      map.addLayer({
        id: "selected-boundary-fill",
        type: "fill",
        source: "selected-boundary",
        paint: {
          "fill-color": "#FFC309",
          "fill-opacity": 0.00,
        },
      });

      // Soft outer glow
      map.addLayer({
        id: "selected-boundary-glow",
        type: "line",
        source: "selected-boundary",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#FFC309",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4,
            6,
            10,
            10,
            15,
            14,
          ],
          "line-blur": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4,
            4,
            10,
            6,
            15,
            8,
          ],
          "line-opacity": 0.35,
        },
      });

      // Crisp inner border
      map.addLayer({
        id: "selected-boundary-outline",
        type: "line",
        source: "selected-boundary",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#F7830C",
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4,
            1.25,
            10,
            2,
            15,
            2.5,
          ],
          "line-opacity": 0.95,
        },
      });

      map.addLayer({
        id: "accident-points-pulse",
        type: "circle",
        source: "accidents",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            4,
            10,
            8,
            15,
            14,
          ],
          "circle-color": SEVERITY_COLOR_EXPRESSION,
          "circle-opacity": 0.18,
          "circle-stroke-width": 0.8,
          "circle-stroke-color": SEVERITY_COLOR_EXPRESSION,
          "circle-stroke-opacity": 0.75,
        },
      });

      map.addLayer({
        id: "accident-points",
        type: "circle",
        source: "accidents",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            2,
            10,
            4,
            15,
            7,
          ],
          "circle-color": SEVERITY_COLOR_EXPRESSION,
          "circle-stroke-width": 1,
          "circle-stroke-color": SEVERITY_COLOR_EXPRESSION,
          "circle-opacity": 0.92,
        },
      });
    });

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let pulseFrameId = 0;
    const pulseStart = performance.now();

    const animateRadarPulse = (now: number) => {
      if (
        map.getLayer("accident-points-pulse") &&
        mapPointsRef.current.features.length > 0
      ) {
        const linearProgress = ((now - pulseStart) % PULSE_CYCLE_MS) / PULSE_CYCLE_MS;
        const eased = 1 - Math.pow(1 - linearProgress, 2);

        const radius5 = 2 + eased * 8;
        const radius10 = 4 + eased * 14;
        const radius15 = 7 + eased * 22;

        map.setPaintProperty("accident-points-pulse", "circle-radius", [
          "interpolate",
          ["linear"],
          ["zoom"],
          5,
          radius5,
          10,
          radius10,
          15,
          radius15,
        ]);
        map.setPaintProperty(
          "accident-points-pulse",
          "circle-stroke-opacity",
          (1 - linearProgress) * 0.85,
        );
        map.setPaintProperty(
          "accident-points-pulse",
          "circle-opacity",
          (1 - linearProgress) * 0.16,
        );
      }

      pulseFrameId = requestAnimationFrame(animateRadarPulse);
    };

    if (!prefersReducedMotion) {
      pulseFrameId = requestAnimationFrame(animateRadarPulse);
    }

    return () => {
      if (pulseFrameId) {
        cancelAnimationFrame(pulseFrameId);
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    mapPointsRef.current = mapPoints;
    const map = mapRef.current;
    if (!map) return;

    const source = map.getSource("accidents") as GeoJSONSource | undefined;
    source?.setData(mapPoints);
  }, [mapPoints]);

  useEffect(() => {
    selectedBoundaryRef.current = selectedBoundary;
    const map = mapRef.current;
    if (!map) return;

    const source = map.getSource("selected-boundary") as
      | GeoJSONSource
      | undefined;
    source?.setData(toBoundaryFeatureCollection(selectedBoundary));

    if (selectedBoundary?.bounds) {
      const { west, south, east, north } = selectedBoundary.bounds;
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        { padding: 48, duration: 600 },
      );
    }
  }, [selectedBoundary]);

  useEffect(() => {
    if (!selectedBoundary?.feature) return;

    let frameId = 0;
    const startTime = performance.now();

    const animateGlow = (now: number) => {
      const map = mapRef.current;
      if (map && map.getLayer("selected-boundary-glow")) {
        const wave = (Math.sin(((now - startTime) / 1000) * 2) + 1) / 2;
        const opacity = 0.2 + wave * 0.28;
        map.setPaintProperty("selected-boundary-glow", "line-opacity", opacity);
      }
      frameId = requestAnimationFrame(animateGlow);
    };

    frameId = requestAnimationFrame(animateGlow);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [selectedBoundary]);

  return (
    <div
      aria-label="Área do mapa"
      className="absolute inset-0 z-0 overflow-hidden"
    >
      <div ref={mapContainer} className="h-full w-full" />
    </div>
  );
}
