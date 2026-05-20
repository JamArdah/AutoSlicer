import type { LucideIcon } from "lucide-react";

export type PageId =
  | "dashboard"
  | "connect-orca"
  | "new-project"
  | "optimization-modes"
  | "manual-overrides"
  | "ai-settings"
  | "history"
  | "learned-preferences"
  | "privacy"
  | "settings";

export type PageDefinition = {
  id: PageId;
  label: string;
  shortLabel: string;
  panelTitle: string;
  group: "workflow" | "setup" | "records" | "system";
  icon: LucideIcon;
};

export type StatusTone = "idle" | "ok" | "warn" | "ai";

export type AppTheme = "dark" | "light";

export type SelectOption = {
  label: string;
  value: string;
};

export type TableColumn = {
  key: string;
  label: string;
  width?: string;
};

export type TableRow = Record<string, string>;

export type WorkflowStep = {
  label: string;
  state: "done" | "active" | "next" | "locked";
};
