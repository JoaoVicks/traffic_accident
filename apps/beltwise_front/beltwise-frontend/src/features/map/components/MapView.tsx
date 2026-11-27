import { useEffect, useRef } from "react";
import { GeoJSONSource, MapLibreMap as Map, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { useAccidentMapPoints } from "../hooks";

setWorkerUrl(maplibreWorkerUrl);

export function MapView() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const mapPoints = useAccidentMapPoints();
  console.log(mapPoints);
  const mapPointsRef = useRef(mapPoints);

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
          "circle-color": [
            "match",
            ["get", "accidentClassification"],
            "Fatal",
            "#FF312A",
            "Grave",
            "#F54B01",
            "Leve",
            "#FF9300",
            "Sem Vítimas",
            "#FFC309",
            "#FF4E01", // fallback color if a value doesn't match
          ],
          "circle-stroke-width": 1,
          "circle-stroke-color": "#FFFFFF",
          "circle-opacity": 0.85,
        },
      });
    });

    return () => {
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

  return (
    <div
      aria-label="Área do mapa"
      className="absolute inset-0 z-0 overflow-hidden"
    >
      <div ref={mapContainer} className="h-full w-full" />
    </div>
  );
}
