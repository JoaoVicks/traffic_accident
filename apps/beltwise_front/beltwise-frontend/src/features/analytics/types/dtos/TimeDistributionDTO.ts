/** Response DTO item from `GET /analytics/time-distribution/{type}`. */
export interface TimeDistributionDTO {
  /** ISO `LocalTime` string from Spring/Jackson (e.g. `"14:00:00"`), or numeric tuple fallback. */
  time: string | readonly [number, number, number?];
  count: number;
}
