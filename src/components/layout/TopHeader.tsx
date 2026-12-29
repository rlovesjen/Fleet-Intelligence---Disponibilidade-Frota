import type { ThemeMode } from "../../types/navigation";
import { CalendarIcon, ClockIcon, MoonIcon, SunIcon } from "../ui/Icons";

interface TopHeaderProps {
  pageTitle: string;
  lastUpdatedLabel: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  sourceLabel: string;
  isAdmin: boolean;
  onRequestAdminAccess: () => void;
  onExitAdmin: () => void;
}

export function TopHeader({
  pageTitle,
  lastUpdatedLabel,
  theme,
  onToggleTheme,
  sourceLabel,
  isAdmin,
  onRequestAdminAccess,
  onExitAdmin,
}: TopHeaderProps) {
  const todayFormatted = new Date().toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-20 glass-panel px-6 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-bold tracking-tight">{pageTitle}</h2>
          <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#F07824]/15 text-[#C85A10] dark:text-[#F59A58] border border-[#F07824]/30">
            {sourceLabel}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon className="w-3.5 h-3.5" />
            {todayFormatted}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="w-3.5 h-3.5" />
            Última atualização: {lastUpdatedLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {isAdmin ? (
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-3.5 py-2 rounded-xl text-sm font-semibold border border-[#D92735]/40 text-[#D92735]"
          >
            Sair do modo administrador
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestAdminAccess}
            className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#D92735] text-white"
          >
            Acesso administrador
          </button>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Alternar tema claro e escuro"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border border-[var(--border-subtle)] hover:bg-black/5 dark:hover:bg-white/5 transition"
        >
          {theme === "dark" ? <SunIcon className="w-4 h-4 text-[#F07824]" /> : <MoonIcon className="w-4 h-4" />}
          {theme === "dark" ? "Claro" : "Escuro"}
        </button>
      </div>
    </header>
  );
}
