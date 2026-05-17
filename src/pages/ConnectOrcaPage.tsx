import { FolderOpen, RefreshCw } from "lucide-react";
import { ControlRow, MockInput, SettingsGroup, StatusChip, ToolButton } from "../components/controls";

export function ConnectOrcaPage() {
  return (
    <div className="control-workspace">
      <section className="control-panel-wide">
        <div className="page-title-row">
          <h1>Connect OrcaSlicer</h1>
          <div className="button-row">
            <ToolButton icon={FolderOpen} label="Locate" />
            <ToolButton icon={RefreshCw} label="Rescan" disabled />
          </div>
        </div>
        <SettingsGroup title="Connection paths">
          <ControlRow label="Application"><MockInput value="C:\\Program Files\\OrcaSlicer\\orca-slicer.exe" /></ControlRow>
          <ControlRow label="Configuration folder"><MockInput value="%APPDATA%\\OrcaSlicer\\user" /></ControlRow>
          <ControlRow label="Last scan"><StatusChip tone="warn">2026-05-17 14:32 test scan</StatusChip></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Profile inventory">
          <div className="inventory-grid">
            <div className="inventory-cell"><strong>4</strong><span>Printer profiles</span></div>
            <div className="inventory-cell"><strong>12</strong><span>Filament presets</span></div>
            <div className="inventory-cell"><strong>8</strong><span>Process presets</span></div>
            <div className="inventory-cell"><strong>3</strong><span>Bed plate options</span></div>
          </div>
        </SettingsGroup>
      </section>
    </div>
  );
}
