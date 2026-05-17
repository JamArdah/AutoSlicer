import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Panel, SelectField, Toggle } from "../components/controls";
import { settingsRows } from "../data/mock";

export function SettingsPage() {
  return (
    <WorkspaceFrame title="Settings" subtitle="Dense desktop preferences surface" plateVariant="dimmed">
      <div className="settings-window">
        <nav className="settings-window__nav" aria-label="Settings categories">
          <button className="is-active" type="button">General</button>
          <button type="button">Profiles</button>
          <button type="button">AI Routing</button>
          <button type="button">Privacy</button>
          <button type="button">Advanced</button>
        </nav>
        <div className="settings-window__content">
          <Panel title="General settings" meta="Mock preferences">
            {settingsRows.map(([label, value]) => (
              <DataRow label={label} value={value} key={label} />
            ))}
            <DataRow label="Camera control" value="Orbit around selected model" />
            <SelectField value="dark" options={[{ label: "AutoSlicer dark workspace", value: "dark" }]} />
          </Panel>
          <Panel title="Startup and safety" meta="Desktop app behavior">
            <div className="switch-grid">
              <span>Restore last workspace <Toggle checked /></span>
              <span>Show setup on first run <Toggle checked /></span>
              <span>Warn before export <Toggle checked /></span>
              <span>Allow direct printer send <Toggle /></span>
            </div>
          </Panel>
        </div>
      </div>
    </WorkspaceFrame>
  );
}
