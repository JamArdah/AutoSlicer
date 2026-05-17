import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

export function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      subtitle="System preferences"
      description="General application settings will live here later. Phase 1 keeps the panel structure polished and believable."
      status="Shell only"
      icon="settings"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">General</div>
              <h3>Application options</h3>
            </div>
            <Badge tone="neutral">Local only</Badge>
          </div>
          <ul className="bullet-list">
            <li>Startup behavior</li>
            <li>Window layout preferences</li>
            <li>Theme behavior</li>
            <li>Local storage diagnostics</li>
          </ul>
        </section>
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Diagnostics</div>
              <h3>Placeholder system state</h3>
            </div>
          </div>
          <div className="field-stack">
            <div className="field-row">
              <span>Frontend</span>
              <strong>React shell</strong>
            </div>
            <div className="field-row">
              <span>Desktop runtime</span>
              <strong>Tauri scaffold</strong>
            </div>
            <div className="field-row">
              <span>Data source</span>
              <strong>Mock data only</strong>
            </div>
          </div>
        </section>
      </div>
    </PlaceholderPage>
  );
}
