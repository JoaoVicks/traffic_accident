import { useEffect, useMemo, useRef, useState } from "react";
import { useMatch, useNavigate, useSearchParams } from "react-router";
import {
  GeoJSONSource,
  MapLibreMap as Map,
  setWorkerUrl,
  type DataDrivenPropertyValueSpecification,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection } from "geojson";
import {
  IncidentMapCard,
  useAccidentDetails,
} from "@/features/accidents";
import { parseAnalyticsScopeFromSearchParams } from "@/features/analytics";
import { MapOverlaySlot } from "./MapOverlaySlot";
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

const SEVERITY_COLORS = {
  fatal: "#FF312A",
  grave: "#F54B01",
  leve: "#FF9300",
  noVictims: "#FFC309",
  fallback: "#FF4E01",
} as const;

const SEVERITY_COLOR_EXPRESSION: DataDrivenPropertyValueSpecification<string> = [
  "match",
  ["get", "accidentClassification"],
  "Fatal",
  SEVERITY_COLORS.fatal,
  "Grave",
  SEVERITY_COLORS.grave,
  "Leve",
  SEVERITY_COLORS.leve,
  ["Sem Vítimas", "Sem vítimas"],
  SEVERITY_COLORS.noVictims,
  SEVERITY_COLORS.fallback,
];

function getSeverityColor(classification?: string): string {
  const normalized = classification?.trim().toLowerCase() ?? "";
  if (normalized === "fatal") return SEVERITY_COLORS.fatal;
  if (normalized === "grave") return SEVERITY_COLORS.grave;
  if (normalized === "leve") return SEVERITY_COLORS.leve;
  if (normalized === "sem vítimas" || normalized === "sem vitimas") {
    return SEVERITY_COLORS.noVictims;
  }
  return SEVERITY_COLORS.fallback;
}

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

interface SelectedMapAccident {
  id: string;
  classification: string;
  lngLat: [number, number];
  point: { x: number; y: number };
  inViewport: boolean;
}

export function MapView() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const accidentDetailMatch = useMatch("/accidents/:accidentId");
  const routeAccidentId = accidentDetailMatch?.params.accidentId ?? "";
  const [selectedAccident, setSelectedAccident] =
    useState<SelectedMapAccident | null>(null);
  const [isIdCopied, setIsIdCopied] = useState(false);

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
  const selectedAccidentRef = useRef(selectedAccident);

  useEffect(() => {
    selectedAccidentRef.current = selectedAccident;
  }, [selectedAccident]);

  const activeAccidentId = selectedAccident?.id || routeAccidentId;
  const { data: selectedAccidentDetails } = useAccidentDetails(
    activeAccidentId,
    Boolean(activeAccidentId),
  );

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

      map.on("mouseenter", "accident-points", () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", "accident-points", () => {
        map.getCanvas().style.cursor = "";
      });

      map.on("click", "accident-points", (event) => {
        const feature = event.features?.[0];
        const properties = feature?.properties as
          | { id?: unknown; accidentClassification?: unknown }
          | undefined;
        const accidentId =
          typeof properties?.id === "string" ? properties.id : "";
        if (!accidentId) return;

        const coordinates =
          feature?.geometry?.type === "Point" &&
          Array.isArray(feature.geometry.coordinates) &&
          feature.geometry.coordinates.length >= 2
            ? ([
                Number(feature.geometry.coordinates[0]),
                Number(feature.geometry.coordinates[1]),
              ] as [number, number])
            : ([event.lngLat.lng, event.lngLat.lat] as [number, number]);

        const projected = map.project(coordinates);
        const canvas = map.getCanvas();
        const inViewport =
          projected.x >= 0 &&
          projected.y >= 0 &&
          projected.x <= canvas.clientWidth &&
          projected.y <= canvas.clientHeight;

        setSelectedAccident({
          id: accidentId,
          classification:
            typeof properties?.accidentClassification === "string"
              ? properties.accidentClassification
              : "",
          lngLat: coordinates,
          point: { x: projected.x, y: projected.y },
          inViewport,
        });
      });

      map.on("click", (event) => {
        const hitFeatures = map.queryRenderedFeatures(event.point, {
          layers: ["accident-points"],
        });
        if (hitFeatures.length === 0) {
          setSelectedAccident(null);
        }
      });

      map.on("move", () => {
        const current = selectedAccidentRef.current;
        if (!current) return;
        const projected = map.project(current.lngLat);
        const canvas = map.getCanvas();
        const inViewport =
          projected.x >= 0 &&
          projected.y >= 0 &&
          projected.x <= canvas.clientWidth &&
          projected.y <= canvas.clientHeight;
        setSelectedAccident((prev) =>
          prev
            ? {
                ...prev,
                point: { x: projected.x, y: projected.y },
                inViewport,
              }
            : null,
        );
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

  useEffect(() => {
    if (!isIdCopied) return;
    const timer = window.setTimeout(() => setIsIdCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [isIdCopied]);

  useEffect(() => {
    if (!selectedAccident) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedAccident(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedAccident]);

  const previewAccidentId = selectedAccident
    ? selectedAccident.id.startsWith("#")
      ? selectedAccident.id
      : `#${selectedAccident.id}`
    : "";

  const handleCopyPreviewId = () => {
    if (!previewAccidentId) return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(previewAccidentId);
    }
    setIsIdCopied(true);
  };

  const handleOpenPreviewDetails = () => {
    if (!selectedAccident) return;
    const targetId = selectedAccident.id.replace(/^#/, "");
    const query = searchParams.toString();
    navigate({
      pathname: `/accidents/${encodeURIComponent(targetId)}`,
      search: query ? `?${query}` : "",
    });
  };

  return (
    <div
      aria-label="Área do mapa"
      className="absolute inset-0 z-0 overflow-hidden"
    >
      <div ref={mapContainer} className="h-full w-full" />
      {selectedAccident && selectedAccident.inViewport ? (
        <MapOverlaySlot>
          <IncidentMapCard
            accidentId={selectedAccidentDetails?.id ?? previewAccidentId}
            dateLabel={selectedAccidentDetails?.dateLabel ?? "..."}
            involvedLabel={selectedAccidentDetails?.involvedLabel ?? "..."}
            fatalitiesLabel={selectedAccidentDetails?.fatalitiesLabel ?? "..."}
            periodLabel={selectedAccidentDetails?.periodOnlyLabel ?? "..."}
            isFatal={
              selectedAccidentDetails?.isFatal ??
              selectedAccident.classification.toLowerCase().includes("fatal")
            }
            markerColor={getSeverityColor(selectedAccident.classification)}
            isIdCopied={isIdCopied}
            anchorPoint={selectedAccident.point}
            onCopyId={handleCopyPreviewId}
            onDetailsClick={handleOpenPreviewDetails}
          />
        </MapOverlaySlot>
      ) : null}
    </div>
  );
}
