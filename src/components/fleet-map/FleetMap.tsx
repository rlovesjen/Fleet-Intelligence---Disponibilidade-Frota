import { useEffect, useMemo, useState } from "react";
import { OPERATIONAL_STATUS_ORDER } from "../../config/excelMapping";
import { STATUS_VISUAL_CONFIG } from "../../config/theme";
import type { Equipment, OperationalStatus } from "../../types/fleet";
import { TruckIcon, XIcon } from "../ui/Icons";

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
  onChangeStatus,
  isAdmin = false,
  onSaveOperationalDetails,
}: FleetMapProps) {
  const [statusFilter, setStatusFilter] = useState<OperationalStatus | "Todos">("Todos");
  const [draftStatus, setDraftStatus] = useState<OperationalStatus | null>(null);
  const [workOrderDraft, setWorkOrderDraft] = useState("");
  const [expectedReleaseDraft, setExpectedReleaseDraft] = useState("");
  const [observationsDraft, setObservationsDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const filteredEquipments = useMemo(() => {
    if (statusFilter === "Todos") return equipments;
    return equipments.filter((e) => e.operationalStatus === statusFilter);
  }, [equipments, statusFilter]);

  const selected = useMemo(
    () => equipments.find((e) => e.id === selectedEquipmentId) ?? null,
    [equipments, selectedEquipmentId]
  );

  useEffect(() => {
    if (!selected) return;
    setDraftStatus(selected.operationalStatus);
    setWorkOrderDraft(selected.workOrder ?? "");
    setExpectedReleaseDraft(selected.expectedRelease ?? "");
    setObservationsDraft(selected.observations ?? "");
    setSaveError(null);
  }, [selected]);

  const saveOperationalDetails = async () => {
    if (!selected || !draftStatus || !onSaveOperationalDetails) return;
    setSaving(true);
    setSaveError(null);
    try {
      await onSaveOperationalDetails(
        selected.id,
        draftStatus,
        workOrderDraft,
        expectedReleaseDraft,
        observationsDraft,
      );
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Fleet Map — Representação Visual da Frota</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Clique em um equipamento para inspecionar status, OS e previsão de liberação.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("Todos")}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
              statusFilter === "Todos"
                ? "bg-[#252329] text-white border-[#252329]"
                : "border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            Todos ({equipments.length})
          </button>
          {OPERATIONAL_STATUS_ORDER.map((status) => {
            const cfg = STATUS_VISUAL_CONFIG[status];
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                  active ? `${cfg.bgClass} ${cfg.textClass}` : "border-[var(--border-subtle)]"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                {status}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-8 gap-2.5">
          {filteredEquipments.map((eq) => {
            const cfg = STATUS_VISUAL_CONFIG[eq.operationalStatus];
            const isSelected = eq.id === selectedEquipmentId;

            return (
              <button
                key={eq.id}
                type="button"
                onClick={() => onSelectEquipment(eq.id)}
                title={`${eq.id} · ${eq.manufacturer} · ${eq.operationalStatus}`}
                className={`group rounded-xl p-2.5 border text-left transition flex flex-col gap-1.5 ${
                  cfg.bgClass
                } ${isSelected ? "ring-2 ring-[#D92735] scale-[1.02]" : "hover:scale-[1.02]"}`}
              >
                <div className="flex items-center justify-between">
                  <TruckIcon className={`w-4 h-4 ${cfg.textClass}`} />
                  <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                </div>
                <span className="text-[11px] font-bold tracking-tight truncate">{eq.id}</span>
                <span className="text-[10px] opacity-75 truncate">{eq.manufacturer}</span>
              </button>
            );
          })}
        </div>

        <aside className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] p-4 bg-black/[0.02] dark:bg-white/[0.03] flex flex-col justify-between gap-4">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase text-[var(--text-muted)] font-semibold">
                    Equipamento selecionado
                  </p>
                  <h4 className="text-lg font-extrabold">{selected.id}</h4>
                  <p className="text-xs text-[var(--text-muted)]">{selected.manufacturer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectEquipment("")}
                  aria-label="Limpar seleção"
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)]">Disponibilidade</dt>
                  <dd className="font-bold mt-0.5">{selected.availability}</dd>
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)]">Nº OS</dt>
                  <dd className="font-bold mt-0.5">{selected.workOrder || "—"}</dd>
                </div>
                <div className="col-span-2 p-2.5 rounded-lg border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)]">Previsão de liberação</dt>
                  <dd className="font-semibold mt-0.5">{selected.expectedRelease || "—"}</dd>
                </div>
                <div className="col-span-2 p-2.5 rounded-lg border border-[var(--border-subtle)]">
                  <dt className="text-[var(--text-muted)]">Observações</dt>
                  <dd className="mt-0.5">{selected.observations || "Sem observações."}</dd>
                </div>
              </dl>

              {isAdmin && onSaveOperationalDetails && selected && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">Status operacional</label>
                  <select
                    value={draftStatus ?? selected.operationalStatus}
                    onChange={(event) => setDraftStatus(event.target.value as OperationalStatus)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                  >
                    {OPERATIONAL_STATUS_ORDER.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <div className="mt-3 space-y-2">
                    <input
                      value={workOrderDraft}
                      onChange={(event) => setWorkOrderDraft(event.target.value)}
                      placeholder="Número da OS"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                    />
                    <input
                      value={expectedReleaseDraft}
                      onChange={(event) => setExpectedReleaseDraft(event.target.value)}
                      placeholder="Previsão de liberação"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                    />
                    <textarea
                      value={observationsDraft}
                      onChange={(event) => setObservationsDraft(event.target.value)}
                      placeholder="Observações"
                      rows={3}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
                    />
                  </div>
                  {saveError && <p className="mt-2 text-xs text-[#D92735]">{saveError}</p>}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveOperationalDetails()}
                    className="mt-3 w-full px-3 py-2 rounded-xl bg-[#D92735] text-white text-sm font-semibold disabled:opacity-40"
                  >
                    {saving ? "Salvando..." : "Salvar alterações"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Selecione um ícone no Fleet Map para ver detalhes.
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
