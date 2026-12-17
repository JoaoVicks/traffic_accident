import type { GeographicBoundaryPropertiesDTO } from './GeographicBoundaryPropertiesDTO';
import type { GeographicGeometryDTO } from './GeographicGeometryDTO';

/** GeoJSON Feature representing a geographic boundary. */
export interface GeographicBoundaryFeatureDTO {
  type: 'Feature';
  geometry: GeographicGeometryDTO;
  properties: GeographicBoundaryPropertiesDTO;
}
