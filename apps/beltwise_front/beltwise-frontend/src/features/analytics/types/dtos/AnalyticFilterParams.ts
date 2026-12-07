/** Geographic scope supported by `AnalyticFilterDTO`. */
export type AnalyticsSearchType = 'STATES' | 'CITIES' | 'ROADS';

/** Metric toggle supported by `/analytics/severity-distribution/{type}` and `/analytics/time-distribution/{type}`. */
export type AnalyticsMetricType = 'ACCIDENT' | 'VICTIM';

/** Query parameters accepted by `AnalyticsController` (`AnalyticFilterDTO`). */
export interface AnalyticFilterParams {
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  vehicleType?: string;
  accidentClassification?: string;
  searchType?: AnalyticsSearchType;
  searchId?: string;
  roadId?: string;
}
