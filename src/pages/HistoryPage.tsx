import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

export function HistoryPage() {
  return (
    <PlaceholderPage
      title="History"
      subtitle="Project records"
      description="This panel mirrors the shape of a real desktop log/history view, but remains empty until later phases add persistence."
      status="Empty"
      icon="history"
    >
      <section className="panel panel--stack">
        <div className="panel__head">
          <div>
            <div className="panel__eyebrow">Records</div>
            <h3>Saved projects</h3>
          </div>
          <Badge tone="neutral">0 entries</Badge>
        </div>
        <div className="empty-state">
          <div className="empty-state__title">Nothing saved yet</div>
          <div className="empty-state__copy">
            Once project generation is implemented, each prepared model will appear here with its report and feedback.
          </div>
        </div>
      </section>
    </PlaceholderPage>
  );
}
