import { useState } from "react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, LockNote, Panel, SegmentControl, Toggle } from "../components/controls";
import { useMockUI } from "../components/MockUI";

export function PrivacyPage() {
  const { showToast } = useMockUI();
  const [mode, setMode] = useState("Text Summary Only");
  const [toggles, setToggles] = useState({
    consent: true,
    photos: false,
    failures: false,
    report: false
  });

  return (
    <WorkspaceFrame title="Privacy & AI Data Use" subtitle="Serious setup screen, no uploads enabled" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Analysis mode" meta="Default test profile is privacy-conservative">
          <SegmentControl
            items={["Text Summary Only", "Full Model AI"]}
            active={mode}
            onChange={(value) => {
              setMode(value);
              showToast(`${value} selected. No upload behavior is active.`, "info");
            }}
          />
          <DataRow label="Model files" value="Local only" tone="ok" />
          <DataRow label="Cloud uploads" value="Disabled" tone="ok" />
          <DataRow label="Photo analysis" value="Off by default" />
          <DataRow label="Anonymous feedback" value="Off by default" />
        </Panel>
        <Panel title="Consent state" meta="Mock accepted profile">
          <div className="switch-grid">
            <span>Require setup consent <Toggle checked={toggles.consent} onChange={(value) => setToggles((current) => ({ ...current, consent: value }))} /></span>
            <span>Allow photo feedback <Toggle checked={toggles.photos} onChange={(value) => setToggles((current) => ({ ...current, photos: value }))} /></span>
            <span>Share anonymous failures <Toggle checked={toggles.failures} onChange={(value) => setToggles((current) => ({ ...current, failures: value }))} /></span>
            <span>Export prompt report <Toggle checked={toggles.report} onChange={(value) => setToggles((current) => ({ ...current, report: value }))} /></span>
          </div>
          <LockNote>No personal data or API keys are uploaded in Phase 1.</LockNote>
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
