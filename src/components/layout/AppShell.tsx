import type { ReactNode } from "react";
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
  const currentNav = NAVIGATION_ITEMS.find((n) => n.id === activePage);

  return (
    <div className="min-h-screen flex bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        sourceLabel={sourceLabel}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          pageTitle={currentNav?.label ?? "Visão geral"}
          lastUpdatedLabel={lastUpdatedLabel}
          theme={theme}
          onToggleTheme={onToggleTheme}
          sourceLabel={sourceLabel}
          isAdmin={isAdmin}
          onRequestAdminAccess={onRequestAdminAccess}
          onExitAdmin={onExitAdmin}
        />
        <main className="flex-1 p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
