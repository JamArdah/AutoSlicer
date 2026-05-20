import { useEffect, useState, type ReactNode } from "react";
import { DesktopShell } from "./components/DesktopShell";
import { defaultPageId, isPageId } from "./lib/navigation";
import type { AppTheme, PageId } from "./types";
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

const themeStorageKey = "autoslicer-theme";

function getInitialTheme(): AppTheme {
  return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => {
    const hash = window.location.hash.replace("#", "");
    return isPageId(hash) ? hash : defaultPageId;
  });
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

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
    settings: <SettingsPage theme={theme} onThemeChange={setTheme} />
  };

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
