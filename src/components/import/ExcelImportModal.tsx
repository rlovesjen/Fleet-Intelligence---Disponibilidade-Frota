import { useMemo, useState } from "react";
import { MAPPABLE_FIELDS_META, OPERATIONAL_STATUS_ORDER } from "../../config/excelMapping";
import type { Equipment, OperationalStatus } from "../../types/fleet";
import type {
  ExcelColumnMappingConfig,
  StatusMappingConfig,
} from "../../types/integration";
import {
  extractSheetTable,
  readExcelFile,
  suggestColumnMapping,
  type ParsedExcelWorkbook,
} from "../../services/excel/excelReaderService";
import { validateExcelImport } from "../../services/excel/excelValidatorService";
import { XIcon } from "../ui/Icons";

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialColumnMapping: ExcelColumnMappingConfig;
  initialStatusMapping: StatusMappingConfig;
  onConfirmImport: (params: {
    equipments: Equipment[];
    fileName: string;
    sheetName: string;
    columnMapping: ExcelColumnMappingConfig;
    statusMapping: StatusMappingConfig;
    errorCount: number;
    warningCount: number;
  }) => Promise<boolean>;
}

export function ExcelImportModal({
  isOpen,
  onClose,
  initialColumnMapping,
  initialStatusMapping,
  onConfirmImport,
}: ExcelImportModalProps) {
  const [workbookData, setWorkbookData] = useState<ParsedExcelWorkbook | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [headerRowIndex, setHeaderRowIndex] = useState<number>(
    initialColumnMapping.headerRowIndex
  );
  const [columnMap, setColumnMap] = useState<ExcelColumnMappingConfig["columnMap"]>(
    initialColumnMapping.columnMap
  );
  const [statusMapping, setStatusMapping] = useState<StatusMappingConfig>(initialStatusMapping);
  const [fileError, setFileError] = useState<string | null>(null);

  const parsedTable = useMemo(() => {
    if (!workbookData || !selectedSheet) return null;
    return extractSheetTable(workbookData.workbook, selectedSheet, headerRowIndex);
  }, [workbookData, selectedSheet, headerRowIndex]);

  const activeMappingConfig: ExcelColumnMappingConfig = useMemo(
    () => ({
      ...initialColumnMapping,
      sheetNameHint: selectedSheet,
      headerRowIndex,
      columnMap,
    }),
    [initialColumnMapping, selectedSheet, headerRowIndex, columnMap]
  );

  const validation = useMemo(() => {
    if (!parsedTable) return null;
    return validateExcelImport(parsedTable, activeMappingConfig, statusMapping);
  }, [parsedTable, activeMappingConfig, statusMapping]);

  if (!isOpen) return null;

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    try {
      const parsed = await readExcelFile(file);
      setWorkbookData(parsed);
      const preferred =
        parsed.sheetNames.find(
          (name) => name.toUpperCase() === "CONTROLE OPERACIONAL"
        ) ?? parsed.sheetNames[0];
      setSelectedSheet(preferred);
      const table = extractSheetTable(parsed.workbook, preferred, headerRowIndex);
      setHeaderRowIndex(table.headerRowIndex);
      setColumnMap(suggestColumnMapping(table.headers, initialColumnMapping));
    } catch {
      setFileError("Não foi possível ler o arquivo Excel selecionado.");
    }
  };

  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (!workbookData) return;
    const table = extractSheetTable(workbookData.workbook, sheetName, 0);
    setHeaderRowIndex(table.headerRowIndex);
    setColumnMap(suggestColumnMapping(table.headers, initialColumnMapping));
  };

  const handleStatusAliasChange = (rawStatus: string, mapped: OperationalStatus) => {
    setStatusMapping((prev) => ({
      ...prev,
      aliases: {
        ...prev.aliases,
        [rawStatus.trim().toLowerCase()]: mapped,
      },
    }));
  };

  const handleConfirm = async () => {
    if (!workbookData || !validation) return;
    const ok = await onConfirmImport({
      equipments: validation.normalizedEquipments,
      fileName: workbookData.fileName,
      sheetName: selectedSheet,
      columnMapping: activeMappingConfig,
      statusMapping,
      errorCount: validation.errorCount,
      warningCount: validation.warningCount,
    });
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel bg-[var(--surface-canvas)] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-lg font-bold">Importar planilha Excel (.xlsx)</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Leitura → Mapeamento → Normalização → Validação → Armazenamento local
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase text-[var(--text-muted)]">
            1. Selecionar arquivo
          </label>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#D92735] file:text-white file:font-semibold"
          />
          {fileError && <p className="text-xs text-[#D92735]">{fileError}</p>}
        </div>

        {workbookData && parsedTable && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--text-muted)] mb-1">
                  2. Selecionar aba
                </label>
                <select
                  value={selectedSheet}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                >
                  {workbookData.sheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--text-muted)] mb-1">
                  Linha de cabeçalho (base 1)
                </label>
                <input
                  type="number"
                  min={1}
                  value={headerRowIndex + 1}
                  onChange={(e) => setHeaderRowIndex(Math.max(0, Number(e.target.value) - 1))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                3. Mapeamento das colunas ({parsedTable.rows.length} registros encontrados)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAPPABLE_FIELDS_META.map(({ field, label, required }) => (
                  <div key={field}>
                    <label className="block text-xs mb-1">
                      {label} {required && <span className="text-[#D92735]">*</span>}
                    </label>
                    <select
                      value={columnMap[field] ?? ""}
                      onChange={(e) =>
                        setColumnMap((prev) => ({
                          ...prev,
                          [field]: e.target.value || null,
                        }))
                      }
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm"
                    >
                      <option value="">— Não mapear —</option>
                      {parsedTable.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {validation && validation.unknownStatuses.length > 0 && (
              <div className="rounded-xl border border-[#D92735]/35 bg-[#D92735]/10 p-4 space-y-2">
                <p className="text-xs font-bold text-[#B51D2A] dark:text-[#F26B76]">
                  Status não reconhecidos encontrados — associe antes de importar:
                </p>
                {validation.unknownStatuses.map((raw) => (
                  <div key={raw} className="flex items-center gap-3 text-sm">
                    <span className="font-semibold min-w-[160px]">{raw}</span>
                    <span>→</span>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleStatusAliasChange(raw, e.target.value as OperationalStatus);
                        }
                      }}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2.5 py-1 text-sm"
                    >
                      <option value="">Selecione o status interno...</option>
                      {OPERATIONAL_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {validation && (
              <div className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-2">
                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                  <span>Equipamentos: {validation.normalizedEquipments.length}</span>
                  <span className="text-[#D92735]">Erros: {validation.errorCount}</span>
                  <span className="text-[#F07824]">Avisos: {validation.warningCount}</span>
                </div>
                {validation.issues.slice(0, 8).map((issue, idx) => (
                  <p
                    key={idx}
                    className={`text-xs ${
                      issue.severity === "error" ? "text-[#D92735]" : "text-[#C85A10]"
                    }`}
                  >
                    • {issue.message}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm border border-[var(--border-subtle)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!validation || !validation.isValid}
                onClick={handleConfirm}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#D92735] text-white disabled:opacity-40"
              >
                Confirmar importação
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
