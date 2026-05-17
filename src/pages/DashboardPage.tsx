import { Badge } from "../components/Badge";
import { MetricCard } from "../components/MetricCard";
import { PlaceholderPage } from "../components/PlaceholderPage";
import { Icon } from "../components/Icon";
import { dashboardCards, quickStats, workflowChecklist } from "../data/mock";

export function DashboardPage() {
  return (
    <PlaceholderPage
      title="Dashboard"
      subtitle="Workspace overview"
      description="This dashboard is designed like a desktop slicer companion: dense panels, compact status, and strong visual hierarchy."
      status="Phase 1 shell"
      icon="home"
    >
      <div className="dashboard-grid">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Session</div>
              <h3>Current project state</h3>
            </div>
            <Badge tone="warning">Untitled</Badge>
          </div>
          <div className="status-list">
            <div className="status-row">
              <span>Project</span>
              <strong>No model loaded</strong>
            </div>
            <div className="status-row">
              <span>Orca</span>
              <strong>Disconnected</strong>
            </div>
            <div className="status-row">
              <span>AI</span>
              <strong>MockProvider</strong>
            </div>
            <div className="status-row">
              <span>Privacy</span>
              <strong>Text Summary Only</strong>
            </div>
          </div>
        </section>

        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Workflow</div>
              <h3>Phase 1 path</h3>
            </div>
            <Badge tone="neutral">Mock only</Badge>
          </div>
          <div className="workflow-track">
            {workflowChecklist.map((step, index) => (
              <div key={step} className="workflow-step">
                <div className="workflow-step__index">{index + 1}</div>
                <div className="workflow-step__label">{step}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="stats-row">
        {quickStats.map((stat) => (
          <MetricCard key={stat.label} stat={stat} />
        ))}
      </section>

      <section className="grid-3">
        {dashboardCards.map((card, index) => (
          <article className="panel panel--feature" key={card.title}>
            <div className="panel__head">
              <div>
                <div className="panel__eyebrow">00{index + 1}</div>
                <h3>{card.title}</h3>
              </div>
              <Icon name="check" className="icon icon--small icon--good" />
            </div>
            <p>{card.body}</p>
          </article>
        ))}
      </section>
    </PlaceholderPage>
  );
}
