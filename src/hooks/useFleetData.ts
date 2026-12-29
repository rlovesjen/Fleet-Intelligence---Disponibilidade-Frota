import { useEffect, useMemo, useState } from "react";
import {
  buildFleetSummary,
  normalizeEquipments,
} from "../services/analytics/fleetAnalytics";
import { formatBrazilDateTime } from "../services/reports/dateFormat";
import {
  mapAvailabilityClass,
  mapFleetEquipmentRow,
} from "../services/supabase/fleetDataMapper";
import {
  fleetService,
  type CustomField,
  type CustomFieldValue,
} from "../services/supabase/fleetService";
import type {
  Equipment,
  OperationalStatus,
  OperationalStatusCatalogItem,
} from "../types/fleet";

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "Não foi possível carregar os dados da frota.";
}

export function useFleetData() {
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(
    null,
  );
  const [lastUpdatedLabel, setLastUpdatedLabel] =
    useState<string>("Carregando...");
  const [dataError, setDataError] = useState<string | null>(null);
  const [statusCatalog, setStatusCatalog] = useState<
    OperationalStatusCatalogItem[]
  >([]);
  const [operationalStatusIds, setOperationalStatusIds] = useState<
    Map<OperationalStatus, string>
  >(new Map());
  const [reloadNonce, setReloadNonce] = useState(0);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<
    CustomFieldValue[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let unsubscribeRealtime: (() => void) | undefined;

    const refreshSupabaseData = async () => {
      const [rows, statuses, workOrders, fields, fieldValues] =
        await Promise.all([
          fleetService.listEquipment(),
          fleetService.listOperationalStatuses(),
          fleetService.listWorkOrders(),
          fleetService.listCustomFields(),
          fleetService.listCustomFieldValues(),
        ]);

      if (!active) return;

      const mappedCatalog: OperationalStatusCatalogItem[] = statuses.map(
        (status) => ({
          id: status.id,
          name: status.name,
          availability: mapAvailabilityClass(status.availability),
          isActive: status.is_active,
          sortOrder: status.sort_order,
        }),
      );

      // Considera apenas equipamentos ativos na visão operacional e nos indicadores gerenciais,
      // mantendo consistência entre visualização pública e sessão administrativa.
      const activeRows = rows.filter((row) => row.is_active);

      const latestUpdatedAt = activeRows.reduce<string | null>(
        (latest, row) => {
          if (!latest || row.updated_at > latest) return row.updated_at;
          return latest;
        },
        null,
      );

      const mapped = activeRows.map(mapFleetEquipmentRow).map((item) => {
        const workOrder = workOrders.find(
          (entry) =>
            entry.equipment_id === item.internalId && entry.status === "open",
        );
        const values: Record<string, string> = {};
        fieldValues
          .filter((entry) => entry.equipment_id === item.internalId)
          .forEach((entry) => {
            if (entry.value) values[entry.field_id] = entry.value;
          });
        return {
          ...item,
          workOrder: workOrder?.code,
          expectedRelease: workOrder?.expected_release_at
            ? formatBrazilDateTime(workOrder.expected_release_at)
            : (workOrder?.expected_release_note ?? undefined),
          internalWorkOrderId: workOrder?.id,
          customFields: values,
        };
      });

      setStatusCatalog(mappedCatalog);
      setEquipments(normalizeEquipments(mapped, mappedCatalog));
      setCustomFields(fields);
      setCustomFieldValues(fieldValues);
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
          ? formatBrazilDateTime(latestUpdatedAt)
          : formatBrazilDateTime(new Date()),
      );
      setDataError(null);
      setLoading(false);
    };

    void refreshSupabaseData()
      .then(() => {
        if (!active) return;
        unsubscribeRealtime = fleetService.subscribeToFleetChanges(() => {
          void refreshSupabaseData().catch((cause) => {
            if (!active) return;
            const message = getErrorMessage(cause);
            setDataError(message);
            console.error(
              "Falha ao atualizar dados da frota via Realtime.",
              cause,
            );
          });
        });
      })
      .catch((cause) => {
        if (!active) return;
        const message = getErrorMessage(cause);
        setEquipments([]);
        setLastUpdatedLabel("Indisponível");
        setDataError(message);
        setLoading(false);
        console.error("Falha ao carregar dados da frota no Supabase.", cause);
      });

    return () => {
      active = false;
      unsubscribeRealtime?.();
    };
  }, [reloadNonce]);

  const summary = useMemo(
    () => buildFleetSummary(equipments, statusCatalog),
    [equipments, statusCatalog],
  );

  const updateEquipmentStatus = async (
    id: string,
    operationalStatus: OperationalStatus,
  ) => {
    const equipment = equipments.find((item) => item.id === id);
    if (!equipment) throw new Error("Equipamento não encontrado.");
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
      await fleetService.applyOperationalUpdates([
        {
          equipment_id: equipment.internalId,
          operational_status_id: operationalStatusId,
          status_effective_at: new Date().toISOString(),
          work_order_code: equipment.workOrder ?? null,
          expected_release: equipment.expectedRelease ?? null,
          observations: equipment.observations ?? null,
        },
      ]);
    } catch (cause) {
      const message = getErrorMessage(cause);
      setDataError(message);
      console.error("Falha ao atualizar o status operacional.", cause);
      throw cause;
    }

    const now = new Date();
    const statusDate = formatBrazilDateTime(now);
    setEquipments((prev) =>
      normalizeEquipments(
        prev.map((item) =>
          item.id === id
            ? { ...item, operationalStatus, statusDate }
            : item,
        ),
        statusCatalog,
      ),
    );
    setLastUpdatedLabel(statusDate);
    setDataError(null);
  };

  const updateEquipmentOperationalDetails = async (
    id: string,
    operationalStatus: OperationalStatus,
    workOrder: string,
    expectedRelease: string,
    observations: string,
  ) => {
    const equipment = equipments.find((item) => item.id === id);
    if (!equipment) throw new Error("Equipamento não encontrado.");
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
      await fleetService.applyOperationalUpdates([
        {
          equipment_id: equipment.internalId,
          operational_status_id: operationalStatusId,
          status_effective_at: new Date().toISOString(),
          work_order_code: workOrder.trim() || null,
          expected_release: expectedRelease.trim() || null,
          observations: observations.trim() || null,
        },
      ]);
    } catch (cause) {
      await refresh();
      throw cause;
    }

    await refresh();
  };

  const refresh = async () => {
    setReloadNonce((current) => current + 1);
  };

  return {
    equipments,
    summary,
    statusCatalog,
    loading,
    selectedEquipmentId,
    setSelectedEquipmentId,
    updateEquipmentStatus,
    updateEquipmentOperationalDetails,
    lastUpdatedLabel,
    dataError,
    customFields,
    customFieldValues,
    refresh,
  };
}
