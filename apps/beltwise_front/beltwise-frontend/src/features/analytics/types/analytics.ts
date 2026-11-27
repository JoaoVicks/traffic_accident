export * from './dtos';

/** Frontend tab metric used by `AnalyticsTabs` in the design system. */
export type AnalyticsTabValue = 'accidents' | 'victims';

/** Normalized weather datum rendered by `WeatherDistributionChart`. */
export type WeatherCategoryKey =
  | 'nublado'
  | 'ceuClaro'
  | 'sol'
  | 'chuva'
  | 'garoa'
  | 'nevoeiro'
  | 'vento'
  | 'neve';

export interface WeatherChartDatum {
  key: WeatherCategoryKey;
  label: string;
  rawCondition: string;
  count: number;
}

/** Normalized severity datum rendered by `SeverityDistributionChart`. */
export type SeverityCategoryKey = 'fatal' | 'grave' | 'leve' | 'semVitimas';

export interface SeverityChartDatum {
  key: SeverityCategoryKey;
  label: string;
  rawSeverity: string;
  count: number;
  percentage: number;
  fill: string;
}

/** Normalized vehicle category datum rendered by `VehicleDistributionChart`. */
export type VehicleCategoryKey =
  | 'moto'
  | 'carro'
  | 'caminhao'
  | 'bicicleta'
  | 'cavalo'
  | 'outros';

export interface VehicleChartDatum {
  key: VehicleCategoryKey;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

/** Normalized 24-hour bucket rendered by `HourlyDistributionChart`. */
export interface HourlyChartDatum {
  hour: number;
  hourLabel: string;
  count: number;
}

/** Normalized road configuration category key (`Charts/RoadConfigurationDistribution` `23:226`). */
export type RoadConfigurationCategoryKey = 'unica' | 'dupla' | 'multipla';

/** Normalized road configuration datum rendered by `RoadConfigurationChart`. */
export interface RoadConfigurationChartDatum {
  key: RoadConfigurationCategoryKey;
  label: string;
  rawConfiguration: string;
  count: number;
  percentage: number;
}

/** Active geographic context variant for the analytics workspace (`Search` S1, `State` S4, `Road` S5). */
export type AnalyticsContextMode = 'search' | 'state' | 'road';

/** Structured summary payload for `AnalyticsContextSummary` (`23:347`, `23:397`, `23:451`). */
export interface AnalyticsContextSummaryData {
  context: AnalyticsContextMode;
  parentContext?: string;
  secondaryContext?: string;
  contextTitle: string;
  contextIndicatorValue: string | number;
  totalVictims: number;
  totalAccidents: number;
}