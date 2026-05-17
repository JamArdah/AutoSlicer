import type { ReactNode } from "react";
import { Badge } from "./Badge";
import { Icon } from "./Icon";
import { SectionTitle } from "./SectionTitle";
import { PageFrame } from "./PageFrame";

type PlaceholderPageProps = {
  title: string;
  subtitle: string;
  description: string;
  status?: string;
  icon?: "home" | "plug" | "project" | "tune" | "lock" | "ai" | "history" | "learn" | "shield" | "settings";
  children: ReactNode;
};

export function PlaceholderPage({
  title,
  subtitle,
  description,
  status,
  icon = "project",
  children
}: PlaceholderPageProps) {
  return (
    <PageFrame>
      <SectionTitle
        title={title}
        subtitle={subtitle}
        icon={icon}
        action={status ? <Badge tone="accent">{status}</Badge> : undefined}
      />
      <div className="hero-strip">
        <div className="hero-strip__copy">
          <div className="hero-strip__eyebrow">
            <Icon name="spark" className="icon icon--small icon--accent" />
            <span>Mock-first phase</span>
          </div>
          <p>{description}</p>
        </div>
        <div className="hero-strip__callout">
          <div className="hero-strip__callout-title">No real workflow execution yet</div>
          <div className="hero-strip__callout-copy">
            The page is shaped like the final product, but the implementation stays safely placeholder-only.
          </div>
        </div>
      </div>
      {children}
    </PageFrame>
  );
}
