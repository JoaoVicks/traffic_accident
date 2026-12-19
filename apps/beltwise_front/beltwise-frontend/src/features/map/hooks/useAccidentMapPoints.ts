import {
  useAnalyticsQuery,
  type AnalyticFilterParams,
  type AnalyticsQueryState,
} from '@/features/analytics';
import type { FeatureCollection, Point } from 'geojson';
import { useMemo } from 'react';
import { toAccidentGeoJSON } from '../converters/accidentGeoJSONConverter';
import type { MapGeographicBoundaryResponseDTO } from '../dtos';
import type { MapPointsDto } from '../dtos/MapPoints';
import {
  getAccidentMapPoints,
  getGeographicBoundary,
  type GeographicBoundaryScope,
} from '../services/mapService';

/** Fetches accident map points using shared analytics query state and filters. */
export function useAccidentMapPoints(
  filters?: AnalyticFilterParams,
  enabled = true,
): FeatureCollection<Point, MapPointsDto> {
  const query = useAnalyticsQuery(
    (signal) => getAccidentMapPoints(filters, signal),
    'map-accident-points',
    filters,
    enabled,
  );

  return useMemo(
    () => toAccidentGeoJSON(query.data ?? []),
    [query.data],
  );
}

/** Fetches geographic boundary and bounds for a selected state or city ID. */
export function useGeographicBoundary(
  scope: GeographicBoundaryScope | null,
  id: string,
  enabled = true,
): AnalyticsQueryState<MapGeographicBoundaryResponseDTO> {
  const normalizedId = id.trim();

  return useAnalyticsQuery(
    (signal) => {
      if (!scope) {
        return Promise.reject(new Error('Geographic boundary scope is required.'));
      }
      return getGeographicBoundary(scope, normalizedId, signal);
    },
    `map-geographic-boundary:${scope ?? 'none'}:${normalizedId}`,
    undefined,
    enabled && scope !== null && normalizedId.length > 0,
  );
}

/** Fetches geographic boundary and bounds for a selected state ID. */
export function useStateBoundary(
  stateId: string,
  enabled = true,
): AnalyticsQueryState<MapGeographicBoundaryResponseDTO> {
  return useGeographicBoundary('STATES', stateId, enabled);
}

/** Fetches geographic boundary and bounds for a selected city ID. */
export function useCityBoundary(
  cityId: string,
  enabled = true,
): AnalyticsQueryState<MapGeographicBoundaryResponseDTO> {
  return useGeographicBoundary('CITIES', cityId, enabled);
}
