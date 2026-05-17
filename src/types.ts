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
};

export type PageMeta = {
  id: PageId;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
};

export type MockProjectStatus = {
  connection: string;
  aiMode: string;
  privacyMode: string;
  credits: string;
  activePreset: string;
};
