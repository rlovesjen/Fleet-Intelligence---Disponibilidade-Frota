import type { ComponentType } from "react";
import { APP_NAME, APP_SUBTITLE, BRAND_NAME } from "../../config/brandAssets";
import { NAVIGATION_ITEMS } from "../../config/navigation";
import type { PageId } from "../../types/navigation";
import { BrandMark } from "../ui/BrandMark";
import {
  BarChart3Icon,
  ChevronLeftIcon,
  FileSpreadsheetIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  TruckIcon,
  XIcon,
} from "../ui/Icons";

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  sourceLabel: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const ICONS: Record<PageId, ComponentType<{ className?: string }>> = {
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
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapsed,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[264px] shrink-0 bg-[var(--surface-sidebar)] text-[#F4F3F1] border-r border-white/8 flex flex-col justify-between transition-[width,transform] duration-200 ease-in-out lg:relative lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        } ${collapsed ? "lg:w-[76px]" : "lg:w-[264px]"}`}
      >
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={
              collapsed ? "Expandir menu lateral" : "Recolher menu lateral"
            }
            aria-expanded={!collapsed}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="hidden lg:flex absolute -right-3 top-7 z-30 h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-sm hover:border-[#F07824] hover:text-[#F07824] transition"
          >
            <ChevronLeftIcon
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                collapsed ? "rotate-180" : ""
              }`}
            />
          </button>
        )}

        <div>
          <div
            className={`py-5 border-b border-white/8 flex items-center gap-3 ${
              collapsed ? "px-5 lg:px-0 lg:justify-center" : "px-5 justify-between"
            }`}
          >
            <div
              className={`flex items-center gap-3 min-w-0 ${
                collapsed ? "lg:justify-center" : ""
              }`}
              title={
                collapsed ? `${APP_NAME} — ${APP_SUBTITLE} (${BRAND_NAME})` : undefined
              }
            >
              <BrandMark variant="icon" />
              <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#F59A58] font-bold truncate">
                  {APP_NAME}
                </p>
                <h1 className="text-sm font-bold leading-tight text-white truncate">
                  {APP_SUBTITLE}
                </h1>
                <p className="text-[10px] text-zinc-400 truncate">
                  {BRAND_NAME}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu"
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>

          <div className={`px-4 pt-5 pb-2 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Menu principal
            </p>
          </div>

          <nav
            className={`px-3 space-y-1 ${collapsed ? "lg:pt-4" : ""}`}
            aria-label="Navegação principal"
          >
            {NAVIGATION_ITEMS.map((item) => {
              const Icon = ICONS[item.id];
              const isActive = activePage === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={item.label}
                  title={collapsed ? item.label : undefined}
                  className={`group relative w-full text-left py-2.5 rounded-xl transition flex items-center gap-2 ${
                    collapsed
                      ? "px-3.5 justify-between lg:px-0 lg:justify-center"
                      : "px-3.5 justify-between"
                  } ${
                    isActive
                      ? "bg-[var(--surface-sidebar-active)] text-white shadow-sm"
                      : "text-zinc-400 hover:bg-[var(--surface-sidebar-hover)] hover:text-white"
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#F07824]"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`flex items-center gap-3 min-w-0 ${
                      collapsed ? "lg:justify-center" : ""
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition ${
                        isActive
                          ? "text-[#F59A58]"
                          : "text-zinc-500 group-hover:text-zinc-300"
                      }`}
                    />
                    <span
                      className={`truncate text-[13px] font-medium ${
                        collapsed ? "lg:hidden" : ""
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  {item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md bg-white/10 text-zinc-300 shrink-0 ${
                        collapsed ? "lg:hidden" : ""
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {collapsed && (
                    <span
                      role="tooltip"
                      className="pointer-events-none hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 z-40 whitespace-nowrap rounded-lg bg-[#18171C] text-white text-xs font-medium px-2.5 py-1.5 border border-white/10 shadow-lg opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition duration-150"
                    >
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className={`m-3 rounded-2xl bg-white/[0.04] border border-white/8 ${
            collapsed ? "p-4 lg:p-3 lg:flex lg:justify-center" : "p-4 space-y-1.5"
          }`}
          title={
            collapsed
              ? `Fonte: ${sourceLabel} — Dados operacionais sincronizados em tempo real.`
              : undefined
          }
        >
          <div
            className={`flex items-center gap-2 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
            <p
              className={`text-xs font-semibold text-white ${
                collapsed ? "lg:hidden" : ""
              }`}
            >
              Fonte: {sourceLabel}
            </p>
          </div>
          <p
            className={`text-[11px] text-zinc-400 leading-relaxed mt-1.5 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            Dados operacionais sincronizados e persistidos em tempo real.
          </p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
