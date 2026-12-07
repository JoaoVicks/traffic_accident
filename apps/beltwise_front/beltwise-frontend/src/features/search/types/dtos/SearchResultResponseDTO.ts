import type { CitySearchResultResponseDTO } from './CitySearchResultResponseDTO';
import type { RoadSearchProjectionDTO } from './RoadSearchProjectionDTO';
import type { StateSearchResultResponseDTO } from './StateSearchResultResponseDTO';

/** Grouped search suggestions payload returned by `GET /search`. */
export interface SearchResultResponseDTO {
  states: StateSearchResultResponseDTO[];
  cities: CitySearchResultResponseDTO[];
  roads: RoadSearchProjectionDTO[];
}
