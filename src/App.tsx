import { useState } from "react";
import { ExcelImportModal } from "./components/import/ExcelImportModal";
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
  const [isImportOpen, setIsImportOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const {
    equipments,
    summary,
    selectedEquipmentId,
    setSelectedEquipmentId,
    updateEquipmentStatus,
    lastUpdatedLabel,
    isDemoDataset,
    columnMapping,
    statusMapping,
    importHistory,
    commitImportedDataset,
  } = useFleetData();

  return (
    <>
      <AppShell
        activePage={activePage}
        onSelectPage={setActivePage}
        lastUpdatedLabel={`${lastUpdatedLabel} ${isDemoDataset ? "(Demonstrativo)" : "(Importado)"}`}
        theme={theme}
        onToggleTheme={toggleTheme}
        onImportClick={() => setIsImportOpen(true)}
        importFeedback={null}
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

      <ExcelImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        initialColumnMapping={columnMapping}
        initialStatusMapping={statusMapping}
        onConfirmImport={commitImportedDataset}
      />
    </>
  );
}

export default App;
