import type {
  RoadCitySearchResultResponseDTO,
  SearchResultResponseDTO,
} from '../types/dtos';
import type {
  SearchGroupedCatalog,
  SearchRoadStretchOption,
} from '../types/search';

const NUMBER_FORMATTER = new Intl.NumberFormat('pt-BR');

export function formatAccidentCount(count: number): string {
  return NUMBER_FORMATTER.format(count);
}

/**
 * Maps the backend `SearchResultResponseDTO` into the grouped UI catalog
 * consumed by `SearchResultsPopover`.
 */
export function mapSearchResultsToCatalog(
  dto: SearchResultResponseDTO,
): SearchGroupedCatalog {
  return {
    states: dto.states.map((state) => ({
      id: state.id,
      label: state.stateCode
        ? `${state.stateName}, ${state.stateCode.toUpperCase()}`
        : state.stateName,
      stateName: state.stateName,
      stateCode: state.stateCode || undefined,
      accidentCount: formatAccidentCount(state.accidentCount),
      keywords: [state.stateName, state.stateCode].filter(Boolean),
    })),
    municipalities: dto.cities.map((city) => ({
      id: city.id,
      label: city.stateCode
        ? `${city.cityName}, ${city.stateCode.toLowerCase()}`
        : city.cityName,
      cityName: city.cityName,
      stateCode: city.stateCode || undefined,
      accidentCount: formatAccidentCount(city.accidentCount),
      keywords: [city.cityName, city.stateCode].filter(Boolean),
    })),
    roads: dto.roads.map((road) => ({
      id: road.id,
      title: road.roadCode,
      codeLabel: '',
      stretchSummaryLabel: 'ver trechos',
      wholeRoadLabel: 'selecionar o trecho inteiro',
      wholeRoadAccidentCount: formatAccidentCount(road.accidentCount),
      stretches: [],
      keywords: [road.roadCode],
    })),
  };
}

/**
 * Maps backend `RoadCitySearchResultResponseDTO[]` into UI `SearchRoadStretchOption[]`.
 */
export function mapRoadCitiesToStretches(
  roadCode: string,
  dtos: readonly RoadCitySearchResultResponseDTO[],
): SearchRoadStretchOption[] {
  const formattedRoadCode = roadCode ? `(${roadCode.toLowerCase()})` : '';

  return dtos.map((item) => ({
    id: `${item.roadId}-${item.cityId}`,
    roadId: item.roadId,
    cityId: item.cityId,
    municipalityLabel: item.cityName,
    roadCodeLabel: formattedRoadCode,
    accidentCount: formatAccidentCount(item.accidentCount),
    keywords: [item.cityName, roadCode].filter(Boolean),
  }));
}
