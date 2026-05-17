import {
  Archive,
  Bot,
  BrainCircuit,
  ClipboardCheck,
  Cog,
  Download,
  FileClock,
  FolderOpen,
  Home,
  KeyRound,
  Lock,
  Move3D,
  PlugZap,
  RotateCcw,
  Scale3D,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload
} from "lucide-react";
import type { PageDefinition, SelectOption, TableColumn, TableRow, WorkflowStep } from "../types";

export const pages: PageDefinition[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", panelTitle: "Workspace Home", group: "workflow", icon: Home },
  { id: "connect-orca", label: "Connect Orca", shortLabel: "Orca", panelTitle: "Orca Setup", group: "setup", icon: PlugZap },
  { id: "new-project", label: "New Project", shortLabel: "Project", panelTitle: "AI Print Setup", group: "workflow", icon: Upload },
  { id: "optimization-modes", label: "Optimization Modes", shortLabel: "Optimize", panelTitle: "Print Strategy", group: "workflow", icon: Sparkles },
  { id: "manual-overrides", label: "Manual Overrides", shortLabel: "Overrides", panelTitle: "Locked Values", group: "workflow", icon: Lock },
  { id: "ai-settings", label: "AI Settings", shortLabel: "AI", panelTitle: "Provider Routing", group: "setup", icon: BrainCircuit },
  { id: "history", label: "History", shortLabel: "History", panelTitle: "Local Records", group: "records", icon: FileClock },
  { id: "learned-preferences", label: "Learned Preferences", shortLabel: "Lessons", panelTitle: "Local Learning", group: "records", icon: ClipboardCheck },
  { id: "privacy", label: "Privacy & AI Data Use", shortLabel: "Privacy", panelTitle: "Consent Controls", group: "system", icon: ShieldCheck },
  { id: "settings", label: "Settings", shortLabel: "Settings", panelTitle: "Preferences", group: "system", icon: Settings }
];

export const workflowTabs = [
  { label: "Prepare", page: "new-project" },
  { label: "Optimize", page: "optimization-modes" },
  { label: "Review", page: "manual-overrides" },
  { label: "Export", page: "dashboard" }
] as const;

export const workflowSteps: WorkflowStep[] = [
  { label: "Upload", state: "done" },
  { label: "Orient", state: "active" },
  { label: "Describe", state: "next" },
  { label: "Optimize", state: "next" },
  { label: "Review", state: "locked" },
  { label: "Export", state: "locked" }
];

export const rightTools = [
  { label: "Move", icon: Move3D },
  { label: "Rotate", icon: RotateCcw },
  { label: "Scale", icon: Scale3D },
  { label: "Lay Flat", icon: Archive },
  { label: "Center", icon: Cog },
  { label: "Reset", icon: RotateCcw },
  { label: "View", icon: FolderOpen }
];

export const printerOptions: SelectOption[] = [
  { label: "Bambu Lab P1S / 0.4 hardened nozzle", value: "p1s" },
  { label: "Bambu Lab A1 Mini / 0.4 stainless nozzle", value: "a1mini" },
  { label: "Voron 2.4 300 / 0.6 brass nozzle", value: "voron" }
];

export const materialOptions: SelectOption[] = [
  { label: "Overture PLA+ White / 215 C", value: "pla-white" },
  { label: "Polymaker PETG Black / 245 C", value: "petg-black" },
  { label: "Bambu PLA Matte Gray / 220 C", value: "matte-gray" }
];

export const processOptions: SelectOption[] = [
  { label: "0.20 Standard - balanced", value: "standard" },
  { label: "0.12 Fine Surface - visible faces", value: "surface" },
  { label: "0.28 Draft - fit checks", value: "draft" }
];

export const setupChecklist = [
  { label: "Model file", value: "bracket-arm-v04.stl", done: true },
  { label: "Printer profile", value: "P1S / 0.4 nozzle", done: true },
  { label: "Material", value: "PLA+ White", done: true },
  { label: "Print purpose", value: "Functional load bracket", done: true },
  { label: "Manual overrides", value: "2 active", done: true }
];

export const assistantMessages = [
  {
    role: "AI",
    text: "I loaded the test bracket and selected a low-warp functional profile. Supports are enabled only for the underside notch."
  },
  {
    role: "You",
    text: "Prioritize strength and clean outer walls. Avoid ironing."
  },
  {
    role: "AI",
    text: "Mock plan ready: 3 walls, 25% gyroid infill, slower outer wall, brim enabled, organic supports."
  }
];

