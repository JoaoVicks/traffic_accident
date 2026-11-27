import { fetchAnalyticsJson } from "@/shared/services/helpers";
import type { MapPointsDto } from "../dtos/MapPoints";
import type {AnalyticFilterParams}  from "@/features/analytics";


export function getAccidentMapPoints(
filters?: AnalyticFilterParams,
signal?: AbortSignal
):Promise<MapPointsDto[]>{

  return fetchAnalyticsJson<MapPointsDto[]>(
    '/map/accident/points',
    filters,
    signal,
  );

}