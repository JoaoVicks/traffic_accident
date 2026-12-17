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

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateParam(raw: string | null): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return undefined;
  }

  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    return undefined;
  }

  return trimmed <= getTodayIsoDate() ? trimmed : undefined;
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

  const startDate = parseIsoDateParam(searchParams.get('startDate'));
  const endDate = parseIsoDateParam(searchParams.get('endDate'));
  const startTime = parseNonEmptyParam(searchParams.get('startTime'));
  const endTime = parseNonEmptyParam(searchParams.get('endTime'));
  const vehicleType = parseNonEmptyParam(searchParams.get('vehicleType'));
  const accidentClassification = parseNonEmptyParam(
    searchParams.get('accidentClassification'),
  );

  const hasGeographicFilter = Boolean(searchType && searchId);
  const filters: AnalyticFilterParams = {};

  if (startDate) filters.startDate = startDate;
  if (endDate && (!startDate || endDate >= startDate)) filters.endDate = endDate;
  if (startTime) filters.startTime = startTime;
  if (endTime) filters.endTime = endTime;
  if (vehicleType) filters.vehicleType = vehicleType;
  if (accidentClassification) {
    filters.accidentClassification = accidentClassification;
  }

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
