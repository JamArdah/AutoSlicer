import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

export function AISettingsPage() {
  return (
    <PlaceholderPage
      title="AI Settings"
      subtitle="Providers and modes"
      description="The real product will expose provider routing and credits here. In Phase 1, this is a polished mock settings surface."
      status="MockProvider"
      icon="ai"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Provider</div>
              <h3>Current AI mode</h3>
            </div>
            <Badge tone="accent">Active</Badge>
          </div>
          <div className="field-stack">
            <div className="field-row">
              <span>Provider</span>
              <strong>MockProvider</strong>
            </div>
            <div className="field-row">
              <span>Managed cloud AI</span>
              <strong>Placeholder</strong>
            </div>
            <div className="field-row">
              <span>Bring your own key</span>
              <strong>Placeholder</strong>
            </div>
            <div className="field-row">
              <span>Credits</span>
              <strong>Placeholder balance</strong>
            </div>
          </div>
        </section>

        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Routing</div>
              <h3>Future model slots</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>Intake model</li>
            <li>Strategy model</li>
            <li>Setting value model</li>
            <li>Feedback classifier</li>
            <li>Photo analysis model</li>
          </ul>
        </section>
      </div>
    </PlaceholderPage>
  );
}
