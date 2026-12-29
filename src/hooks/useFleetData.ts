import { useEffect, useMemo, useState } from "react";
import { DEFAULT_EXCEL_COLUMN_MAPPING, DEFAULT_STATUS_MAPPING } from "../config/excelMapping";
import { DEMO_FLEET_DATA, DEMO_LAST_UPDATE_LABEL } from "../data/demoFleetData";
import { buildFleetSummary, normalizeEquipments } from "../services/analytics/fleetAnalytics";
import { indexedDbRepository } from "../services/storage/indexedDbRepository";
import { mapFleetEquipmentRow } from "../services/supabase/fleetDataMapper";
import { fleetService } from "../services/supabase/fleetService";
import type { Equipment, OperationalStatus } from "../types/fleet";
import type {
  ExcelColumnMappingConfig,
  ImportHistoryEntry,
  StatusMappingConfig,
} from "../types/integration";

type FleetDataSource = "supabase" | "indexeddb" | "demo";

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "Não foi possível carregar os dados da frota.";
}

export function useFleetData() {
  const [equipments, setEquipments] = useState<Equipment[]>(() =>
    normalizeEquipments(DEMO_FLEET_DATA)
  );
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(DEMO_LAST_UPDATE_LABEL);
  const [isDemoDataset, setIsDemoDataset] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<FleetDataSource>("demo");
  const [dataError, setDataError] = useState<string | null>(null);
  const [operationalStatusIds, setOperationalStatusIds] = useState<
    Map<OperationalStatus, string>
  >(new Map());
  const [columnMapping, setColumnMapping] = useState<ExcelColumnMappingConfig>(
    DEFAULT_EXCEL_COLUMN_MAPPING
  );
  const [statusMapping, setStatusMapping] = useState<StatusMappingConfig>(DEFAULT_STATUS_MAPPING);
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>([]);

  useEffect(() => {
    let active = true;
    let unsubscribeRealtime: (() => void) | undefined;

    const refreshSupabaseData = async () => {
      const [rows, statuses] = await Promise.all([
        fleetService.listEquipment(),
        fleetService.listOperationalStatuses(),
      ]);

      if (!active) return;

      const mapped = rows.map(mapFleetEquipmentRow);
      const latestUpdatedAt = rows.reduce<string | null>((latest, row) => {
        if (!latest || row.updated_at > latest) return row.updated_at;
        return latest;
      }, null);

      setEquipments(normalizeEquipments(mapped));
      setOperationalStatusIds(
        new Map(
          statuses.map((status) => [
            status.name as OperationalStatus,
            status.id,
          ]),
        ),
      );
      setLastUpdatedLabel(
        latestUpdatedAt
          ? new Date(latestUpdatedAt).toLocaleString("pt-BR")
          : new Date().toLocaleString("pt-BR"),
      );
      setIsDemoDataset(false);
      setDataSource("supabase");
      setDataError(null);
    };

    (async () => {
      try {
        await refreshSupabaseData();
        if (!active) return;
        unsubscribeRealtime = fleetService.subscribeToFleetChanges(() => {
          void refreshSupabaseData().catch((cause) => {
            console.error(
              "Falha ao atualizar dados da frota via Realtime.",
              cause,
            );
          });
        });
      } catch (cause) {
        if (!active) return;

        const message = getErrorMessage(cause);
        setDataError(message);
        console.error("Falha ao carregar dados da frota no Supabase.", cause);

        try {
          const [snapshot, savedColMap, savedStatusMap, history] =
            await Promise.all([
              indexedDbRepository.getLatestDataset(),
              indexedDbRepository.getColumnMapping(),
              indexedDbRepository.getStatusMapping(),
              indexedDbRepository.listImportHistory(),
            ]);

          if (!active) return;

          if (snapshot) {
            setEquipments(normalizeEquipments(snapshot.equipments));
            setLastUpdatedLabel(snapshot.updatedAt);
            setIsDemoDataset(snapshot.isDemo);
            setDataSource("indexeddb");
          } else {
            setEquipments(normalizeEquipments(DEMO_FLEET_DATA));
            setLastUpdatedLabel(DEMO_LAST_UPDATE_LABEL);
            setIsDemoDataset(true);
            setDataSource("demo");
          }
          if (savedColMap) setColumnMapping(savedColMap);
          if (savedStatusMap) setStatusMapping(savedStatusMap);
          setImportHistory(history);
        } catch (localCause) {
          if (!active) return;
          console.error(
            "Falha ao carregar o fallback local da frota.",
            localCause,
          );
          setEquipments(normalizeEquipments(DEMO_FLEET_DATA));
          setLastUpdatedLabel(DEMO_LAST_UPDATE_LABEL);
          setIsDemoDataset(true);
          setDataSource("demo");
        }
      }
    })();
    return () => {
      active = false;
      unsubscribeRealtime?.();
    };
  }, []);

  const summary = useMemo(() => buildFleetSummary(equipments), [equipments]);

  const updateEquipmentStatus = async (
    id: string,
    operationalStatus: OperationalStatus,
  ) => {
    const equipment = equipments.find((item) => item.id === id);
    if (!equipment) throw new Error("Equipamento não encontrado.");

    if (dataSource === "supabase") {
      if (!equipment.internalId) {
        throw new Error("Identificador interno do equipamento não disponível.");
      }
      const operationalStatusId = operationalStatusIds.get(operationalStatus);
      if (!operationalStatusId) {
        throw new Error(
          `Status operacional '${operationalStatus}' não encontrado.`,
        );
      }

      try {
        await fleetService.updateOperationalInformation({
          equipmentId: equipment.internalId,
          operationalStatusId,
          statusEffectiveAt: new Date().toISOString(),
          observations: equipment.observations ?? null,
        });
      } catch (cause) {
        const message = getErrorMessage(cause);
        setDataError(message);
        console.error("Falha ao atualizar o status operacional.", cause);
        throw cause;
      }
    }

    const statusDate = new Date().toLocaleString("pt-BR");
    setEquipments((prev) =>
      normalizeEquipments(
        prev.map((item) =>
          item.id === id
            ? { ...item, operationalStatus, statusDate }
            : item
        )
      )
    );
    setLastUpdatedLabel(statusDate);
    setDataError(null);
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
    setDataSource("indexeddb");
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
    dataSource,
    dataError,
    columnMapping,
    statusMapping,
    importHistory,
    commitImportedDataset,
  };
}
