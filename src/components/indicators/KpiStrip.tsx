import type { FleetSummary } from "../../types/fleet";
import {
  CheckCircleIcon,
  GaugeIcon,
  TruckIcon,
  WrenchIcon,
} from "../ui/Icons";

interface KpiStripProps {
  summary: FleetSummary;
}

export function KpiStrip({ summary }: KpiStripProps) {
  const cards = [
    {
      label: "Frota total",
      value: String(summary.totalFleet),
      sub: "Equipamentos ativos",
      badge: `${summary.noStatusCount} sem status`,
      badgeClass:
        "bg-[#77777F]/12 text-[var(--text-muted)] border-[#77777F]/20",
      iconWrapClass:
        "bg-[#252329]/8 text-[#252329] dark:bg-white/10 dark:text-zinc-200",
      valueClass: "text-[var(--text-primary)]",
      Icon: TruckIcon,
    },
    {
      label: "Disponíveis",
      value: String(summary.availableCount),
      sub: "Aptos para operação",
      badge:
        summary.totalFleet > 0
          ? `${((summary.availableCount / summary.totalFleet) * 100).toFixed(1)}% da frota`
          : "0.0% da frota",
      badgeClass:
        "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
      iconWrapClass:
        "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
      valueClass: "text-emerald-600 dark:text-emerald-400",
      Icon: CheckCircleIcon,
    },
    {
      label: "Indisponíveis",
      value: String(summary.unavailableCount),
      sub: "Em manutenção ou lavador",
      badge:
        summary.totalFleet > 0
          ? `${((summary.unavailableCount / summary.totalFleet) * 100).toFixed(1)}% da frota`
          : "0.0% da frota",
      badgeClass:
        "bg-[#F07824]/12 text-[#C85A10] dark:text-[#F59A58] border-[#F07824]/25",
      iconWrapClass: "bg-[#F07824]/12 text-[#F07824]",
      valueClass: "text-[#C85A10] dark:text-[#F59A58]",
      Icon: WrenchIcon,
    },
    {
      label: "Disponibilidade",
      value: `${summary.availabilityRate.toFixed(1)}%`,
      sub: "Disponíveis ÷ frota ativa",
      badge: `${summary.availableCount}/${summary.totalFleet}`,
      badgeClass:
        "bg-[#D92735]/10 text-[#B51D2A] dark:text-[#F26B76] border-[#D92735]/20",
      iconWrapClass: "bg-[#D92735]/10 text-[#D92735]",
      valueClass: "text-[#D92735]",
      Icon: GaugeIcon,
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <div
            key={card.label}
            className="glass-panel fi-card-interactive rounded-2xl p-5 flex items-start justify-between gap-3"
          >
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                {card.label}
              </p>
              <p
                className={`text-3xl font-extrabold tabular-nums leading-none ${card.valueClass}`}
              >
                {card.value}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border tabular-nums ${card.badgeClass}`}
                >
                  {card.badge}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] truncate">
                  {card.sub}
                </span>
              </div>
            </div>
            <div
              className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${card.iconWrapClass}`}
            >
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default KpiStrip;
