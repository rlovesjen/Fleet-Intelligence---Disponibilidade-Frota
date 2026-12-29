import { DEFAULT_STATUS_MAPPING } from "../../config/excelMapping";
import type { Equipment, OperationalStatus } from "../../types/fleet";
import type { ExcelColumnMappingConfig, StatusMappingConfig } from "../../types/integration";
import { deriveAvailabilityFromStatus } from "../analytics/availabilityRules";

export function resolveStatusFromAlias(
  rawValue: string | undefined | null,
  statusConfig: StatusMappingConfig = DEFAULT_STATUS_MAPPING
): { status: OperationalStatus; recognized: boolean; rawNormalized: string } {
  const rawNormalized = (rawValue ?? "").trim();
  const key = rawNormalized.toLowerCase();

  if (key === "") {
    return { status: "Sem status", recognized: true, rawNormalized };
  }

  const mapped = statusConfig.aliases[key];
  if (mapped) {
    return { status: mapped, recognized: true, rawNormalized };
  }

  return { status: "Sem status", recognized: false, rawNormalized };
}

export function normalizeRowToEquipment(
  rowValues: Record<string, string>,
  mapping: ExcelColumnMappingConfig,
  statusConfig: StatusMappingConfig = DEFAULT_STATUS_MAPPING
): {
  equipment: Equipment;
  rawStatus: string;
  statusRecognized: boolean;
  availabilityFromSheet: string;
} {
  const get = (field: keyof ExcelColumnMappingConfig["columnMap"]): string => {
    const col = mapping.columnMap[field];
    if (!col) return "";
    return (rowValues[col] ?? "").trim();
  };

  const id = get("id");
  const rawStatus = get("operationalStatus");
  const { status, recognized } = resolveStatusFromAlias(rawStatus, statusConfig);

  const equipment: Equipment = {
    id,
    manufacturer: get("manufacturer") || "Não informado",
    model: get("model") || undefined,
    type: "forklift",
    operationalStatus: status,
    availability: deriveAvailabilityFromStatus(status),
    statusDate: get("statusDate") || undefined,
    workOrder: get("workOrder") || undefined,
    expectedRelease: get("expectedRelease") || undefined,
    observations: get("observations") || undefined,
    isDemoData: false,
  };

  return {
    equipment,
    rawStatus,
    statusRecognized: recognized,
    availabilityFromSheet: get("availabilityFromSheet"),
  };
}
