import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  BRAND_LOGO_PDF_ASPECT_RATIO,
  BRAND_LOGO_PDF_DATA_URL,
} from "../../config/brandAssets";
import { getStatusVisualConfig } from "../../config/theme";
import type { Equipment, FleetSummary } from "../../types/fleet";
import type { CustomField } from "../supabase/fleetService";
import { formatBrazilDateTime } from "./dateFormat";

export interface AnalyticalReportFilters {
  manufacturer?: string;
  model?: string;
  status?: string;
  availability?: string;
}

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

const COLOR_GRAPHITE: [number, number, number] = [37, 35, 41];
const COLOR_RED: [number, number, number] = [217, 39, 53];
const COLOR_ORANGE: [number, number, number] = [240, 120, 36];
const COLOR_GREEN: [number, number, number] = [22, 163, 74];
const COLOR_GRAY: [number, number, number] = [119, 119, 127];
const COLOR_MUTED: [number, number, number] = [100, 100, 108];
const COLOR_BORDER: [number, number, number] = [220, 220, 225];
const COLOR_SURFACE: [number, number, number] = [245, 244, 242];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return COLOR_GRAY;
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function drawHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  generatedAtLabel: string,
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;

  // Logotipo oficial Talentos (proporção preservada via recurso compartilhado embutido)
  const logoHeight = 11.5;
  const logoWidth = logoHeight * BRAND_LOGO_PDF_ASPECT_RATIO;
  const logoBoxHeight = 15;
  const logoY = 9 + (logoBoxHeight - logoHeight) / 2;
  doc.addImage(
    BRAND_LOGO_PDF_DATA_URL,
    "PNG",
    margin,
    logoY,
    logoWidth,
    logoHeight,
    "talentos-logo",
    "FAST",
  );

  const textStartX = margin + logoWidth + 7;
  doc.setDrawColor(...COLOR_BORDER);
  doc.line(margin + logoWidth + 3.5, 10.5, margin + logoWidth + 3.5, 22.5);

  doc.setTextColor(...COLOR_GRAPHITE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text(title, textStartX, 15.2);

  doc.setTextColor(...COLOR_MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.text(subtitle, textStartX, 20.6, {
    maxWidth: pageWidth - margin - textStartX - 48,
  });

  doc.setFontSize(8);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text(`Gerado em: ${generatedAtLabel}`, pageWidth - margin, 15, {
    align: "right",
  });
  doc.setTextColor(...COLOR_MUTED);
  doc.text("Fuso: America/Sao_Paulo", pageWidth - margin, 20.5, {
    align: "right",
  });

  doc.setDrawColor(...COLOR_RED);
  doc.setLineWidth(0.6);
  doc.line(margin, 27, pageWidth - margin, 27);
  doc.setLineWidth(0.2);
}

function drawFooters(doc: jsPDF, reportLabel: string, generatedAtLabel: string) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLOR_BORDER);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      `Fleet Intelligence · ${reportLabel} · ${generatedAtLabel}`,
      margin,
      pageHeight - 6.5,
    );
    doc.text(
      `Página ${page} de ${pageCount}`,
      pageWidth - margin,
      pageHeight - 6.5,
      { align: "right" },
    );
  }
}

