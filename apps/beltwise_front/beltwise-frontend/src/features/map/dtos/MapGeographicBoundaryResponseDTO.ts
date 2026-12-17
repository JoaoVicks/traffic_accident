import type { GeographicBoundaryFeatureDTO } from './GeographicBoundaryFeatureDTO';
import type { GeographicBoundsDTO } from './GeographicBoundsDTO';

/** Response DTO from `GET /map/geographic/states/{stateId}`. */
export interface MapGeographicBoundaryResponseDTO {
  feature: GeographicBoundaryFeatureDTO;
  bounds: GeographicBoundsDTO;
}
