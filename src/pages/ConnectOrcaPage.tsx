import { PlaceholderPage } from "../components/PlaceholderPage";

export function ConnectOrcaPage() {
  return (
    <PlaceholderPage
      title="Connect OrcaSlicer"
      description="Phase 1 only exposes a placeholder surface for future path detection, config reading, and profile scanning."
      status="Stubbed"
    >
      <div className="panel">
        <h3>Planned inputs</h3>
        <ul className="bullets">
          <li>OrcaSlicer application path</li>
          <li>Orca config folder</li>
          <li>Printer, filament, process, and bed plate profiles</li>
        </ul>
      </div>
    </PlaceholderPage>
  );
}
