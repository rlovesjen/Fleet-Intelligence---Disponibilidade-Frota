import { useState } from "react";
import { AdminAccessDialog } from "./components/auth/AdminAccessDialog";
import { AppShell } from "./components/layout/AppShell";
import { useFleetData } from "./hooks/useFleetData";
import { useAuth } from "./hooks/useAuth";
import { useTheme } from "./hooks/useTheme";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { FleetPage } from "./pages/FleetPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { UpdatesReportsPage } from "./pages/UpdatesReportsPage";
import { ShieldAlertIcon } from "./components/ui/Icons";
import type { PageId } from "./types/navigation";

export function App() {
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { isAdmin, endAdminSession } = useAuth();
  const {
    equipments,
    summary,
    statusCatalog,
    loading,
    selectedEquipmentId,
    setSelectedEquipmentId,
    updateEquipmentStatus,
    updateEquipmentOperationalDetails,
    lastUpdatedLabel,
    dataError,
    customFields,
    refresh,
  } = useFleetData();

  const sourceLabel = "Supabase";

  return (
    <>
      <AppShell
        activePage={activePage}
        onSelectPage={setActivePage}
        lastUpdatedLabel={`${lastUpdatedLabel} (${sourceLabel})`}
        theme={theme}
        onToggleTheme={toggleTheme}
        sourceLabel={sourceLabel}
        isAdmin={isAdmin}
        onRequestAdminAccess={() => setIsAdminDialogOpen(true)}
        onExitAdmin={() => {
          void endAdminSession();
        }}
      >
        {dataError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-[#D92735]/30 bg-[#D92735]/8 px-4 py-3 text-sm text-[#B51D2A] dark:text-[#F26B76] flex items-start gap-2.5"
          >
            <ShieldAlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Falha ao acessar o Supabase: {dataError}</span>
          </div>
        )}

        {activePage === "overview" && (
          <OverviewPage
            equipments={equipments}
            summary={summary}
            selectedEquipmentId={selectedEquipmentId}
            onSelectEquipment={setSelectedEquipmentId}
            onChangeStatus={isAdmin ? updateEquipmentStatus : undefined}
            isAdmin={isAdmin}
            onSaveOperationalDetails={updateEquipmentOperationalDetails}
          />
        )}
        {activePage === "fleet" && (
          <FleetPage
            equipments={equipments}
            isAdmin={isAdmin}
            customFields={customFields}
            onRefresh={refresh}
            onSelectEquipment={(id) => {
              setSelectedEquipmentId(id);
              setActivePage("overview");
            }}
          />
        )}
        {activePage === "analytics" && (
          <AnalyticsPage
            equipments={equipments}
            statusCatalog={statusCatalog}
            customFields={customFields}
            loading={loading}
          />
        )}
        {activePage === "updates-reports" && (
          <UpdatesReportsPage isAdmin={isAdmin} />
        )}
        {activePage === "settings" && <SettingsPage />}
      </AppShell>

      <AdminAccessDialog
        isOpen={isAdminDialogOpen}
        onClose={() => setIsAdminDialogOpen(false)}
      />
    </>
  );
}

export default App;
