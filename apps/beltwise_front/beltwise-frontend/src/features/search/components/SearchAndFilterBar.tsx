import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  SearchFilterControl,
  TextField,
  type SearchFilterContext,
  type VehicleChoiceOption,
} from '@/design-system/primitives';
import { useGlobalSearch } from '../hooks';
import type {
  ActiveSearchPopover,
  FilterTimeMode,
  SearchSelectedItem,
  WorkspaceFilterState,
} from '../types/search';
import {
  applyWorkspaceFiltersToSearchParams,
  parseWorkspaceFiltersFromSearchParams,
} from '../utils/filterParamsSync';
import { FilterPopoverPanel } from './FilterPopoverPanel';
import { SearchResultsPopover } from './SearchResultsPopover';

export interface SearchAndFilterBarProps {
  /** Initial open popover state for testing/showcase inspection. Defaults to `null` (collapsed). */
  defaultActivePopover?: ActiveSearchPopover;
  /** Optional override for the filter button surface context (`search` vs `incident-detail`). */
  filterContext?: SearchFilterContext;
  /** Optional callback fired when a search result option is selected. */
  onSelectSearchResult?: (selection: SearchSelectedItem) => void;
  /** Optional callback fired when local filter values change. */
  onFilterStateChange?: (filters: WorkspaceFilterState) => void;
  className?: string;
}

/**
 * Shared 437px search and filter bar (`Frame 427318927`) used across Search, Analytics,
 * and Accident Detail routes inside `SearchableWorkspaceLayout`.
 *
 * Reserves a fixed `437 × 49 px` layout box so opening the Search Results (`25:234` / `25:390`)
 * or Filter Popover (`25:485` / `1:1280`) overlays underlying page content without pushing it down.
 */
