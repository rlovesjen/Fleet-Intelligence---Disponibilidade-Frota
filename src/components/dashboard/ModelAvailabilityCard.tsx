import type { ModelAvailabilityItem } from "../../types/fleet";

interface ModelAvailabilityCardProps {
  items: ModelAvailabilityItem[];
  totalUnavailable?: number;
}

export function ModelAvailabilityCard({
  items,
  totalUnavailable,
}: ModelAvailabilityCardProps) {
  const unavailableBase =
    totalUnavailable ?? items.reduce((sum, item) => sum + item.unavailable, 0);

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Disponibilidade por modelo</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Comparação entre modelos e concentração de indisponibilidade
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] tabular-nums">
          {items.length} modelo(s)
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)] py-4">
          Nenhum equipamento encontrado para o recorte selecionado.
        </p>
      ) : (
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {items.map((item) => {
            const availablePct =
              item.total > 0 ? (item.available / item.total) * 100 : 0;
            const unavailablePct =
              item.total > 0 ? (item.unavailable / item.total) * 100 : 0;
            const noStatusPct =
              item.total > 0 ? (item.noStatus / item.total) * 100 : 0;
            const shareOfUnavailable =
              unavailableBase > 0
                ? (item.unavailable / unavailableBase) * 100
                : 0;

            return (
              <div
                key={item.model}
                className="rounded-xl bg-[var(--surface-muted)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-bold truncate">{item.model}</span>
                  <span className="tabular-nums text-xs text-[var(--text-muted)]">
                    <strong className="text-[var(--text-primary)]">
                      {item.available}/{item.total}
                    </strong>{" "}
                    ({item.availabilityRate.toFixed(1)}%)
                  </span>
                </div>
                <div
                  className="h-2.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden flex"
                  aria-label={`Disponíveis ${item.available}, indisponíveis ${item.unavailable}, sem status ${item.noStatus}`}
                >
                  {availablePct > 0 && (
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${availablePct}%` }}
                    />
                  )}
                  {unavailablePct > 0 && (
                    <div
                      className="h-full bg-[#F07824] transition-all duration-300"
                      style={{ width: `${unavailablePct}%` }}
                    />
                  )}
                  {noStatusPct > 0 && (
                    <div
                      className="h-full bg-[#77777F] transition-all duration-300"
                      style={{ width: `${noStatusPct}%` }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>
                    Disp.: {item.available} · Indisp.: {item.unavailable} · Sem
                    status: {item.noStatus}
                  </span>
                  {item.unavailable > 0 && unavailableBase > 0 && (
                    <span className="font-semibold text-[#C85A10] dark:text-[#F59A58]">
                      {shareOfUnavailable.toFixed(1)}% da indisponibilidade
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ModelAvailabilityCard;
