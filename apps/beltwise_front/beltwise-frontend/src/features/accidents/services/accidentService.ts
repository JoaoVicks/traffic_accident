import { fetchApiJson } from '@/shared/services/helpers';
import type { AccidentDetailsResponseDTO } from '../types/dtos';

/**
 * Fetches full details for a single accident from `GET /accident/{accidentId}`.
 */
export function getAccidentDetails(
  accidentId: string,
  signal?: AbortSignal,
): Promise<AccidentDetailsResponseDTO> {
  const normalizedId = accidentId.trim().replace(/^#/, '');

  return fetchApiJson<AccidentDetailsResponseDTO>(
    `/accident/${encodeURIComponent(normalizedId)}`,
    {
      signal,
      fallbackErrorMessage: 'Erro ao carregar detalhes do acidente.',
    },
  );
}
