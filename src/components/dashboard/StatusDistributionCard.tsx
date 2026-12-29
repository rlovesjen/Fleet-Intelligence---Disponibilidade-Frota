import { getStatusVisualConfig } from "../../config/theme";
import type { StatusDistributionItem } from "../../types/fleet";

interface StatusDistributionCardProps {
  items: StatusDistributionItem[];
}

export function StatusDistributionCard({ items }: StatusDistributionCardProps) {
  const maxCount = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Distribuição por status</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Contagem e percentual sobre a frota ativa
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] tabular-nums">
          {items.length} status
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)] py-4">
          Nenhum status encontrado para o recorte atual.
        </p>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const cfg = getStatusVisualConfig(item.status, item.availability);
            const widthPercent = (item.count / maxCount) * 100;

            return (
              <div key={item.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="inline-flex items-center gap-2 font-semibold min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg.dotClass}`}
                    />
                    <span className="truncate">{item.status}</span>
                  </span>
                  <span className="tabular-nums font-bold shrink-0">
                    {item.count}{" "}
                    <span className="font-medium text-[var(--text-muted)]">
                      ({item.percentage.toFixed(1)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${widthPercent}%`,
                      backgroundColor: cfg.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default StatusDistributionCard;
