import type { MockProjectStatus, PageMeta } from "../types";

type TopBarProps = {
  page: PageMeta;
  status: MockProjectStatus;
};

export function TopBar({ page, status }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__title-block">
        <div className="eyebrow">{page.eyebrow}</div>
        <h1>{page.title}</h1>
        <p>{page.description}</p>
      </div>

      <div className="topbar__chips" aria-label="Project status">
        <span className="chip chip--neutral">{status.connection}</span>
        <span className="chip chip--accent">{status.aiMode}</span>
        <span className="chip chip--neutral">{status.privacyMode}</span>
        <span className="chip chip--warning">{status.credits}</span>
      </div>
    </header>
  );
}
