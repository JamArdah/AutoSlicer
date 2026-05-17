import { useState, type ReactElement } from "react";
import { BottomBar } from "./components/BottomBar";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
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

const pageComponents: Record<PageId, ReactElement> = {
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

  const currentPage = pageMeta[activePage];
  const currentSidebarItem = sidebarItems.find((item) => item.id === activePage) ?? sidebarItems[0];

  function handleSelect(pageId: PageId) {
    setActivePage(pageId);
    window.location.hash = pageId;
  }

  return (
    <div className="app-shell">
      <Sidebar items={sidebarItems} activeId={activePage} onSelect={handleSelect} />

      <main className="workspace">
        <TopBar page={currentPage} status={projectStatus} />

        <section className="workspace__content" aria-label={currentSidebarItem.label}>
          {pageComponents[activePage]}
        </section>

        <BottomBar message="Mock-first shell active. Later phases will wire Orca, AI, billing, viewer, and registry systems here." />
      </main>
    </div>
  );
}
