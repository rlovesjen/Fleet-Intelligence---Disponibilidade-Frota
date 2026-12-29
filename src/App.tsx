import { useState } from "react";
import { AppShell } from "./components/layout/AppShell";
import { useFleetData } from "./hooks/useFleetData";
import { useTheme } from "./hooks/useTheme";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { FleetPage } from "./pages/FleetPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { UpdatesReportsPage } from "./pages/UpdatesReportsPage";
import type { PageId } from "./types/navigation";

export function App() {
  const [activePage, setActivePage] = useState<PageId>("overview");

  const { theme, toggleTheme } = useTheme();
  const {
    equipments,
    summary,
    selectedEquipmentId,
    setSelectedEquipmentId,
    updateEquipmentStatus,
    lastUpdatedLabel,
    isDemoDataset,
    dataSource,
    importHistory,
  } = useFleetData();

  const sourceLabel =
    dataSource === "supabase"
      ? "Supabase"
      : dataSource === "indexeddb"
        ? "IndexedDB"
        : "Demonstrativo";

  return (
    <>
      <AppShell
        activePage={activePage}
        onSelectPage={setActivePage}
        lastUpdatedLabel={`${lastUpdatedLabel} (${sourceLabel})`}
        theme={theme}
        onToggleTheme={toggleTheme}
        sourceLabel={sourceLabel}
      >
        {activePage === "overview" && (
          <OverviewPage
            equipments={equipments}
            summary={summary}
            selectedEquipmentId={selectedEquipmentId}
            onSelectEquipment={setSelectedEquipmentId}
            onChangeStatus={updateEquipmentStatus}
          />
        )}
        {activePage === "fleet" && (
          <FleetPage
            equipments={equipments}
            onSelectEquipment={(id) => {
              setSelectedEquipmentId(id);
              setActivePage("overview");
            }}
          />
        )}
        {activePage === "analytics" && <AnalyticsPage summary={summary} />}
        {activePage === "updates-reports" && (
          <UpdatesReportsPage history={importHistory} isDemoDataset={isDemoDataset} />
        )}
        {activePage === "settings" && <SettingsPage />}
      </AppShell>

    </>
  );
}

export default App;
