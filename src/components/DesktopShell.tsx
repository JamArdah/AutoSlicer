import type { ReactNode } from "react";
import { pages } from "../data/mock";
import type { PageId } from "../types";
import { InspectorPanel } from "./InspectorPanel";
import { MenuBar } from "./MenuBar";
import { ModeToolbar } from "./ModeToolbar";
import { SideRail } from "./SideRail";
import { StatusBar } from "./StatusBar";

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
      <MenuBar />
      <ModeToolbar activePage={activePage} onNavigate={onNavigate} />
      <div className="app-body">
        <SideRail pages={pages} activePage={activePage} onNavigate={onNavigate} />
        <InspectorPanel activePage={activePage} />
        <main className="workspace-pane">{children}</main>
      </div>
      <StatusBar />
    </div>
  );
}
