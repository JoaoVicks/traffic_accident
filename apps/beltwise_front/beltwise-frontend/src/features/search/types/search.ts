import type { VehicleChoiceOption } from '@/design-system/primitives';

export * from './dtos';

export type ActiveSearchPopover = 'search' | 'filter' | null;

export type SearchQueryStatus = 'idle' | 'loading' | 'success' | 'error';

export type RoadCitiesStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface SearchStateOption {
  id: string;
  label: string;
  stateName?: string;
  stateCode?: string;
  accidentCount: string;
  keywords: readonly string[];
}

export interface SearchMunicipalityOption {
  id: string;
  label: string;
  cityName?: string;
  stateCode?: string;
  accidentCount: string;
  keywords: readonly string[];
}

export interface SearchRoadStretchOption {
  id: string;
  roadId?: string;
  cityId?: string;
  stateLabel?: string;
  municipalityLabel: string;
  roadCodeLabel: string;
  accidentCount: string;
  keywords: readonly string[];
}

export interface SearchRoadOption {
  id: string;
  title: string;
  codeLabel: string;
  stretchSummaryLabel: string;
  wholeRoadLabel: string;
  wholeRoadAccidentCount: string;
  stretches: readonly SearchRoadStretchOption[];
  keywords: readonly string[];
}

export interface SearchGroupedCatalog {
  states: readonly SearchStateOption[];
  municipalities: readonly SearchMunicipalityOption[];
  roads: readonly SearchRoadOption[];
}

export interface RoadCitiesEntry {
  status: RoadCitiesStatus;
  stretches: readonly SearchRoadStretchOption[];
  error: string | null;
}

export type SearchSelectionCategory =
  | 'state'
  | 'municipality'
  | 'road-whole'
  | 'road-stretch';

export interface SearchSelectedItem {
  id: string;
  roadId?: string;
  cityId?: string;
  category: SearchSelectionCategory;
  queryText: string;
  displayLabel: string;
  contextTitle?: string;
  parentContext?: string;
  secondaryContext?: string;
}

export type FilterTimeMode = 'year' | 'period' | null;

export interface WorkspaceFilterState {
  timeMode: FilterTimeMode;
  year: string;
  startDate: string;
  endDate: string;
  selectedVehicles: readonly VehicleChoiceOption[];
  severityIndex: number | null;
}
