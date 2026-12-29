import { useEffect, useMemo, useState } from "react";
import { OPERATIONAL_STATUS_ORDER } from "../../config/excelMapping";
import { getStatusVisualConfig } from "../../config/theme";
import type { Equipment, OperationalStatus } from "../../types/fleet";
import { CheckCircleIcon, TruckIcon, XIcon } from "../ui/Icons";

interface FleetMapProps {
  equipments: Equipment[];
  selectedEquipmentId: string | null;
  onSelectEquipment: (id: string) => void;
  onChangeStatus?: (
    id: string,
    status: OperationalStatus,
  ) => void | Promise<void>;
  isAdmin?: boolean;
  onSaveOperationalDetails?: (
    id: string,
    status: OperationalStatus,
    workOrder: string,
    expectedRelease: string,
    observations: string,
  ) => void | Promise<void>;
}

export function FleetMap({
  equipments,
  selectedEquipmentId,
  onSelectEquipment,
  isAdmin = false,
  onSaveOperationalDetails,
}: FleetMapProps) {
  const [statusFilter, setStatusFilter] = useState<OperationalStatus | "Todos">(
    "Todos",
  );
  const [draftStatus, setDraftStatus] = useState<OperationalStatus | null>(
    null,
  );
  const [workOrderDraft, setWorkOrderDraft] = useState("");
  const [expectedReleaseDraft, setExpectedReleaseDraft] = useState("");
  const [observationsDraft, setObservationsDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    equipments.forEach((eq) => {
      counts.set(
        eq.operationalStatus,
        (counts.get(eq.operationalStatus) ?? 0) + 1,
      );
    });
    return counts;
  }, [equipments]);

  const filteredEquipments = useMemo(() => {
    if (statusFilter === "Todos") return equipments;
    return equipments.filter((e) => e.operationalStatus === statusFilter);
  }, [equipments, statusFilter]);

  const selected = useMemo(
    () => equipments.find((e) => e.id === selectedEquipmentId) ?? null,
    [equipments, selectedEquipmentId],
  );

  useEffect(() => {
    if (!selected) return;
    setDraftStatus(selected.operationalStatus);
    setWorkOrderDraft(selected.workOrder ?? "");
    setExpectedReleaseDraft(selected.expectedRelease ?? "");
    setObservationsDraft(selected.observations ?? "");
    setSaveError(null);
    setSaveSuccess(false);
  }, [selected]);

  const saveOperationalDetails = async () => {
    if (!selected || !draftStatus || !onSaveOperationalDetails) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await onSaveOperationalDetails(
        selected.id,
        draftStatus,
        workOrderDraft,
        expectedReleaseDraft,
        observationsDraft,
      );
      setSaveSuccess(true);
    } catch (cause) {
      setSaveError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível salvar as informações operacionais.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="glass-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">
            Fleet Map — Mapa Operacional da Frota
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Selecione um equipamento para consultar status, ordem de serviço e
            previsão de liberação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("Todos")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition tabular-nums ${
              statusFilter === "Todos"
                ? "bg-[#1E1D23] text-white border-[#1E1D23] dark:bg-white dark:text-[#1E1D23] dark:border-white"
                : "border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Todos ({equipments.length})
          </button>
          {OPERATIONAL_STATUS_ORDER.map((status) => {
            const cfg = getStatusVisualConfig(status);
            const active = statusFilter === status;
            const count = statusCounts.get(status) ?? 0;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition tabular-nums ${
                  active
                    ? `${cfg.bgClass} ${cfg.textClass}`
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                {status} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          {filteredEquipments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-10 text-center text-sm text-[var(--text-muted)]">
              Nenhum equipamento encontrado para o filtro selecionado.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-8 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
              {filteredEquipments.map((eq) => {
                const cfg = getStatusVisualConfig(
                  eq.operationalStatus,
                  eq.availability,
                );
                const isSelected = eq.id === selectedEquipmentId;

                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => onSelectEquipment(eq.id)}
                    title={`${eq.id} · ${eq.manufacturer} · ${eq.operationalStatus}`}
                    className={`group rounded-xl p-2.5 border text-left transition flex flex-col gap-1.5 ${
                      cfg.bgClass
                    } ${
                      isSelected
                        ? "ring-2 ring-[#D92735] ring-offset-1 ring-offset-[var(--surface-card)] shadow-md"
                        : "hover:-translate-y-0.5 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <TruckIcon className={`w-4 h-4 shrink-0 ${cfg.textClass}`} />
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${cfg.dotClass}`}
                      />
                    </div>
                    <span className="text-[11px] font-extrabold tracking-tight truncate">
                      {eq.id}
                    </span>
                    <span className="text-[10px] opacity-75 truncate">
                      {eq.manufacturer}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 flex flex-col gap-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                    Detalhes do equipamento
                  </p>
                  <h4 className="text-xl font-extrabold mt-0.5 truncate">
                    {selected.id}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {selected.manufacturer}
                    {selected.model ? ` · ${selected.model}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectEquipment("")}
                  aria-label="Limpar seleção"
                  className="p-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:bg-black/5 dark:hover:bg-white/10 transition"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)] font-medium">
                    Disponibilidade
                  </dt>
                  <dd className="font-bold mt-1">{selected.availability}</dd>
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)] font-medium">Nº OS</dt>
                  <dd className="font-bold mt-1">
                    {selected.workOrder || "—"}
                  </dd>
                </div>
                <div className="col-span-2 p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)] font-medium">
                    Previsão de liberação
                  </dt>
                  <dd className="font-semibold mt-1">
                    {selected.expectedRelease || "—"}
                  </dd>
                </div>
                <div className="col-span-2 p-3 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)] font-medium">
                    Observações
                  </dt>
                  <dd className="mt-1 leading-relaxed">
                    {selected.observations || "Sem observações."}
                  </dd>
                </div>
              </dl>

              {isAdmin && onSaveOperationalDetails && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Atualização operacional
                  </p>
                  <label className="block">
                    <span className="fi-label mb-1">Status operacional</span>
                    <select
                      value={draftStatus ?? selected.operationalStatus}
                      onChange={(event) => {
                        setDraftStatus(event.target.value as OperationalStatus);
                        setSaveSuccess(false);
                      }}
                      className="fi-input w-full bg-[var(--surface-card)]"
                    >
                      {OPERATIONAL_STATUS_ORDER.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    value={workOrderDraft}
                    onChange={(event) => {
                      setWorkOrderDraft(event.target.value);
                      setSaveSuccess(false);
                    }}
                    placeholder="Número da OS"
                    className="fi-input w-full bg-[var(--surface-card)]"
                  />
                  <input
                    value={expectedReleaseDraft}
                    onChange={(event) => {
                      setExpectedReleaseDraft(event.target.value);
                      setSaveSuccess(false);
                    }}
                    placeholder="Previsão de liberação"
                    className="fi-input w-full bg-[var(--surface-card)]"
                  />
                  <textarea
                    value={observationsDraft}
                    onChange={(event) => {
                      setObservationsDraft(event.target.value);
                      setSaveSuccess(false);
                    }}
                    placeholder="Observações"
                    rows={2}
                    className="fi-input w-full bg-[var(--surface-card)] resize-none"
                  />

                  {saveError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#B51D2A] dark:text-[#F26B76]"
                    >
                      {saveError}
                    </p>
                  )}
                  {saveSuccess && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircleIcon className="w-3.5 h-3.5" />
                      Alterações salvas com sucesso.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveOperationalDetails()}
                    className="fi-btn-primary w-full"
                  >
                    {saving ? "Salvando..." : "Salvar alterações"}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center gap-2.5 px-4">
              <div className="h-12 w-12 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]">
                <TruckIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold">
                Nenhum equipamento selecionado
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-[220px]">
                Clique em qualquer equipamento no mapa ao lado para inspecionar
                detalhes ou atualizar o status.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

export default FleetMap;
