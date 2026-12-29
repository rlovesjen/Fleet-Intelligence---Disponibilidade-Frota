export type OperationalStatus =
  | "Liberado"
  | "Em preventiva"
  | "Em corretiva"
  | "No lavador"
  | "Aguardando peça"
  | "Sem status";

export type AvailabilityStatus = "Disponível" | "Indisponível" | "Sem status";

export type EquipmentType = "forklift" | "generic";

export interface Equipment {
  id: string;
  internalId?: string;
  internalWorkOrderId?: string;
  manufacturer: string;
  equipmentType?: string;
  model?: string;
  type?: EquipmentType;
  operationalStatus: OperationalStatus;
  availability: AvailabilityStatus;
  isActive?: boolean;
  statusDate?: string;
  workOrder?: string;
  expectedRelease?: string;
  observations?: string;
  isDemoData?: boolean;
  customFields?: Record<string, string>;
}

export interface OperationalStatusCatalogItem {
  id: string;
  name: string;
  availability: AvailabilityStatus;
  isActive: boolean;
  sortOrder: number;
}

export interface StatusDistributionItem {
  status: string;
  availability: AvailabilityStatus;
  count: number;
  percentage: number;
}

export interface ManufacturerAvailabilityItem {
  manufacturer: string;
  total: number;
  available: number;
  unavailable: number;
  noStatus: number;
  availabilityRate: number;
}

export interface ModelAvailabilityItem {
  model: string;
  total: number;
  available: number;
  unavailable: number;
  noStatus: number;
  availabilityRate: number;
}

export interface OperationalAlert {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  equipmentId?: string;
}

export interface FleetSummary {
  totalFleet: number;
  availableCount: number;
  unavailableCount: number;
  noStatusCount: number;
  availabilityRate: number;
  statusDistribution: StatusDistributionItem[];
  byManufacturer: ManufacturerAvailabilityItem[];
  byModel: ModelAvailabilityItem[];
  unavailableEquipments: Equipment[];
  alerts: OperationalAlert[];
}
