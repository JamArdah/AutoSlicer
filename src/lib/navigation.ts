import type { PageId } from "../types";

export const defaultPageId: PageId = "dashboard";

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
