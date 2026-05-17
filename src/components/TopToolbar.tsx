import { Menu } from "lucide-react";
import { pages } from "../data/mock";
import type { PageId } from "../types";

export function TopToolbar({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  const activeLabel = pages.find((page) => page.id === activePage)?.label ?? "New Project";

  return (
    <header className="top-toolbar">
      <div className="project-titlebar">
        <button className="project-titlebar__menu" type="button" aria-label="Application menu">
          <Menu size={18} />
        </button>
        <button className="project-titlebar__identity" type="button" onClick={() => onNavigate("dashboard")}>
          <span className="project-titlebar__mark">AS</span>
          <span>
            <strong>bracket-arm-v04</strong>
            <small>AutoSlicer / {activeLabel}</small>
          </span>
        </button>
      </div>
    </header>
  );
}
