import type { OperationalAlert } from "../../types/fleet";
import { AlertTriangleIcon, InfoIcon, ShieldAlertIcon } from "../ui/Icons";

interface OperationalAlertsCardProps {
  alerts: OperationalAlert[];
}

export function OperationalAlertsCard({ alerts }: OperationalAlertsCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 space-y-3">
      <h3 className="text-base font-bold">Alertas operacionais</h3>
      {alerts.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">Nenhum alerta crítico no momento.</p>
      ) : (
        <div className="space-y-2.5">
          {alerts.map((alert) => {
            const Icon =
              alert.severity === "critical"
                ? ShieldAlertIcon
                : alert.severity === "warning"
                  ? AlertTriangleIcon
                  : InfoIcon;
            const tone =
              alert.severity === "critical"
                ? "border-[#D92735]/35 bg-[#D92735]/10 text-[#B51D2A] dark:text-[#F26B76]"
                : alert.severity === "warning"
                  ? "border-[#F07824]/35 bg-[#F07824]/10 text-[#C85A10] dark:text-[#F59A58]"
                  : "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";

            return (
              <div key={alert.id} className={`rounded-xl border p-3 ${tone}`}>
                <div className="flex items-start gap-2.5">
                  <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold">{alert.title}</p>
                    <p className="text-[11px] opacity-85 mt-0.5">{alert.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
