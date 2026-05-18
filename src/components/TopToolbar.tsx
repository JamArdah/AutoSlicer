import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight, FileText, FolderOpen, Menu, Save, Undo2 } from "lucide-react";
import { pages } from "../data/mock";
import type { PageId } from "../types";

const topTabs: Array<{ id: PageId; label: string }> = [
  { id: "new-project", label: "Project" },
  { id: "settings", label: "Settings" },
  { id: "history", label: "History" }
];

export function TopToolbar({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  const activeLabel = pages.find((page) => page.id === activePage)?.label ?? "New Project";
  const [menuOpen, setMenuOpen] = useState(false);
  const tabRefs = useRef<Record<PageId, HTMLButtonElement | null>>({
    dashboard: null,
    "new-project": null,
    "optimization-modes": null,
    "manual-overrides": null,
    "ai-settings": null,
    history: null,
    "learned-preferences": null,
    privacy: null,
    settings: null,
    "connect-orca": null
  });
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const tabs = useMemo(() => topTabs, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const closeMenu = () => setMenuOpen(false);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, [menuOpen]);

  useEffect(() => {
    const updateIndicator = () => {
      const tab = tabRefs.current[activePage];
      const container = tab?.parentElement;

      if (!tab || !container) {
        setIndicator((current) => ({ ...current, ready: true, width: 0 }));
        return;
      }

      setIndicator({
        left: tab.offsetLeft,
        width: tab.offsetWidth,
        ready: true
      });
    };

    updateIndicator();

    const onResize = () => updateIndicator();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activePage]);

  return (
    <header className="top-toolbar">
      <div className="project-titlebar">
        <div className="project-titlebar__menu-wrap" onClick={(event) => event.stopPropagation()}>
          <button
            className={`project-titlebar__menu ${menuOpen ? "is-active" : ""}`}
            type="button"
            aria-label="File menu"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Menu size={23} />
          </button>
          {menuOpen ? <AppMenu /> : null}
        </div>
        <div className="project-titlebar__identity">
          <span>
            <strong>bracket-arm-v04</strong>
            <small>AutoSlicer / {activeLabel}</small>
          </span>
        </div>
        <nav className="project-titlebar__tabs" aria-label="Workspace tabs">
          <span
            className={`project-titlebar__tab-indicator ${indicator.ready ? "is-ready" : ""}`}
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`
            }}
          />
          {tabs.map((tab) => (
            <button
              className={`project-titlebar__tab ${tab.id === activePage ? "is-active" : ""}`}
              key={tab.id}
              type="button"
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              onClick={() => onNavigate(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function AppMenu() {
  return (
    <div className="app-menu" role="menu" aria-label="File menu">
      <MenuItem icon={<FileText size={16} />} label="New Project" shortcut="Ctrl+N" />
      <MenuItem icon={<FolderOpen size={16} />} label="Open Project..." shortcut="Ctrl+O" />
      <MenuItem label="Recent files" submenu />
      <MenuItem icon={<Save size={16} />} label="Save Project" shortcut="Ctrl+S" disabled />
      <MenuItem icon={<Save size={16} />} label="Save Project as..." shortcut="Ctrl+Shift+S" />
      <MenuDivider />
      <MenuItem label="Import" submenu />
      <MenuItem label="Export" submenu />
      <MenuDivider />
      <MenuItem icon={<Undo2 size={16} />} label="Quit" />
    </div>
  );
}

function MenuItem({
  icon,
  label,
  shortcut,
  submenu = false,
  disabled = false
}: {
  icon?: ReactNode;
  label: string;
  shortcut?: string;
  submenu?: boolean;
  disabled?: boolean;
}) {
  return (
    <button className={`app-menu__item ${disabled ? "is-disabled" : ""}`} type="button" role="menuitem" disabled={disabled}>
      <span className="app-menu__icon">{icon}</span>
      <span className="app-menu__label">{label}</span>
      {shortcut ? <span className="app-menu__shortcut">{shortcut}</span> : null}
      {submenu ? <ChevronRight className="app-menu__chevron" size={15} /> : null}
    </button>
  );
}

function MenuDivider() {
  return <div className="app-menu__divider" role="separator" />;
}
