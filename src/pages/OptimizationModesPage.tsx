import { PlaceholderPage } from "../components/PlaceholderPage";

export function OptimizationModesPage() {
  return (
    <PlaceholderPage
      title="Optimization Modes"
      description="Persistent optimization toggles will live here later. Phase 1 shows the structure only."
      status="Mock settings"
    >
      <div className="panel">
        <h3>Example modes</h3>
        <div className="chip-row">
          <span className="chip chip--accent">Max Detail</span>
          <span className="chip chip--accent">Low Waste</span>
          <span className="chip chip--accent">Max Strength</span>
          <span className="chip chip--accent">Fast Print</span>
          <span className="chip chip--accent">Minimal Supports</span>
          <span className="chip chip--accent">Best Surface Finish</span>
          <span className="chip chip--accent">Dimensional Accuracy</span>
          <span className="chip chip--accent">Low Failure Risk</span>
        </div>
      </div>
    </PlaceholderPage>
  );
}
