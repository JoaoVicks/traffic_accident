import { useEffect, useRef } from "react";
import { MapLibreMap as Map, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(maplibreWorkerUrl);

export function MapView() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json?key=cb1_5cm1_1_d8432d13b8720c8b070b1b4c",
      center: [-46.5333, -23.4628],
      zoom: 10,
    });

    map.on("error", (event) => {
      console.error("MapLibre error:", event.error);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <div
      aria-label="Área do mapa"
      className="absolute inset-0 z-0 overflow-hidden"
    >
      <div ref={mapContainer} className="h-full w-full" />
    </div>
  );
}
