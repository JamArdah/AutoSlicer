import { useState } from "react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Panel, SegmentControl, Toggle } from "../components/controls";
import { useMockUI } from "../components/MockUI";
import { providerRows } from "../data/mock";

export function AISettingsPage() {
  const { showToast } = useMockUI();
  const [provider, setProvider] = useState("Mock");
  const [toggles, setToggles] = useState({
    deep: true,
    photo: true,
    key: false,
    cloud: false
  });

  return (
    <WorkspaceFrame title="AI Settings" subtitle="Provider routing and credits surfaces remain mock-only" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Provider manager" meta="MockProvider is the only active runtime">
          <SegmentControl
            items={["Mock", "Managed", "BYO Key", "Local"]}
            active={provider}
            onChange={(value) => {
              setProvider(value);
              showToast(value === "Mock" ? "MockProvider selected. No API calls are made." : `${value} is a placeholder provider only.`, "warn");
            }}
          />
          {providerRows.map(([label, value]) => (
            <DataRow label={label} value={value} key={label} />
          ))}
        </Panel>
        <Panel title="Safety controls" meta="No network calls or key persistence">
          <div className="switch-grid">
            <span>Confirm deep pass <Toggle checked={toggles.deep} onChange={(value) => setToggles((current) => ({ ...current, deep: value }))} /></span>
            <span>Confirm photo analysis <Toggle checked={toggles.photo} onChange={(value) => setToggles((current) => ({ ...current, photo: value }))} /></span>
            <span>Store API key <Toggle checked={toggles.key} onChange={() => showToast("API key storage is disabled in MVP.", "warn")} /></span>
            <span>Use cloud AI <Toggle checked={toggles.cloud} onChange={() => showToast("Cloud AI calls are disabled in Phase 1.", "warn")} /></span>
          </div>
          <DataRow label="Monthly allowance" value="2,500 test credits" />
          <DataRow label="Actual billing" value="Disabled" tone="ok" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
