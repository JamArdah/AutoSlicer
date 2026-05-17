import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

const modes = [
  { name: "Max Detail", note: "Sharper surfaces, slower output" },
  { name: "Low Waste", note: "Lower material usage" },
  { name: "Max Strength", note: "More robust print strategy" },
  { name: "Fast Print", note: "Higher throughput" },
  { name: "Minimal Supports", note: "Reduce cleanup work" },
  { name: "Best Surface Finish", note: "Reduce visible artifacts" },
  { name: "Dimensional Accuracy", note: "Preserve fit and tolerance" },
  { name: "Low Failure Risk", note: "Favor safer decisions" }
];

export function OptimizationModesPage() {
  return (
    <PlaceholderPage
      title="Optimization Modes"
      subtitle="Persistent preferences"
      description="This page mimics the density of a real slicer settings pane while keeping the logic mocked."
      status="Mock settings"
      icon="tune"
    >
      <section className="panel panel--stack">
        <div className="panel__head">
          <div>
            <div className="panel__eyebrow">Behavioral modes</div>
            <h3>Active optimization goals</h3>
          </div>
          <Badge tone="purple">Editable later</Badge>
        </div>
        <div className="mode-grid">
          {modes.map((mode) => (
            <div className="mode-card" key={mode.name}>
              <div className="mode-card__name">{mode.name}</div>
              <div className="mode-card__note">{mode.note}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid-2">
        <article className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Priority</div>
              <h3>What these modes will steer</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>Layer height and line width</li>
            <li>Wall and infill strategy</li>
            <li>Support decisions</li>
            <li>Seam and surface tradeoffs</li>
          </ul>
        </article>
        <article className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Notes</div>
              <h3>Phase 1 behavior</h3>
            </div>
          </div>
          <p>
            These are only visual placeholders. No logic is applied yet and no registry or AI model is consulted.
          </p>
        </article>
      </section>
    </PlaceholderPage>
  );
}
