import { FolderSearch, RefreshCw } from "lucide-react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Panel, ToolbarButton } from "../components/controls";
import { useMockUI } from "../components/MockUI";
import { connectionRows } from "../data/mock";

export function ConnectOrcaPage() {
  const { showToast, openModal } = useMockUI();

  return (
    <WorkspaceFrame title="Connect Orca" subtitle="Desktop setup panel with mock profile scan data" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--control">
        <div className="panel-action-row">
          <ToolbarButton
            icon={FolderSearch}
            label="Locate Orca Install"
            onClick={() =>
              openModal({
                title: "Locate Orca Install",
                body: <p>This is a placeholder path picker. No filesystem scan or Orca interop was performed.</p>
              })
            }
          />
          <ToolbarButton icon={RefreshCw} label="Run Mock Scan" onClick={() => showToast("Mock scan complete. No Orca files were read.", "ok")} />
        </div>
        <Panel title="Connection status" meta="Reference-only paths, no filesystem writes">
          {connectionRows.map(([label, value]) => (
            <DataRow label={label} value={value} key={label} />
          ))}
        </Panel>
        <Panel title="Profile groups" meta="Mock counts shown for layout only">
          <div className="profile-grid">
            <div><strong>4</strong><span>Printers</span></div>
            <div><strong>12</strong><span>Filaments</span></div>
            <div><strong>8</strong><span>Processes</span></div>
            <div><strong>3</strong><span>Bed plates</span></div>
          </div>
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
