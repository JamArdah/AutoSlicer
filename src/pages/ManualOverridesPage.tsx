import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

const overrides = [
  { setting: "Ironing", value: "Disabled" },
  { setting: "Infill Density", value: "25%" },
  { setting: "Support Enabled", value: "Exact value later" }
];

export function ManualOverridesPage() {
  return (
    <PlaceholderPage
      title="Manual Overrides"
      subtitle="Exact-value locks"
      description="The final product will validate exact values before saving. Phase 1 only shows the structure and visual density."
      status="Locked values later"
      icon="lock"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Overrides</div>
              <h3>Examples</h3>
            </div>
            <Badge tone="warning">Mock only</Badge>
          </div>
          <div className="override-list">
            {overrides.map((item) => (
              <div className="override-row" key={item.setting}>
                <div className="override-row__setting">{item.setting}</div>
                <div className="override-row__value">{item.value}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Rule</div>
              <h3>How this will behave later</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>User enters the exact locked value</li>
            <li>AI can see it but cannot change it</li>
            <li>Validation blocks impossible values</li>
            <li>Risky values are warned before save</li>
          </ul>
        </section>
      </div>
    </PlaceholderPage>
  );
}
