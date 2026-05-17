import { settingsRows } from "../data/mock";
import { ControlRow, MockCheckbox, MockInput, SettingsGroup } from "../components/controls";

export function SettingsPage() {
  return (
    <div className="settings-window">
      <div className="settings-window__title">
        <div>
          <h1>Preferences</h1>
          <p>Dense mock settings surface modeled after desktop slicer preferences</p>
        </div>
      </div>
      <div className="settings-window__body">
        <nav className="settings-window__nav" aria-label="Settings categories">
          <button className="active" type="button">General</button>
          <button type="button">Profiles</button>
          <button type="button">AI Routing</button>
          <button type="button">Privacy</button>
          <button type="button">Advanced</button>
        </nav>
        <div className="settings-window__content">
          <SettingsGroup title="General Settings">
            {settingsRows.map(([label, value]) => (
              <ControlRow label={label} key={label}>
                <MockInput value={value} />
              </ControlRow>
            ))}
          </SettingsGroup>
          <SettingsGroup title="Presets">
            <ControlRow label="Auto sync user presets"><MockCheckbox checked /></ControlRow>
            <ControlRow label="Update built-in presets automatically"><MockCheckbox checked /></ControlRow>
            <ControlRow label="Remember printer configuration"><MockCheckbox checked /></ControlRow>
            <ControlRow label="Show startup screen"><MockCheckbox checked /></ControlRow>
            <ControlRow label="Warn before destructive changes"><MockCheckbox checked /></ControlRow>
          </SettingsGroup>
        </div>
      </div>
    </div>
  );
}
