import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { AccidentDetailPanel } from '../components';
import { DEFAULT_ACCIDENT_DETAIL_FIXTURE } from '../data/accidentReferenceFixtures';
import { useAccidentDetails } from '../hooks/useAccidentDetails';
import type { AccidentDetailData } from '../types/accident';

export interface AccidentDetailPageProps {
  /** Optional controlled accident data for testing or future API integration. */
  accident?: AccidentDetailData;
}

/**
 * Beltwise Accident Detail page rendered inside `SearchableWorkspaceLayout` (`/accidents/:accidentId`).
 * Renders `AccidentDetailPanel` in the left workspace column.
 */
export function AccidentDetailPage({
  accident: controlledAccident,
}: AccidentDetailPageProps) {
  const { accidentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { data: fetchedAccident } = useAccidentDetails(
    accidentId ?? '',
    !controlledAccident && Boolean(accidentId),
  );

  const resolvedAccident: AccidentDetailData =
    controlledAccident ??
    fetchedAccident ?? {
      ...DEFAULT_ACCIDENT_DETAIL_FIXTURE,
      id: accidentId
        ? accidentId.startsWith('#')
          ? accidentId
          : `#${accidentId}`
        : DEFAULT_ACCIDENT_DETAIL_FIXTURE.id,
    };

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [isIdCopied, setIsIdCopied] = useState(false);

  const activeVehicleId = resolvedAccident.vehicles.some(
    (vehicle) => vehicle.id === selectedVehicleId,
  )
    ? selectedVehicleId
    : (resolvedAccident.vehicles[0]?.id ?? '');

  useEffect(() => {
    if (!isIdCopied) return;
    const timer = window.setTimeout(() => setIsIdCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [isIdCopied]);

  const handleCopyId = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(resolvedAccident.id);
    }
    setIsIdCopied(true);
  };

  const handleBack = () => {
    const query = searchParams.toString();
    navigate({
      pathname: '/',
      search: query ? `?${query}` : '',
    });
  };

  return (
    <div data-slot="accident-detail-page" className="flex items-start">
      <AccidentDetailPanel
        accident={resolvedAccident}
        selectedVehicleId={activeVehicleId}
        onSelectVehicle={setSelectedVehicleId}
        isIdCopied={isIdCopied}
        onCopyId={handleCopyId}
        onBack={handleBack}
      />
    </div>
  );
}

