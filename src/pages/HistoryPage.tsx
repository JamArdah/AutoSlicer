import { recentProjectGallery } from "../data/mock";

export function HistoryPage() {
  return (
    <section className="recent-projects-page" aria-label="Recent projects">
      <header className="recent-projects-page__header">
        <h2>Recent projects</h2>
        <button type="button">Clear all</button>
      </header>
      <div className="recent-projects-grid">
        {recentProjectGallery.map((project) => (
          <article className="recent-project-card" key={project.name}>
            <div className={`recent-project-card__thumb recent-project-card__thumb--${project.thumbnail}`}>
              {project.thumbnail === "missing" ? (
                <div className="missing-project-mark" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <i />
                </div>
              ) : (
                <div className="mock-model-preview" aria-hidden="true" />
              )}
            </div>
            <h3>{project.name}</h3>
            <p>{project.status}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
