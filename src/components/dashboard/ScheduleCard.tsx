interface ScheduleCardProps {
  slots: string[];
  loading: boolean;
  error: string | null;
}

export function ScheduleCard({
  slots,
  loading,
  error,
}: ScheduleCardProps) {
  return (
    <section className="glass-panel rounded-2xl p-5 space-y-3">
      <div>
        <h3 className="text-base font-bold">Horários de avaliações</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Programação geral da operação
        </p>
      </div>
      {loading ? (
        <p className="text-sm text-[var(--text-muted)]">Carregando horários...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-[#D92735]">{error}</p>
      ) : slots.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nenhum horário configurado.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {slots.map((slot) => (
            <span
              key={slot}
              className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs font-semibold"
            >
              {slot}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
