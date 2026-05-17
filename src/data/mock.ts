import type { MockProjectStatus, PageMeta, PageId, SidebarItem } from "../types";

export const sidebarItems: SidebarItem[] = [
  { id: "dashboard", label: "Dashboard", description: "Overview and quick actions" },
  { id: "connect-orca", label: "Connect Orca", description: "Local Orca setup connection" },
  { id: "new-project", label: "New Project", description: "Model upload and workflow entry" },
  { id: "optimization-modes", label: "Optimization Modes", description: "Persistent tuning preferences" },
  { id: "manual-overrides", label: "Manual Overrides", description: "Locked exact values" },
  { id: "ai-settings", label: "AI Settings", description: "Provider and model placeholders" },
  { id: "history", label: "History", description: "Generated project records" },
  { id: "learned-preferences", label: "Learned Preferences", description: "Local learned behavior" },
  { id: "privacy", label: "Privacy & AI Data Use", description: "Consent and model analysis modes" },
  { id: "settings", label: "Settings", description: "App preferences and diagnostics" }
];

export const pageMeta: Record<PageId, PageMeta> = {
  dashboard: {
    id: "dashboard",
    label: "Dashboard",
    eyebrow: "Home",
    title: "AutoSlicer Dashboard",
    description: "A mock-first desktop shell for preparing Orca-ready projects."
  },
  "connect-orca": {
    id: "connect-orca",
    label: "Connect Orca",
    eyebrow: "Setup",
    title: "Connect to OrcaSlicer",
    description: "Placeholder page for local Orca path, config, and profile discovery."
  },
  "new-project": {
    id: "new-project",
    label: "New Project",
    eyebrow: "Workflow",
    title: "New Project",
    description: "Start a model-preparation session and route into the future viewer flow."
  },
  "optimization-modes": {
    id: "optimization-modes",
    label: "Optimization Modes",
    eyebrow: "Preferences",
    title: "Optimization Modes",
    description: "Tune persistent optimization goals that later phases will use."
  },
  "manual-overrides": {
    id: "manual-overrides",
    label: "Manual Overrides",
    eyebrow: "Preferences",
    title: "Manual Overrides",
    description: "Define exact locked values that AI must respect."
  },
  "ai-settings": {
    id: "ai-settings",
    label: "AI Settings",
    eyebrow: "AI",
    title: "AI Settings",
    description: "Mock provider, future provider placeholders, and credit placeholders."
  },
  history: {
    id: "history",
    label: "History",
    eyebrow: "Records",
    title: "History",
    description: "Saved project records, reports, and feedback markers will appear here."
  },
  "learned-preferences": {
    id: "learned-preferences",
    label: "Learned Preferences",
    eyebrow: "Learning",
    title: "Learned Preferences",
    description: "Local preference lessons are surfaced here for user review."
  },
  privacy: {
    id: "privacy",
    label: "Privacy & AI Data Use",
    eyebrow: "Privacy",
    title: "Privacy & AI Data Use",
    description: "Consent, model analysis mode, and sharing preferences."
  },
  settings: {
    id: "settings",
    label: "Settings",
    eyebrow: "System",
    title: "Settings",
    description: "Application preferences and placeholder system diagnostics."
  }
};

export const projectStatus: MockProjectStatus = {
  connection: "Orca connection: not configured",
  aiMode: "AI mode: MockProvider",
  privacyMode: "Privacy mode: Text Summary Only",
  credits: "AutoSlicer Credits: placeholder balance",
  activePreset: "Active preset: Balanced mock profile"
};

export const dashboardCards = [
  {
    title: "Mock workflow ready",
    body: "This shell is intentionally placeholder-only for Phase 1."
  },
  {
    title: "Future integration points",
    body: "Orca interop, AI provider routing, credits, and registry logic remain isolated."
  },
  {
    title: "Status model",
    body: "Top and bottom bars mirror a slicer-style control surface without pretending to slice."
  }
];
