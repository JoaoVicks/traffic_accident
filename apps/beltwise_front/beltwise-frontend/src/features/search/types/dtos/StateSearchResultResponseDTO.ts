/** State suggestion item returned by `GET /search` (`StateSearchResultResponseDTO`). */
export interface StateSearchResultResponseDTO {
  id: string;
  stateCode:string;
  stateName: string;
  accidentCount: number;
}
