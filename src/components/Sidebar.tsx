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
        <div className="sidebar__mark">AS</div>
        <div>
          <div className="sidebar__name">AutoSlicer</div>
          <div className="sidebar__subtitle">Orca companion shell</div>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${item.id === activeId ? "is-active" : ""}`}
            onClick={() => onSelect(item.id)}
          >
            <span className="nav-item__label">{item.label}</span>
            <span className="nav-item__description">{item.description}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__footer-label">Phase 1</div>
        <p>Shell, navigation, and placeholder pages only.</p>
      </div>
    </aside>
  );
}
