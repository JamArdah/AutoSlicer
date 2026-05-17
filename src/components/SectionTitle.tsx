import type { ReactNode } from "react";
import { Icon } from "./Icon";

type SectionTitleProps = {
  title: string;
  subtitle?: string;
  icon?: "home" | "plug" | "project" | "tune" | "lock" | "ai" | "history" | "learn" | "shield" | "settings";
  action?: ReactNode;
};

export function SectionTitle({ title, subtitle, icon, action }: SectionTitleProps) {
  return (
    <div className="section-title">
      <div className="section-title__left">
        {icon ? <Icon name={icon} className="icon icon--small icon--accent" /> : null}
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="section-title__action">{action}</div> : null}
    </div>
  );
}
