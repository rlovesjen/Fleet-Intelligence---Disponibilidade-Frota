import { OPERATIONAL_STATUS_ORDER } from "../../config/excelMapping";
import type {
  Equipment,
  FleetSummary,
  ManufacturerAvailabilityItem,
  OperationalAlert,
  StatusDistributionItem,
} from "../../types/fleet";
import { calculateAvailabilityRate, deriveAvailabilityFromStatus } from "./availabilityRules";

export function normalizeEquipments(equipments: Equipment[]): Equipment[] {
  return equipments.map((item) => ({
    ...item,
    type: item.type ?? "forklift",
    availability: deriveAvailabilityFromStatus(item.operationalStatus),
  }));
}

export function buildFleetSummary(rawEquipments: Equipment[]): FleetSummary {
  const equipments = normalizeEquipments(rawEquipments);
  const totalFleet = equipments.length;

  const availableCount = equipments.filter((e) => e.availability === "Disponível").length;
  const unavailableCount = equipments.filter((e) => e.availability === "Indisponível").length;
  const noStatusCount = equipments.filter((e) => e.availability === "Sem status").length;
  const availabilityRate = calculateAvailabilityRate(availableCount, totalFleet);

  const statusDistribution: StatusDistributionItem[] = OPERATIONAL_STATUS_ORDER.map((status) => {
    const count = equipments.filter((e) => e.operationalStatus === status).length;
    return {
      status,
      count,
      percentage: totalFleet > 0 ? (count / totalFleet) * 100 : 0,
    };
  });

  const manufacturersSet = new Set<string>();
  equipments.forEach((e) => {
    manufacturersSet.add(e.manufacturer?.trim() || "Não informado");
  });

  const byManufacturer: ManufacturerAvailabilityItem[] = Array.from(manufacturersSet)
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((manufacturer) => {
      const group = equipments.filter(
        (e) => (e.manufacturer?.trim() || "Não informado") === manufacturer
      );
      const total = group.length;
      const available = group.filter((e) => e.availability === "Disponível").length;
      const unavailable = group.filter((e) => e.availability === "Indisponível").length;
      const noStatus = group.filter((e) => e.availability === "Sem status").length;

      return {
        manufacturer,
        total,
        available,
        unavailable,
        noStatus,
        availabilityRate: calculateAvailabilityRate(available, total),
      };
    });

  const unavailableEquipments = equipments.filter((e) => e.availability === "Indisponível");

  const alerts: OperationalAlert[] = [];
  const correctiveCount = equipments.filter((e) => e.operationalStatus === "Em corretiva").length;
  const awaitingPartCount = equipments.filter(
    (e) => e.operationalStatus === "Aguardando peça"
  ).length;

  if (correctiveCount > 0) {
    alerts.push({
      id: "alert-corrective",
      severity: "critical",
      title: `${correctiveCount} equipamento(s) em manutenção corretiva`,
      description: "Verifique ordens de serviço ativas e previsão de retorno da oficina.",
    });
  }

  if (awaitingPartCount > 0) {
    alerts.push({
      id: "alert-parts",
      severity: "warning",
      title: `${awaitingPartCount} equipamento(s) aguardando peça`,
      description: "Acompanhe entregas com almoxarifado/fornecedor para destravar liberação.",
    });
  }

  if (noStatusCount > 0) {
    alerts.push({
      id: "alert-no-status",
      severity: "info",
      title: `${noStatusCount} equipamento(s) sem status confirmado`,
      description: "Atualize a base operacional para refletir a disponibilidade real.",
    });
  }

  return {
    totalFleet,
    availableCount,
    unavailableCount,
    noStatusCount,
    availabilityRate,
    statusDistribution,
    byManufacturer,
    unavailableEquipments,
    alerts,
  };
}
