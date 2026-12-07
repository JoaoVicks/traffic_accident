import type {
  AnalyticFilterParams,
  AnalyticsContextMode,
  AnalyticsSearchType,
} from '../types/analytics';

export interface ParsedAnalyticsScope {
  context: AnalyticsContextMode;
  filters: AnalyticFilterParams;
  hasGeographicFilter: boolean;
  label?: string;
  parentLabel?: string;
  secondaryLabel?: string;
}

function parseSearchType(raw: string | null): AnalyticsSearchType | undefined {
  if (raw === 'STATES' || raw === 'CITIES' || raw === 'ROADS') {
    return raw;
  }
  return undefined;
}

function parseNonEmptyParam(raw: string | null): string | undefined {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

export function resolveAnalyticsContextMode(
  rawContext: string | null,
  searchType?: AnalyticsSearchType,
  roadId?: string,
): AnalyticsContextMode {
  if (rawContext === 'state' || rawContext === 'road' || rawContext === 'search') {
    return rawContext;
  }

  if (searchType === 'STATES') return 'state';
  if (searchType === 'ROADS' || (searchType === 'CITIES' && roadId)) return 'road';
  return 'search';
}

/**
 * Parses URL search parameters into validated backend `AnalyticFilterParams`
 * and geographic context display metadata for the analytics workspace.
 */
export function parseAnalyticsScopeFromSearchParams(
  searchParams: URLSearchParams,
): ParsedAnalyticsScope {
  const searchType = parseSearchType(searchParams.get('searchType'));
  const searchId = parseNonEmptyParam(searchParams.get('searchId'));
  const roadId = parseNonEmptyParam(searchParams.get('roadId'));

  const hasGeographicFilter = Boolean(searchType && searchId);
  const filters: AnalyticFilterParams = {};

  if (searchType && searchId) {
    filters.searchType = searchType;
    filters.searchId = searchId;

    if (searchType === 'CITIES' && roadId) {
      filters.roadId = roadId;
    }
  }

  const context = resolveAnalyticsContextMode(
    searchParams.get('context'),
    hasGeographicFilter ? searchType : undefined,
    hasGeographicFilter ? roadId : undefined,
  );

  return {
    context,
    filters,
    hasGeographicFilter,
    label: parseNonEmptyParam(searchParams.get('label')),
    parentLabel: parseNonEmptyParam(searchParams.get('parentLabel')),
    secondaryLabel: parseNonEmptyParam(searchParams.get('secondaryLabel')),
  };
}
