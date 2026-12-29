import type { Equipment, OperationalStatus } from "./fleet";

export type InternalEquipmentField = keyof Omit<
  Equipment,
  | "availability"
  | "isActive"
  | "isDemoData"
  | "internalId"
  | "internalWorkOrderId"
  | "customFields"
>;

export type MappableField = InternalEquipmentField | "availabilityFromSheet";

export interface ExcelColumnMappingConfig {
  version: string;
  sheetNameHint?: string;
  headerRowIndex: number;
  columnMap: Record<MappableField, string | null>;
}

export interface StatusMappingConfig {
  version: string;
  aliases: Record<string, OperationalStatus>;
}

export interface ValidationIssue {
  rowNumber?: number;
  equipmentId?: string;
  field?: string;
  severity: "error" | "warning";
  code:
    | "EMPTY_ID"
    | "DUPLICATE_ID"
    | "UNKNOWN_STATUS"
    | "MISSING_MANUFACTURER"
    | "INVALID_DATE"
    | "AVAILABILITY_DIVERGENCE"
    | "MISSING_REQUIRED_MAPPING";
  message: string;
}

export interface ImportValidationResult {
  isValid: boolean;
  canProceedWithWarnings: boolean;
  errorCount: number;
  warningCount: number;
  unknownStatuses: string[];
  duplicateIds: string[];
  issues: ValidationIssue[];
  normalizedEquipments: Equipment[];
}

export interface ImportHistoryEntry {
  id: string;
  importedAt: string;
  fileName: string;
  sheetName: string;
  recordCount: number;
  errorCount: number;
  warningCount: number;
  validationResult: "valid" | "valid_with_warnings" | "invalid";
  importResult: "applied" | "rejected";
  isLatestValid?: boolean;
}

export interface ExportHistoryEntry {
  id: string;
  exportedAt: string;
  format: "xlsx" | "csv" | "pdf";
  label: string;
}

export interface PersistedDatasetSnapshot {
  updatedAt: string;
  sourceLabel: string;
  fileName?: string;
  sheetName?: string;
  isDemo: boolean;
  equipments: Equipment[];
}
