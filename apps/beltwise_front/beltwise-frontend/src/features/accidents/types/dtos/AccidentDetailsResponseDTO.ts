import type { VehicleDetailsResponseDTO } from './VehicleDetailsResponseDTO';

export type LaneConfigurationDTO =
  | 'SINGLE'
  | 'DOUBLE'
  | 'MULTIPLE'
  | 'UNKNOWN'
  | 'IGNORED';

export type RoadDirectionDTO =
  | 'INCREASING'
  | 'DECREASING'
  | 'UKNOWN'
  | 'UNKNOWN'
  | 'IGNORED';

export interface AccidentDetailsResponseDTO {
  id: string;
  participantsCount: number | null;
  fatalities: number | null;
  time: string | null;
  date: string | null;
  latitude: number | null;
  longitude: number | null;
  laneConfigurationType: LaneConfigurationDTO | string | null;
  roadDirection: RoadDirectionDTO | string | null;
  roadGeometry: string | null;
  dayPhase: string | null;
  accidentCause: string | null;
  accidentType: string | null;
  accidentClassification: string | null;
  vehicles: VehicleDetailsResponseDTO[];
}
