import { dashboardCards } from "../data/mock";
import { PlaceholderPage } from "../components/PlaceholderPage";

export function DashboardPage() {
  return (
    <PlaceholderPage
      title="AutoSlicer Dashboard"
      description="Mock-first overview of connection state, AI mode, privacy mode, and workspace readiness."
      status="Phase 1 shell"
    >
      <div className="grid grid--cards">
        {dashboardCards.map((card) => (
          <article key={card.title} className="panel">
            <div className="panel__header">
              <h3>{card.title}</h3>
            </div>
            <p>{card.body}</p>
          </article>
        ))}
      </div>
    </PlaceholderPage>
  );
}
