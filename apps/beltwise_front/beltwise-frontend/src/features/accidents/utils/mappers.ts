import type {
  AccidentDetailData,
  AccidentOccupant,
  AccidentVehicle,
  AccidentVehicleKind,
} from '../types/accident';
import type {
  AccidentDetailsResponseDTO,
  ParticipantDetailsResponseDTO,
  VehicleDetailsResponseDTO,
} from '../types/dtos';

const LANE_LAYOUT_LABELS: Record<string, string> = {
  SINGLE: 'simples',
  DOUBLE: 'dupla',
  MULTIPLE: 'múltipla',
  UNKNOWN: 'não informado',
  IGNORED: 'não informado',
};

const ROAD_DIRECTION_LABELS: Record<string, string> = {
  INCREASING: 'crescente',
  DECREASING: 'decrescente',
  UKNOWN: 'não informado',
  UNKNOWN: 'não informado',
  IGNORED: 'não informado',
};

const GENDER_LABELS: Record<string, string> = {
  MALE: 'masculino',
  FEMALE: 'feminino',
  IGNORED: 'não informado',
  UNKNOWN: 'não informado',
};

function formatDateLabel(rawDate: string | null): string {
  if (!rawDate) return '—';
  const match = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return rawDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatTimeLabel(rawTime: string | null): string {
  if (!rawTime) return '';
  const match = rawTime.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : rawTime;
}

function formatCountLabel(
  value: number | null,
  singular: string,
  plural: string,
): string {
  const count = value ?? 0;
  return `${count} ${count === 1 ? singular : plural}`;
}

function resolveVehicleKind(vehicleType: string | null): AccidentVehicleKind {
  const normalized = (vehicleType ?? '').toLowerCase();
  if (normalized.includes('moto') || normalized.includes('ciclomotor')) {
    return 'motorcycle';
  }
  if (
    normalized.includes('caminh') ||
    normalized.includes('carreta') ||
    normalized.includes('reboque') ||
    normalized.includes('ônibus') ||
    normalized.includes('onibus')
  ) {
    return 'truck';
  }
  if (normalized.includes('biciclet') || normalized.includes('bike')) {
    return 'bicycle';
  }
  return 'car';
}

function mapOccupant(dto: ParticipantDetailsResponseDTO): AccidentOccupant {
  const genderKey = (dto.gender ?? '').toUpperCase();
  return {
    id: dto.id,
    ageLabel: dto.age != null ? `${dto.age} anos` : 'idade não informada',
    sex: GENDER_LABELS[genderKey] ?? 'não informado',
    physicalCondition: dto.condition?.trim().toLowerCase() || 'não informado',
  };
}

function mapVehicle(dto: VehicleDetailsResponseDTO): AccidentVehicle {
  return {
    id: dto.vehicleId,
    kind: resolveVehicleKind(dto.vehicleType),
    model:
      dto.vehicleBrandModel?.trim().toLowerCase() ||
      dto.vehicleType?.trim().toLowerCase() ||
      'veículo não informado',
    occupants: Array.isArray(dto.participants)
      ? dto.participants.map(mapOccupant)
      : [],
  };
}

function formatLocationAddress(dto: AccidentDetailsResponseDTO): string {
  if (
    typeof dto.latitude === 'number' &&
    Number.isFinite(dto.latitude) &&
    typeof dto.longitude === 'number' &&
    Number.isFinite(dto.longitude)
  ) {
    return `${dto.latitude.toFixed(5)}, ${dto.longitude.toFixed(5)}`;
  }
  return 'localização não informada';
}

function formatSeverityBadge(
  classification: string | null,
  isFatal: boolean,
): string {
  if (isFatal) return 'acidente fatal';
  const normalized = classification?.trim().toLowerCase();
  if (!normalized) return 'ocorrência';
  if (normalized === 'sem vítimas' || normalized === 'sem vitimas') {
    return 'sem vítimas';
  }
  return normalized.startsWith('acidente')
    ? normalized
    : `acidente ${normalized}`;
}

/**
 * Maps `AccidentDetailsResponseDTO` from `GET /accident/{id}` into the UI view model.
 */
export function mapAccidentDetailsDtoToData(
  dto: AccidentDetailsResponseDTO,
): AccidentDetailData {
  const fatalitiesCount = dto.fatalities ?? 0;
  const classificationLower = (dto.accidentClassification ?? '').toLowerCase();
  const isFatal = fatalitiesCount > 0 || classificationLower.includes('fatal');

  const formattedTime = formatTimeLabel(dto.time);
  const periodOnlyLabel = dto.dayPhase?.trim().toLowerCase() || '—';
  const timePeriodLabel =
    formattedTime && periodOnlyLabel !== '—'
      ? `${formattedTime} - ${periodOnlyLabel}`
      : formattedTime || periodOnlyLabel;

  const laneKey = (dto.laneConfigurationType ?? '').toUpperCase();
  const directionKey = (dto.roadDirection ?? '').toUpperCase();

  return {
    id: dto.id.startsWith('#') ? dto.id : `#${dto.id}`,
    severityBadgeLabel: formatSeverityBadge(dto.accidentClassification, isFatal),
    isFatal,
    involvedLabel: formatCountLabel(dto.participantsCount, 'envolvido', 'envolvidos'),
    fatalitiesLabel: formatCountLabel(dto.fatalities, 'morto', 'mortos'),
    timePeriodLabel,
    periodOnlyLabel,
    dateLabel: formatDateLabel(dto.date),
    dataSourceLabel: 'PRF',
    locationAddress: formatLocationAddress(dto),
    roadAttributes: {
      laneLayout: LANE_LAYOUT_LABELS[laneKey] ?? 'não informado',
      roadFeature: dto.roadGeometry?.trim().toLowerCase() || 'não informado',
      slopeDirection: ROAD_DIRECTION_LABELS[directionKey] ?? 'não informado',
      extraAttributes: [],
    },
    accidentType: dto.accidentType?.trim().toLowerCase() || 'não informado',
    accidentCause: dto.accidentCause?.trim().toLowerCase() || 'não informado',
    vehicles: Array.isArray(dto.vehicles) ? dto.vehicles.map(mapVehicle) : [],
  };
}
