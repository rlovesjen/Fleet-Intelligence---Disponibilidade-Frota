import type { Equipment } from "../../types/fleet";

export interface ReportExportService {
  requestExportPreview(equipments: Equipment[], format: "xlsx" | "csv" | "pdf"): string;
}

export const reportExportService: ReportExportService = {
  requestExportPreview(equipments, format) {
    return `Exportação ${format.toUpperCase()} planejada para ${equipments.length} equipamentos (etapa futura).`;
  },
};
