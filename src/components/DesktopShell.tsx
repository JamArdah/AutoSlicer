import type { ReactNode } from "react";
import type { PageId } from "../types";
import { AIAssistantPanel } from "./AIAssistantPanel";
import { ModelProjectProvider } from "./ModelProjectContext";
import { MockUIProvider } from "./MockUI";
import { RightToolRail } from "./RightToolRail";
import { TopToolbar } from "./TopToolbar";
import { WorkflowBar } from "./WorkflowBar";
import { OrcaProvider } from "./OrcaContext";
import { ProjectExportProvider } from "./ProjectExportContext";
import { ValidationProvider } from './ValidationContext';
import { ProjectFileProvider } from './ProjectFileContext';
import { FilamentProvider } from './FilamentContext';

export function DesktopShell({
  activePage,
  onNavigate,
  children
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}) {
  const fullWorkspacePage = activePage === "settings" || activePage === "history" || activePage === "connect-orca" || activePage === "manual-overrides";

  return (
      <OrcaProvider>
      <ModelProjectProvider>
      <FilamentProvider>
      <ValidationProvider>
      <ProjectExportProvider>
      <MockUIProvider>
      <ProjectFileProvider>
        <div className="desktop-shell">
          <TopToolbar activePage={activePage} onNavigate={onNavigate} />
          <div className="app-workbench">
            <AIAssistantPanel />
            <main className={`slicer-workspace ${fullWorkspacePage ? "slicer-workspace--fullpage" : ""}`}>
              {children}
              {!fullWorkspacePage ? <RightToolRail /> : null}
            </main>
            <WorkflowBar />
          </div>
        </div>
      </ProjectFileProvider>
    </MockUIProvider>
      </ProjectExportProvider>
      </ValidationProvider>
      </FilamentProvider>
      </ModelProjectProvider>
      </OrcaProvider>
  );
}
