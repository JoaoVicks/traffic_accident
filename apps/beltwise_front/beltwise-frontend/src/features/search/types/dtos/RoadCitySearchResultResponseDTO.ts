/** Road-city stretch item returned by `GET /search/road-cities/{id}`. */
export interface RoadCitySearchResultResponseDTO {
  roadId: string;
  cityId: string;
  cityName: string;
  accidentCount: number;
}
