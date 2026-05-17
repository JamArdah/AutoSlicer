import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, LockNote, Panel, SegmentControl, Toggle } from "../components/controls";

export function PrivacyPage() {
  return (
    <WorkspaceFrame title="Privacy & AI Data Use" subtitle="Serious setup screen, no uploads enabled" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Analysis mode" meta="Default test profile is privacy-conservative">
          <SegmentControl items={["Text Summary Only", "Full Model AI"]} active="Text Summary Only" />
          <DataRow label="Model files" value="Local only" tone="ok" />
          <DataRow label="Cloud uploads" value="Disabled" tone="ok" />
          <DataRow label="Photo analysis" value="Off by default" />
          <DataRow label="Anonymous feedback" value="Off by default" />
        </Panel>
        <Panel title="Consent state" meta="Mock accepted profile">
          <div className="switch-grid">
            <span>Require setup consent <Toggle checked /></span>
            <span>Allow photo feedback <Toggle /></span>
            <span>Share anonymous failures <Toggle /></span>
            <span>Export prompt report <Toggle /></span>
          </div>
          <LockNote>No personal data or API keys are uploaded in Phase 1.</LockNote>
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
