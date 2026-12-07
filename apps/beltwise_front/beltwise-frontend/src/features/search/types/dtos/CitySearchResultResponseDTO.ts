/** City item returned inside `SearchResultResponseDTO.cities` from `GET /search`. */
export interface CitySearchResultResponseDTO {
  id: string;
  cityName: string;
  stateCode: string;
  accidentCount: number;
}
