import type {
  AvailabilityStatus,
  Equipment,
  OperationalStatus,
} from "../../types/fleet";
import type { AvailabilityClass, Database } from "../../types/database";

type FleetEquipmentRow =
  Database["public"]["Views"]["v_fleet_equipment"]["Row"];

const OPERATIONAL_STATUS_NAMES: OperationalStatus[] = [
  "Liberado",
  "Em preventiva",
  "Em corretiva",
  "No lavador",
  "Aguardando peça",
  "Sem status",
];

export function mapAvailabilityClass(
  availability: AvailabilityClass,
): AvailabilityStatus {
  if (availability === "available") return "Disponível";
  if (availability === "unavailable") return "Indisponível";
  return "Sem status";
}

function mapOperationalStatus(
  statusName: string,
): OperationalStatus {
  if (!OPERATIONAL_STATUS_NAMES.includes(statusName as OperationalStatus)) {
    throw new Error(
      `Status operacional '${statusName}' não é suportado pelo modelo atual.`,
    );
  }
  return statusName as OperationalStatus;
}

export function mapFleetEquipmentRow(row: FleetEquipmentRow): Equipment {
  return {
    id: row.original_code,
    internalId: row.id,
    manufacturer: row.manufacturer_name ?? "Não informado",
    equipmentType: row.equipment_type_name ?? undefined,
    model: row.model ?? undefined,
    operationalStatus: mapOperationalStatus(row.operational_status_name),
    availability: mapAvailabilityClass(row.availability),
    isActive: row.is_active,
    statusDate: row.status_effective_at ?? undefined,
    observations: row.observations ?? undefined,
    isDemoData: false,
  };
}
