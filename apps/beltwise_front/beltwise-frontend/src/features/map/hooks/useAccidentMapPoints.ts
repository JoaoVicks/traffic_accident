import {
  useAnalyticsQuery,
  type AnalyticFilterParams,
  type AnalyticsQueryState,
} from '@/features/analytics';
import type { FeatureCollection, Point } from "geojson";
import type { MapGeographicBoundaryResponseDTO } from '../dtos';
import type { MapPointsDto } from "../dtos/MapPoints";
import { getAccidentMapPoints,getGeographicStateBoundary } from '../services/mapService';
import { useMemo } from 'react';
import { toAccidentGeoJSON } from '../converters/accidentGeoJSONConverter';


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


/** Fetches geographic boundary and bounds for a selected state ID. */
export function useStateBoundary(
  stateId: string,
  enabled = true,
): AnalyticsQueryState<MapGeographicBoundaryResponseDTO> {
  const normalizedStateId = stateId.trim();

  return useAnalyticsQuery(
    (signal) => getGeographicStateBoundary(signal, normalizedStateId),
    `map-state-boundary:${normalizedStateId}`,
    undefined,
    enabled && normalizedStateId.length > 0,
  );
}