import { PlaceholderPage } from "../components/PlaceholderPage";

export function ManualOverridesPage() {
  return (
    <PlaceholderPage
      title="Manual Overrides"
      description="Exact-value locks will be validated and stored in a later phase. Phase 1 only previews the concept."
      status="Locked values later"
    >
      <div className="panel">
        <h3>Examples</h3>
        <ul className="bullets">
          <li>Ironing = Disabled</li>
          <li>Infill Density = 25%</li>
          <li>Nozzle Temperature = exact value entered by user</li>
        </ul>
      </div>
    </PlaceholderPage>
  );
}
