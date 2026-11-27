import {
  useAnalyticsQuery,
  type AnalyticFilterParams,
} from '@/features/analytics';
import type { FeatureCollection, Point } from "geojson";
import type { MapPointsDto } from "../dtos/MapPoints";
import { getAccidentMapPoints } from '../services/mapService';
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

  console.log(`dados da query: ${query} ` )

    const converted =  useMemo(
      () => toAccidentGeoJSON(query.data ?? []),
      [query.data]
    )

    console.log(`dados convertidos: ${converted} ` )

  return converted
}
