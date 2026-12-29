import type { FleetSummary } from "../../types/fleet";

interface KpiStripProps {
  summary: FleetSummary;
}

export function KpiStrip({ summary }: KpiStripProps) {
  const cards = [
    {
      label: "Frota total",
      value: String(summary.totalFleet),
      sub: "Equipamentos cadastrados",
      accentClass: "border-t-[#252329] dark:border-t-zinc-300",
      valueClass: "text-[var(--text-primary)]",
    },
    {
      label: "Disponíveis",
      value: String(summary.availableCount),
      sub: "Status Liberado",
      accentClass: "border-t-emerald-600",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Indisponíveis",
      value: String(summary.unavailableCount),
      sub: "Preventiva, corretiva, lavador ou peça",
      accentClass: "border-t-[#F07824]",
      valueClass: "text-[#F07824]",
    },
    {
      label: "Disponibilidade",
      value: `${summary.availabilityRate.toFixed(1)}%`,
      sub: `Sem status: ${summary.noStatusCount}`,
      accentClass: "border-t-[#D92735]",
      valueClass: "text-[#D92735]",
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`glass-panel rounded-2xl p-5 border-t-4 ${card.accentClass} transition hover:-translate-y-0.5`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold text-[var(--text-muted)]">
            {card.label}
          </p>
          <p className={`mt-2 text-3xl font-extrabold tabular-nums ${card.valueClass}`}>
            {card.value}
          </p>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">{card.sub}</p>
        </div>
      ))}
    </section>
  );
}
