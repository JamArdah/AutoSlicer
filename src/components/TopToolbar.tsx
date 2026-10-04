import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight, FileText, FolderOpen, Menu, Save, Undo2 } from "lucide-react";
import { pages } from "../data/mock";
import type { PageId } from "../types";
import { useModelProject } from "./ModelProjectContext";
import { useMockUI } from "./MockUI";
import { useOrca } from "./OrcaContext";
import { useProjectExport } from './ProjectExportContext';

const topTabs: Array<{ id: PageId; label: string }> = [
  { id: "new-project", label: "Project" },
  { id: "connect-orca", label: "Orca setup" },
  { id: "settings", label: "Settings" },
  { id: "history", label: "History" }
];

export function TopToolbar({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  const activeLabel = pages.find((page) => page.id === activePage)?.label ?? "New Project";
  const [menuOpen, setMenuOpen] = useState(false);
  const { showToast, openModal } = useMockUI();
  const { importedModel, openModelPicker, clearImportedModel } = useModelProject();
  const { printer, scanning } = useOrca();
  const { openExport } = useProjectExport();
  const projectTitle = importedModel ? importedModel.fileName.replace(/\.[^.]+$/, "") : "Untitled Project";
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
          {menuOpen ? (
            <AppMenu
              onAction={(label) => {
                setMenuOpen(false);
                if (label === 'Export base project…') { openExport(); return; }
                if (label === "New Project") {
                  clearImportedModel();
                  onNavigate("new-project");
                  showToast("New project workspace opened.", "ok");
                  return;
                }
                if (label === "Import model...") {
                  onNavigate("new-project");
                  openModelPicker();
                  return;
                }
                if (label === "Open Project...") {
                  openModal({
                    title: "Open Project",
                    body: <p>File opening is placeholder-only in Phase 1. No local files were read.</p>
                  });
                  return;
                }
                if (label === "Save Project") {
                  showToast("Save is disabled because real project persistence is not implemented.", "warn");
                  return;
                }
                if (label === "Quit") {
                  openModal({
                    title: "Quit AutoSlicer",
                    body: <p>This is a mock quit dialog. The desktop quit flow will be wired in a later phase.</p>
                  });
                  return;
                }
                showToast(`${label} is placeholder-only in Phase 1.`, "info");
              }}
            />
          ) : null}
        </div>
        <div className="project-titlebar__identity">
          <span>
            <strong title={importedModel?.fileName}>{projectTitle}</strong>
            <small>AutoSlicer / {activeLabel} · {scanning ? "Reading Orca…" : printer?.name ?? "Choose Orca setup"}</small>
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
        <button className="project-export-shortcut" type="button" onClick={() => openExport()}>Export 3MF</button>
      </div>
    </header>
  );
}

function AppMenu({ onAction }: { onAction: (label: string) => void }) {
  return (
    <div className="app-menu" role="menu" aria-label="File menu">
      <MenuItem icon={<FileText size={16} />} label="New Project" shortcut="Ctrl+N" onAction={onAction} />
      <MenuItem icon={<FolderOpen size={16} />} label="Open Project..." shortcut="Ctrl+O" onAction={onAction} />
      <MenuItem label="Recent files" submenu onAction={onAction} />
      <MenuItem icon={<Save size={16} />} label="Save Project" shortcut="Ctrl+S" onAction={onAction} disabled />
      <MenuItem icon={<Save size={16} />} label="Save Project as..." shortcut="Ctrl+Shift+S" onAction={onAction} />
      <MenuDivider />
      <MenuItem icon={<FolderOpen size={16} />} label="Import model..." onAction={onAction} />
      <MenuItem label="Export base project…" onAction={onAction} />
      <MenuDivider />
      <MenuItem icon={<Undo2 size={16} />} label="Quit" onAction={onAction} />
    </div>
  );
}

function MenuItem({
  icon,
  label,
  shortcut,
  submenu = false,
  disabled = false,
  onAction
}: {
  icon?: ReactNode;
  label: string;
  shortcut?: string;
  submenu?: boolean;
  disabled?: boolean;
  onAction: (label: string) => void;
}) {
  return (
    <button
      className={`app-menu__item ${disabled ? "is-disabled" : ""}`}
      type="button"
      role="menuitem"
      title={disabled ? "Disabled in Phase 1 mock mode" : undefined}
      onClick={() => onAction(label)}
    >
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
