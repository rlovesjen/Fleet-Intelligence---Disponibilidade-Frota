import { getStatusVisualConfig } from "../../config/theme";
import type { Equipment } from "../../types/fleet";
import { ArrowRightIcon } from "../ui/Icons";

interface UnavailableListCardProps {
  equipments: Equipment[];
  onSelectEquipment: (id: string) => void;
}

export function UnavailableListCard({
  equipments,
  onSelectEquipment,
}: UnavailableListCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Equipamentos indisponíveis</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Clique para inspecionar no Fleet Map
          </p>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F07824]/15 text-[#C85A10] dark:text-[#F59A58] tabular-nums">
          {equipments.length}
        </span>
      </div>

      {equipments.length === 0 ? (
        <div className="rounded-xl bg-[var(--surface-muted)] p-5 text-center text-sm text-[var(--text-muted)]">
          Nenhum equipamento indisponível no momento.
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
          {equipments.map((eq) => {
            const cfg = getStatusVisualConfig(
              eq.operationalStatus,
              eq.availability,
            );
            return (
              <button
                key={eq.id}
                type="button"
                onClick={() => onSelectEquipment(eq.id)}
                className="group w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/65 hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] p-3 text-left transition flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {eq.id}
                    </p>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      · {eq.manufacturer}
                    </span>
                    {eq.workOrder && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                        OS {eq.workOrder}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {eq.expectedRelease || "Sem previsão"}
                    {eq.observations ? ` — ${eq.observations}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cfg.bgClass} ${cfg.textClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
                    {eq.operationalStatus}
                  </span>
                  <ArrowRightIcon className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default UnavailableListCard;
