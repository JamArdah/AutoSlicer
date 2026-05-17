import type { ReactNode } from "react";
import type { PageId } from "../types";
import { AIAssistantPanel } from "./AIAssistantPanel";
import { RightToolRail } from "./RightToolRail";
import { TopToolbar } from "./TopToolbar";
import { WorkflowBar } from "./WorkflowBar";

export function DesktopShell({
  activePage,
  onNavigate,
  children
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}) {
  return (
    <div className="desktop-shell">
      <TopToolbar activePage={activePage} onNavigate={onNavigate} />
      <div className="app-workbench">
        <AIAssistantPanel activePage={activePage} onNavigate={onNavigate} />
        <main className="slicer-workspace">
          {children}
          <RightToolRail />
        </main>
        <WorkflowBar />
      </div>
    </div>
  );
}
