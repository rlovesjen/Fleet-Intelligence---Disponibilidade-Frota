import { useEffect, useState, type FormEvent } from "react";
import { useSchedule } from "../hooks/useSchedule";
import { fleetService } from "../services/supabase/fleetService";

interface SchedulePageProps {
  isAdmin: boolean;
}

export function SchedulePage({ isAdmin }: SchedulePageProps) {
  const { configuration, formattedSlots, loading, error, reload } =
    useSchedule();
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [intervalMinutes, setIntervalMinutes] = useState(10);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!configuration) return;
    setStartTime(configuration.dayStartTime.slice(0, 5));
    setEndTime(configuration.dayEndTime.slice(0, 5));
    setIntervalMinutes(configuration.intervalMinutes);
  }, [configuration]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await fleetService.upsertScheduleVersion({
        intervalMinutes,
        dayStartTime: startTime,
        dayEndTime: endTime,
        timezone: "America/Sao_Paulo",
        effectiveFrom: new Date().toISOString(),
      });
      await reload();
    } catch (cause) {
      setSaveError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível salvar o cronograma.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold">Cronograma geral de avaliações</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Configure o período e o intervalo das avaliações.
          </p>
        </div>

        {isAdmin ? (
          <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-sm">
              Horário inicial
              <input
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
              />
            </label>
            <label className="text-sm">
              Horário final
              <input
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
              />
            </label>
            <label className="text-sm">
              Intervalo (minutos)
              <input
                type="number"
                min={1}
                value={intervalMinutes}
                onChange={(event) => setIntervalMinutes(Number(event.target.value))}
                required
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
              />
            </label>
            {saveError && (
              <p role="alert" className="sm:col-span-3 text-sm text-[#D92735]">
                {saveError}
              </p>
            )}
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#D92735] text-white text-sm font-semibold disabled:opacity-40"
              >
                {saving ? "Salvando..." : "Salvar cronograma"}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Consulte a programação configurada abaixo.
          </p>
        )}
      </section>

      <section className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="text-base font-bold">Horários calculados</h3>
        {loading ? (
          <p className="text-sm text-[var(--text-muted)]">Carregando...</p>
        ) : error ? (
          <p role="alert" className="text-sm text-[#D92735]">{error}</p>
        ) : formattedSlots.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nenhum horário calculado.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {formattedSlots.map((slot) => (
              <span
                key={slot}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm font-semibold"
              >
                {slot}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
