import type { Equipment } from "../../types/fleet";
import type {
  ExcelColumnMappingConfig,
  ImportValidationResult,
  StatusMappingConfig,
  ValidationIssue,
} from "../../types/integration";
import { normalizeRowToEquipment } from "./excelNormalizerService";
import type { ParsedSheetTable } from "./excelReaderService";

export function validateExcelImport(
  table: ParsedSheetTable,
  mapping: ExcelColumnMappingConfig,
  statusConfig: StatusMappingConfig
): ImportValidationResult {
  const issues: ValidationIssue[] = [];
  const normalizedEquipments: Equipment[] = [];
  const seenIds = new Map<string, number>();
  const duplicateIdsSet = new Set<string>();
  const unknownStatusesSet = new Set<string>();

  if (!mapping.columnMap.id) {
    issues.push({
      severity: "error",
      code: "MISSING_REQUIRED_MAPPING",
      field: "id",
      message: "O campo obrigatório 'Identificador do equipamento' não foi mapeado.",
    });
  }

  if (!mapping.columnMap.operationalStatus) {
    issues.push({
      severity: "error",
      code: "MISSING_REQUIRED_MAPPING",
      field: "operationalStatus",
      message: "O campo obrigatório 'Status operacional' não foi mapeado.",
    });
  }

  if (issues.some((i) => i.code === "MISSING_REQUIRED_MAPPING")) {
    return {
      isValid: false,
      canProceedWithWarnings: false,
      errorCount: issues.length,
      warningCount: 0,
      unknownStatuses: [],
      duplicateIds: [],
      issues,
      normalizedEquipments: [],
    };
  }

  table.rows.forEach(({ rowNumber, values }) => {
    const { equipment, rawStatus, statusRecognized, availabilityFromSheet } =
      normalizeRowToEquipment(values, mapping, statusConfig);

    if (!equipment.id) {
      issues.push({
        rowNumber,
        severity: "error",
        code: "EMPTY_ID",
        field: "id",
        message: `Linha ${rowNumber}: identificador do equipamento está vazio.`,
      });
      return;
    }

    if (seenIds.has(equipment.id)) {
      duplicateIdsSet.add(equipment.id);
      issues.push({
        rowNumber,
        equipmentId: equipment.id,
        severity: "warning",
        code: "DUPLICATE_ID",
        field: "id",
        message: `Linha ${rowNumber}: ID duplicado '${equipment.id}' (já apareceu na linha ${seenIds.get(equipment.id)}).`,
      });
    } else {
      seenIds.set(equipment.id, rowNumber);
    }

    if (!statusRecognized) {
      unknownStatusesSet.add(rawStatus);
      issues.push({
        rowNumber,
        equipmentId: equipment.id,
        severity: "error",
        code: "UNKNOWN_STATUS",
        field: "operationalStatus",
        message: `Linha ${rowNumber} (${equipment.id}): status desconhecido '${rawStatus}'. Associe-o antes de importar.`,
      });
    }

    if (equipment.manufacturer === "Não informado") {
      issues.push({
        rowNumber,
        equipmentId: equipment.id,
        severity: "warning",
        code: "MISSING_MANUFACTURER",
        field: "manufacturer",
        message: `Linha ${rowNumber} (${equipment.id}): fabricante não informado.`,
      });
    }

    if (
      availabilityFromSheet &&
      availabilityFromSheet.trim().toLowerCase() !== equipment.availability.toLowerCase()
    ) {
      issues.push({
        rowNumber,
        equipmentId: equipment.id,
        severity: "warning",
        code: "AVAILABILITY_DIVERGENCE",
        field: "availability",
        message: `Linha ${rowNumber} (${equipment.id}): planilha indica '${availabilityFromSheet}', mas a regra interna calcula '${equipment.availability}'.`,
      });
    }

    normalizedEquipments.push(equipment);
  });

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    isValid: errorCount === 0,
    canProceedWithWarnings: errorCount === 0 && warningCount > 0,
    errorCount,
    warningCount,
    unknownStatuses: Array.from(unknownStatusesSet),
    duplicateIds: Array.from(duplicateIdsSet),
    issues,
    normalizedEquipments,
  };
}
