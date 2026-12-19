export type ParticipantGenderDTO = 'MALE' | 'FEMALE' | 'IGNORED' | 'UNKNOWN';

export interface ParticipantDetailsResponseDTO {
  id: string;
  age: number | null;
  gender: ParticipantGenderDTO | string | null;
  participantType: string | null;
  condition: string | null;
}
