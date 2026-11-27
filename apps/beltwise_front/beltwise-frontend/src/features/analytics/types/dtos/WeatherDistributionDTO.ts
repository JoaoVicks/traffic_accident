/** Response DTO item from `GET /analytics/weather-distribution`. */
export interface WeatherDistributionDTO {
  weatherCondition: string;
  count: number;
}
