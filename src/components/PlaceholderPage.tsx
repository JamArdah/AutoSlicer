import type { ReactNode } from "react";
import { PageFrame } from "./PageFrame";

type PlaceholderPageProps = {
  title: string;
  description: string;
  status?: string;
  children?: ReactNode;
};

export function PlaceholderPage({ title, description, status, children }: PlaceholderPageProps) {
  return (
    <PageFrame>
      <div className="panel panel--hero">
        <div className="panel__header">
          <div>
            <div className="eyebrow">Placeholder</div>
            <h2>{title}</h2>
          </div>
          {status ? <span className="status-pill">{status}</span> : null}
        </div>
        <p className="panel__description">{description}</p>
      </div>

      {children}
    </PageFrame>
  );
}
