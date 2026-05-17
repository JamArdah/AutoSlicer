import { Plus, Search } from "lucide-react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { CompactTable, DataRow, LockNote, Panel, ToolbarButton } from "../components/controls";
import { overrideColumns, overrideRows } from "../data/mock";

export function ManualOverridesPage() {
  return (
    <WorkspaceFrame title="Manual Overrides" subtitle="Slicer-style exact-value control table" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--wide">
        <div className="panel-action-row">
          <ToolbarButton icon={Search} label="Find Setting" />
          <ToolbarButton icon={Plus} label="Add Exact Value" />
        </div>
        <Panel title="Locked manual values" meta="AI can read these values but cannot change them">
          <CompactTable columns={overrideColumns} rows={overrideRows} />
        </Panel>
        <Panel title="Selected override" meta="Mock validation result">
          <DataRow label="Setting key" value="ironing_enabled" />
          <DataRow label="Manual value" value="Disabled" />
          <DataRow label="Validation" value="Accepted by mock validator" />
          <LockNote>Future validator blocks impossible values and warns risky ones.</LockNote>
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
