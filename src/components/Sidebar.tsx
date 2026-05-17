import { Badge } from "./Badge";
import { Icon } from "./Icon";
import type { PageId, SidebarItem } from "../types";

type SidebarProps = {
  items: SidebarItem[];
  activeId: PageId;
  onSelect: (pageId: PageId) => void;
};

export function Sidebar({ items, activeId, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <div className="sidebar__logo">
          <div className="sidebar__logo-mark">A</div>
        </div>
        <div className="sidebar__brand-copy">
          <div className="sidebar__title">AutoSlicer</div>
          <div className="sidebar__subtitle">Orca companion workflow</div>
        </div>
      </div>

      <div className="sidebar__project-card">
        <div className="sidebar__project-card-top">
          <Badge tone="good">Session ready</Badge>
          <Icon name="status" className="icon icon--small icon--muted" />
        </div>
        <div className="sidebar__project-name">Untitled</div>
        <div className="sidebar__project-meta">No model loaded</div>
        <div className="sidebar__project-pills">
          <Badge tone="neutral">Orca disconnected</Badge>
          <Badge tone="neutral">Mock AI</Badge>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${activeId === item.id ? "is-active" : ""}`}
            onClick={() => onSelect(item.id)}
          >
            <span className="nav-item__icon">
              <Icon
                name={
                  item.id === "dashboard"
                    ? "home"
                    : item.id === "connect-orca"
                      ? "plug"
                      : item.id === "new-project"
                        ? "project"
                        : item.id === "optimization-modes"
                          ? "tune"
                          : item.id === "manual-overrides"
                            ? "lock"
                            : item.id === "ai-settings"
                              ? "ai"
                              : item.id === "history"
                                ? "history"
                                : item.id === "learned-preferences"
                                  ? "learn"
                                  : item.id === "privacy"
                                    ? "shield"
                                    : "settings"
                }
                className="icon"
              />
            </span>
            <span className="nav-item__text">
              <span className="nav-item__topline">
                <span className="nav-item__label">{item.label}</span>
                {item.badge ? <span className="nav-item__badge">{item.badge}</span> : null}
              </span>
              <span className="nav-item__description">{item.description}</span>
            </span>
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__footer-head">
          <Icon name="warning" className="icon icon--small icon--warning" />
          <span>Phase 1 placeholder shell</span>
        </div>
        <p>
          No Orca interop, no viewer, no AI calls, no billing. This is a polished navigation shell
          only.
        </p>
      </div>
    </aside>
  );
}
