import type {
  ExcelColumnMappingConfig,
  MappableField,
  StatusMappingConfig,
} from "../types/integration";
import type { OperationalStatus } from "../types/fleet";

export const OPERATIONAL_STATUS_ORDER: OperationalStatus[] = [
  "Liberado",
  "Em preventiva",
  "Em corretiva",
  "No lavador",
  "Aguardando peça",
  "Sem status",
];

export const MAPPABLE_FIELDS_META: Array<{
  field: MappableField;
  label: string;
  required: boolean;
  hints: string[];
}> = [
  {
    field: "id",
    label: "Identificador do equipamento",
    required: true,
    hints: ["placa", "código", "codigo", "id", "equipamento", "frota"],
  },
  {
    field: "manufacturer",
    label: "Fabricante / Marca",
    required: false,
    hints: ["modelo", "fabricante", "marca"],
  },
  {
    field: "equipmentType",
    label: "Tipo de empilhadeira",
    required: false,
    hints: ["tipo", "tipo de equipamento", "tipo de empilhadeira"],
  },
  {
    field: "model",
    label: "Modelo técnico (opcional)",
    required: false,
    hints: ["modelo técnico", "modelo tecnico", "série", "serie", "submodelo"],
  },
  {
    field: "operationalStatus",
    label: "Status operacional",
    required: true,
    hints: ["status operacional", "status", "situação", "situacao"],
  },
  {
    field: "statusDate",
    label: "Data e hora do status",
    required: false,
    hints: ["data / hora", "data/hora", "data do status", "atualizado em"],
  },
  {
    field: "workOrder",
    label: "Número da ordem de serviço (OS)",
    required: false,
    hints: ["nº os", "n° os", "ordem de serviço", "os"],
  },
  {
    field: "expectedRelease",
    label: "Previsão de liberação",
    required: false,
    hints: ["previsão de liberação", "previsão", "previsao", "retorno"],
  },
  {
    field: "observations",
    label: "Observações",
    required: false,
    hints: ["observações", "observacoes", "obs", "notas", "motivo"],
  },
  {
    field: "availabilityFromSheet",
    label: "Disponibilidade (da planilha, para conferência)",
    required: false,
    hints: ["disponibilidade"],
  },
];

export const DEFAULT_EXCEL_COLUMN_MAPPING: ExcelColumnMappingConfig = {
  version: "2.0.0",
  sheetNameHint: "CONTROLE OPERACIONAL",
  headerRowIndex: 3, // linha 4 no Excel (índice base 0)
  columnMap: {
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
  },
};

export const DEFAULT_STATUS_MAPPING: StatusMappingConfig = {
  version: "2.0.0",
  aliases: {
    liberado: "Liberado",
    operacional: "Liberado",
    disponivel: "Liberado",
    disponível: "Liberado",
    "em preventiva": "Em preventiva",
    preventiva: "Em preventiva",
    "em corretiva": "Em corretiva",
    corretiva: "Em corretiva",
    "no lavador": "No lavador",
    lavador: "No lavador",
    "aguardando peça": "Aguardando peça",
    "aguardando peca": "Aguardando peça",
    "sem status": "Sem status",
    "": "Sem status",
  },
};
