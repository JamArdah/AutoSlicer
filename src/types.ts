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

export type SidebarItem = {
  id: PageId;
  label: string;
  description: string;
  badge?: string;
};

export type PageMeta = {
  id: PageId;
  label: string;
  subtitle: string;
  title: string;
  description: string;
};

export type ProjectStatus = {
  projectName: string;
  projectState: string;
  connectionState: string;
  aiState: string;
  privacyState: string;
  creditState: string;
};

export type QuickStat = {
  label: string;
  value: string;
  tone: "neutral" | "accent" | "purple" | "warning" | "good";
};
