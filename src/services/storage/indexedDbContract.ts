import type {
  ExportHistoryEntry,
  ImportHistoryEntry,
  PersistedDatasetSnapshot,
} from "../../types/integration";

/**
 * Contrato arquitetural para persistência local futura em IndexedDB.
 * Não implementa banco de dados nesta primeira etapa.
 */
export interface FleetStorageRepository {
  saveLatestDataset(snapshot: PersistedDatasetSnapshot): Promise<void>;
  getLatestDataset(): Promise<PersistedDatasetSnapshot | null>;
  appendImportHistory(entry: ImportHistoryEntry): Promise<void>;
  listImportHistory(): Promise<ImportHistoryEntry[]>;
  appendExportHistory(entry: ExportHistoryEntry): Promise<void>;
  listExportHistory(): Promise<ExportHistoryEntry[]>;
}

export const futureIndexedDbStub: FleetStorageRepository = {
  async saveLatestDataset() {
    // Reservado para implementação IndexedDB em etapa posterior.
  },
  async getLatestDataset() {
    return null;
  },
  async appendImportHistory() {},
  async listImportHistory() {
    return [];
  },
  async appendExportHistory() {},
  async listExportHistory() {
    return [];
  },
};
