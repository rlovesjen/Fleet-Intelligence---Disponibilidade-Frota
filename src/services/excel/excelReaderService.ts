import { MAPPABLE_FIELDS_META } from "../../config/excelMapping";
import type { ExcelColumnMappingConfig } from "../../types/integration";

export interface ParsedExcelWorkbook {
  fileName: string;
  sheetNames: string[];
  rawText: string;
}

export interface ParsedSheetTable {
  sheetName: string;
  headerRowIndex: number;
  headers: string[];
  rows: Array<{ rowNumber: number; values: Record<string, string> }>;
}

function detectDelimiter(text: string): string {
  const firstLines = text.split(/\r?\n/).slice(0, 10).join("\n");
  const semicolons = (firstLines.match(/;/g) ?? []).length;
  const commas = (firstLines.match(/,/g) ?? []).length;
  const tabs = (firstLines.match(/\t/g) ?? []).length;
  if (tabs > semicolons && tabs > commas) return "\t";
  return semicolons >= commas ? ";" : ",";
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function readExcelFile(file: File): Promise<ParsedExcelWorkbook> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    throw new Error(
      "Para importar sem a biblioteca 'xlsx', salve a aba no Excel como CSV (UTF-8) e selecione o arquivo .csv."
    );
  }
  const rawText = await file.text();
  return {
    fileName: file.name,
    sheetNames: ["CONTROLE OPERACIONAL"],
    rawText,
  };
}

export function extractSheetTable(
  rawTextOrWorkbook: unknown,
  sheetName: string,
  headerRowIndex = 0
): ParsedSheetTable {
  const rawText = typeof rawTextOrWorkbook === "string" ? rawTextOrWorkbook : "";
  const lines = rawText.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) {
    return { sheetName, headerRowIndex, headers: [], rows: [] };
  }

  const delimiter = detectDelimiter(rawText);
  const matrix = lines.map((line) => parseCsvLine(line, delimiter));

  let resolvedHeaderIdx = Math.min(headerRowIndex, matrix.length - 1);
  const candidate = matrix[resolvedHeaderIdx] ?? [];
  if (candidate.filter((c) => c !== "").length < 2) {
    const foundIdx = matrix.findIndex((r) => r.filter((c) => c !== "").length >= 3);
    if (foundIdx >= 0) resolvedHeaderIdx = foundIdx;
  }

  const rawHeaders = matrix[resolvedHeaderIdx] ?? [];
  const headers = rawHeaders.map((h, idx) => h.trim() || `Coluna ${idx + 1}`);

  const rows: Array<{ rowNumber: number; values: Record<string, string> }> = [];
  for (let i = resolvedHeaderIdx + 1; i < matrix.length; i += 1) {
    const rowArr = matrix[i] ?? [];
    const values: Record<string, string> = {};
    let hasContent = false;
    headers.forEach((header, colIdx) => {
      const val = (rowArr[colIdx] ?? "").trim();
      if (val !== "") hasContent = true;
      values[header] = val;
    });
    if (hasContent) {
      rows.push({ rowNumber: i + 1, values });
    }
  }

  return {
    sheetName,
    headerRowIndex: resolvedHeaderIdx,
    headers,
    rows,
  };
}

export function suggestColumnMapping(
  headers: string[],
  savedMapping?: ExcelColumnMappingConfig | null
): ExcelColumnMappingConfig["columnMap"] {
  const result: ExcelColumnMappingConfig["columnMap"] = {
    id: null,
    manufacturer: null,
    equipmentType: null,
    model: null,
    type: null,
    operationalStatus: null,
    statusDate: null,
    workOrder: null,
    expectedRelease: null,
    observations: null,
    availabilityFromSheet: null,
  };

  MAPPABLE_FIELDS_META.forEach(({ field, hints }) => {
    const savedCol = savedMapping?.columnMap[field];
    if (savedCol && headers.includes(savedCol)) {
      result[field] = savedCol;
      return;
    }
    const match = headers.find((header) => {
      const h = header.trim().toLowerCase();
      return hints.some((hint) => h === hint || h.includes(hint));
    });
    if (match) result[field] = match;
  });

  return result;
}
