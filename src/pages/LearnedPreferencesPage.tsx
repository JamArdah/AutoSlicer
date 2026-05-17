import { WorkspaceFrame } from "../components/SlicerPlate";
import { CompactTable, DataRow, Panel, Toggle } from "../components/controls";
import { learnedColumns, learnedRows } from "../data/mock";

export function LearnedPreferencesPage() {
  return (
    <WorkspaceFrame title="Learned Preferences" subtitle="Local lessons shown as a slicer assistant control surface" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--wide">
        <Panel title="Local lessons" meta="Mock feedback-derived preferences">
          <CompactTable columns={learnedColumns} rows={learnedRows} />
        </Panel>
        <Panel title="Learning controls" meta="Privacy-first defaults">
          <div className="switch-grid">
            <span>Use local lessons <Toggle checked /></span>
            <span>Review before applying <Toggle checked /></span>
            <span>Share anonymously <Toggle /></span>
            <span>Photo feedback analysis <Toggle /></span>
          </div>
          <DataRow label="Storage" value="Local mock data" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
