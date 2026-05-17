import {
  BookOpenCheck,
  Bot,
  FolderClock,
  History,
  Home,
  KeyRound,
  Lock,
  PlugZap,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles
} from "lucide-react";
import type { PageDefinition, SelectOption, TableColumn, TableRow } from "../types";

export const pages: PageDefinition[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", panelTitle: "Session", icon: Home },
  { id: "connect-orca", label: "Connect Orca", shortLabel: "Orca", panelTitle: "Connection", icon: PlugZap },
  { id: "new-project", label: "New Project", shortLabel: "New", panelTitle: "Project", icon: FolderClock },
  { id: "optimization-modes", label: "Optimization Modes", shortLabel: "Modes", panelTitle: "Optimization", icon: SlidersHorizontal },
  { id: "manual-overrides", label: "Manual Overrides", shortLabel: "Overrides", panelTitle: "Overrides", icon: Lock },
  { id: "ai-settings", label: "AI Settings", shortLabel: "AI", panelTitle: "AI Routing", icon: Bot },
  { id: "history", label: "History", shortLabel: "History", panelTitle: "Records", icon: History },
  { id: "learned-preferences", label: "Learned Preferences", shortLabel: "Learned", panelTitle: "Learning", icon: BookOpenCheck },
  { id: "privacy", label: "Privacy & AI Data Use", shortLabel: "Privacy", panelTitle: "Privacy", icon: ShieldCheck },
  { id: "settings", label: "Settings", shortLabel: "Settings", panelTitle: "Preferences", icon: Settings }
];

export const printerOptions: SelectOption[] = [
  { label: "Bambu Lab P1S / 0.4 hardened nozzle", value: "p1s" },
  { label: "Bambu Lab A1 Mini / 0.4 stainless nozzle", value: "a1mini" },
  { label: "Voron 2.4 300 / 0.6 brass nozzle", value: "custom" }
];

export const materialOptions: SelectOption[] = [
  { label: "Overture PLA+ White / 215 C", value: "pla-white" },
  { label: "Polymaker PETG Black / 245 C", value: "petg-black" },
  { label: "Sunlu Silk PLA Blue / 220 C", value: "silk-blue" }
];

export const processOptions: SelectOption[] = [
  { label: "0.20 Standard - balanced", value: "standard" },
  { label: "0.12 Fine Surface - visible parts", value: "surface" },
  { label: "0.28 Draft - fit checks", value: "draft" }
];

export const recentProjects = [
  { name: "bracket-arm-v04.3mf", date: "2026-05-16 18:42", material: "PLA+ White", state: "Ready for Orca review" },
  { name: "gearbox-cover-petg.3mf", date: "2026-05-14 09:18", material: "PETG Black", state: "Good print logged" },
  { name: "miniature-base-012.3mf", date: "2026-05-11 21:06", material: "Matte PLA Gray", state: "Needs support review" },
  { name: "router-fixture-v2.3mf", date: "2026-05-08 15:27", material: "PETG-CF", state: "Draft optimization" },
  { name: "drawer-clip-array.3mf", date: "2026-05-06 11:03", material: "PLA Tough", state: "Warp warning noted" },
  { name: "sensor-mount-a1.3mf", date: "2026-05-04 07:51", material: "ASA Black", state: "Temperature review" }
];

export const overrideColumns: TableColumn[] = [
  { key: "setting", label: "Setting", width: "34%" },
  { key: "value", label: "Manual value", width: "24%" },
  { key: "status", label: "Status", width: "20%" },
  { key: "scope", label: "Scope", width: "22%" }
];

export const overrideRows: TableRow[] = [
  { setting: "Ironing", value: "Disabled", status: "User locked", scope: "Quality" },
  { setting: "Infill Density", value: "25%", status: "User locked", scope: "Strength" },
  { setting: "Support Type", value: "Organic tree", status: "Validated", scope: "Support" },
  { setting: "Outer Wall Speed", value: "65 mm/s", status: "Risk reviewed", scope: "Speed" },
  { setting: "Brim Width", value: "5 mm", status: "Validated", scope: "Adhesion" }
];

export const historyColumns: TableColumn[] = [
  { key: "project", label: "Project", width: "38%" },
  { key: "setup", label: "Setup", width: "24%" },
  { key: "mode", label: "Mode", width: "18%" },
  { key: "feedback", label: "Feedback", width: "20%" }
];

export const historyRows: TableRow[] = [
  { project: "bracket-arm-v04.3mf", setup: "P1S / PLA+ White", mode: "Balanced mock", feedback: "Awaiting print" },
  { project: "gearbox-cover-petg.3mf", setup: "P1S / PETG Black", mode: "Deep mock", feedback: "Good surface" },
  { project: "miniature-base-012.3mf", setup: "A1 Mini / Matte PLA", mode: "Surface mock", feedback: "Support scars" },
  { project: "router-fixture-v2.3mf", setup: "Voron / PETG-CF", mode: "Strength mock", feedback: "Fit passed" },
  { project: "drawer-clip-array.3mf", setup: "P1S / PLA Tough", mode: "Fast mock", feedback: "Corner lift" }
];

export const learnedRows: TableRow[] = [
  { lesson: "Disable ironing for white PLA+ functional parts", source: "3 local prints", action: "Keep" },
  { lesson: "Add 5 mm brim for thin PETG brackets", source: "2 failed adhesion reports", action: "Keep" },
  { lesson: "Prefer organic supports for miniatures", source: "User feedback", action: "Review" },
  { lesson: "Slow outer wall below 70 mm/s on visible faces", source: "Surface rating history", action: "Keep" },
  { lesson: "Warn before using ASA without enclosure note", source: "Material setup note", action: "Edit" }
];

export const learnedColumns: TableColumn[] = [
  { key: "lesson", label: "Local lesson", width: "48%" },
  { key: "source", label: "Source", width: "28%" },
  { key: "action", label: "Action", width: "24%" }
];

export const settingsRows = [
  ["Language", "English"],
  ["Units", "Metric (mm, g)"],
  ["Default page", "New Project"],
  ["Camera style", "Orbit around selected model"],
  ["Theme", "AutoSlicer dark technical"],
  ["Startup behavior", "Restore last mock session"],
  ["Default export folder", "%USERPROFILE%\\Documents\\AutoSlicer\\MockExports"],
  ["Local data mode", "Keep mock history on this PC"]
];
