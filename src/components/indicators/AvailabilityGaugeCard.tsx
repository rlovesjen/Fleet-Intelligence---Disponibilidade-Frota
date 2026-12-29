import type { FleetSummary } from "../../types/fleet";

interface AvailabilityGaugeCardProps {
  summary: FleetSummary;
  title?: string;
  subtitle?: string;
}

const TOTAL_SEGMENTS = 18;

export function AvailabilityGaugeCard({
  summary,
  title = "Disponibilidade geral",
  subtitle = "Taxa operacional da frota ativa",
}: AvailabilityGaugeCardProps) {
  const { totalFleet, availableCount, unavailableCount, noStatusCount, availabilityRate } =
    summary;

  const availableSegments =
    totalFleet > 0 ? Math.round((availableCount / totalFleet) * TOTAL_SEGMENTS) : 0;
  const unavailableSegments =
    totalFleet > 0
      ? Math.round((unavailableCount / totalFleet) * TOTAL_SEGMENTS)
      : 0;
  const clampedUnavailable = Math.min(
    unavailableSegments,
    TOTAL_SEGMENTS - availableSegments,
  );

  const cx = 110;
  const cy = 104;
  const outerR = 86;
  const innerR = 64;
  const gapDeg = 2.6;
  const totalDeg = 180;
  const segDeg = (totalDeg - gapDeg * (TOTAL_SEGMENTS - 1)) / TOTAL_SEGMENTS;

  const polar = (radius: number, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy - radius * Math.sin(rad),
    };
  };

  const describeSegment = (startDeg: number, endDeg: number) => {
    const p1 = polar(outerR, startDeg);
    const p2 = polar(outerR, endDeg);
    const p3 = polar(innerR, endDeg);
    const p4 = polar(innerR, startDeg);
    return [
      `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  };

  const availablePct = totalFleet > 0 ? (availableCount / totalFleet) * 100 : 0;
  const unavailablePct = totalFleet > 0 ? (unavailableCount / totalFleet) * 100 : 0;
  const noStatusPct = totalFleet > 0 ? (noStatusCount / totalFleet) * 100 : 0;

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 h-full">
      <div>
        <h3 className="text-base font-bold">{title}</h3>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
      </div>

      <div className="flex flex-col items-center">
        <svg
          viewBox="0 0 220 116"
          className="w-full max-w-[260px]"
          role="img"
          aria-label={`Disponibilidade atual de ${availabilityRate.toFixed(1)}%`}
        >
          {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => {
            const start = 180 - index * (segDeg + gapDeg);
            const end = start - segDeg;
            let fill = "rgba(119, 119, 127, 0.22)";
            if (totalFleet > 0) {
              if (index < availableSegments) {
                fill = "#16A34A";
              } else if (index < availableSegments + clampedUnavailable) {
                fill = "#F07824";
              } else {
                fill = "#8E8E96";
              }
            }

            return (
              <path
                key={index}
                d={describeSegment(start, end)}
                fill={fill}
                className="transition-colors duration-300"
              />
            );
          })}

          <text
            x={cx}
            y={82}
            textAnchor="middle"
            className="fill-[var(--text-primary)] font-extrabold"
            style={{ fontSize: "28px", fontVariantNumeric: "tabular-nums" }}
          >
            {availabilityRate.toFixed(1)}%
          </text>
          <text
            x={cx}
            y={100}
            textAnchor="middle"
            className="fill-[var(--text-muted)] font-medium"
            style={{ fontSize: "10.5px" }}
          >
            {availableCount} de {totalFleet} liberadas
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)] text-center">
        <div className="rounded-xl bg-emerald-500/8 px-2 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            Disponíveis
          </p>
          <p className="text-sm font-extrabold tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-300">
            {availableCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {availablePct.toFixed(0)}%
          </p>
        </div>
        <div className="rounded-xl bg-[#F07824]/10 px-2 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#C85A10] dark:text-[#F59A58]">
            Indisponíveis
          </p>
          <p className="text-sm font-extrabold tabular-nums mt-0.5 text-[#C85A10] dark:text-[#F59A58]">
            {unavailableCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {unavailablePct.toFixed(0)}%
          </p>
        </div>
        <div className="rounded-xl bg-[#77777F]/12 px-2 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Sem status
          </p>
          <p className="text-sm font-extrabold tabular-nums mt-0.5 text-[var(--text-primary)]">
            {noStatusCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
            {noStatusPct.toFixed(0)}%
          </p>
        </div>
      </div>
    </div>
  );
}

export default AvailabilityGaugeCard;