function drawKpiRow(doc: jsPDF, summary: FleetSummary, startY: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const gap = 4;
  const cardWidth = (pageWidth - margin * 2 - gap * 4) / 5;
  const cardHeight = 22;

  const cards: Array<{
    label: string;
    value: string;
    accent: [number, number, number];
    sub: string;
  }> = [
    {
      label: "TOTAL DE EQUIPAMENTOS",
      value: String(summary.totalFleet),
      accent: COLOR_GRAPHITE,
      sub: "Base operacional ativa",
    },
    {
      label: "DISPONÍVEIS",
      value: String(summary.availableCount),
      accent: COLOR_GREEN,
      sub: "Aptos para operação",
    },
    {
      label: "INDISPONÍVEIS",
      value: String(summary.unavailableCount),
      accent: COLOR_ORANGE,
      sub: "Em parada / manutenção",
    },
    {
      label: "DISPONIBILIDADE",
      value: `${summary.availabilityRate.toFixed(1)}%`,
      accent: COLOR_RED,
      sub: "Disponíveis ÷ frota total",
    },
    {
      label: "SEM STATUS",
      value: String(summary.noStatusCount),
      accent: COLOR_GRAY,
      sub: "Aguardando classificação",
    },
  ];

  cards.forEach((card, index) => {
    const x = margin + index * (cardWidth + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...COLOR_BORDER);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, "FD");
    doc.setFillColor(...card.accent);
    doc.rect(x, startY, cardWidth, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(card.label, x + 3.5, startY + 6.5);

    doc.setFontSize(15);
    doc.setTextColor(...card.accent);
    doc.text(card.value, x + 3.5, startY + 14.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(card.sub, x + 3.5, startY + 19);
  });
}

function drawStatusChart(
  doc: jsPDF,
  summary: FleetSummary,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLOR_BORDER);
  doc.roundedRect(x, y, width, height, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text("Distribuição por status", x + 5, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text("Quantidade e percentual sobre a frota ativa", x + 5, y + 11.5);

  const items = summary.statusDistribution;
  if (items.length === 0) {
    doc.setFontSize(8.5);
    doc.text("Sem registros de status disponíveis.", x + 5, y + 24);
    return;
  }

  const maxCount = Math.max(1, ...items.map((item) => item.count));
  const areaTop = y + 18;
  const areaBottom = y + height - 8;
  const step = Math.min(18, (areaBottom - areaTop) / items.length);
  const barX = x + 5;
  const barWidth = width - 10;

  items.forEach((item, index) => {
    const rowY = areaTop + index * step;
    const cfg = getStatusVisualConfig(item.status, item.availability);
    const fillRgb = hexToRgb(cfg.color);

    doc.setFillColor(...fillRgb);
    doc.circle(barX + 1.5, rowY + 2, 1.4, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_GRAPHITE);
    doc.text(item.status, barX + 5, rowY + 3, {
      maxWidth: barWidth - 36,
    });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      `${item.count} (${item.percentage.toFixed(1)}%)`,
      barX + barWidth,
      rowY + 3,
      { align: "right" },
    );

    const trackY = rowY + 5;
    doc.setFillColor(...COLOR_SURFACE);
    doc.roundedRect(barX, trackY, barWidth, 4.2, 1, 1, "F");

    const filledWidth = (item.count / maxCount) * barWidth;
    if (filledWidth > 0) {
      doc.setFillColor(...fillRgb);
      doc.roundedRect(barX, trackY, Math.max(1.5, filledWidth), 4.2, 1, 1, "F");
    }
  });
}

function drawModelAvailabilityChart(
  doc: jsPDF,
  summary: FleetSummary,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLOR_BORDER);
  doc.roundedRect(x, y, width, height, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text("Disponibilidade por modelo", x + 5, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(
    "Verde: disponíveis · Laranja: indisponíveis · Cinza: sem status",
    x + 5,
    y + 11.5,
  );

  const maxVisible = 9;
  const visibleModels = summary.byModel.slice(0, maxVisible);

  if (visibleModels.length === 0) {
    doc.setFontSize(8.5);
    doc.text("Nenhum modelo encontrado na frota ativa.", x + 5, y + 24);
    return;
  }

  const areaTop = y + 18;
  const areaBottom = y + height - (summary.byModel.length > maxVisible ? 12 : 6);
  const step = Math.min(14, (areaBottom - areaTop) / visibleModels.length);
  const barX = x + 5;
  const barWidth = width - 10;

  visibleModels.forEach((item, index) => {
    const rowY = areaTop + index * step;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_GRAPHITE);
    doc.text(item.model, barX, rowY + 3, { maxWidth: barWidth - 38 });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      `${item.available}/${item.total} (${item.availabilityRate.toFixed(1)}%)`,
      barX + barWidth,
      rowY + 3,
      { align: "right" },
    );

    const trackY = rowY + 4.8;
    const trackH = 4;
    doc.setFillColor(...COLOR_SURFACE);
    doc.rect(barX, trackY, barWidth, trackH, "F");

    if (item.total > 0) {
      let cursor = barX;
      const dispW = (item.available / item.total) * barWidth;
      const indispW = (item.unavailable / item.total) * barWidth;
      const semW = (item.noStatus / item.total) * barWidth;

      if (dispW > 0) {
        doc.setFillColor(...COLOR_GREEN);
        doc.rect(cursor, trackY, dispW, trackH, "F");
        cursor += dispW;
      }
      if (indispW > 0) {
        doc.setFillColor(...COLOR_ORANGE);
        doc.rect(cursor, trackY, indispW, trackH, "F");
        cursor += indispW;
      }
      if (semW > 0) {
        doc.setFillColor(...COLOR_GRAY);
        doc.rect(cursor, trackY, semW, trackH, "F");
      }
    }
  });

  if (summary.byModel.length > maxVisible) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      `Exibindo ${maxVisible} de ${summary.byModel.length} modelos (priorizando maior indisponibilidade). A relação completa está nas páginas seguintes.`,
      x + 5,
      y + height - 5,
    );
  }
}

