import { useState } from "react";
import { BottomBar } from "./components/BottomBar";
import { Sidebar } from "./components/Sidebar";
import { TopChrome } from "./components/TopChrome";
import { pageMeta, projectStatus, sidebarItems } from "./data/mock";
import { defaultPageId, isPageId } from "./lib/navigation";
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
import type { PageId } from "./types";

const pageComponents: Record<PageId, JSX.Element> = {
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

  function handleSelect(pageId: PageId) {
    setActivePage(pageId);
    window.location.hash = pageId;
  }

  return (
    <div className="app-shell">
      <Sidebar items={sidebarItems} activeId={activePage} onSelect={handleSelect} />

      <main className="workspace">
        <TopChrome project={projectStatus} />

        <div className="workspace__content">
          <div className="workspace__surface">{pageComponents[activePage]}</div>
        </div>

        <BottomBar
          leftMessage="Phase 1 shell is ready."
          rightMessage="No Orca interop, AI calls, billing, viewer, or registry logic yet."
        />
      </main>
    </div>
  );
}