export function SearchAndFilterBar({
  defaultActivePopover = null,
  filterContext,
  onSelectSearchResult,
  onFilterStateChange,
  className = '',
}: SearchAndFilterBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);

  const resolvedFilterContext: SearchFilterContext =
    filterContext ??
    (location.pathname.startsWith('/accidents') ? 'incident-detail' : 'search');

  const [query, setQuery] = useState<string>(
    () => searchParams.get('label') ?? '',
  );

  const [activePopover, setActivePopover] =
    useState<ActiveSearchPopover>(defaultActivePopover);
  const [expandedRoadIds, setExpandedRoadIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [filters, setFilters] = useState<WorkspaceFilterState>(() =>
    parseWorkspaceFiltersFromSearchParams(searchParams),
  );

  const isSearchOpen = activePopover === 'search';
  const isFilterOpen = activePopover === 'filter';
  const isAnyPopoverOpen = isSearchOpen || isFilterOpen;
  const hasActiveSearchSelection = Boolean(
    searchParams.get('searchType') && searchParams.get('searchId'),
  );

  const {
    catalog,
    status,
    error,
    roadCitiesById,
    loadRoadCities,
    retrySearch,
  } = useGlobalSearch(query, isSearchOpen);

  // Close active popover when clicking outside or pressing Escape
  useEffect(() => {
    if (activePopover === null) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target)
      ) {
        setActivePopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActivePopover(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePopover]);

  const updateFilters = (
    updater: (prev: WorkspaceFilterState) => WorkspaceFilterState,
  ) => {
    const next = updater(filters);
    setFilters(next);
    onFilterStateChange?.(next);
    setSearchParams(applyWorkspaceFiltersToSearchParams(searchParams, next), {
      replace: true,
    });
  };

  const handleToggleRoadExpanded = (roadId: string) => {
    const isCurrentlyExpanded = expandedRoadIds.has(roadId);

    setExpandedRoadIds((prev) => {
      const next = new Set(prev);
      if (next.has(roadId)) {
        next.delete(roadId);
      } else {
        next.add(roadId);
      }
      return next;
    });

    if (!isCurrentlyExpanded) {
      const targetRoad = catalog.roads.find((road) => road.id === roadId);
      loadRoadCities(roadId, targetRoad?.title ?? '');
    }
  };

  const handleSelectResult = (item: SearchSelectedItem) => {
    setQuery(item.queryText);
    setActivePopover(null);

    const nextContext =
      item.category === 'state'
        ? 'state'
        : item.category === 'road-whole' || item.category === 'road-stretch'
          ? 'road'
          : 'search';

    const nextSearchType =
      item.category === 'state'
        ? 'STATES'
        : item.category === 'road-whole'
          ? 'ROADS'
          : 'CITIES';

    const nextSearchId =
      item.category === 'road-stretch' ? (item.cityId ?? item.id) : item.id;

    const next = new URLSearchParams(
      location.pathname === '/' ? searchParams : undefined,
    );
    next.set('context', nextContext);
    next.set('searchType', nextSearchType);
    next.set('searchId', nextSearchId);

    if (item.category === 'road-stretch' && item.roadId) {
      next.set('roadId', item.roadId);
    } else {
      next.delete('roadId');
    }

    const nextLabel = item.contextTitle ?? item.displayLabel;
    if (nextLabel) {
      next.set('label', nextLabel);
    } else {
      next.delete('label');
    }

    if (item.parentContext) {
      next.set('parentLabel', item.parentContext);
    } else {
      next.delete('parentLabel');
    }

    if (item.secondaryContext) {
      next.set('secondaryLabel', item.secondaryContext);
    } else {
      next.delete('secondaryLabel');
    }

    if (location.pathname === '/') {
      setSearchParams(next, { replace: true });
    } else {
      navigate({ pathname: '/', search: `?${next.toString()}` });
    }

    onSelectSearchResult?.(item);
  };

  const handleClearSearchSelection = () => {
    setQuery('');
    setExpandedRoadIds(new Set());
    setActivePopover(null);

    const next = new URLSearchParams(
      location.pathname === '/' ? searchParams : undefined,
    );
    next.delete('context');
    next.delete('searchType');
    next.delete('searchId');
    next.delete('roadId');
    next.delete('label');
    next.delete('parentLabel');
    next.delete('secondaryLabel');

    if (location.pathname === '/') {
      setSearchParams(next, { replace: true });
    } else {
      const search = next.toString();
      navigate({ pathname: '/', search: search ? `?${search}` : '' });
    }
  };

  const handleTimeModeChange = (timeMode: FilterTimeMode) => {
    updateFilters((prev) => ({ ...prev, timeMode }));
  };

  const handleYearChange = (year: string) => {
    updateFilters((prev) => ({ ...prev, year }));
  };

  const handleStartDateChange = (startDate: string) => {
    updateFilters((prev) => ({ ...prev, startDate }));
  };

  const handleEndDateChange = (endDate: string) => {
    updateFilters((prev) => ({ ...prev, endDate }));
  };

  const handleToggleVehicle = (vehicle: VehicleChoiceOption) => {
    updateFilters((prev) => {
      const exists = prev.selectedVehicles.includes(vehicle);
      return {
        ...prev,
        selectedVehicles: exists ? [] : [vehicle],
      };
    });
  };

  const handleSeverityChange = (severityIndex: number | null) => {
    updateFilters((prev) => ({ ...prev, severityIndex }));
  };

  return (
    <div
      ref={containerRef}
      data-slot="search-and-filter-bar-anchor"
      data-active-popover={activePopover ?? 'none'}
      className={`relative z-20 h-[49px] w-(--size-panel-analytics-summary-width) shrink-0 ${className}`.trim()}
    >
      {/* Unified floating surface (Frame 427318927): 437×49px collapsed, expands as overlay when open */}
      <div
        data-slot="search-and-filter-surface"
        className={`absolute top-0 left-0 flex w-(--size-panel-analytics-summary-width) flex-col items-center rounded-(--radius-10) bg-(--black-450) px-[8px] pt-[8px] shadow-(--shadow-tools) ${
          isAnyPopoverOpen ? 'gap-[16px] pb-[30px]' : 'pb-[8px]'
        }`}
      >
        {/* Query and Filter Action Row (421 × 33 px at x: 8, y: 8) */}
        <div
          data-slot="search-query-row"
          className="flex h-(--size-search-action-row-height) w-(--size-search-action-row-width) shrink-0 items-center gap-[12px]"
        >
          <TextField
            value={query}
            aria-expanded={isSearchOpen}
            aria-haspopup="listbox"
            onFocus={() => setActivePopover('search')}
            onClick={() => setActivePopover('search')}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setExpandedRoadIds(new Set());
              setActivePopover('search');
            }}
          />

          <SearchFilterControl
            context={resolvedFilterContext}
            aria-expanded={isFilterOpen}
            aria-haspopup="dialog"
            onClick={() =>
              setActivePopover((prev) => (prev === 'filter' ? null : 'filter'))
            }
          />
        </div>

        {/* Search Results Overlay Body (25:234 / 25:390 — 415px wide at y: 57) */}
        {isSearchOpen ? (
          <SearchResultsPopover
            catalog={catalog}
            status={status}
            error={error}
            onRetry={retrySearch}
            roadCitiesById={roadCitiesById}
            expandedRoadIds={expandedRoadIds}
            onToggleRoadExpanded={handleToggleRoadExpanded}
            onSelectResult={handleSelectResult}
            hasActiveSelection={hasActiveSearchSelection}
            onClearSelection={handleClearSearchSelection}
          />
        ) : null}

        {/* Filter Popover Overlay Body (25:485 / 1:1291 — 415 × 404px at y: 57) */}
        {isFilterOpen ? (
          <FilterPopoverPanel
            filters={filters}
            onTimeModeChange={handleTimeModeChange}
            onYearChange={handleYearChange}
            onStartDateChange={handleStartDateChange}
            onEndDateChange={handleEndDateChange}
            onToggleVehicle={handleToggleVehicle}
            onSeverityChange={handleSeverityChange}
          />
        ) : null}
      </div>
    </div>
  );
}

