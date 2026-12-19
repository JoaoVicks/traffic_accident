import { fetchAnalyticsJson } from "@/shared/services/helpers";
import type { MapPointsDto } from "../dtos/MapPoints";
import type { MapGeographicBoundaryResponseDTO } from "../dtos";
import type { AnalyticFilterParams } from "@/features/analytics";

const GEOGRAPHIC_BOUNDARY_PATHS = {
  STATES: "states",
  CITIES: "cities",
} as const;

export type GeographicBoundaryScope = keyof typeof GEOGRAPHIC_BOUNDARY_PATHS;

export function getAccidentMapPoints(
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<MapPointsDto[]> {
  return fetchAnalyticsJson<MapPointsDto[]>(
    "/map/accident/points",
    filters,
    signal,
  );
}

export function getGeographicBoundary(
  scope: GeographicBoundaryScope,
  id: string,
  signal?: AbortSignal,
): Promise<MapGeographicBoundaryResponseDTO> {
  const segment = GEOGRAPHIC_BOUNDARY_PATHS[scope];

  return fetchAnalyticsJson<MapGeographicBoundaryResponseDTO>(
    `/map/geographic/${segment}/${id}`,
    undefined,
    signal,
  );
}

export function getGeographicStateBoundary(
  signal?: AbortSignal,
  stateId?: string,
): Promise<MapGeographicBoundaryResponseDTO> {
  return getGeographicBoundary("STATES", stateId ?? "", signal);
}

export function getGeographicCityBoundary(
  signal?: AbortSignal,
  cityId?: string,
): Promise<MapGeographicBoundaryResponseDTO> {
  return getGeographicBoundary("CITIES", cityId ?? "", signal);
}