export const recentProjects = [
  { name: "bracket-arm-v04.3mf", date: "2026-05-16 18:42", material: "PLA+ White", state: "Ready for Orca review" },
  { name: "gearbox-cover-petg.3mf", date: "2026-05-14 09:18", material: "PETG Black", state: "Good print logged" },
  { name: "miniature-base-012.3mf", date: "2026-05-11 21:06", material: "Matte PLA Gray", state: "Needs support review" },
  { name: "router-fixture-v2.3mf", date: "2026-05-08 15:27", material: "PETG-CF", state: "Draft optimization" }
];

export const overrideColumns: TableColumn[] = [
  { key: "setting", label: "Setting", width: "30%" },
  { key: "value", label: "Manual value", width: "22%" },
  { key: "status", label: "Validation", width: "22%" },
  { key: "scope", label: "Scope", width: "26%" }
];

export const overrideRows: TableRow[] = [
  { setting: "Ironing", value: "Disabled", status: "Accepted", scope: "Surface finish" },
  { setting: "Infill Density", value: "25%", status: "Accepted", scope: "Strength" },
  { setting: "Support Type", value: "Organic tree", status: "Risk noted", scope: "Support" },
  { setting: "Outer Wall Speed", value: "65 mm/s", status: "Accepted", scope: "Speed" },
  { setting: "Brim Width", value: "5 mm", status: "Accepted", scope: "Adhesion" }
];

export const historyColumns: TableColumn[] = [
  { key: "project", label: "Project", width: "34%" },
  { key: "setup", label: "Setup", width: "28%" },
  { key: "mode", label: "Mode", width: "18%" },
  { key: "feedback", label: "Feedback", width: "20%" }
];

export const historyRows: TableRow[] = [
  { project: "bracket-arm-v04.3mf", setup: "P1S / PLA+ White", mode: "Balanced mock", feedback: "Awaiting print" },
  { project: "gearbox-cover-petg.3mf", setup: "P1S / PETG Black", mode: "Deep mock", feedback: "Good surface" },
  { project: "miniature-base-012.3mf", setup: "A1 Mini / Matte PLA", mode: "Surface mock", feedback: "Support scars" },
  { project: "router-fixture-v2.3mf", setup: "Voron / PETG-CF", mode: "Strength mock", feedback: "Fit passed" }
];

export const learnedColumns: TableColumn[] = [
  { key: "lesson", label: "Local lesson", width: "52%" },
  { key: "source", label: "Source", width: "28%" },
  { key: "action", label: "Action", width: "20%" }
];

export const learnedRows: TableRow[] = [
  { lesson: "Disable ironing for white PLA+ functional parts", source: "3 local prints", action: "Keep" },
  { lesson: "Add 5 mm brim for thin PETG brackets", source: "2 adhesion reports", action: "Keep" },
  { lesson: "Prefer organic supports for miniatures", source: "User feedback", action: "Review" },
  { lesson: "Slow outer wall below 70 mm/s on visible faces", source: "Surface history", action: "Keep" }
];

export const settingsRows = [
  ["Language", "English"],
  ["Units", "Metric (mm, g)"],
  ["Default page", "New Project"],
  ["Camera style", "Orbit around selected model"],
  ["Theme", "AutoSlicer dark workspace"],
  ["Startup behavior", "Restore last mock session"],
  ["Local data mode", "Keep mock history on this PC"]
];

export const providerRows = [
  ["Active provider", "MockProvider / local rules"],
  ["Real API calls", "Disabled"],
  ["Credit balance", "1,240 test credits"],
  ["Estimated optimization", "18 test credits"],
  ["Model route", "Mock intake -> mock strategy -> mock report"]
];

export const connectionRows = [
  ["Application", "C:\\Program Files\\OrcaSlicer\\orca-slicer.exe"],
  ["Config folder", "%APPDATA%\\OrcaSlicer\\user"],
  ["Printer profiles", "4 test profiles"],
  ["Filament presets", "12 material presets"],
  ["Process presets", "8 process presets"],
  ["Last scan", "2026-05-17 14:32 test scan"]
];

export const keyRoundIcon = KeyRound;
export const botIcon = Bot;
export const downloadIcon = Download;
