import { useState } from "react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { CompactTable, DataRow, Panel, Toggle } from "../components/controls";
import { learnedColumns, learnedRows } from "../data/mock";

export function LearnedPreferencesPage() {
  const [toggles, setToggles] = useState({
    lessons: true,
    review: true,
    share: false,
    photos: false
  });

  return (
    <WorkspaceFrame title="Learned Preferences" subtitle="Local lessons shown as a slicer assistant control surface" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--wide">
        <Panel title="Local lessons" meta="Mock feedback-derived preferences">
          <CompactTable columns={learnedColumns} rows={learnedRows} />
        </Panel>
        <Panel title="Learning controls" meta="Privacy-first defaults">
          <div className="switch-grid">
            <span>Use local lessons <Toggle checked={toggles.lessons} onChange={(value) => setToggles((current) => ({ ...current, lessons: value }))} /></span>
            <span>Review before applying <Toggle checked={toggles.review} onChange={(value) => setToggles((current) => ({ ...current, review: value }))} /></span>
            <span>Share anonymously <Toggle checked={toggles.share} onChange={(value) => setToggles((current) => ({ ...current, share: value }))} /></span>
            <span>Photo feedback analysis <Toggle checked={toggles.photos} onChange={(value) => setToggles((current) => ({ ...current, photos: value }))} /></span>
          </div>
          <DataRow label="Storage" value="Local mock data" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
