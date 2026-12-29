import { STATUS_VISUAL_CONFIG } from "../../config/theme";
import type { StatusDistributionItem } from "../../types/fleet";

interface StatusDistributionCardProps {
  items: StatusDistributionItem[];
}

export function StatusDistributionCard({ items }: StatusDistributionCardProps) {
  const maxCount = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4">
      <div>
        <h3 className="text-base font-bold">Distribuição por status</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Contagem e percentual sobre a frota total
        </p>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const cfg = STATUS_VISUAL_CONFIG[item.status];
          const widthPercent = (item.count / maxCount) * 100;

          return (
            <div key={item.status} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium">
                  <span className={`w-2.5 h-2.5 rounded-full ${cfg.dotClass}`} />
                  <span>{item.status}</span>
                </span>
                <span className="tabular-nums font-semibold">
                  {item.count}{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    ({item.percentage.toFixed(1)}%)
                  </span>
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${widthPercent}%`, backgroundColor: cfg.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
