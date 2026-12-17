import { fetchAnalyticsJson } from "@/shared/services/helpers";
import type { MapPointsDto } from "../dtos/MapPoints";
import type { MapGeographicBoundaryResponseDTO } from "../dtos";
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


export  function getGeographicStateBoundary(
signal?: AbortSignal,
stateId?: string,
):Promise<MapGeographicBoundaryResponseDTO>{

  return fetchAnalyticsJson<MapGeographicBoundaryResponseDTO>(
    `/map/geographic/states/${stateId}`,
    undefined,
    signal
  );

} 