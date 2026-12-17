import type { MultiPolygon, Polygon } from 'geojson';

/** GeoJSON geometry payload for a geographic boundary feature. */
export type GeographicGeometryDTO =
  | Pick<Polygon, 'type' | 'coordinates'>
  | Pick<MultiPolygon, 'type' | 'coordinates'>;
