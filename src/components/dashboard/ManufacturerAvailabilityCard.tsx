import type { ManufacturerAvailabilityItem } from "../../types/fleet";

interface ManufacturerAvailabilityCardProps {
  items: ManufacturerAvailabilityItem[];
}

export function ManufacturerAvailabilityCard({ items }: ManufacturerAvailabilityCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4">
      <div>
        <h3 className="text-base font-bold">Disponibilidade por fabricante</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Critério: liberadas ÷ total do fabricante
        </p>
      </div>

      <div className="space-y-3.5">
        {items.map((item) => (
          <div key={item.manufacturer} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold">{item.manufacturer}</span>
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {item.available}/{item.total} ({item.availabilityRate.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, item.availabilityRate)}%` }}
              />
            </div>
            <div className="flex gap-3 text-[11px] text-[var(--text-muted)]">
              <span>Indisponíveis: {item.unavailable}</span>
              <span>Sem status: {item.noStatus}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
