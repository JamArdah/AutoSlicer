import type { PageId, PageMeta, ProjectStatus, QuickStat, SidebarItem } from "../types";

export const sidebarItems: SidebarItem[] = [
  { id: "dashboard", label: "Dashboard", description: "Overview and quick actions", badge: "Home" },
  { id: "connect-orca", label: "Connect Orca", description: "Local Orca discovery", badge: "Setup" },
  { id: "new-project", label: "New Project", description: "Model workflow entry", badge: "Flow" },
  { id: "optimization-modes", label: "Optimization Modes", description: "Persistent preferences", badge: "Tune" },
  { id: "manual-overrides", label: "Manual Overrides", description: "Exact-value locks", badge: "Lock" },
  { id: "ai-settings", label: "AI Settings", description: "Mock provider and future routing", badge: "AI" },
  { id: "history", label: "History", description: "Project records", badge: "Log" },
  { id: "learned-preferences", label: "Learned Preferences", description: "Local lessons", badge: "Learn" },
  { id: "privacy", label: "Privacy & AI Data Use", description: "Consent and sharing", badge: "Policy" },
  { id: "settings", label: "Settings", description: "App configuration", badge: "System" }
];

export const pageMeta: Record<PageId, PageMeta> = {
  dashboard: {
    id: "dashboard",
    label: "Dashboard",
    subtitle: "Workspace overview",
    title: "AutoSlicer Dashboard",
    description: "A desktop companion shell for preparing Orca-ready projects. Mock data only in Phase 1."
  },
  "connect-orca": {
    id: "connect-orca",
    label: "Connect Orca",
    subtitle: "Local setup",
    title: "Connect to OrcaSlicer",
    description: "Placeholder surfaces for local app path, config folder, and profile discovery."
  },
  "new-project": {
    id: "new-project",
    label: "New Project",
    subtitle: "Workflow",
    title: "New Project",
    description: "Start a project, inspect the model later, and route through the future print-prep flow."
  },
  "optimization-modes": {
    id: "optimization-modes",
    label: "Optimization Modes",
    subtitle: "Preferences",
    title: "Optimization Modes",
    description: "Persistent optimization toggles will be loaded and refined in a later phase."
  },
  "manual-overrides": {
    id: "manual-overrides",
    label: "Manual Overrides",
    subtitle: "Exact values",
    title: "Manual Overrides",
    description: "Future exact-value locks will be validated and applied around AI suggestions."
  },
  "ai-settings": {
    id: "ai-settings",
    label: "AI Settings",
    subtitle: "Providers",
    title: "AI Settings",
    description: "MockProvider is the only active mode. Managed cloud and BYO-key remain placeholders."
  },
  history: {
    id: "history",
    label: "History",
    subtitle: "Records",
    title: "History",
    description: "Generated projects, reports, and feedback records will appear here later."
  },
  "learned-preferences": {
    id: "learned-preferences",
    label: "Learned Preferences",
    subtitle: "Local learning",
    title: "Learned Preferences",
    description: "User-specific lessons will be visible and editable once feedback is implemented."
  },
  privacy: {
    id: "privacy",
    label: "Privacy & AI Data Use",
    subtitle: "Consent",
    title: "Privacy & AI Data Use",
    description: "Consent and data-use controls are represented here as a polished placeholder."
  },
  settings: {
    id: "settings",
    label: "Settings",
    subtitle: "System",
    title: "Settings",
    description: "General app preferences and placeholder diagnostics."
  }
};

export const projectStatus: ProjectStatus = {
  projectName: "Untitled",
  projectState: "No project loaded",
  connectionState: "Orca not connected",
  aiState: "AI mode: MockProvider",
  privacyState: "Privacy: Text Summary Only",
  creditState: "Credits: placeholder balance"
};

export const quickStats: QuickStat[] = [
  { label: "Projects", value: "0", tone: "accent" },
  { label: "Connection", value: "Offline", tone: "warning" },
  { label: "AI Mode", value: "Mock", tone: "purple" },
  { label: "Privacy", value: "Locked", tone: "neutral" }
];

export const dashboardCards = [
  {
    title: "Phase 1 shell",
    body: "This UI is intentionally mocked, but the layout is shaped like a desktop slicer companion."
  },
  {
    title: "Future pipeline",
    body: "Orca interop, AI provider routing, billing, viewer, and registry systems stay isolated for later phases."
  },
  {
    title: "Workflow readiness",
    body: "The shell is set up to host upload, orientation, optimization, reports, history, and feedback."
  }
];

export const workflowChecklist = [
  "Privacy setup",
  "Connect Orca",
  "Upload model",
  "Inspect and orient later",
  "Choose base setup",
  "Describe print intent",
  "Review recommendations",
  "Generate Orca-ready 3MF later"
];
