import type {
  AccidentSummaryDTO,
  AnalyticFilterParams,
  AnalyticsMetricType,
  SeverityDistributionDTO,
  TimeDistributionDTO,
  VehicleDistributionDTO,
  WeatherDistributionDTO,
} from '../types/analytics';

import { fetchAnalyticsJson } from '@/shared/services/helpers';



/** Structured error thrown when an analytics API request fails. */
export class AnalyticsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AnalyticsApiError';
    this.status = status;
  }
}



/** Fetches overall accident and victim totals from `GET /analytics/summary`. */
export function getAnalyticsSummary(
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<AccidentSummaryDTO> {
  return fetchAnalyticsJson<AccidentSummaryDTO>('/analytics/summary', filters, signal);
}

/** Fetches severity counts by `ACCIDENT` or `VICTIM` from `GET /analytics/severity-distribution/{type}`. */
export function getSeverityDistribution(
  type: AnalyticsMetricType,
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<SeverityDistributionDTO[]> {
  return fetchAnalyticsJson<SeverityDistributionDTO[]>(
    `/analytics/severity-distribution/${type}`,
    filters,
    signal,
  );
}

/** Fetches vehicle counts from `GET /analytics/vehicle-distribution`. */
export function getVehicleDistribution(
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<VehicleDistributionDTO[]> {
  return fetchAnalyticsJson<VehicleDistributionDTO[]>(
    '/analytics/vehicle-distribution',
    filters,
    signal,
  );
}

/** Fetches weather condition counts from `GET /analytics/weather-distribution`. */
export function getWeatherDistribution(
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<WeatherDistributionDTO[]> {
  return fetchAnalyticsJson<WeatherDistributionDTO[]>(
    '/analytics/weather-distribution',
    filters,
    signal,
  );
}

/** Fetches hourly event counts by `ACCIDENT` or `VICTIM` from `GET /analytics/time-distribution/{type}`. */
export function getTimeDistribution(
  type: AnalyticsMetricType,
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<TimeDistributionDTO[]> {
  return fetchAnalyticsJson<TimeDistributionDTO[]>(
    `/analytics/time-distribution/${type}`,
    filters,
    signal,
  );
}

