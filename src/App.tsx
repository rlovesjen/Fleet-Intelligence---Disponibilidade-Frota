import { useState } from "react";
import { AdminAccessDialog } from "./components/auth/AdminAccessDialog";
import { AppShell } from "./components/layout/AppShell";
import { useFleetData } from "./hooks/useFleetData";
import { useAuth } from "./hooks/useAuth";
import { useTheme } from "./hooks/useTheme";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { FleetPage } from "./pages/FleetPage";
import { OverviewPage } from "./pages/OverviewPage";
import { SchedulePage } from "./pages/SchedulePage";
import { SettingsPage } from "./pages/SettingsPage";
import { UpdatesReportsPage } from "./pages/UpdatesReportsPage";
import type { PageId } from "./types/navigation";
import { useSchedule } from "./hooks/useSchedule";

export function App() {
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { isAdmin, endAdminSession } = useAuth();
  const schedule = useSchedule();
  const {
    equipments,
    summary,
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
            className="mb-5 rounded-xl border border-[#D92735]/35 bg-[#D92735]/10 px-4 py-3 text-sm text-[#B51D2A]"
          >
            Falha ao acessar o Supabase: {dataError}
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
            scheduleSlots={schedule.formattedSlots}
            scheduleLoading={schedule.loading}
            scheduleError={schedule.error}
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
        {activePage === "analytics" && <AnalyticsPage summary={summary} />}
        {activePage === "schedule" && <SchedulePage isAdmin={isAdmin} />}
        {activePage === "updates-reports" && <UpdatesReportsPage />}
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
