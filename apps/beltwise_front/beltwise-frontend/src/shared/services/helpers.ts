import type { AnalyticFilterParams } from "@/features/analytics";
import { AnalyticsApiError } from "@/features/analytics";


const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/** Structured error thrown when a backend API request fails. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function buildApiUrl(
  path: string,
  queryParams?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    }
  }

  const queryString = params.toString();
  const basePath = `${API_BASE_URL}${path}`;
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export interface FetchApiJsonOptions {
  params?: Record<string, string | undefined>;
  signal?: AbortSignal;
  fallbackErrorMessage?: string;
}

export async function fetchApiJson<T>(
  path: string,
  options: FetchApiJsonOptions = {},
): Promise<T> {
  const {
    params,
    signal,
    fallbackErrorMessage = 'Erro ao carregar dados da API.',
  } = options;

  const response = await fetch(buildApiUrl(path, params), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    let errorDetail = `${fallbackErrorMessage} (HTTP ${response.status})`;
    try {
      const body = (await response.json()) as { message?: string };
      if (typeof body?.message === 'string' && body.message.trim().length > 0) {
        errorDetail = body.message;
      }
    } catch {
      // Fallback to status message when error body is not JSON.
    }
    throw new ApiError(errorDetail, response.status);
  }

  return (await response.json()) as T;
}


 export function buildAnalyticsUrl(path: string, filters?: AnalyticFilterParams): string {
  const params = new URLSearchParams();

  if (filters) {
    const entries: Array<[keyof AnalyticFilterParams, string | undefined]> = [
      ['startDate', filters.startDate],
      ['endDate', filters.endDate],
      ['startTime', filters.startTime],
      ['endTime', filters.endTime],
      ['vehicleType', filters.vehicleType],
      ['accidentClassification', filters.accidentClassification],
      ['searchType', filters.searchType],
      ['searchId', filters.searchId],
      ['roadId', filters.roadId],
    ];

    for (const [key, value] of entries) {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    }
  }

  const queryString = params.toString();
  const basePath = `${API_BASE_URL}${path}`;
  return queryString ? `${basePath}?${queryString}` : basePath;
}



export async function fetchAnalyticsJson<T>(
  path: string,
  filters?: AnalyticFilterParams,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(buildAnalyticsUrl(path, filters), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    let errorDetail = `Erro ${response.status} ao carregar dados analíticos.`;
    try {
      const body = (await response.json()) as { message?: string };
      if (typeof body?.message === 'string' && body.message.trim().length > 0) {
        errorDetail = body.message;
      }
    } catch {
      // Fallback to status message when error body is not JSON.
    }
    throw new AnalyticsApiError(errorDetail, response.status);
  }

  return (await response.json()) as T;
}