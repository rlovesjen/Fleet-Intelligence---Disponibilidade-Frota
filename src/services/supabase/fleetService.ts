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

export interface ScheduleVersionWriteInput {
  intervalMinutes: number;
  dayStartTime: string;
  dayEndTime: string;
  timezone: string;
  effectiveFrom: string;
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

  async listScheduleVersions() {
    const { data, error } = await supabase
      .from("fleet_update_schedule_versions")
      .select("*")
      .order("effective_from", { ascending: false });
    throwOnError(error);
    return data ?? [];
  },

  async getScheduleDay(day: string) {
    const { data, error } = await supabase.rpc(
      "fleet_get_update_schedule_day",
      { p_day: day },
    );
    throwOnError(error);
    return data ?? [];
  },

  async getScheduleStatus(now?: string) {
    const { data, error } = await supabase.rpc(
      "fleet_get_update_schedule_status",
      now ? { p_now: now } : {},
    );
    throwOnError(error);
    return data?.[0] ?? null;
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

  async upsertScheduleVersion(input: ScheduleVersionWriteInput) {
    const { data, error } = await supabase.rpc(
      "fleet_admin_upsert_schedule_version",
      {
        p_interval_minutes: input.intervalMinutes,
        p_day_start_time: input.dayStartTime,
        p_day_end_time: input.dayEndTime,
        p_timezone: input.timezone,
        p_effective_from: input.effectiveFrom,
      },
    );
    throwOnError(error);
    return data;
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
