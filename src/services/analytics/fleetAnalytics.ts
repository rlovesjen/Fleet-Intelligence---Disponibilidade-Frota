import { OPERATIONAL_STATUS_ORDER } from "../../config/excelMapping";
import type {
  AvailabilityStatus,
  Equipment,
  FleetSummary,
  ManufacturerAvailabilityItem,
  ModelAvailabilityItem,
  OperationalAlert,
  OperationalStatusCatalogItem,
  StatusDistributionItem,
} from "../../types/fleet";
import {
  calculateAvailabilityRate,
  deriveAvailabilityFromStatus,
} from "./availabilityRules";

function resolveAvailability(
  statusName: string,
  catalogByName?: Map<string, OperationalStatusCatalogItem>,
  existing?: AvailabilityStatus,
): AvailabilityStatus {
  const fromCatalog = catalogByName?.get(statusName);
  if (fromCatalog) return fromCatalog.availability;
  if (existing) return existing;
  return deriveAvailabilityFromStatus(statusName);
}

export function normalizeEquipments(
  equipments: Equipment[],
  statusCatalog?: OperationalStatusCatalogItem[],
): Equipment[] {
  const catalogByName = statusCatalog
    ? new Map(statusCatalog.map((item) => [item.name, item]))
    : undefined;

  return equipments.map((item) => ({
    ...item,
    type: item.type ?? "forklift",
    availability: resolveAvailability(
      item.operationalStatus,
      catalogByName,
      item.availability,
    ),
  }));
}

export function buildFleetSummary(
  rawEquipments: Equipment[],
  statusCatalog?: OperationalStatusCatalogItem[],
): FleetSummary {
  const activeEquipments = rawEquipments.filter(
    (item) => item.isActive !== false,
  );
  const equipments = normalizeEquipments(activeEquipments, statusCatalog);
  const totalFleet = equipments.length;

  const availableCount = equipments.filter(
    (e) => e.availability === "Disponível",
  ).length;
  const unavailableCount = equipments.filter(
    (e) => e.availability === "Indisponível",
  ).length;
  const noStatusCount = equipments.filter(
    (e) => e.availability === "Sem status",
  ).length;
  const availabilityRate = calculateAvailabilityRate(availableCount, totalFleet);

  const catalogByName = statusCatalog
    ? new Map(statusCatalog.map((item) => [item.name, item]))
    : undefined;

  const orderedStatusNames: string[] = [];
  const seenStatuses = new Set<string>();

  if (statusCatalog && statusCatalog.length > 0) {
    [...statusCatalog]
      .filter((item) => item.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "pt-BR"))
      .forEach((item) => {
        if (!seenStatuses.has(item.name)) {
          seenStatuses.add(item.name);
          orderedStatusNames.push(item.name);
        }
      });
  } else {
    OPERATIONAL_STATUS_ORDER.forEach((status) => {
      if (!seenStatuses.has(status)) {
        seenStatuses.add(status);
        orderedStatusNames.push(status);
      }
    });
  }

  equipments.forEach((e) => {
    if (!seenStatuses.has(e.operationalStatus)) {
      seenStatuses.add(e.operationalStatus);
      orderedStatusNames.push(e.operationalStatus);
    }
  });

  const statusDistribution: StatusDistributionItem[] = orderedStatusNames.map(
    (status) => {
      const matching = equipments.filter((e) => e.operationalStatus === status);
      const count = matching.length;
      return {
        status,
        availability: resolveAvailability(
          status,
          catalogByName,
          matching[0]?.availability,
        ),
        count,
        percentage: totalFleet > 0 ? (count / totalFleet) * 100 : 0,
      };
    },
  );

  const manufacturersSet = new Set<string>();
  equipments.forEach((e) => {
    manufacturersSet.add(e.manufacturer?.trim() || "Não informado");
  });

  const byManufacturer: ManufacturerAvailabilityItem[] = Array.from(
    manufacturersSet,
  )
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((manufacturer) => {
      const group = equipments.filter(
        (e) => (e.manufacturer?.trim() || "Não informado") === manufacturer,
      );
      const total = group.length;
      const available = group.filter(
        (e) => e.availability === "Disponível",
      ).length;
      const unavailable = group.filter(
        (e) => e.availability === "Indisponível",
      ).length;
      const noStatus = group.filter(
        (e) => e.availability === "Sem status",
      ).length;

      return {
        manufacturer,
        total,
        available,
        unavailable,
        noStatus,
        availabilityRate: calculateAvailabilityRate(available, total),
      };
    });

  const modelsSet = new Set<string>();
  equipments.forEach((e) => {
    modelsSet.add(e.model?.trim() || "Não informado");
  });

  const byModel: ModelAvailabilityItem[] = Array.from(modelsSet)
    .map((model) => {
      const group = equipments.filter(
        (e) => (e.model?.trim() || "Não informado") === model,
      );
      const total = group.length;
      const available = group.filter(
        (e) => e.availability === "Disponível",
      ).length;
      const unavailable = group.filter(
        (e) => e.availability === "Indisponível",
      ).length;
      const noStatus = group.filter(
        (e) => e.availability === "Sem status",
      ).length;

      return {
        model,
        total,
        available,
        unavailable,
        noStatus,
        availabilityRate: calculateAvailabilityRate(available, total),
      };
    })
    .sort(
      (a, b) =>
        b.unavailable - a.unavailable ||
        a.availabilityRate - b.availabilityRate ||
        b.total - a.total ||
        a.model.localeCompare(b.model, "pt-BR"),
    );

  const unavailableEquipments = equipments.filter(
    (e) => e.availability === "Indisponível",
  );

  const alerts: OperationalAlert[] = [];
  const correctiveCount = equipments.filter(
    (e) => e.operationalStatus === "Em corretiva",
  ).length;
  const awaitingPartCount = equipments.filter(
    (e) => e.operationalStatus === "Aguardando peça",
  ).length;

  if (correctiveCount > 0) {
    alerts.push({
      id: "alert-corrective",
      severity: "critical",
      title: `${correctiveCount} equipamento(s) em manutenção corretiva`,
      description:
        "Verifique ordens de serviço ativas e previsão de retorno da oficina.",
    });
  }

  if (awaitingPartCount > 0) {
    alerts.push({
      id: "alert-parts",
      severity: "warning",
      title: `${awaitingPartCount} equipamento(s) aguardando peça`,
      description:
        "Acompanhe entregas com almoxarifado/fornecedor para destravar liberação.",
    });
  }

  if (noStatusCount > 0) {
    alerts.push({
      id: "alert-no-status",
      severity: "info",
      title: `${noStatusCount} equipamento(s) sem status confirmado`,
      description:
        "Atualize a base operacional para refletir a disponibilidade real.",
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
    byModel,
    unavailableEquipments,
    alerts,
  };
}
