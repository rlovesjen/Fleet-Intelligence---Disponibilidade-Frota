import type { Equipment } from "../../types/fleet";
import { STATUS_VISUAL_CONFIG } from "../../config/theme";

interface UnavailableListCardProps {
  equipments: Equipment[];
  onSelectEquipment: (id: string) => void;
}

export function UnavailableListCard({
  equipments,
  onSelectEquipment,
}: UnavailableListCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold">Equipamentos indisponíveis</h3>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F07824]/15 text-[#C85A10] dark:text-[#F59A58]">
          {equipments.length}
        </span>
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
        {equipments.map((eq) => {
          const cfg = STATUS_VISUAL_CONFIG[eq.operationalStatus];
          return (
            <button
              key={eq.id}
              type="button"
              onClick={() => onSelectEquipment(eq.id)}
              className="w-full py-2.5 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] px-2 rounded-lg transition flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {eq.id}{" "}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    · {eq.manufacturer}
                  </span>
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {eq.expectedRelease || "Sem previsão"} {eq.observations ? `— ${eq.observations}` : ""}
                </p>
              </div>
              <span className={`text-[11px] font-semibold shrink-0 ${cfg.textClass}`}>
                {eq.operationalStatus}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
