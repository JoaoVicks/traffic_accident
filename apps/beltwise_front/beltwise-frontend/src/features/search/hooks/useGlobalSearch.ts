import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getRoadCities, searchSuggestions } from '../services/searchService';
import type {
  RoadCitiesEntry,
  SearchGroupedCatalog,
  SearchQueryStatus,
} from '../types/search';
import {
  mapRoadCitiesToStretches,
  mapSearchResultsToCatalog,
} from '../utils/mappers';

const SEARCH_DEBOUNCE_MS = 300;

const EMPTY_CATALOG: SearchGroupedCatalog = {
  states: [],
  municipalities: [],
  roads: [],
};

interface SearchResultState {
  key: string | null;
  catalog: SearchGroupedCatalog;
  error: string | null;
}

interface RoadCitiesMapState {
  searchKey: string | null;
  entries: Record<string, RoadCitiesEntry>;
}

export interface UseGlobalSearchResult {
  catalog: SearchGroupedCatalog;
  status: SearchQueryStatus;
  error: string | null;
  roadCitiesById: Readonly<Record<string, RoadCitiesEntry>>;
  loadRoadCities: (roadId: string, roadCode: string) => void;
  retrySearch: () => void;
}

/**
 * Manages debounced global search suggestions and on-demand road-city stretch loading
 * with `AbortController` cancellation to prevent race conditions and stale responses.
 */
export function useGlobalSearch(
  query: string,
  enabled = true,
): UseGlobalSearchResult {
  const trimmedQuery = query.trim();
  const [reloadToken, setReloadToken] = useState(0);
  const activeKey = enabled && trimmedQuery ? `${trimmedQuery}|${reloadToken}` : null;

  const [result, setResult] = useState<SearchResultState>({
    key: null,
    catalog: EMPTY_CATALOG,
    error: null,
  });

  const [roadCitiesState, setRoadCitiesState] = useState<RoadCitiesMapState>({
    searchKey: null,
    entries: {},
  });

  const roadControllersRef = useRef<Map<string, AbortController>>(new Map());

  const retrySearch = useCallback(() => {
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const roadControllers = roadControllersRef.current;

    if (!activeKey) {
      return () => {
        for (const controller of roadControllers.values()) {
          controller.abort();
        }
        roadControllers.clear();
      };
    }

    let requestController: AbortController | null = null;

    const timer = window.setTimeout(() => {
      requestController = new AbortController();
      const { signal } = requestController;

      searchSuggestions({ query: trimmedQuery }, signal)
        .then((dto) => {
          if (signal.aborted) return;
          setResult({
            key: activeKey,
            catalog: mapSearchResultsToCatalog(dto),
            error: null,
          });
        })
        .catch((err: unknown) => {
          if (signal.aborted) return;
          const message =
            err instanceof Error && err.message.trim().length > 0
              ? err.message
              : 'Não foi possível carregar os resultados da busca.';
          setResult({
            key: activeKey,
            catalog: EMPTY_CATALOG,
            error: message,
          });
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      requestController?.abort();
      for (const controller of roadControllers.values()) {
        controller.abort();
      }
      roadControllers.clear();
    };
  }, [activeKey, trimmedQuery]);

  const currentRoadCities = useMemo<Readonly<Record<string, RoadCitiesEntry>>>(
    () => (roadCitiesState.searchKey === activeKey ? roadCitiesState.entries : {}),
    [roadCitiesState, activeKey],
  );

  const loadRoadCities = useCallback(
    (roadId: string, roadCode: string) => {
      if (!activeKey) return;

      const existing = currentRoadCities[roadId];
      if (existing?.status === 'loading' || existing?.status === 'loaded') {
        return;
      }

      roadControllersRef.current.get(roadId)?.abort();
      const controller = new AbortController();
      roadControllersRef.current.set(roadId, controller);

      setRoadCitiesState((prev) => {
        const baseEntries = prev.searchKey === activeKey ? prev.entries : {};
        return {
          searchKey: activeKey,
          entries: {
            ...baseEntries,
            [roadId]: {
              status: 'loading',
              stretches: [],
              error: null,
            },
          },
        };
      });

      getRoadCities(roadId, controller.signal)
        .then((dtos) => {
          if (controller.signal.aborted) return;
          setRoadCitiesState((prev) => {
            const baseEntries = prev.searchKey === activeKey ? prev.entries : {};
            return {
              searchKey: activeKey,
              entries: {
                ...baseEntries,
                [roadId]: {
                  status: 'loaded',
                  stretches: mapRoadCitiesToStretches(roadCode, dtos),
                  error: null,
                },
              },
            };
          });
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            err instanceof Error && err.message.trim().length > 0
              ? err.message
              : 'Erro ao carregar trechos da rodovia.';
          setRoadCitiesState((prev) => {
            const baseEntries = prev.searchKey === activeKey ? prev.entries : {};
            return {
              searchKey: activeKey,
              entries: {
                ...baseEntries,
                [roadId]: {
                  status: 'error',
                  stretches: [],
                  error: message,
                },
              },
            };
          });
        });
    },
    [activeKey, currentRoadCities],
  );

  let status: SearchQueryStatus = 'idle';
  let catalog = EMPTY_CATALOG;
  let error: string | null = null;

  if (activeKey !== null) {
    if (result.key !== activeKey) {
      status = 'loading';
    } else if (result.error !== null) {
      status = 'error';
      error = result.error;
    } else {
      status = 'success';
      catalog = result.catalog;
    }
  }

  return {
    catalog,
    status,
    error,
    roadCitiesById: currentRoadCities,
    loadRoadCities,
    retrySearch,
  };
}
