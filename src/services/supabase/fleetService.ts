import type {
  Json,
  ReportExportStatus,
  ReportFormat,
  SystemSettingScope,
  WorkOrderStatus,
} from "../../types/database";
import { supabase } from "./client";

export interface EquipmentWriteInput {
  id?: string | null;
  originalCode: string;
  manufacturerId?: string | null;
  model?: string | null;
  equipmentTypeId?: string | null;
  operationalStatusId: string;
  statusEffectiveAt?: string | null;
  observations?: string | null;
  isActive: boolean;
}

export interface FreeTextEquipmentWriteInput {
  id?: string | null;
  originalCode: string;
  manufacturerText?: string | null;
  model?: string | null;
  equipmentTypeText?: string | null;
  operationalStatusId: string;
  statusEffectiveAt?: string | null;
  observations?: string | null;
  isActive: boolean;
}

export interface OperationalUpdateInput {
  equipmentId: string;
  operationalStatusId: string;
  statusEffectiveAt?: string | null;
  observations?: string | null;
}

export interface CatalogWriteInput {
  id?: string | null;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface OperationalStatusWriteInput extends CatalogWriteInput {
  availability: "available" | "unavailable" | "no_status";
}

export interface SystemSettingWriteInput {
  key: string;
  value: Json;
  description?: string | null;
  scope: SystemSettingScope;
  category: string;
  isActive: boolean;
  version: number;
}

export interface WorkOrderWriteInput {
  id?: string | null;
  equipmentId: string;
  code: string;
  description?: string | null;
  status: WorkOrderStatus;
  openedAt: string;
  expectedReleaseAt?: string | null;
  expectedReleaseNote?: string | null;
  closedAt?: string | null;
  observations?: string | null;
}

export interface EvaluationUnavailableItem {
  [key: string]: Json | undefined;
  equipment_id: string;
  original_code: string;
  manufacturer_name?: string | null;
  status_name: string;
  status_availability: "unavailable";
}

export interface EvaluationRegisterInput {
  scheduleVersionId: string;
  scheduledFor: string;
  effectiveAt?: string | null;
  recordedBy: string;
  observations?: string | null;
  totalConsidered: number;
  unavailableCount: number;
  unavailableItems: EvaluationUnavailableItem[];
}

export interface ReportExportInput {
  format: ReportFormat;
  filters: Json;
  status: ReportExportStatus;
  generatedByRole: string;
}

export interface CustomField {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
}

export interface CustomFieldValue {
  equipment_id: string;
  field_id: string;
  value: string | null;
}

export interface OperationalUpdateItem {
  equipment_id: string;
  operational_status_id: string;
  status_effective_at: string;
  work_order_code: string | null;
  expected_release: string | null;
  observations: string | null;
}

export interface FleetUpdateBatch {
  id: string;
  updated_at: string;
  actor_role: string;
  actor_email: string | null;
  equipment_count: number;
}

export interface FleetUpdateBatchItem {
  id: string;
  batch_id: string;
  equipment_id: string | null;
  original_code: string;
  previous_status_id: string | null;
  previous_status_name: string | null;
  new_status_id: string;
  new_status_name: string;
  work_order_code: string | null;
  expected_release: string | null;
  observations: string | null;
  changed_at: string;
}

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

async function getEquipmentById(id: string) {
  const { data, error } = await supabase
    .from("equipment")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  throwOnError(error);
  return data;
}

export const fleetService = {
  subscribeToFleetChanges(callback: () => void): () => void {
    const channel = supabase
      .channel("fleet-data-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "equipment" },
        callback,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "operational_statuses",
        },
        callback,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "maintenance_work_orders" },
        callback,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "equipment_custom_fields" },
        callback,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "equipment_custom_field_values",
        },
        callback,
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },

  async listEquipment() {
    const { data, error } = await supabase
      .from("v_fleet_equipment")
      .select("*")
      .order("original_code");
    throwOnError(error);
    return data ?? [];
  },

  async applyOperationalUpdates(items: OperationalUpdateItem[]) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_apply_operational_updates",
      { p_items: items as unknown as Json },
    );
    throwOnError(error);
    return data as string;
  },

  async listUpdateBatches() {
    const { data, error } = await supabase
      .from("fleet_update_batches")
      .select("*")
      .order("updated_at", { ascending: false });
    throwOnError(error);
    return (data ?? []) as FleetUpdateBatch[];
  },

  async listUpdateBatchItems(batchId?: string) {
    let query = supabase
      .from("fleet_update_batch_items")
      .select("*")
      .order("changed_at", { ascending: false });
    if (batchId) query = query.eq("batch_id", batchId);
    const { data, error } = await query;
    throwOnError(error);
    return (data ?? []) as FleetUpdateBatchItem[];
  },

  async listCustomFields() {
    const { data, error } = await supabase
      .from("equipment_custom_fields")
      .select("*")
      .order("sort_order");
    throwOnError(error);
    return (data ?? []) as CustomField[];
  },

  async listCustomFieldValues() {
    const { data, error } = await supabase
      .from("equipment_custom_field_values")
      .select("*");
    throwOnError(error);
    return (data ?? []) as CustomFieldValue[];
  },

  async upsertCustomField(input: {
    id?: string | null;
    name: string;
    isActive: boolean;
    sortOrder: number;
  }) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_custom_field",
      {
        p_id: input.id ?? null,
        p_name: input.name,
        p_is_active: input.isActive,
        p_sort_order: input.sortOrder,
      },
    );
    throwOnError(error);
    return data;
  },

  async upsertCustomFieldValue(
    equipmentId: string,
    fieldId: string,
    value: string,
  ) {
    const { error } = await supabase.rpc(
      "fleet_admin_upsert_custom_field_value",
      {
        p_equipment_id: equipmentId,
        p_field_id: fieldId,
        p_value: value,
      },
    );
    throwOnError(error);
  },

  async deleteCustomField(id: string) {
    const { error } = await supabase.rpc("fleet_admin_delete_custom_field", {
      p_id: id,
    });
    throwOnError(error);
  },

  async getEquipmentById(id: string) {
    return getEquipmentById(id);
  },

  async listEquipmentStatusHistory(equipmentId?: string) {
    let query = supabase
      .from("equipment_status_history")
      .select("*")
      .order("changed_at", { ascending: false });

    if (equipmentId) query = query.eq("equipment_id", equipmentId);

    const { data, error } = await query;
    throwOnError(error);
    return data ?? [];
  },

  async listOperationalHistory(equipmentId?: string) {
    let query = supabase
      .from("equipment_operational_history")
      .select("*")
      .order("changed_at", { ascending: false });

    if (equipmentId) query = query.eq("equipment_id", equipmentId);

    const { data, error } = await query;
    throwOnError(error);
    return data ?? [];
  },

  async listManufacturers() {
    const { data, error } = await supabase
      .from("manufacturers")
      .select("*")
      .order("sort_order");
    throwOnError(error);
    return data ?? [];
  },

  async listEquipmentTypes() {
    const { data, error } = await supabase
      .from("equipment_types")
      .select("*")
      .order("sort_order");
    throwOnError(error);
    return data ?? [];
  },

  async listOperationalStatuses() {
    const { data, error } = await supabase
      .from("operational_statuses")
      .select("*")
      .order("sort_order");
    throwOnError(error);
    return data ?? [];
  },

  async listSystemSettings() {
    const { data, error } = await supabase
      .from("system_settings")
      .select("*")
      .order("key");
    throwOnError(error);
    return data ?? [];
  },

  async listWorkOrders(equipmentId?: string) {
    let query = supabase
      .from("maintenance_work_orders")
      .select("*")
      .order("opened_at", { ascending: false });

    if (equipmentId) query = query.eq("equipment_id", equipmentId);

    const { data, error } = await query;
    throwOnError(error);
    return data ?? [];
  },

  async listWorkOrderHistory(workOrderId?: string) {
    let query = supabase
      .from("maintenance_work_order_history")
      .select("*")
      .order("changed_at", { ascending: false });

    if (workOrderId) query = query.eq("work_order_id", workOrderId);

    const { data, error } = await query;
    throwOnError(error);
    return data ?? [];
  },

  async listEvaluations() {
    const { data, error } = await supabase
      .from("fleet_update_evaluations")
      .select("*")
      .order("scheduled_for", { ascending: false });
    throwOnError(error);
    return data ?? [];
  },

  async listEvaluationUnavailableItems(evaluationId: string) {
    const { data, error } = await supabase
      .from("fleet_update_evaluation_unavailable_items")
      .select("*")
      .eq("evaluation_id", evaluationId)
      .order("original_code");
    throwOnError(error);
    return data ?? [];
  },

  async listReportExports() {
    const { data, error } = await supabase
      .from("report_exports")
      .select("*")
      .order("generated_at", { ascending: false });
    throwOnError(error);
    return data ?? [];
  },

  async upsertEquipment(input: EquipmentWriteInput) {
    const { data, error } = await supabase.rpc("fleet_admin_upsert_equipment", {
      p_id: input.id ?? null,
      p_original_code: input.originalCode,
      p_manufacturer_id: input.manufacturerId ?? null,
      p_model: input.model ?? null,
      p_equipment_type_id: input.equipmentTypeId ?? null,
      p_operational_status_id: input.operationalStatusId,
      p_status_effective_at: input.statusEffectiveAt ?? null,
      p_observations: input.observations ?? null,
      p_is_active: input.isActive,
    });
    throwOnError(error);
    return data;
  },

  async upsertEquipmentWithFreeText(input: FreeTextEquipmentWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_equipment_free_fields",
      {
        p_id: input.id ?? null,
        p_original_code: input.originalCode,
        p_manufacturer_text: input.manufacturerText ?? null,
        p_model: input.model ?? null,
        p_equipment_type_text: input.equipmentTypeText ?? null,
        p_operational_status_id: input.operationalStatusId,
        p_status_effective_at: input.statusEffectiveAt ?? null,
        p_observations: input.observations ?? null,
        p_is_active: input.isActive,
      },
    );
    throwOnError(error);
    return data;
  },

  async setEquipmentActive(id: string, isActive: boolean) {
    const equipment = await getEquipmentById(id);
    if (!equipment) throw new Error("Equipamento não encontrado.");

    return this.upsertEquipment({
      id,
      originalCode: equipment.original_code,
      manufacturerId: equipment.manufacturer_id,
      model: equipment.model,
      equipmentTypeId: equipment.equipment_type_id,
      operationalStatusId: equipment.operational_status_id,
      statusEffectiveAt: equipment.status_effective_at,
      observations: equipment.observations,
      isActive,
    });
  },

  async updateOperationalInformation(input: OperationalUpdateInput) {
    const { error } = await supabase.rpc(
      "fleet_update_operational_equipment",
      {
        p_equipment_id: input.equipmentId,
        p_operational_status_id: input.operationalStatusId,
        p_status_effective_at: input.statusEffectiveAt ?? null,
        p_observations: input.observations ?? null,
      },
    );
    throwOnError(error);
  },

  async upsertManufacturer(input: CatalogWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_manufacturer",
      {
        p_id: input.id ?? null,
        p_name: input.name,
        p_is_active: input.isActive,
        p_sort_order: input.sortOrder,
      },
    );
    throwOnError(error);
    return data;
  },

  async upsertEquipmentType(input: CatalogWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_equipment_type",
      {
        p_id: input.id ?? null,
        p_name: input.name,
        p_is_active: input.isActive,
        p_sort_order: input.sortOrder,
      },
    );
    throwOnError(error);
    return data;
  },

  async upsertOperationalStatus(input: OperationalStatusWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_operational_status",
      {
        p_id: input.id ?? null,
        p_name: input.name,
        p_availability: input.availability,
        p_is_active: input.isActive,
        p_sort_order: input.sortOrder,
      },
    );
    throwOnError(error);
    return data;
  },

  async upsertSystemSetting(input: SystemSettingWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_system_setting",
      {
        p_key: input.key,
        p_value: input.value,
        p_description: input.description ?? null,
        p_scope: input.scope,
        p_category: input.category,
        p_is_active: input.isActive,
        p_version: input.version,
      },
    );
    throwOnError(error);
    return data;
  },

  async upsertWorkOrder(input: WorkOrderWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_work_order",
      {
        p_id: input.id ?? null,
        p_equipment_id: input.equipmentId,
        p_code: input.code,
        p_description: input.description ?? null,
        p_status: input.status,
        p_opened_at: input.openedAt,
        p_expected_release_at: input.expectedReleaseAt ?? null,
        p_expected_release_note: input.expectedReleaseNote ?? null,
        p_closed_at: input.closedAt ?? null,
        p_observations: input.observations ?? null,
      },
    );
    throwOnError(error);
    return data;
  },

  async closeWorkOrder(id: string, closedAt: string, observations?: string | null) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_close_work_order",
      {
        p_id: id,
        p_closed_at: closedAt,
        p_observations: observations ?? null,
      },
    );
    throwOnError(error);
    return data;
  },

  async clearWorkOrder(id: string) {
    const { error } = await supabase.rpc("fleet_admin_clear_work_order", {
      p_id: id,
    });
    throwOnError(error);
  },

  async registerEvaluation(input: EvaluationRegisterInput) {
    const { data, error } = await supabase.rpc(
      "fleet_register_evaluation",
      {
        p_schedule_version_id: input.scheduleVersionId,
        p_scheduled_for: input.scheduledFor,
        p_effective_at: input.effectiveAt ?? null,
        p_recorded_by: input.recordedBy,
        p_observations: input.observations ?? null,
        p_total_considered: input.totalConsidered,
        p_unavailable_count: input.unavailableCount,
        p_unavailable_items: input.unavailableItems,
      },
    );
    throwOnError(error);
    return data;
  },

  async recordReportExport(input: ReportExportInput) {
    const { data, error } = await supabase.rpc(
      "fleet_record_report_export",
      {
        p_format: input.format,
        p_filters: input.filters,
        p_status: input.status,
        p_generated_by_role: input.generatedByRole,
      },
    );
    throwOnError(error);
    return data;
  },
};
