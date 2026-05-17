import { ControlRow, MockInput, MockToggle, SegmentedTabs, SettingsGroup } from "../components/controls";

export function OptimizationModesPage() {
  return (
    <div className="settings-workspace">
      <section className="settings-panel">
        <div className="page-title-row">
          <div>
            <h1>Optimization Modes</h1>
            <p>Mock tradeoff presets for the loaded bracket test model</p>
          </div>
        </div>
        <div className="settings-grid">
          <SettingsGroup title="Optimization mode profile">
            <SegmentedTabs tabs={["Balanced", "Surface", "Strength", "Fast"]} active="Balanced" />
            <ControlRow label="Max detail"><MockToggle checked /></ControlRow>
            <ControlRow label="Best surface finish"><MockToggle checked /></ControlRow>
            <ControlRow label="Low waste"><MockToggle /></ControlRow>
            <ControlRow label="Minimal supports"><MockToggle checked /></ControlRow>
            <ControlRow label="Low failure risk"><MockToggle checked /></ControlRow>
          </SettingsGroup>
          <SettingsGroup title="Mock tradeoff weights">
            <ControlRow label="Quality"><MockInput value="High / 82" /></ControlRow>
            <ControlRow label="Speed"><MockInput value="Medium / 54" /></ControlRow>
            <ControlRow label="Strength"><MockInput value="High / 76" /></ControlRow>
            <ControlRow label="Material use"><MockInput value="Conservative / 41g" /></ControlRow>
            <ControlRow label="Estimated time"><MockInput value="3h 18m test estimate" /></ControlRow>
          </SettingsGroup>
        </div>
      </section>
    </div>
  );
}
