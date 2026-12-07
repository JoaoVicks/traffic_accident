/** State suggestion item returned by `GET /search` (`StateSearchResultResponseDTO`). */
export interface StateSearchResultResponseDTO {
  id: string;
  stateName: string;
  accidentCount: number;
}
