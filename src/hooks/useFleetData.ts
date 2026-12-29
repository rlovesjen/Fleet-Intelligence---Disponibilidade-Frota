import { useEffect, useMemo, useState } from "react";
import { DEFAULT_EXCEL_COLUMN_MAPPING, DEFAULT_STATUS_MAPPING } from "../config/excelMapping";
import { DEMO_FLEET_DATA, DEMO_LAST_UPDATE_LABEL } from "../data/demoFleetData";
import { buildFleetSummary, normalizeEquipments } from "../services/analytics/fleetAnalytics";
import { indexedDbRepository } from "../services/storage/indexedDbRepository";
import type { Equipment, OperationalStatus } from "../types/fleet";
import type {
  ExcelColumnMappingConfig,
  ImportHistoryEntry,
  StatusMappingConfig,
} from "../types/integration";

export function useFleetData() {
  const [equipments, setEquipments] = useState<Equipment[]>(() =>
    normalizeEquipments(DEMO_FLEET_DATA)
  );
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(DEMO_LAST_UPDATE_LABEL);
  const [isDemoDataset, setIsDemoDataset] = useState<boolean>(true);
  const [columnMapping, setColumnMapping] = useState<ExcelColumnMappingConfig>(
    DEFAULT_EXCEL_COLUMN_MAPPING
  );
  const [statusMapping, setStatusMapping] = useState<StatusMappingConfig>(DEFAULT_STATUS_MAPPING);
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [snapshot, savedColMap, savedStatusMap, history] = await Promise.all([
          indexedDbRepository.getLatestDataset(),
          indexedDbRepository.getColumnMapping(),
          indexedDbRepository.getStatusMapping(),
          indexedDbRepository.listImportHistory(),
        ]);

        if (!active) return;

        if (snapshot && snapshot.equipments.length > 0) {
          setEquipments(normalizeEquipments(snapshot.equipments));
          setLastUpdatedLabel(snapshot.updatedAt);
          setIsDemoDataset(snapshot.isDemo);
        }
        if (savedColMap) setColumnMapping(savedColMap);
        if (savedStatusMap) setStatusMapping(savedStatusMap);
        setImportHistory(history);
      } catch {
        // Preserva dados demonstrativos se IndexedDB não estiver disponível no ambiente
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => buildFleetSummary(equipments), [equipments]);

  const updateEquipmentStatus = (id: string, operationalStatus: OperationalStatus) => {
    setEquipments((prev) =>
      normalizeEquipments(
        prev.map((item) =>
          item.id === id
            ? { ...item, operationalStatus, statusDate: new Date().toLocaleString("pt-BR") }
            : item
        )
      )
    );
  };

  const commitImportedDataset = async (params: {
    equipments: Equipment[];
    fileName: string;
    sheetName: string;
    columnMapping: ExcelColumnMappingConfig;
    statusMapping: StatusMappingConfig;
    errorCount: number;
    warningCount: number;
  }) => {
    const nowIso = new Date().toISOString();
    const nowLabel = new Date().toLocaleString("pt-BR");

    const entry: ImportHistoryEntry = {
      id: `imp-${Date.now()}`,
      importedAt: nowIso,
      fileName: params.fileName,
      sheetName: params.sheetName,
      recordCount: params.equipments.length,
      errorCount: params.errorCount,
      warningCount: params.warningCount,
      validationResult:
        params.errorCount > 0
          ? "invalid"
          : params.warningCount > 0
            ? "valid_with_warnings"
            : "valid",
      importResult: params.errorCount > 0 ? "rejected" : "applied",
      isLatestValid: params.errorCount === 0,
    };

    await indexedDbRepository.appendImportHistory(entry);
    const updatedHistory = await indexedDbRepository.listImportHistory();
    setImportHistory(updatedHistory);

    if (params.errorCount > 0) {
      // Preserva última base válida
      return false;
    }

    const normalized = normalizeEquipments(params.equipments);
    await Promise.all([
      indexedDbRepository.saveLatestDataset({
        updatedAt: nowLabel,
        sourceLabel: `${params.fileName} (${params.sheetName})`,
        fileName: params.fileName,
        sheetName: params.sheetName,
        isDemo: false,
        equipments: normalized,
      }),
      indexedDbRepository.saveColumnMapping(params.columnMapping),
      indexedDbRepository.saveStatusMapping(params.statusMapping),
    ]);

    setEquipments(normalized);
    setColumnMapping(params.columnMapping);
    setStatusMapping(params.statusMapping);
    setLastUpdatedLabel(nowLabel);
    setIsDemoDataset(false);
    setSelectedEquipmentId(null);
    return true;
  };

  return {
    equipments,
    summary,
    selectedEquipmentId,
    setSelectedEquipmentId,
    updateEquipmentStatus,
    lastUpdatedLabel,
    isDemoDataset,
    columnMapping,
    statusMapping,
    importHistory,
    commitImportedDataset,
  };
}
