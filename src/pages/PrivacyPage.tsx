import { ControlRow, MockToggle, SegmentedTabs, SettingsGroup, StatusChip } from "../components/controls";

export function PrivacyPage() {
  return (
    <div className="privacy-workspace">
      <section className="privacy-panel">
        <div className="policy-panel">
          <h1>Privacy & AI Data Use</h1>
          <p>
            Test setup profile: Text Summary Only, photo analysis off, anonymous feedback off. No uploads, cloud model calls, or sharing are active.
          </p>
        </div>
        <div className="privacy-grid">
          <SettingsGroup title="Model analysis mode">
            <SegmentedTabs tabs={["Text Summary Only", "Full Model AI Analysis"]} active="Text Summary Only" />
            <ControlRow label="Cloud uploads"><StatusChip tone="ok">Disabled</StatusChip></ControlRow>
            <ControlRow label="Model files"><StatusChip tone="ok">Local only</StatusChip></ControlRow>
            <ControlRow label="Photo analysis"><MockToggle /></ControlRow>
            <ControlRow label="Anonymous feedback"><MockToggle /></ControlRow>
          </SettingsGroup>
          <SettingsGroup title="Setup agreement">
            <ControlRow label="Agreement required"><MockToggle checked /></ControlRow>
            <ControlRow label="Agreement status"><StatusChip tone="ok">Accepted in test profile</StatusChip></ControlRow>
            <ControlRow label="Data mode"><StatusChip tone="ai">More private test mode</StatusChip></ControlRow>
            <ControlRow label="Local deletion"><StatusChip tone="idle">Available later</StatusChip></ControlRow>
          </SettingsGroup>
        </div>
      </section>
    </div>
  );
}