export function exportFleetSnapshotExcel(
  equipments: Equipment[],
  customFields: CustomField[] = [],
  filename = "frota-atual.xlsx",
) {
  const generatedAtLabel = formatBrazilDateTime(new Date());
  const rows = [...equipments]
    .sort((a, b) => a.id.localeCompare(b.id, "pt-BR"))
    .map((equipment) => {
      const base: Record<string, string> = {
        Código: equipment.id,
        Fabricante: equipment.manufacturer || "Não informado",
        Modelo: equipment.model || "Não informado",
        Tipo: equipment.equipmentType || "",
        Status: equipment.operationalStatus,
        Disponibilidade: equipment.availability,
        "Nº OS": equipment.workOrder || "",
        "Previsão de liberação": equipment.expectedRelease || "",
        Observações: equipment.observations || "",
      };

      customFields.forEach((field) => {
        base[field.name] = equipment.customFields?.[field.id] ?? "";
      });

      base["Gerado em"] = generatedAtLabel;
      return base;
    });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Frota atual");
  XLSX.writeFile(workbook, filename);
}

export function exportManagementReportPdf(
  equipments: Equipment[],
  summary: FleetSummary,
) {
  const generatedAtLabel = formatBrazilDateTime(new Date());
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  }) as JsPdfWithAutoTable;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  // Página 1 — Dashboard gerencial
  drawHeader(
    doc,
    "Relatório Gerencial de Disponibilidade",
    "Fleet Intelligence · Snapshot operacional da frota ativa",
    generatedAtLabel,
  );

  drawKpiRow(doc, summary, 33);

  const chartsY = 61;
  const chartsHeight = 120;
  const gap = 5;
  const leftWidth = (pageWidth - margin * 2 - gap) * 0.44;
  const rightWidth = (pageWidth - margin * 2 - gap) * 0.56;

  drawStatusChart(doc, summary, margin, chartsY, leftWidth, chartsHeight);
  drawModelAvailabilityChart(
    doc,
    summary,
    margin + leftWidth + gap,
    chartsY,
    rightWidth,
    chartsHeight,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(
    "Critério: disponibilidade = equipamentos disponíveis ÷ frota total ativa. Equipamentos sem status não são contabilizados como disponíveis nem indisponíveis confirmados.",
    margin,
    pageHeight - 16,
  );

  // Página 2+ — Relação completa da frota (paginação automática sem cortes)
  doc.addPage();
  drawHeader(
    doc,
    "Relação Completa da Frota",
    `Total de ${equipments.length} equipamento(s) ativo(s) no momento da geração`,
    generatedAtLabel,
  );

  const sortedEquipments = [...equipments].sort((a, b) =>
    a.id.localeCompare(b.id, "pt-BR"),
  );

  const mgmtHeaderPages = new Set<number>([1, 2]);
  autoTable(doc, {
    startY: 32,
    margin: { top: 32, left: margin, right: margin, bottom: 16 },
    head: [
      [
        "Código",
        "Modelo",
        "Status",
        "Disponibilidade",
        "OS",
        "Previsão",
        "Observações",
        "Gerado em",
      ],
    ],
    body: sortedEquipments.map((eq) => [
      eq.id,
      eq.model || "Não informado",
      eq.operationalStatus,
      eq.availability,
      eq.workOrder || "—",
      eq.expectedRelease || "—",
      eq.observations || "—",
      generatedAtLabel,
    ]),
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 2,
      overflow: "linebreak",
      textColor: COLOR_GRAPHITE,
      lineColor: COLOR_BORDER,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: COLOR_GRAPHITE,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7.5,
    },
    alternateRowStyles: {
      fillColor: [250, 250, 249],
    },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: "bold" },
      1: { cellWidth: 32 },
      2: { cellWidth: 30 },
      3: { cellWidth: 24 },
      4: { cellWidth: 24 },
      5: { cellWidth: 30 },
      6: { cellWidth: "auto" },
      7: { cellWidth: 27 },
    },
    showHead: "everyPage",
    rowPageBreak: "avoid",
    didDrawPage: (data) => {
      if (!mgmtHeaderPages.has(data.pageNumber)) {
        mgmtHeaderPages.add(data.pageNumber);
        drawHeader(
          doc,
          "Relação Completa da Frota (continuação)",
          `Total de ${equipments.length} equipamento(s) ativo(s) no momento da geração`,
          generatedAtLabel,
        );
      }
    },
  });

  drawFooters(doc, "Relatório Gerencial", generatedAtLabel);
  doc.save("relatorio-gerencial-frota.pdf");
}

