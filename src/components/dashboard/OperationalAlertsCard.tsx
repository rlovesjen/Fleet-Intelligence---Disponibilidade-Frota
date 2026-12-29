import type { OperationalAlert } from "../../types/fleet";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  InfoIcon,
  ShieldAlertIcon,
} from "../ui/Icons";

interface OperationalAlertsCardProps {
  alerts: OperationalAlert[];
}

export function OperationalAlertsCard({ alerts }: OperationalAlertsCardProps) {
  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Alertas operacionais</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Pontos de atenção derivados do status atual
          </p>
        </div>
        {alerts.length > 0 && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#D92735]/12 text-[#B51D2A] dark:text-[#F26B76] tabular-nums">
            {alerts.length}
          </span>
        )}
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 p-4 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
          <CheckCircleIcon className="w-4 h-4 shrink-0" />
          <p className="text-xs font-medium">
            Nenhum alerta crítico no momento.
          </p>
        </div>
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
                ? "border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76]"
                : alert.severity === "warning"
                  ? "border-[#F07824]/30 bg-[#F07824]/10 text-[#C85A10] dark:text-[#F59A58]"
                  : "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300";

            return (
              <div key={alert.id} className={`rounded-xl border p-3.5 ${tone}`}>
                <div className="flex items-start gap-2.5">
                  <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-snug">
                      {alert.title}
                    </p>
                    <p className="text-[11px] opacity-85 mt-1 leading-relaxed">
                      {alert.description}
                    </p>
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

export default OperationalAlertsCard;
