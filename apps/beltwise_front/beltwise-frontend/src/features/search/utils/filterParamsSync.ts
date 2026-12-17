import type { VehicleChoiceOption } from '@/design-system/primitives';
import {
  DEFAULT_WORKSPACE_FILTER_STATE,
  FILTER_YEAR_OPTIONS,
} from '../data/searchReferenceData';
import type { WorkspaceFilterState } from '../types/search';

export const VEHICLE_OPTION_TO_PARAM: Record<VehicleChoiceOption, string> = {
  cars: 'Automóvel',
  trucks: 'Caminhão',
  motorcycles: 'Motocicleta',
  bicycles: 'Bicicleta',
  buses: 'Ônibus',
};

export const SEVERITY_INDEX_TO_CLASSIFICATION: readonly [
  string,
  string,
  string,
  string,
] = ['Fatal', 'Grave', 'Leve', 'Sem vítimas'];

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

/**
 * Parses a user-entered date (`DD/MM/YYYY` or `YYYY-MM-DD`) into an ISO `YYYY-MM-DD`
 * string if it is a valid calendar date not in the future (respecting `@PastOrPresent`).
 */
export function parseFilterDateToIso(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  let iso: string | undefined;
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (brMatch) {
    iso = `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    iso = trimmed;
  }

  if (!iso || !isValidIsoDate(iso)) return undefined;
  return iso <= getTodayIsoDate() ? iso : undefined;
}

export function formatIsoToBrazilianDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

function resolveYearRange(year: string): { startDate?: string; endDate?: string } {
  if (!/^\d{4}$/.test(year)) return {};
  const today = getTodayIsoDate();
  const startDate = `${year}-01-01`;
  if (startDate > today) return {};
  const yearEnd = `${year}-12-31`;
  return {
    startDate,
    endDate: yearEnd <= today ? yearEnd : today,
  };
}

/**
 * Parses URL search params into `WorkspaceFilterState` for `SearchAndFilterBar`.
 */
export function parseWorkspaceFiltersFromSearchParams(
  searchParams: URLSearchParams,
): WorkspaceFilterState {
  const startParam = searchParams.get('startDate')?.trim() ?? '';
  const endParam = searchParams.get('endDate')?.trim() ?? '';
  const vehicleParam = searchParams.get('vehicleType')?.trim() ?? '';
  const classificationParam =
    searchParams.get('accidentClassification')?.trim() ?? '';

  let timeMode = DEFAULT_WORKSPACE_FILTER_STATE.timeMode;
  let year = DEFAULT_WORKSPACE_FILTER_STATE.year;
  let startDate = DEFAULT_WORKSPACE_FILTER_STATE.startDate;
  let endDate = DEFAULT_WORKSPACE_FILTER_STATE.endDate;

  if (startParam || endParam) {
    const matchedYear = FILTER_YEAR_OPTIONS.find((candidateYear) => {
      const range = resolveYearRange(candidateYear);
      return range.startDate === startParam && range.endDate === endParam;
    });

    if (matchedYear) {
      timeMode = 'year';
      year = matchedYear;
    } else {
      timeMode = 'period';
      if (startParam) {
        startDate = formatIsoToBrazilianDate(startParam);
      }
      if (endParam) {
        endDate = formatIsoToBrazilianDate(endParam);
      }
    }
  }

  const matchedVehicle = (
    Object.entries(VEHICLE_OPTION_TO_PARAM) as Array<[VehicleChoiceOption, string]>
  ).find(([, apiValue]) => apiValue === vehicleParam)?.[0];

  const matchedSeverityIndex = SEVERITY_INDEX_TO_CLASSIFICATION.findIndex(
    (item) => item === classificationParam,
  );

  return {
    timeMode,
    year,
    startDate,
    endDate,
    selectedVehicles: matchedVehicle ? [matchedVehicle] : [],
    severityIndex: matchedSeverityIndex >= 0 ? matchedSeverityIndex : null,
  };
}

/**
 * Writes `WorkspaceFilterState` onto a cloned `URLSearchParams` while preserving
 * geographic search params (`context`, `searchType`, `searchId`, `roadId`, labels).
 */
export function applyWorkspaceFiltersToSearchParams(
  baseParams: URLSearchParams,
  filters: WorkspaceFilterState,
): URLSearchParams {
  const next = new URLSearchParams(baseParams);

  let nextStartDate: string | undefined;
  let nextEndDate: string | undefined;

  if (filters.timeMode === 'year') {
    const range = resolveYearRange(filters.year);
    nextStartDate = range.startDate;
    nextEndDate = range.endDate;
  } else if (filters.timeMode === 'period') {
    const parsedStart = parseFilterDateToIso(filters.startDate);
    const parsedEnd = parseFilterDateToIso(filters.endDate);
    nextStartDate = parsedStart;
    if (parsedEnd && (!parsedStart || parsedEnd >= parsedStart)) {
      nextEndDate = parsedEnd;
    }
  }

  if (nextStartDate) {
    next.set('startDate', nextStartDate);
  } else {
    next.delete('startDate');
  }

  if (nextEndDate) {
    next.set('endDate', nextEndDate);
  } else {
    next.delete('endDate');
  }

  const primaryVehicle = filters.selectedVehicles[0];
  const vehicleParam = primaryVehicle
    ? VEHICLE_OPTION_TO_PARAM[primaryVehicle]
    : undefined;

  if (vehicleParam) {
    next.set('vehicleType', vehicleParam);
  } else {
    next.delete('vehicleType');
  }

  const classificationParam =
    filters.severityIndex !== null
      ? SEVERITY_INDEX_TO_CLASSIFICATION[filters.severityIndex]
      : undefined;

  if (classificationParam) {
    next.set('accidentClassification', classificationParam);
  } else {
    next.delete('accidentClassification');
  }

  return next;
}
