import { NAVIGATION_ITEMS } from "../../config/navigation";
import type { ComponentType } from "react";
import type { PageId } from "../../types/navigation";
import {
  ActivityIcon,
  BarChart3Icon,
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  TruckIcon,
} from "../ui/Icons";

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  sourceLabel: string;
}

const ICONS: Record<
  PageId,
  ComponentType<{ className?: string }>
> = {
  overview: LayoutDashboardIcon,
  fleet: TruckIcon,
  analytics: BarChart3Icon,
  "updates-reports": FileSpreadsheetIcon,
  settings: SettingsIcon,
};

export function Sidebar({
  activePage,
  onSelectPage,
  sourceLabel,
}: SidebarProps) {
  const sourceDescription =
    sourceLabel === "Supabase"
      ? "Dados centralizados no Supabase."
      : sourceLabel === "IndexedDB"
        ? "Dados carregados da persistência local."
        : "Dados fictícios/de referência carregados.";

  return (
    <aside className="w-64 shrink-0 bg-[var(--surface-sidebar)] text-[#F5F4F2] border-r border-white/10 flex flex-col justify-between">
      <div>
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#D92735] flex items-center justify-center shadow-md shadow-[#D92735]/30">
            <ActivityIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[#F07824] font-semibold">
              Fleet Intelligence
            </p>
            <h1 className="text-sm font-bold leading-tight">Disponibilidade Frota</h1>
          </div>
        </div>

        <nav className="p-3 space-y-1" aria-label="Navegação principal">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = ICONS[item.id];
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center justify-between gap-2 ${
                  isActive
                    ? "bg-white/12 text-white border border-[#F07824]/40"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#F07824]" : "text-zinc-400"
                    }`}
                  />
                  <span className="truncate text-sm font-medium">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 m-3 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 space-y-1">
        <p className="font-semibold text-white">Fonte atual: {sourceLabel}</p>
        <p className="text-zinc-400 leading-relaxed">
          {sourceDescription}
        </p>
      </div>
    </aside>
  );
}
