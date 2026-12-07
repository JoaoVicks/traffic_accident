/** Road item returned inside `SearchResultResponseDTO.roads` from `GET /search`. */
export interface RoadSearchProjectionDTO {
  id: string;
  roadCode: string;
  accidentCount: number;
}
