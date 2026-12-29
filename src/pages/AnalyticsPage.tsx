import { ManufacturerAvailabilityCard } from "../components/dashboard/ManufacturerAvailabilityCard";
import { StatusDistributionCard } from "../components/dashboard/StatusDistributionCard";
import type { FleetSummary } from "../types/fleet";

interface AnalyticsPageProps {
  summary: FleetSummary;
}

export function AnalyticsPage({ summary }: AnalyticsPageProps) {
  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5">
        <h3 className="text-base font-bold">Análises operacionais (fundação)</h3>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Séries históricas, Pareto de falhas e tendências serão adicionados nas próximas etapas.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StatusDistributionCard items={summary.statusDistribution} />
        <ManufacturerAvailabilityCard items={summary.byManufacturer} />
      </div>
    </div>
  );
}
