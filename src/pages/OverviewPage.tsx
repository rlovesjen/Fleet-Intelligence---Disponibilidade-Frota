import { ManufacturerAvailabilityCard } from "../components/dashboard/ManufacturerAvailabilityCard";
import { OperationalAlertsCard } from "../components/dashboard/OperationalAlertsCard";
import { StatusDistributionCard } from "../components/dashboard/StatusDistributionCard";
import { UnavailableListCard } from "../components/dashboard/UnavailableListCard";
import { FleetMap } from "../components/fleet-map/FleetMap";
import { AvailabilityGaugeCard } from "../components/indicators/AvailabilityGaugeCard";
import { KpiStrip } from "../components/indicators/KpiStrip";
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
}

export function OverviewPage({
  equipments,
  summary,
  selectedEquipmentId,
  onSelectEquipment,
  onChangeStatus,
  isAdmin,
  onSaveOperationalDetails,
}: OverviewPageProps) {
  return (
    <div className="space-y-5">
      <KpiStrip summary={summary} />

      <FleetMap
        equipments={equipments}
        selectedEquipmentId={selectedEquipmentId}
        onSelectEquipment={onSelectEquipment}
        onChangeStatus={onChangeStatus}
        isAdmin={isAdmin}
        onSaveOperationalDetails={onSaveOperationalDetails}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4">
          <AvailabilityGaugeCard summary={summary} />
        </div>
        <div className="lg:col-span-4">
          <StatusDistributionCard items={summary.statusDistribution} />
        </div>
        <div className="lg:col-span-4">
          <OperationalAlertsCard alerts={summary.alerts} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <UnavailableListCard
            equipments={summary.unavailableEquipments}
            onSelectEquipment={onSelectEquipment}
          />
        </div>
        <div className="lg:col-span-5">
          <ManufacturerAvailabilityCard items={summary.byManufacturer} />
        </div>
      </div>

      <p className="text-[11px] text-[var(--text-muted)] px-1">
        Critério de cálculo: disponíveis ÷ frota ativa total. Equipamentos sem
        status não são classificados como disponíveis nem indisponíveis
        confirmados.
      </p>
    </div>
  );
}

export default OverviewPage;
