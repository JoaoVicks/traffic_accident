import { fetchApiJson } from '@/shared/services/helpers';
import type {
  RoadCitySearchResultResponseDTO,
  SearchRequestDTO,
  SearchResultResponseDTO,
} from '../types/dtos';

/**
 * Fetches grouped search suggestions (`states`, `cities`, `roads`) from `GET /search?query=...`.
 * Unwraps the single-element array returned by `SearchController.searchSuggestions`.
 */
export async function searchSuggestions(
  params: SearchRequestDTO,
  signal?: AbortSignal,
): Promise<SearchResultResponseDTO> {
  const response = await fetchApiJson<SearchResultResponseDTO[]>('/search', {
    params: { query: params.query },
    signal,
    fallbackErrorMessage: 'Erro ao buscar sugestões.',
  });

  const firstGroup = Array.isArray(response) ? response[0] : undefined;

  return {
    states: firstGroup?.states ?? [],
    cities: firstGroup?.cities ?? [],
    roads: firstGroup?.roads ?? [],
  };
}

/**
 * Fetches city stretches for a given road from `GET /search/road-cities/{id}`.
 */
export async function getRoadCities(
  roadId: string,
  signal?: AbortSignal,
): Promise<RoadCitySearchResultResponseDTO[]> {
  const response = await fetchApiJson<RoadCitySearchResultResponseDTO[]>(
    `/search/road-cities/${encodeURIComponent(roadId)}`,
    {
      signal,
      fallbackErrorMessage: 'Erro ao buscar trechos da rodovia.',
    },
  );

  return Array.isArray(response) ? response : [];
}
