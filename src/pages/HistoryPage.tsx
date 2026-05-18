import { useState } from "react";
import { recentProjectGallery } from "../data/mock";
import { useMockUI } from "../components/MockUI";

export function HistoryPage() {
  const { showToast, openModal, confirm } = useMockUI();
  const [projects, setProjects] = useState(recentProjectGallery);

  return (
    <section className="recent-projects-page" aria-label="Recent projects">
      <header className="recent-projects-page__header">
        <h2>Recent projects</h2>
        <button
          type="button"
          onClick={() =>
            confirm("Clear recent projects?", <p>This clears the visible mock history list only. No files are deleted.</p>, () => {
              setProjects([]);
              showToast("Mock recent projects cleared.", "ok");
            })
          }
        >
          Clear all
        </button>
      </header>
      <div className="recent-projects-grid">
        {projects.map((project) => (
          <button
            className="recent-project-card"
            type="button"
            key={project.name}
            onClick={() =>
              openModal({
                title: project.name,
                body: (
                  <div className="mock-project-dialog">
                    <p>Status: {project.status}</p>
                    <p>This project card is mock-only. No 3MF file was opened or scanned.</p>
                  </div>
                ),
                actions: [
                  { label: "View Report", onClick: () => showToast("Mock report preview will be added later.", "info") },
                  { label: "Open 3MF", onClick: () => showToast("Opening 3MF is not implemented in Phase 1.", "warn") },
                  {
                    label: "Give Feedback",
                    onClick: () =>
                      openModal({
                        title: "Mock Print Feedback",
                        body: <FeedbackForm onSubmit={() => showToast("Mock feedback saved locally for this session.", "ok")} />
                      })
                  }
                ]
              })
            }
          >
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
          </button>
        ))}
      </div>
    </section>
  );
}

function FeedbackForm({ onSubmit }: { onSubmit: () => void }) {
  const [rating, setRating] = useState("Good");
  const [tags, setTags] = useState<string[]>([]);
  const feedbackTags = ["Warping", "Supports", "Surface", "Fit"];

  function toggleTag(tag: string) {
    setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  }

  return (
    <div className="feedback-form">
      <div className="segment-control">
        {["Good", "Bad"].map((item) => (
          <button className={rating === item ? "is-active" : ""} type="button" key={item} onClick={() => setRating(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className="ai-chip-row">
        {feedbackTags.map((tag) => (
          <button className={tags.includes(tag) ? "is-active" : ""} type="button" key={tag} onClick={() => toggleTag(tag)}>
            {tag}
          </button>
        ))}
      </div>
      <button className="settings-button" type="button" onClick={onSubmit}>
        Submit mock feedback
      </button>
    </div>
  );
}