export function exportAnalyticalReportPdf(
  equipments: Equipment[],
  summary: FleetSummary,
  filters: AnalyticalReportFilters = {},
) {
  const generatedAtLabel = formatBrazilDateTime(new Date());
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  }) as JsPdfWithAutoTable;

  const margin = 12;
  const filterParts = [
    `Fabricante: ${filters.manufacturer || "Todos"}`,
    `Modelo: ${filters.model || "Todos"}`,
    `Status: ${filters.status || "Todos"}`,
    `Disponibilidade: ${filters.availability || "Todas"}`,
  ];

  const headerDrawnPages = new Set<number>([1]);
  const ensureContinuationHeader = (pageNumber: number) => {
    if (headerDrawnPages.has(pageNumber)) return;
    headerDrawnPages.add(pageNumber);
    drawHeader(
      doc,
      "Relatório Analítico Operacional (continuação)",
      `Filtros aplicados — ${filterParts.join(" · ")}`,
      generatedAtLabel,
    );
  };

  drawHeader(
    doc,
    "Relatório Analítico Operacional",
    `Filtros aplicados — ${filterParts.join(" · ")}`,
    generatedAtLabel,
  );

  drawKpiRow(doc, summary, 33);

  const unavailableTotal = summary.unavailableCount;

  // Tabela 1: Concentração de indisponibilidade por modelo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text("1. Disponibilidade e concentração de indisponibilidade por modelo", margin, 62);

  autoTable(doc, {
    startY: 64.5,
    margin: { top: 32, left: margin, right: margin, bottom: 16 },
    head: [
      [
        "Modelo",
        "Total",
        "Disponíveis",
        "Indisponíveis",
        "Sem status",
        "% Disponibilidade",
        "% da indisponibilidade",
      ],
    ],
    body: summary.byModel.map((item) => [
      item.model,
      String(item.total),
      String(item.available),
      String(item.unavailable),
      String(item.noStatus),
      `${item.availabilityRate.toFixed(1)}%`,
      unavailableTotal > 0
        ? `${((item.unavailable / unavailableTotal) * 100).toFixed(1)}%`
        : "0.0%",
    ]),
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: COLOR_BORDER,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: COLOR_GRAPHITE,
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    showHead: "everyPage",
    didDrawPage: (data) => {
      ensureContinuationHeader(data.pageNumber);
    },
  });

  // Tabela 2: Comparativo por fabricante
  let cursorY = (doc.lastAutoTable?.finalY ?? 75) + 8;
  if (cursorY > 170) {
    doc.addPage();
    ensureContinuationHeader(doc.getNumberOfPages());
    cursorY = 33;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text("2. Comparativo por fabricante", margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 2.5,
    margin: { top: 32, left: margin, right: margin, bottom: 16 },
    head: [
      [
        "Fabricante",
        "Total",
        "Disponíveis",
        "Indisponíveis",
        "Sem status",
        "% Disponibilidade",
      ],
    ],
    body: summary.byManufacturer.map((item) => [
      item.manufacturer,
      String(item.total),
      String(item.available),
      String(item.unavailable),
      String(item.noStatus),
      `${item.availabilityRate.toFixed(1)}%`,
    ]),
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: COLOR_BORDER,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: COLOR_GRAPHITE,
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    showHead: "everyPage",
    didDrawPage: (data) => {
      ensureContinuationHeader(data.pageNumber);
    },
  });

  // Tabela 3: Distribuição por status
  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 20) + 8;
  if (cursorY > 170) {
    doc.addPage();
    ensureContinuationHeader(doc.getNumberOfPages());
    cursorY = 33;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text("3. Distribuição por status operacional", margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 2.5,
    margin: { top: 32, left: margin, right: margin, bottom: 16 },
    head: [["Status", "Classificação", "Quantidade", "% do recorte"]],
    body: summary.statusDistribution.map((item) => [
      item.status,
      item.availability,
      String(item.count),
      `${item.percentage.toFixed(1)}%`,
    ]),
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: COLOR_BORDER,
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: COLOR_GRAPHITE,
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    showHead: "everyPage",
    didDrawPage: (data) => {
      ensureContinuationHeader(data.pageNumber);
    },
  });

  // Tabela 4: Detalhamento dos equipamentos indisponíveis no recorte
  const unavailableList = [...equipments]
    .filter((eq) => eq.availability === "Indisponível")
    .sort((a, b) => a.id.localeCompare(b.id, "pt-BR"));

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 20) + 8;
  if (cursorY > 170) {
    doc.addPage();
    ensureContinuationHeader(doc.getNumberOfPages());
    cursorY = 33;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_GRAPHITE);
  doc.text(
    `4. Equipamentos indisponíveis no recorte (${unavailableList.length})`,
    margin,
    cursorY,
  );

  if (unavailableList.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      "Nenhum equipamento indisponível para os filtros aplicados.",
      margin,
      cursorY + 6,
    );
  } else {
    autoTable(doc, {
      startY: cursorY + 2.5,
      margin: { top: 32, left: margin, right: margin, bottom: 16 },
      head: [
        [
          "Código",
          "Fabricante",
          "Modelo",
          "Status",
          "OS",
          "Previsão",
          "Observações",
        ],
      ],
      body: unavailableList.map((eq) => [
        eq.id,
        eq.manufacturer || "Não informado",
        eq.model || "Não informado",
        eq.operationalStatus,
        eq.workOrder || "—",
        eq.expectedRelease || "—",
        eq.observations || "—",
      ]),
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        overflow: "linebreak",
        lineColor: COLOR_BORDER,
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: COLOR_ORANGE,
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      showHead: "everyPage",
      rowPageBreak: "avoid",
      didDrawPage: (data) => {
        ensureContinuationHeader(data.pageNumber);
      },
    });
  }

  drawFooters(doc, "Relatório Analítico", generatedAtLabel);
  doc.save("relatorio-analitico-frota.pdf");
}
