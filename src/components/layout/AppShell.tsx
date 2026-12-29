import { useState, type ReactNode } from "react";
import { NAVIGATION_ITEMS } from "../../config/navigation";
import type { PageId, ThemeMode } from "../../types/navigation";
import { Sidebar } from "../navigation/Sidebar";
import { TopHeader } from "./TopHeader";

interface AppShellProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  lastUpdatedLabel: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  sourceLabel: string;
  isAdmin: boolean;
  onRequestAdminAccess: () => void;
  onExitAdmin: () => void;
  children: ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = "fleet_intel_sidebar_collapsed";

function readInitialCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

export function AppShell({
  activePage,
  onSelectPage,
  lastUpdatedLabel,
  theme,
  onToggleTheme,
  sourceLabel,
  isAdmin,
  onRequestAdminAccess,
  onExitAdmin,
  children,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readInitialCollapsed);
  const currentNav = NAVIGATION_ITEMS.find((n) => n.id === activePage);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignora indisponibilidade de localStorage
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        sourceLabel={sourceLabel}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={toggleSidebarCollapsed}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          pageTitle={currentNav?.label ?? "Visão geral"}
          pageDescription={currentNav?.description}
          lastUpdatedLabel={lastUpdatedLabel}
          theme={theme}
          onToggleTheme={onToggleTheme}
          sourceLabel={sourceLabel}
          isAdmin={isAdmin}
          onRequestAdminAccess={onRequestAdminAccess}
          onExitAdmin={onExitAdmin}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppShell;
