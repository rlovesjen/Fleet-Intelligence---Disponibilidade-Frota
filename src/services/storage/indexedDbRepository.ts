import type {
  ExcelColumnMappingConfig,
  ImportHistoryEntry,
  PersistedDatasetSnapshot,
  StatusMappingConfig,
} from "../../types/integration";

const DB_NAME = "fleet_intelligence_db";
const DB_VERSION = 1;

const STORE_SNAPSHOT = "dataset_snapshots";
const STORE_CONFIG = "configurations";
const STORE_HISTORY = "import_history";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SNAPSHOT)) {
        db.createObjectStore(STORE_SNAPSHOT);
      }
      if (!db.objectStoreNames.contains(STORE_CONFIG)) {
        db.createObjectStore(STORE_CONFIG);
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function putValue<T>(storeName: string, key: string | undefined, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const req = key !== undefined ? store.put(value, key) : store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function getValue<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export const indexedDbRepository = {
  async saveLatestDataset(snapshot: PersistedDatasetSnapshot): Promise<void> {
    await putValue(STORE_SNAPSHOT, "latest", snapshot);
  },
  async getLatestDataset(): Promise<PersistedDatasetSnapshot | null> {
    return getValue<PersistedDatasetSnapshot>(STORE_SNAPSHOT, "latest");
  },
  async saveColumnMapping(config: ExcelColumnMappingConfig): Promise<void> {
    await putValue(STORE_CONFIG, "column_mapping", config);
  },
  async getColumnMapping(): Promise<ExcelColumnMappingConfig | null> {
    return getValue<ExcelColumnMappingConfig>(STORE_CONFIG, "column_mapping");
  },
  async saveStatusMapping(config: StatusMappingConfig): Promise<void> {
    await putValue(STORE_CONFIG, "status_mapping", config);
  },
  async getStatusMapping(): Promise<StatusMappingConfig | null> {
    return getValue<StatusMappingConfig>(STORE_CONFIG, "status_mapping");
  },
  async appendImportHistory(entry: ImportHistoryEntry): Promise<void> {
    await putValue(STORE_HISTORY, undefined, entry);
  },
  async listImportHistory(): Promise<ImportHistoryEntry[]> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, "readonly");
      const req = tx.objectStore(STORE_HISTORY).getAll();
      req.onsuccess = () => {
        const list = (req.result as ImportHistoryEntry[]) ?? [];
        resolve(list.sort((a, b) => b.importedAt.localeCompare(a.importedAt)));
      };
      req.onerror = () => reject(req.error);
    });
  },
};
