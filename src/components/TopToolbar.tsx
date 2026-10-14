import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight, FileText, FolderOpen, Menu, Save, Undo2 } from "lucide-react";
import { pages } from "../data/mock";
import type { PageId } from "../types";
import { useModelProject } from "./ModelProjectContext";
import { useMockUI } from "./MockUI";
import { useOrca } from "./OrcaContext";
import { useProjectExport } from './ProjectExportContext';
import { useProjectFile } from './ProjectFileContext';

const topTabs: Array<{ id: PageId; label: string }> = [
  { id: "new-project", label: "Project" },
  { id: "connect-orca", label: "Orca setup" },
  { id: "settings", label: "Settings" },
  { id: "history", label: "History" }
];

export function TopToolbar({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  const activeLabel = pages.find((page) => page.id === activePage)?.label ?? "New Project";
  const [menuOpen, setMenuOpen] = useState(false);
  const { showToast } = useMockUI();
  const { importedModel, undoTransform, redoTransform } = useModelProject();
  const projectFile = useProjectFile();
  const { printer, scanning, projectSetupWarnings } = useOrca();
  const { openExport } = useProjectExport();
  const projectTitle = projectFile.fileName ? projectFile.fileName.replace(/\.[^.]+$/, "") : importedModel ? importedModel.fileName.replace(/\.[^.]+$/, "") : "Untitled Project";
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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (!['s', 'o', 'n', 'z', 'y'].includes(key)) return;
      if (['z','y'].includes(key) && event.target instanceof HTMLElement && (event.target.closest('input, textarea, select') || event.target.isContentEditable)) return;
      event.preventDefault();
      if (projectFile.busy || document.querySelector('dialog[open]')) return;
      if (key === 'z') { event.shiftKey ? redoTransform() : undoTransform(); return; }
      if (key === 'y') { redoTransform(); return; }
      if (key === 's') void projectFile.save(event.shiftKey);
      if (key === 'o') { projectFile.open(); onNavigate('new-project'); }
      if (key === 'n') { projectFile.newProject(); onNavigate('new-project'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projectFile, onNavigate, undoTransform, redoTransform]);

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
              canSave={!!importedModel && !projectFile.busy}
              onAction={(label) => {
                setMenuOpen(false);
                if (label === 'Export base project…') { openExport(); return; }
                if (label === "New Project") { projectFile.newProject(); onNavigate("new-project"); return; }
                if (label === "Import model...") { onNavigate("new-project"); projectFile.importModel(); return; }
                if (label === "Open Project...") { projectFile.open(); onNavigate("new-project"); return; }
                if (label === "Save Project") { void projectFile.save(); return; }
                if (label === "Save Project as...") { void projectFile.save(true); return; }
                if (label === "Quit") { projectFile.quit(); return; }
                if (label === 'Recent files') { onNavigate('history'); return; }
                showToast(`${label} is placeholder-only in Phase 1.`, "info");
              }}
            />
          ) : null}
        </div>
        <div className="project-titlebar__identity">
          <span>
            <strong title={importedModel?.fileName}>{projectTitle}{projectFile.dirty ? " *" : ""}</strong>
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
      {(projectFile.error || projectFile.message || projectSetupWarnings.length > 0) && <p className="project-file-status" role={projectFile.error ? 'alert' : 'status'} data-error={!!projectFile.error}>{projectFile.error || projectFile.message} {projectSetupWarnings.join(' ')}</p>}
    </header>
  );
}

function AppMenu({ onAction, canSave }: { onAction: (label: string) => void; canSave: boolean }) {
  return (
    <div className="app-menu" role="menu" aria-label="File menu">
      <MenuItem icon={<FileText size={16} />} label="New Project" shortcut="Ctrl+N" onAction={onAction} />
      <MenuItem icon={<FolderOpen size={16} />} label="Open Project..." shortcut="Ctrl+O" onAction={onAction} />
      <MenuItem label="Recent files" onAction={onAction} />
      <MenuItem icon={<Save size={16} />} label="Save Project" shortcut="Ctrl+S" onAction={onAction} disabled={!canSave} />
      <MenuItem icon={<Save size={16} />} label="Save Project as..." shortcut="Ctrl+Shift+S" disabled={!canSave} onAction={onAction} />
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
      disabled={disabled}
      title={disabled ? "Import a model before saving a project" : undefined}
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
