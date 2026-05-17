import { ControlRow, MockInput, MockSelect, MockToggle, SegmentedTabs, SettingsGroup, StatusChip } from "../components/controls";

export function AISettingsPage() {
  return (
    <div className="settings-workspace">
      <section className="settings-panel">
        <div className="page-title-row">
          <div>
            <h1>AI Settings</h1>
            <p>Mock provider routing and test credit surfaces</p>
          </div>
        </div>
        <div className="settings-grid">
          <SettingsGroup title="Provider manager">
            <SegmentedTabs tabs={["Mock", "Managed Cloud", "BYO Key", "Local"]} active="Mock" />
            <ControlRow label="Active provider"><StatusChip tone="ai">MockProvider</StatusChip></ControlRow>
            <ControlRow label="Real API calls"><StatusChip tone="ok">Disabled</StatusChip></ControlRow>
            <ControlRow label="API key storage"><MockInput value="No key saved in Phase 1" /></ControlRow>
          </SettingsGroup>
          <SettingsGroup title="Model routes (test)">
            <ControlRow label="Intake"><MockSelect value="mock" options={[{ label: "Mock intake analyst / local rules", value: "mock" }]} /></ControlRow>
            <ControlRow label="Strategy"><MockSelect value="mock" options={[{ label: "Mock strategy planner / balanced profile", value: "mock" }]} /></ControlRow>
            <ControlRow label="Setting value"><MockSelect value="mock" options={[{ label: "Mock setting evaluator / sample registry", value: "mock" }]} /></ControlRow>
            <ControlRow label="Deep pass confirmation"><MockToggle checked /></ControlRow>
          </SettingsGroup>
          <SettingsGroup title="Credits test account">
            <ControlRow label="Balance"><MockInput value="1,240 test credits" /></ControlRow>
            <ControlRow label="Estimated run"><MockInput value="18 test credits" /></ControlRow>
            <ControlRow label="Monthly allowance"><MockInput value="2,500 test credits" /></ControlRow>
            <ControlRow label="Real billing"><StatusChip tone="ok">Disabled</StatusChip></ControlRow>
          </SettingsGroup>
        </div>
      </section>
    </div>
  );
}
