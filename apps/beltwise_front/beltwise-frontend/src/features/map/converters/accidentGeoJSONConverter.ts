import type { FeatureCollection, Point } from "geojson";
import type { MapPointsDto } from "../dtos/MapPoints";



////criação dos pontos que representam os accidents  no mapa ç problema com geoJSON


export function toAccidentGeoJSON(
  accidents: MapPointsDto[],
): FeatureCollection<Point, MapPointsDto> {
  return {
    type: "FeatureCollection",
    features: accidents
      .filter(
        (accident) =>
          typeof accident.longitude === "number" &&
          Number.isFinite(accident.longitude) &&
          typeof accident.latitude === "number" &&
          Number.isFinite(accident.latitude),
      )
      .map((accident) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [accident.longitude as number, accident.latitude as number],
        },
        properties: accident,
      })),
  };
}