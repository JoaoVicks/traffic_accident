/** Response DTO item from `GET /analytics/severity-distribution/{type}`. */
export interface SeverityDistributionDTO {
  severity: string;
  count: number;
}
