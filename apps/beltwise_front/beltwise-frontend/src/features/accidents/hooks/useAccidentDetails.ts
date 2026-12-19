import { useMemo } from 'react';
import { useAnalyticsQuery, type AnalyticsQueryState } from '@/features/analytics';
import { getAccidentDetails } from '../services/accidentService';
import type { AccidentDetailData } from '../types/accident';
import { mapAccidentDetailsDtoToData } from '../utils/mappers';

export interface UseAccidentDetailsResult
  extends AnalyticsQueryState<AccidentDetailData> {
  coordinates: [number, number] | null;
}

/**
 * Fetches and maps accident details for a given accident ID using shared query state.
 */
export function useAccidentDetails(
  accidentId: string,
  enabled = true,
): UseAccidentDetailsResult {
  const normalizedId = accidentId.trim().replace(/^#/, '');

  const query = useAnalyticsQuery(
    (signal) => getAccidentDetails(normalizedId, signal),
    `accident-details:${normalizedId}`,
    undefined,
    enabled && normalizedId.length > 0,
  );

  const mappedData = useMemo(
    () => (query.data ? mapAccidentDetailsDtoToData(query.data) : null),
    [query.data],
  );

  const coordinates = useMemo<[number, number] | null>(() => {
    const lng = query.data?.longitude;
    const lat = query.data?.latitude;
    if (
      typeof lng === 'number' &&
      Number.isFinite(lng) &&
      typeof lat === 'number' &&
      Number.isFinite(lat)
    ) {
      return [lng, lat];
    }
    return null;
  }, [query.data]);

  return {
    data: mappedData,
    coordinates,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
