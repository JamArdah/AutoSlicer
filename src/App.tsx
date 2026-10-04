import { useEffect, useState, type ReactNode } from "react";
import { DesktopShell } from "./components/DesktopShell";
import { defaultPageId, isPageId, workspacePage } from "./lib/navigation";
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
  try { return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark"; } catch { return 'dark'; }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => {
    const hash = window.location.hash.replace("#", "");
    return isPageId(hash) ? workspacePage(hash) : defaultPageId;
  });
  const [theme, setTheme] = useState<AppTheme>(getInitialTheme);

  useEffect(() => {
    const changed = () => { const page = window.location.hash.slice(1); if (isPageId(page)) setActivePage(workspacePage(page)); };
    window.addEventListener('hashchange', changed); return () => window.removeEventListener('hashchange', changed);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem(themeStorageKey, theme); } catch { /* Theme still works for this session if optional preference storage is unavailable. */ }
  }, [theme]);

  const pages: Record<PageId, ReactNode> = {
    dashboard: <NewProjectPage />,
    "connect-orca": <ConnectOrcaPage />,
    "new-project": <NewProjectPage />,
    "optimization-modes": <SettingsPage theme={theme} onThemeChange={setTheme} />,
    "manual-overrides": <ManualOverridesPage />,
    "ai-settings": <SettingsPage theme={theme} onThemeChange={setTheme} />,
    history: <HistoryPage />,
    "learned-preferences": <LearnedPreferencesPage />,
    privacy: <PrivacyPage />,
    settings: <SettingsPage theme={theme} onThemeChange={setTheme} />
  };

  function handleNavigate(page: PageId) {
    setActivePage(workspacePage(page));
    window.location.hash = page;
  }

  return (
    <DesktopShell activePage={activePage} onNavigate={handleNavigate}>
      {pages[activePage]}
    </DesktopShell>
  );
}
