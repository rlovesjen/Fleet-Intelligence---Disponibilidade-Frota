import type { ThemeMode } from "../../types/navigation";
import {
  CalendarIcon,
  ClockIcon,
  LockIcon,
  LogOutIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
} from "../ui/Icons";

interface TopHeaderProps {
  pageTitle: string;
  pageDescription?: string;
  lastUpdatedLabel: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  sourceLabel: string;
  isAdmin: boolean;
  onRequestAdminAccess: () => void;
  onExitAdmin: () => void;
  onOpenMobileMenu?: () => void;
}

export function TopHeader({
  pageTitle,
  pageDescription,
  lastUpdatedLabel,
  theme,
  onToggleTheme,
  sourceLabel,
  isAdmin,
  onRequestAdminAccess,
  onExitAdmin,
  onOpenMobileMenu,
}: TopHeaderProps) {
  const todayFormatted = new Date().toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-20 bg-[var(--surface-canvas)]/88 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3.5">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu"
            className="lg:hidden mt-0.5 sm:mt-0 p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] transition shrink-0"
          >
            <MenuIcon className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                {pageTitle}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {sourceLabel}
              </span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#D92735]/12 text-[#B51D2A] dark:text-[#F26B76] border border-[#D92735]/25">
                  Admin
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
              {pageDescription && (
                <span className="hidden md:inline truncate max-w-md">
                  {pageDescription}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="w-3 h-3" />
                {todayFormatted}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <ClockIcon className="w-3 h-3" />
                Atualizado: {lastUpdatedLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={onExitAdmin}
              className="fi-btn-secondary border-[#D92735]/35 text-[#B51D2A] dark:text-[#F26B76] hover:bg-[#D92735]/8"
            >
              <LogOutIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair do modo admin</span>
              <span className="sm:hidden">Sair</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestAdminAccess}
              className="fi-btn-primary"
            >
              <LockIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Acesso administrador</span>
              <span className="sm:hidden">Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro e escuro"
            title={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
            className="fi-btn-secondary px-2.5"
          >
            {theme === "dark" ? (
              <SunIcon className="w-4 h-4 text-[#F07824]" />
            ) : (
              <MoonIcon className="w-4 h-4" />
            )}
            <span className="hidden md:inline">
              {theme === "dark" ? "Claro" : "Escuro"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopHeader;
