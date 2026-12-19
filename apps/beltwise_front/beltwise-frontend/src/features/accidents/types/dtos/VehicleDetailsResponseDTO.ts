import type { ParticipantDetailsResponseDTO } from './ParticipantDetailsResponseDTO';

export interface VehicleDetailsResponseDTO {
  vehicleId: string;
  vehicleType: string | null;
  participants: ParticipantDetailsResponseDTO[];
  vehicleBrandModel: string | null;
}
