export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AvailabilityClass =
  | "available"
  | "unavailable"
  | "no_status";

export type StatusChangeOrigin =
  | "operational"
  | "admin"
  | "migration"
  | "system";

export type WorkOrderStatus = "open" | "closed" | "cancelled";
export type SystemSettingScope = "operational" | "admin" | "report" | "system";
export type ReportFormat = "xlsx" | "csv" | "pdf";
export type ReportExportStatus = "requested" | "generated" | "failed";

export interface Database {
  public: {
    Tables: {
      fleet_update_batches: {
        Row: {
          id: string;
          updated_at: string;
          actor_role: string;
          actor_email: string | null;
          equipment_count: number;
        };
        Insert: {
          id?: string;
          updated_at?: string;
          actor_role?: string;
          actor_email?: string | null;
          equipment_count: number;
        };
        Update: {
          id?: string;
          updated_at?: string;
          actor_role?: string;
          actor_email?: string | null;
          equipment_count?: number;
        };
        Relationships: [];
      },
      fleet_update_batch_items: {
        Row: {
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
        };
        Insert: {
          id?: string;
          batch_id: string;
          equipment_id?: string | null;
          original_code: string;
          previous_status_id?: string | null;
          previous_status_name?: string | null;
          new_status_id: string;
          new_status_name: string;
          work_order_code?: string | null;
          expected_release?: string | null;
          observations?: string | null;
          changed_at?: string;
        };
        Update: {
          id?: string;
          batch_id?: string;
          equipment_id?: string | null;
          original_code?: string;
          previous_status_id?: string | null;
          previous_status_name?: string | null;
          new_status_id?: string;
          new_status_name?: string;
          work_order_code?: string | null;
          expected_release?: string | null;
          observations?: string | null;
          changed_at?: string;
        };
        Relationships: [];
      },
      manufacturers: {
        Row: {
          id: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      equipment_types: {
        Row: {
          id: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      operational_statuses: {
        Row: {
          id: string;
          name: string;
          availability: AvailabilityClass;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          availability: AvailabilityClass;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          availability?: AvailabilityClass;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      equipment: {
        Row: {
          id: string;
          original_code: string;
          manufacturer_id: string | null;
          model: string | null;
          equipment_type_id: string | null;
          operational_status_id: string;
          status_effective_at: string | null;
          observations: string | null;
          is_active: boolean;
          manufacturer_text: string | null;
          equipment_type_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          original_code: string;
          manufacturer_id?: string | null;
          model?: string | null;
          equipment_type_id?: string | null;
          operational_status_id: string;
          status_effective_at?: string | null;
          observations?: string | null;
          is_active?: boolean;
          manufacturer_text?: string | null;
          equipment_type_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          original_code?: string;
          manufacturer_id?: string | null;
          model?: string | null;
          equipment_type_id?: string | null;
          operational_status_id?: string;
          status_effective_at?: string | null;
          observations?: string | null;
          is_active?: boolean;
          manufacturer_text?: string | null;
          equipment_type_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      },
      equipment_custom_fields: {
        Row: {
          id: string;
          name: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      },
      equipment_custom_field_values: {
        Row: {
          equipment_id: string;
          field_id: string;
          value: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          equipment_id: string;
          field_id: string;
          value?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          equipment_id?: string;
          field_id?: string;
          value?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      equipment_status_history: {
        Row: {
          id: string;
          equipment_id: string;
          previous_status_id: string | null;
          new_status_id: string;
          changed_at: string;
          source: StatusChangeOrigin;
          status_effective_at: string;
          actor_role: string;
          reason: string | null;
        };
        Insert: {
          id?: string;
          equipment_id: string;
          previous_status_id?: string | null;
          new_status_id: string;
          changed_at?: string;
          source?: StatusChangeOrigin;
          status_effective_at?: string;
          actor_role?: string;
          reason?: string | null;
        };
        Update: {
          id?: string;
          equipment_id?: string;
          previous_status_id?: string | null;
          new_status_id?: string;
          changed_at?: string;
          source?: StatusChangeOrigin;
          status_effective_at?: string;
          actor_role?: string;
          reason?: string | null;
        };
        Relationships: [];
      };
      system_settings: {
        Row: {
          key: string;
          value: Json;
          description: string | null;
          created_at: string;
          updated_at: string;
          scope: SystemSettingScope;
          category: string;
          is_active: boolean;
          version: number;
        };
        Insert: {
          key: string;
          value: Json;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          scope?: SystemSettingScope;
          category?: string;
          is_active?: boolean;
          version?: number;
        };
        Update: {
          key?: string;
          value?: Json;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
          scope?: SystemSettingScope;
          category?: string;
          is_active?: boolean;
          version?: number;
        };
        Relationships: [];
      };
      maintenance_work_orders: {
        Row: {
          id: string;
          equipment_id: string;
          code: string;
          description: string | null;
          status: WorkOrderStatus;
          opened_at: string;
          expected_release_at: string | null;
          expected_release_note: string | null;
          closed_at: string | null;
          observations: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          equipment_id: string;
          code: string;
          description?: string | null;
          status?: WorkOrderStatus;
          opened_at?: string;
          expected_release_at?: string | null;
          expected_release_note?: string | null;
          closed_at?: string | null;
          observations?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          equipment_id?: string;
          code?: string;
          description?: string | null;
          status?: WorkOrderStatus;
          opened_at?: string;
          expected_release_at?: string | null;
          expected_release_note?: string | null;
          closed_at?: string | null;
          observations?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      maintenance_work_order_history: {
        Row: {
          id: string;
          work_order_id: string;
          change_type: string;
          before_values: Json | null;
          after_values: Json | null;
          changed_at: string;
          source: StatusChangeOrigin;
          actor_role: string;
        };
        Insert: {
          id?: string;
          work_order_id: string;
          change_type: string;
          before_values?: Json | null;
          after_values?: Json | null;
          changed_at?: string;
          source?: StatusChangeOrigin;
          actor_role?: string;
        };
        Update: {
          id?: string;
          work_order_id?: string;
          change_type?: string;
          before_values?: Json | null;
          after_values?: Json | null;
          changed_at?: string;
          source?: StatusChangeOrigin;
          actor_role?: string;
        };
        Relationships: [];
      };
      equipment_operational_history: {
        Row: {
          id: string;
          equipment_id: string;
          field_name: string;
          previous_value: Json | null;
          new_value: Json | null;
          changed_at: string;
          source: StatusChangeOrigin;
          actor_role: string;
        };
        Insert: {
          id?: string;
          equipment_id: string;
          field_name: string;
          previous_value?: Json | null;
          new_value?: Json | null;
          changed_at?: string;
          source?: StatusChangeOrigin;
          actor_role?: string;
        };
        Update: {
          id?: string;
          equipment_id?: string;
          field_name?: string;
          previous_value?: Json | null;
          new_value?: Json | null;
          changed_at?: string;
          source?: StatusChangeOrigin;
          actor_role?: string;
        };
        Relationships: [];
      };
      fleet_update_schedule_versions: {
        Row: {
          id: string;
          interval_minutes: number;
          day_start_time: string;
          day_end_time: string;
          timezone: string;
          effective_from: string;
          effective_to: string | null;
          source: StatusChangeOrigin;
          actor_role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          interval_minutes: number;
          day_start_time: string;
          day_end_time: string;
          timezone: string;
          effective_from: string;
          effective_to?: string | null;
          source?: StatusChangeOrigin;
          actor_role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          interval_minutes?: number;
          day_start_time?: string;
          day_end_time?: string;
          timezone?: string;
          effective_from?: string;
          effective_to?: string | null;
          source?: StatusChangeOrigin;
          actor_role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      fleet_update_evaluations: {
        Row: {
          id: string;
          schedule_version_id: string;
          scheduled_for: string;
          effective_at: string | null;
          recorded_by: string | null;
          observations: string | null;
          total_considered: number;
          unavailable_count: number;
          source: StatusChangeOrigin;
          actor_role: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          schedule_version_id: string;
          scheduled_for: string;
          effective_at?: string | null;
          recorded_by?: string | null;
          observations?: string | null;
          total_considered: number;
          unavailable_count: number;
          source?: StatusChangeOrigin;
          actor_role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          schedule_version_id?: string;
          scheduled_for?: string;
          effective_at?: string | null;
          recorded_by?: string | null;
          observations?: string | null;
          total_considered?: number;
          unavailable_count?: number;
          source?: StatusChangeOrigin;
          actor_role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      fleet_update_evaluation_unavailable_items: {
        Row: {
          id: string;
          evaluation_id: string;
          equipment_id: string | null;
          original_code: string;
          manufacturer_name: string | null;
          status_name: string;
          status_availability: AvailabilityClass;
          created_at: string;
        };
        Insert: {
          id?: string;
          evaluation_id: string;
          equipment_id?: string | null;
          original_code: string;
          manufacturer_name?: string | null;
          status_name: string;
          status_availability: AvailabilityClass;
          created_at?: string;
        };
        Update: {
          id?: string;
          evaluation_id?: string;
          equipment_id?: string | null;
          original_code?: string;
          manufacturer_name?: string | null;
          status_name?: string;
          status_availability?: AvailabilityClass;
          created_at?: string;
        };
        Relationships: [];
      };
      report_exports: {
        Row: {
          id: string;
          generated_at: string;
          format: ReportFormat;
          filters: Json;
          generated_by_role: string;
          status: ReportExportStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          generated_at?: string;
          format: ReportFormat;
          filters?: Json;
          generated_by_role: string;
          status?: ReportExportStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          generated_at?: string;
          format?: ReportFormat;
          filters?: Json;
          generated_by_role?: string;
          status?: ReportExportStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      v_fleet_equipment: {
        Row: {
          id: string;
          original_code: string;
          manufacturer_name: string | null;
          model: string | null;
          equipment_type_name: string | null;
          operational_status_name: string;
          availability: AvailabilityClass;
          status_effective_at: string | null;
          observations: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Relationships: [];
      };
      v_fleet_summary: {
        Row: {
          total_fleet: number;
          available_count: number;
          unavailable_count: number;
          no_status_count: number;
          availability_rate: number;
        };
        Relationships: [];
      };
      v_fleet_status_distribution: {
        Row: {
          status_name: string;
          availability: AvailabilityClass;
          count: number;
          percentage: number;
        };
        Relationships: [];
      };
      v_fleet_by_manufacturer: {
        Row: {
          manufacturer_name: string;
          total: number;
          available: number;
          unavailable: number;
          no_status: number;
          availability_rate: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      fleet_admin_apply_operational_updates: {
        Args: { p_items: Json };
        Returns: string;
      };
      fleet_get_public_schedule_slots: {
        Args: { p_day: string };
        Returns: { scheduled_for: string }[];
      };
      fleet_admin_upsert_equipment_free_fields: {
        Args: {
          p_id: string | null;
          p_original_code: string;
          p_manufacturer_text: string | null;
          p_model: string | null;
          p_equipment_type_text: string | null;
          p_operational_status_id: string;
          p_status_effective_at: string | null;
          p_observations: string | null;
          p_is_active: boolean;
        };
        Returns: string;
      };
      fleet_admin_upsert_custom_field: {
        Args: {
          p_id: string | null;
          p_name: string;
          p_is_active: boolean;
          p_sort_order: number;
        };
        Returns: string;
      };
      fleet_admin_upsert_custom_field_value: {
        Args: {
          p_equipment_id: string;
          p_field_id: string;
          p_value: string | null;
        };
        Returns: undefined;
      };
      fleet_admin_delete_custom_field: {
        Args: { p_id: string };
        Returns: undefined;
      };
      fleet_admin_clear_work_order: {
        Args: { p_id: string };
        Returns: undefined;
      };
      fleet_role: {
        Args: Record<never, never>;
        Returns: string;
      };
      fleet_update_operational_equipment: {
        Args: {
          p_equipment_id: string;
          p_operational_status_id: string;
          p_status_effective_at: string | null;
          p_observations: string | null;
        };
        Returns: undefined;
      };
      fleet_admin_upsert_equipment: {
        Args: {
          p_id: string | null;
          p_original_code: string;
          p_manufacturer_id: string | null;
          p_model: string | null;
          p_equipment_type_id: string | null;
          p_operational_status_id: string;
          p_status_effective_at: string | null;
          p_observations: string | null;
          p_is_active: boolean;
        };
        Returns: string;
      };
      fleet_admin_upsert_manufacturer: {
        Args: {
          p_id: string | null;
          p_name: string;
          p_is_active: boolean;
          p_sort_order: number;
        };
        Returns: string;
      };
      fleet_admin_upsert_equipment_type: {
        Args: {
          p_id: string | null;
          p_name: string;
          p_is_active: boolean;
          p_sort_order: number;
        };
        Returns: string;
      };
      fleet_admin_upsert_operational_status: {
        Args: {
          p_id: string | null;
          p_name: string;
          p_availability: AvailabilityClass;
          p_is_active: boolean;
          p_sort_order: number;
        };
        Returns: string;
      };
      fleet_admin_upsert_system_setting: {
        Args: {
          p_key: string;
          p_value: Json;
          p_description: string | null;
          p_scope: SystemSettingScope;
          p_category: string;
          p_is_active: boolean;
          p_version: number;
        };
        Returns: string;
      };
      fleet_admin_upsert_work_order: {
        Args: {
          p_id: string | null;
          p_equipment_id: string;
          p_code: string;
          p_description: string | null;
          p_status: WorkOrderStatus;
          p_opened_at: string;
          p_expected_release_at: string | null;
          p_expected_release_note: string | null;
          p_closed_at: string | null;
          p_observations: string | null;
        };
        Returns: string;
      };
      fleet_admin_close_work_order: {
        Args: {
          p_id: string;
          p_closed_at: string;
          p_observations: string | null;
        };
        Returns: string;
      };
      fleet_admin_upsert_schedule_version: {
        Args: {
          p_interval_minutes: number;
          p_day_start_time: string;
          p_day_end_time: string;
          p_timezone: string;
          p_effective_from: string;
        };
        Returns: string;
      };
      fleet_register_evaluation: {
        Args: {
          p_schedule_version_id: string;
          p_scheduled_for: string;
          p_effective_at: string | null;
          p_recorded_by: string;
          p_observations: string | null;
          p_total_considered: number;
          p_unavailable_count: number;
          p_unavailable_items: Json;
        };
        Returns: string;
      };
      fleet_record_report_export: {
        Args: {
          p_format: ReportFormat;
          p_filters: Json;
          p_status: ReportExportStatus;
          p_generated_by_role: string;
        };
        Returns: string;
      };
      fleet_get_update_schedule_day: {
        Args: {
          p_day: string;
        };
        Returns: {
          schedule_version_id: string;
          scheduled_for: string;
          evaluation_id: string | null;
          effective_at: string | null;
          recorded_by: string | null;
          observations: string | null;
          state: string;
        }[];
      };
      fleet_get_update_schedule_status: {
        Args: {
          p_now?: string;
        };
        Returns: {
          last_scheduled_for: string | null;
          last_effective_at: string | null;
          last_recorded_by: string | null;
          next_scheduled_for: string | null;
          seconds_remaining: number | null;
          state: string;
        }[];
      };
    };
    Enums: {
      availability_class: AvailabilityClass;
      status_change_origin: StatusChangeOrigin;
      work_order_status: WorkOrderStatus;
      system_setting_scope: SystemSettingScope;
      report_format: ReportFormat;
      report_export_status: ReportExportStatus;
    };
    CompositeTypes: Record<never, never>;
  };
}
