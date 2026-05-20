import { useState, type ChangeEvent, type CSSProperties } from "react";
import { Download, MessageSquareText, SlidersHorizontal, Star, Upload } from "lucide-react";
import { optimizationChanges, recentProjectGallery } from "../data/mock";
import { useMockUI } from "../components/MockUI";

type RecentProject = (typeof recentProjectGallery)[number];
type CoverKind = RecentProject["thumbnail"];

let visibleHistoryProjects: RecentProject[] = recentProjectGallery;

export function HistoryPage() {
  const { showToast, openModal, confirm } = useMockUI();
  const [projects, setProjects] = useState(visibleHistoryProjects);

  function updateProjects(nextProjects: RecentProject[]) {
    visibleHistoryProjects = nextProjects;
    setProjects(nextProjects);
  }

  function handleOpenProject(project: RecentProject) {
    openModal({
      title: "Project details",
      body: (
        <HistoryProjectDetail
          project={project}
          onLoad3mf={() =>
            openModal({
              title: `Load 3MF - ${project.name}`,
              body: (
                <div className="history-status-modal">
                  <p>This is a placeholder load action. AutoSlicer does not open real 3MF files yet.</p>
                  <p>The file would be handed off to OrcaSlicer in a later phase.</p>
                </div>
              )
            })
          }
          onViewOptimized={() =>
            openModal({
              title: `Optimized setting changes - ${project.name}`,
              body: <OptimizationSummary project={project} />
            })
          }
          onLeaveFeedback={() =>
            openModal({
              title: `Leave feedback - ${project.name}`,
              body: (
                <FeedbackForm
                  project={project}
                  onSubmit={(message) =>
                    openModal({
                      title: "Feedback saved",
                      body: (
                        <div className="history-status-modal">
                          <p>{message}</p>
                          <p>Thanks for helping improve the mock AI workflow.</p>
                        </div>
                      )
                    })
                  }
                />
              )
            })
          }
        />
      )
    });
  }

  return (
    <section className="recent-projects-page" aria-label="Recent projects">
      <header className="recent-projects-page__header">
        <h2>Recent projects</h2>
        <button
          type="button"
          onClick={() =>
            confirm("Clear recent projects?", <p>This clears the visible mock history list only. No files are deleted.</p>, () => {
              updateProjects([]);
              showToast("Mock recent projects cleared.", "ok");
            })
          }
        >
          Clear all
        </button>
      </header>

      <div className="recent-projects-grid">
        {projects.map((project) => (
          <button className="recent-project-card" type="button" key={project.name} onClick={() => handleOpenProject(project)}>
            <div className={`recent-project-card__photo recent-project-card__photo--${project.thumbnail}`}>
              <div className="recent-project-card__photo-rim" aria-hidden="true" />
              <ProjectCoverPhoto kind={project.thumbnail} />
            </div>
            <div className="recent-project-card__meta">
              <div className="recent-project-card__title-row">
                <h3>{project.name}</h3>
                <span>{project.printedAt}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function HistoryProjectDetail({
  project,
  onLoad3mf,
  onViewOptimized,
  onLeaveFeedback
}: {
  project: RecentProject;
  onLoad3mf: () => void;
  onViewOptimized: () => void;
  onLeaveFeedback: () => void;
}) {
  return (
    <div className="history-detail">
      <div className={`history-detail__photo history-detail__photo--${project.thumbnail}`}>
        <div className="recent-project-card__photo-rim" aria-hidden="true" />
        <ProjectCoverPhoto kind={project.thumbnail} />
      </div>
      <div className="history-detail__meta">
        <div className="history-detail__identity">
          <h3>{project.name}</h3>
          <span>Printed {project.printedAt}</span>
        </div>
        <div className="history-detail__actions">
          <button type="button" className="history-detail__action" onClick={onLoad3mf}>
            <Download size={15} />
            <span>Load 3MF</span>
          </button>
          <button type="button" className="history-detail__action" onClick={onViewOptimized}>
            <SlidersHorizontal size={15} />
            <span>View optimized setting</span>
          </button>
          <button type="button" className="history-detail__action history-detail__action--accent" onClick={onLeaveFeedback}>
            <MessageSquareText size={15} />
            <span>Leave feedback</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function OptimizationSummary({ project }: { project: RecentProject }) {
  return (
    <div className="history-summary-modal">
      <p>These are the mock AI adjustments from the first optimization pass for {project.name}.</p>
      <div className="history-summary-list">
        {optimizationChanges.map((change) => (
          <article key={change.setting} className="history-summary-item">
            <div className="history-summary-item__head">
              <strong>{change.setting}</strong>
              <span>{change.value}</span>
            </div>
            <p>{change.reason}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function FeedbackForm({ project, onSubmit }: { project: RecentProject; onSubmit: (message: string) => void }) {
  const [rating, setRating] = useState(5);
  const [description, setDescription] = useState("");
  const [photoName, setPhotoName] = useState("");
  const needsPhoto = rating <= 2;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoName(file ? file.name : "");
  }

  function handleSubmit() {
    const helper = needsPhoto
      ? photoName
        ? "Mock feedback saved with a photo note."
        : "Mock feedback saved. A photo would help improve the AI later."
      : "Mock feedback saved locally for this session.";

    onSubmit(helper);
  }

  return (
    <div className="history-feedback-modal">
      <div className="history-feedback-modal__project">
        <strong>{project.name}</strong>
        <span>{project.printedAt}</span>
      </div>

      <div className="history-feedback-rating" aria-label="Star rating">
        {Array.from({ length: 5 }, (_, index) => {
          const value = index + 1;
          return (
            <button
              key={value}
              type="button"
              className={value <= rating ? "is-active" : ""}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
            >
              <Star size={16} fill={value <= rating ? "currentColor" : "none"} />
            </button>
          );
        })}
      </div>
      <p className="history-feedback-modal__hint">Tell AutoSlicer what worked, what failed, and what should improve on the next pass.</p>

      <label className="history-feedback-modal__field">
        <span>Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Example: The fit was good, but the first layers curled slightly and the support marks were too visible."
        />
      </label>

      {needsPhoto ? (
        <div className="history-feedback-photo">
          <strong>Bad rating? Add a photo if you can.</strong>
          <p>A photo helps AutoSlicer learn what went wrong and improve the mock AI feedback flow.</p>
          <label className="history-feedback-photo__upload">
            <Upload size={14} />
            <span>{photoName || "Choose photo"}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} />
          </label>
        </div>
      ) : null}

      <button className="history-feedback-submit" type="button" onClick={handleSubmit}>
        <span>Submit feedback</span>
      </button>
    </div>
  );
}

function ProjectCoverPhoto({ kind }: { kind: CoverKind }) {
  if (kind === "missing") {
    return (
      <svg className="history-cover-art history-cover-art--missing" viewBox="0 0 220 220" aria-hidden="true">
        <rect width="220" height="220" rx="12" />
        <path d="M54 95c19-18 41-18 60 0 14 13 27 14 44 2" />
        <path d="M42 121c19-13 45-13 64 0 19 13 43 13 70 0" />
        <path d="M57 150c28 12 58 12 90 0" />
        <circle cx="165" cy="52" r="13" />
        <path d="M146 102c17-6 28-2 34 10-14 5-25 2-34-10Z" />
      </svg>
    );
  }

  return (
    <svg className={`history-cover-art history-cover-art--${kind}`} viewBox="0 0 220 220" aria-hidden="true">
      <defs>
        <linearGradient id={`${kind}-plate`} x1="42" x2="178" y1="163" y2="184" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e8edf0" />
          <stop offset="0.55" stopColor="#aeb8bd" />
          <stop offset="1" stopColor="#68747b" />
        </linearGradient>
        <linearGradient id={`${kind}-model`} x1="94" x2="132" y1="58" y2="151" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f5f7f8" />
          <stop offset="0.55" stopColor="#8f9aa0" />
          <stop offset="1" stopColor="#11181d" />
        </linearGradient>
        <filter id={`${kind}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="12" stdDeviation="9" floodColor="#000000" floodOpacity="0.34" />
        </filter>
      </defs>
      <rect className="history-cover-art__bg" width="220" height="220" rx="12" />
      <ellipse className="history-cover-art__glow" cx="158" cy="51" rx="18" ry="18" />
      <g className="history-cover-art__plate" filter={`url(#${kind}-shadow)`}>
        <path d="M28 169 91 143c7-3 17-3 24 0l77 29-59 31c-8 4-20 4-28 1L28 169Z" fill={`url(#${kind}-plate)`} />
        <path d="M28 169 91 143c7-3 17-3 24 0l77 29" />
        <path d="M42 177 105 151c5-2 12-2 17 0l55 21" />
        <path d="M55 185 111 162c4-2 10-2 14 0l37 14" />
      </g>
      <CoverModel kind={kind} />
    </svg>
  );
}

function CoverModel({ kind }: { kind: Exclude<CoverKind, "missing"> }) {
  const modelStyle = { "--cover-model-fill": `url(#${kind}-model)` } as CSSProperties;

  switch (kind) {
    case "plate":
      return (
        <g className="history-cover-art__model history-cover-art__model--plate" filter="url(#plate-shadow)" style={modelStyle}>
          <path d="M82 102c-7-19 6-38 26-38 11 0 19 5 23 14 13-1 24 9 24 22 0 10-6 18-16 22 1 12-9 23-22 23-8 0-15-4-19-10-11 4-24-3-25-16-1-7 3-13 9-17Z" />
          <path d="M96 97c9 5 18 6 27 2" />
          <path d="M105 118c8 7 18 9 30 5" />
        </g>
      );
    case "case":
      return (
        <g className="history-cover-art__model history-cover-art__model--case" filter="url(#case-shadow)" style={modelStyle}>
          <rect x="63" y="84" width="94" height="56" rx="12" />
          <rect x="76" y="94" width="23" height="18" rx="6" />
          <path d="M65 122h90" />
          <path d="M112 92h27" />
        </g>
      );
    case "parts":
      return (
        <g className="history-cover-art__model history-cover-art__model--parts" filter="url(#parts-shadow)" style={modelStyle}>
          <path d="M80 126h62l12 28H91l-11-28Z" />
          <circle cx="96" cy="103" r="13" />
          <circle cx="132" cy="103" r="13" />
          <rect x="73" y="148" width="20" height="12" rx="3" />
          <rect x="145" y="146" width="16" height="15" rx="3" />
          <rect x="108" y="162" width="22" height="10" rx="3" />
        </g>
      );
    case "bracket":
      return (
        <g className="history-cover-art__model history-cover-art__model--bracket" filter="url(#bracket-shadow)" style={modelStyle}>
          <path d="M82 72h58c9 0 16 7 16 16v65h-25v-44H91v44H66V88c0-9 7-16 16-16Z" />
          <circle cx="111" cy="92" r="11" />
          <path d="M72 153h90" />
        </g>
      );
    case "bin":
      return (
        <g className="history-cover-art__model history-cover-art__model--bin" filter="url(#bin-shadow)" style={modelStyle}>
          <path d="M62 91h96l-8 58H70l-8-58Z" />
          <path d="M72 104h76" />
          <path d="M87 115v27" />
          <path d="M111 115v27" />
          <path d="M135 115v27" />
        </g>
      );
    case "caddy":
    default:
      return (
        <g className="history-cover-art__model history-cover-art__model--caddy" filter="url(#caddy-shadow)" style={modelStyle}>
          <path d="M79 152c10-22 53-22 64 0l-8 18H87l-8-18Z" />
          <rect x="94" y="64" width="34" height="93" rx="14" />
          <path d="M100 77c8 5 15 5 22 0" />
          <path d="M99 97c8 5 17 5 25 0" />
          <path d="M98 118c8 5 17 5 26 0" />
        </g>
      );
  }
}
