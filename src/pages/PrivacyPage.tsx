import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

export function PrivacyPage() {
  return (
    <PlaceholderPage
      title="Privacy & AI Data Use"
      subtitle="Consent and sharing"
      description="This page keeps the product's privacy-first structure visible, with dense panels for consent and analysis-mode selection."
      status="Default locked"
      icon="shield"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Consent</div>
              <h3>Analysis modes</h3>
            </div>
            <Badge tone="accent">Required later</Badge>
          </div>
          <div className="mode-stack">
            <div className="mode-line">
              <div className="mode-line__title">Full Model AI Analysis</div>
              <div className="mode-line__copy">Best results, but more data exposure in later cloud-enabled phases.</div>
            </div>
            <div className="mode-line">
              <div className="mode-line__title">Text Summary Only</div>
              <div className="mode-line__copy">Keeps the full model local and sends only summaries later.</div>
            </div>
          </div>
        </section>
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Defaults</div>
              <h3>Privacy posture</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>Photo analysis off by default</li>
            <li>Anonymous sharing off by default</li>
            <li>No cloud uploads in Phase 1</li>
          </ul>
        </section>
      </div>
    </PlaceholderPage>
  );
}
