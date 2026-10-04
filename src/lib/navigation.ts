import type { PageId } from "../types";

export const defaultPageId: PageId = "new-project";
export function workspacePage(value: PageId): PageId {
  if (value === 'dashboard') return 'new-project';
  if (value === 'ai-settings' || value === 'optimization-modes') return 'settings';
  return value;
}

export function isPageId(value: string): value is PageId {
  return [
    "dashboard",
    "connect-orca",
    "new-project",
    "optimization-modes",
    "manual-overrides",
    "ai-settings",
    "history",
    "learned-preferences",
    "privacy",
    "settings"
  ].includes(value as PageId);
}
