import type { ManufacturerAvailabilityItem } from "../../types/fleet";

interface ManufacturerAvailabilityCardProps {
  items: ManufacturerAvailabilityItem[];
}

export function ManufacturerAvailabilityCard({
  items,
}: ManufacturerAvailabilityCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Disponibilidade por fabricante</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Critério: liberadas ÷ total do fabricante
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] tabular-nums">
          {items.length} fabricante(s)
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)] py-4">
          Nenhum fabricante encontrado para o recorte atual.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const dispPct =
              item.total > 0 ? (item.available / item.total) * 100 : 0;
            const indispPct =
              item.total > 0 ? (item.unavailable / item.total) * 100 : 0;
            const semPct =
              item.total > 0 ? (item.noStatus / item.total) * 100 : 0;

            return (
              <div
                key={item.manufacturer}
                className="rounded-xl bg-[var(--surface-muted)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-bold truncate">{item.manufacturer}</span>
                  <span className="tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {item.availabilityRate.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden flex">
                  {dispPct > 0 && (
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${dispPct}%` }}
                    />
                  )}
                  {indispPct > 0 && (
                    <div
                      className="h-full bg-[#F07824] transition-all duration-300"
                      style={{ width: `${indispPct}%` }}
                    />
                  )}
                  {semPct > 0 && (
                    <div
                      className="h-full bg-[#77777F] transition-all duration-300"
                      style={{ width: `${semPct}%` }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>
                    Disp.: <strong className="text-[var(--text-primary)]">{item.available}</strong> ·
                    Indisp.: <strong className="text-[var(--text-primary)]">{item.unavailable}</strong> ·
                    Sem status: <strong className="text-[var(--text-primary)]">{item.noStatus}</strong>
                  </span>
                  <span>Total: {item.total}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ManufacturerAvailabilityCard;
