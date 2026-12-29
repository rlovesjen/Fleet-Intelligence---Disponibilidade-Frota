import { useEffect, useMemo, useState } from "react";
import { buildFleetSummary, normalizeEquipments } from "../services/analytics/fleetAnalytics";
import { mapFleetEquipmentRow } from "../services/supabase/fleetDataMapper";
import {
  fleetService,
  type CustomField,
  type CustomFieldValue,
} from "../services/supabase/fleetService";
import type { Equipment, OperationalStatus } from "../types/fleet";

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "Não foi possível carregar os dados da frota.";
}

export function useFleetData() {
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>("Carregando...");
  const [dataError, setDataError] = useState<string | null>(null);
  const [operationalStatusIds, setOperationalStatusIds] = useState<
    Map<OperationalStatus, string>
  >(new Map());
  const [reloadNonce, setReloadNonce] = useState(0);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<
    CustomFieldValue[]
  >([]);

  useEffect(() => {
    let active = true;
    let unsubscribeRealtime: (() => void) | undefined;

    const refreshSupabaseData = async () => {
      const [rows, statuses, workOrders, fields, fieldValues] = await Promise.all([
        fleetService.listEquipment(),
        fleetService.listOperationalStatuses(),
        fleetService.listWorkOrders(),
        fleetService.listCustomFields(),
        fleetService.listCustomFieldValues(),
      ]);

      if (!active) return;

      const latestUpdatedAt = rows.reduce<string | null>((latest, row) => {
        if (!latest || row.updated_at > latest) return row.updated_at;
        return latest;
      }, null);

      const mapped = rows.map(mapFleetEquipmentRow).map((item) => {
        const workOrder = workOrders.find(
          (entry) =>
            entry.equipment_id === item.internalId &&
            entry.status === "open",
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
            ? new Date(workOrder.expected_release_at).toLocaleString("pt-BR")
            : workOrder?.expected_release_note ?? undefined,
          internalWorkOrderId: workOrder?.id,
          customFields: values,
        };
      });

      setEquipments(normalizeEquipments(mapped));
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
          ? new Date(latestUpdatedAt).toLocaleString("pt-BR")
          : new Date().toLocaleString("pt-BR"),
      );
      setDataError(null);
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
        console.error("Falha ao carregar dados da frota no Supabase.", cause);
      });

    return () => {
      active = false;
      unsubscribeRealtime?.();
    };
  }, [reloadNonce]);

  const summary = useMemo(() => buildFleetSummary(equipments), [equipments]);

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

    const statusDate = new Date().toLocaleString("pt-BR");
    setEquipments((prev) =>
      normalizeEquipments(
        prev.map((item) =>
          item.id === id
            ? { ...item, operationalStatus, statusDate }
            : item
        ),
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
      await fleetService.updateOperationalInformation({
        equipmentId: equipment.internalId,
        operationalStatusId,
        statusEffectiveAt: new Date().toISOString(),
        observations: observations || null,
      });

      if (workOrder.trim()) {
        await fleetService.upsertWorkOrder({
          id: equipment.internalWorkOrderId ?? null,
          equipmentId: equipment.internalId,
          code: workOrder.trim(),
          status: "open",
          openedAt: new Date().toISOString(),
          expectedReleaseAt: null,
          expectedReleaseNote: expectedRelease.trim() || null,
          observations: observations || null,
        });
      } else if (equipment.internalWorkOrderId) {
        await fleetService.clearWorkOrder(equipment.internalWorkOrderId);
      }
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
