import { useMemo, useState } from "react";
import { ManufacturerAvailabilityCard } from "../components/dashboard/ManufacturerAvailabilityCard";
import { ModelAvailabilityCard } from "../components/dashboard/ModelAvailabilityCard";
import { StatusDistributionCard } from "../components/dashboard/StatusDistributionCard";
import { AvailabilityGaugeCard } from "../components/indicators/AvailabilityGaugeCard";
import { KpiStrip } from "../components/indicators/KpiStrip";
import {
  DownloadIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FilterIcon,
} from "../components/ui/Icons";
import { buildFleetSummary } from "../services/analytics/fleetAnalytics";
import {
  exportAnalyticalReportPdf,
  exportFleetSnapshotExcel,
  exportManagementReportPdf,
} from "../services/reports/fleetReportExportService";
import type { CustomField } from "../services/supabase/fleetService";
import type {
  AvailabilityStatus,
  Equipment,
  OperationalStatusCatalogItem,
} from "../types/fleet";

interface AnalyticsPageProps {
  equipments: Equipment[];
  statusCatalog: OperationalStatusCatalogItem[];
  customFields: CustomField[];
  loading: boolean;
}

const AVAILABILITY_OPTIONS: AvailabilityStatus[] = [
  "Disponível",
  "Indisponível",
  "Sem status",
];

export function AnalyticsPage({
  equipments,
  statusCatalog,
  customFields,
  loading,
}: AnalyticsPageProps) {
  const [manufacturerFilter, setManufacturerFilter] = useState("");
  const [modelFilter, setModelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);

  const manufacturerOptions = useMemo(() => {
    const set = new Set(
      equipments.map((eq) => eq.manufacturer?.trim() || "Não informado"),
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [equipments]);

  const modelOptions = useMemo(() => {
    const set = new Set(
      equipments.map((eq) => eq.model?.trim() || "Não informado"),
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [equipments]);

  const statusOptions = useMemo(() => {
    const set = new Set<string>();
    statusCatalog
      .filter((item) => item.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .forEach((item) => set.add(item.name));
    equipments.forEach((eq) => set.add(eq.operationalStatus));
    return Array.from(set);
  }, [statusCatalog, equipments]);

  const fullSummary = useMemo(
    () => buildFleetSummary(equipments, statusCatalog),
    [equipments, statusCatalog],
  );

  const filteredEquipments = useMemo(
    () =>
      equipments.filter((eq) => {
        const manufacturer = eq.manufacturer?.trim() || "Não informado";
        const model = eq.model?.trim() || "Não informado";
        if (manufacturerFilter && manufacturer !== manufacturerFilter) {
          return false;
        }
        if (modelFilter && model !== modelFilter) return false;
        if (statusFilter && eq.operationalStatus !== statusFilter) return false;
        if (availabilityFilter && eq.availability !== availabilityFilter) {
          return false;
        }
        return true;
      }),
    [
      equipments,
      manufacturerFilter,
      modelFilter,
      statusFilter,
      availabilityFilter,
    ],
  );

  const filteredSummary = useMemo(
    () => buildFleetSummary(filteredEquipments, statusCatalog),
    [filteredEquipments, statusCatalog],
  );

  const hasFilters = Boolean(
    manufacturerFilter || modelFilter || statusFilter || availabilityFilter,
  );

  const clearFilters = () => {
    setManufacturerFilter("");
    setModelFilter("");
    setStatusFilter("");
    setAvailabilityFilter("");
  };

  const runExport = (action: () => void, fallbackMessage: string) => {
    setExportError(null);
    try {
      action();
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : fallbackMessage);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold">
              Análises e relatórios gerenciais
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Indicadores em tempo real sobre a frota ativa e exportações em PDF
              com a identidade oficial Talentos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || equipments.length === 0}
              onClick={() =>
                runExport(
                  () => exportManagementReportPdf(equipments, fullSummary),
                  "Não foi possível gerar o relatório gerencial em PDF.",
                )
              }
              className="fi-btn-primary"
              title="Sempre inclui o dashboard e a relação completa da frota ativa"
            >
              <FileTextIcon className="w-3.5 h-3.5" />
              Relatório gerencial (PDF)
            </button>
            <button
              type="button"
              disabled={loading || filteredEquipments.length === 0}
              onClick={() =>
                runExport(
                  () =>
                    exportAnalyticalReportPdf(
                      filteredEquipments,
                      filteredSummary,
                      {
                        manufacturer: manufacturerFilter || undefined,
                        model: modelFilter || undefined,
                        status: statusFilter || undefined,
                        availability: availabilityFilter || undefined,
                      },
                    ),
                  "Não foi possível gerar o relatório analítico em PDF.",
                )
              }
              className="fi-btn-secondary"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              Relatório analítico (PDF)
            </button>
            <button
              type="button"
              disabled={loading || filteredEquipments.length === 0}
              onClick={() =>
                runExport(
                  () =>
                    exportFleetSnapshotExcel(filteredEquipments, customFields),
                  "Não foi possível exportar a frota atual.",
                )
              }
              className="fi-btn-secondary"
            >
              <FileSpreadsheetIcon className="w-3.5 h-3.5" />
              Exportar frota (Excel)
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <FilterIcon className="w-3.5 h-3.5" />
              Filtros do recorte
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#D92735] hover:underline underline-offset-2"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="fi-label">Fabricante</span>
              <select
                value={manufacturerFilter}
                onChange={(event) => setManufacturerFilter(event.target.value)}
                className="fi-input bg-[var(--surface-card)] w-full"
              >
                <option value="">Todos</option>
                {manufacturerOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="fi-label">Modelo</span>
              <select
                value={modelFilter}
                onChange={(event) => setModelFilter(event.target.value)}
                className="fi-input bg-[var(--surface-card)] w-full"
              >
                <option value="">Todos</option>
                {modelOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="fi-label">Status operacional</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="fi-input bg-[var(--surface-card)] w-full"
              >
                <option value="">Todos</option>
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="fi-label">Disponibilidade</span>
              <select
                value={availabilityFilter}
                onChange={(event) => setAvailabilityFilter(event.target.value)}
                className="fi-input bg-[var(--surface-card)] w-full"
              >
                <option value="">Todas</option>
                {AVAILABILITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {hasFilters && (
          <p className="text-xs text-[var(--text-muted)]">
            Os indicadores, o relatório analítico e a exportação Excel refletem
            o recorte filtrado ({filteredEquipments.length} de{" "}
            {equipments.length} equipamentos ativos). O relatório gerencial
            (PDF) inclui sempre a frota ativa completa.
          </p>
        )}

        {exportError && (
          <p
            role="alert"
            className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3.5 py-2.5"
          >
            {exportError}
          </p>
        )}
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Carregando indicadores gerenciais...
        </div>
      ) : equipments.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-sm text-[var(--text-muted)]">
          Nenhum equipamento ativo encontrado no Supabase para gerar análises.
        </div>
      ) : (
        <>
          <KpiStrip summary={filteredSummary} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5">
              <AvailabilityGaugeCard
                summary={filteredSummary}
                title="Proporção no recorte"
                subtitle={`${filteredSummary.totalFleet} equipamento(s) ativo(s) analisado(s)`}
              />
            </div>
            <div className="lg:col-span-7">
              <StatusDistributionCard
                items={filteredSummary.statusDistribution}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ModelAvailabilityCard
              items={filteredSummary.byModel}
              totalUnavailable={filteredSummary.unavailableCount}
            />
            <ManufacturerAvailabilityCard
              items={filteredSummary.byManufacturer}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default AnalyticsPage;
