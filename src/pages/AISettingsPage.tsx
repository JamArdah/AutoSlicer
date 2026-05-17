import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Panel, SegmentControl, Toggle } from "../components/controls";
import { providerRows } from "../data/mock";

export function AISettingsPage() {
  return (
    <WorkspaceFrame title="AI Settings" subtitle="Provider routing and credits surfaces remain mock-only" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Provider manager" meta="MockProvider is the only active runtime">
          <SegmentControl items={["Mock", "Managed", "BYO Key", "Local"]} active="Mock" />
          {providerRows.map(([label, value]) => (
            <DataRow label={label} value={value} key={label} />
          ))}
        </Panel>
        <Panel title="Safety controls" meta="No network calls or key persistence">
          <div className="switch-grid">
            <span>Confirm deep pass <Toggle checked /></span>
            <span>Confirm photo analysis <Toggle checked /></span>
            <span>Store API key <Toggle /></span>
            <span>Use cloud AI <Toggle /></span>
          </div>
          <DataRow label="Monthly allowance" value="2,500 test credits" />
          <DataRow label="Actual billing" value="Disabled" tone="ok" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
