import { useState, type ReactNode } from "react";
import { DesktopShell } from "./components/DesktopShell";
import { defaultPageId, isPageId } from "./lib/navigation";
import type { PageId } from "./types";
import {
  AISettingsPage,
  ConnectOrcaPage,
  DashboardPage,
  HistoryPage,
  LearnedPreferencesPage,
  ManualOverridesPage,
  NewProjectPage,
  OptimizationModesPage,
  PrivacyPage,
  SettingsPage
} from "./pages";

const pages: Record<PageId, ReactNode> = {
  dashboard: <DashboardPage />,
  "connect-orca": <ConnectOrcaPage />,
  "new-project": <NewProjectPage />,
  "optimization-modes": <OptimizationModesPage />,
  "manual-overrides": <ManualOverridesPage />,
  "ai-settings": <AISettingsPage />,
  history: <HistoryPage />,
  "learned-preferences": <LearnedPreferencesPage />,
  privacy: <PrivacyPage />,
  settings: <SettingsPage />
};

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => {
    const hash = window.location.hash.replace("#", "");
    return isPageId(hash) ? hash : defaultPageId;
  });

  function handleNavigate(page: PageId) {
    setActivePage(page);
    window.location.hash = page;
  }

  return (
    <DesktopShell activePage={activePage} onNavigate={handleNavigate}>
      {pages[activePage]}
    </DesktopShell>
  );
}
