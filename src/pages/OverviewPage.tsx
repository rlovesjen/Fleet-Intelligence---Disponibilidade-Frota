import { ManufacturerAvailabilityCard } from "../components/dashboard/ManufacturerAvailabilityCard";
import { OperationalAlertsCard } from "../components/dashboard/OperationalAlertsCard";
import { StatusDistributionCard } from "../components/dashboard/StatusDistributionCard";
import { UnavailableListCard } from "../components/dashboard/UnavailableListCard";
import { FleetMap } from "../components/fleet-map/FleetMap";
import { KpiStrip } from "../components/indicators/KpiStrip";
import { ScheduleCard } from "../components/dashboard/ScheduleCard";
import type { Equipment, FleetSummary, OperationalStatus } from "../types/fleet";

interface OverviewPageProps {
  equipments: Equipment[];
  summary: FleetSummary;
  selectedEquipmentId: string | null;
  onSelectEquipment: (id: string) => void;
  onChangeStatus?: (id: string, status: OperationalStatus) => void;
  isAdmin: boolean;
  onSaveOperationalDetails: (
    id: string,
    status: OperationalStatus,
    workOrder: string,
    expectedRelease: string,
    observations: string,
  ) => void | Promise<void>;
  scheduleSlots: string[];
  scheduleLoading: boolean;
  scheduleError: string | null;
}

export function OverviewPage({
  equipments,
  summary,
  selectedEquipmentId,
  onSelectEquipment,
  onChangeStatus,
  isAdmin,
  onSaveOperationalDetails,
  scheduleSlots,
  scheduleLoading,
  scheduleError,
}: OverviewPageProps) {
  return (
    <div className="space-y-6">
      <KpiStrip summary={summary} />

      <FleetMap
        equipments={equipments}
        selectedEquipmentId={selectedEquipmentId}
        onSelectEquipment={onSelectEquipment}
        onChangeStatus={onChangeStatus}
        isAdmin={isAdmin}
        onSaveOperationalDetails={onSaveOperationalDetails}
      />

      <ScheduleCard
        slots={scheduleSlots}
        loading={scheduleLoading}
        error={scheduleError}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5">
          <StatusDistributionCard items={summary.statusDistribution} />
        </div>
        <div className="xl:col-span-4">
          <UnavailableListCard
            equipments={summary.unavailableEquipments}
            onSelectEquipment={onSelectEquipment}
          />
        </div>
        <div className="xl:col-span-3 space-y-5">
          <ManufacturerAvailabilityCard items={summary.byManufacturer} />
          <OperationalAlertsCard alerts={summary.alerts} />
        </div>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Critério de cálculo: liberadas ÷ frota total. Equipamentos sem status não são classificados como disponíveis nem indisponíveis confirmados.
      </p>
    </div>
  );
}
