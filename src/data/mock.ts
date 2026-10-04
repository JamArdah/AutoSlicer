import {
  Bot,
  BrainCircuit,
  ClipboardCheck,
  Download,
  FileClock,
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
import { PlaceOnFaceIcon } from "../components/PlaceOnFaceIcon";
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
  { label: "Scale", icon: Scale3D },
  { label: "Rotate", icon: RotateCcw },
  { label: "Basic lay-flat", icon: PlaceOnFaceIcon }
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

export const recentProjectGallery = [
  {
    name: "bracket-arm-v04.3mf",
    printedAt: "2026-05-16 18:42",
    status: "Ready for Orca review",
    summary: "Functional bracket optimized for strength and clean outer faces.",
    thumbnail: "plate"
  },
  {
    name: "gearbox-cover-petg.3mf",
    printedAt: "2026-05-14 09:18",
    status: "Good print logged",
    summary: "PETG cover tuned for fit, surface quality, and light support cleanup.",
    thumbnail: "case"
  },
  {
    name: "miniature-base-012.3mf",
    printedAt: "2026-05-11 21:06",
    status: "File is missing",
    summary: "Small display base with detail-first settings and support scar notes.",
    thumbnail: "missing"
  },
  {
    name: "router-fixture-v2.3mf",
    printedAt: "2026-05-08 15:27",
    status: "Draft optimization",
    summary: "Workshop fixture adjusted for rigidity and stable plate adhesion.",
    thumbnail: "parts"
  },
  {
    name: "fan-duct-revision.3mf",
    printedAt: "2026-05-03 13:14",
    status: "File is missing",
    summary: "Compact airflow test part with a low-risk support strategy.",
    thumbnail: "missing"
  },
  {
    name: "camera-mount-angle.3mf",
    printedAt: "2026-04-30 11:04",
    status: "Installed successfully",
    summary: "Angled mount checked for dimensional fit and easy install.",
    thumbnail: "bracket"
  },
  {
    name: "drawer-bin-grid.3mf",
    printedAt: "2026-04-26 20:11",
    status: "Stable result",
    summary: "Storage bin with even walls and a clean top edge.",
    thumbnail: "bin"
  },
  {
    name: "desk-hook-v03.3mf",
    printedAt: "2026-04-22 08:09",
    status: "File is missing",
    summary: "Hook revision with a safer bend and better grip surface.",
    thumbnail: "missing"
  },
  {
    name: "nozzle-caddy-test.3mf",
    printedAt: "2026-04-19 08:36",
    status: "Good print logged",
    summary: "Organized nozzle caddy tuned for fit and support-free assembly.",
    thumbnail: "caddy"
  },
  {
    name: "Untitled.3mf",
    printedAt: "2026-04-12 16:52",
    status: "File is missing",
    summary: "Untitled mock record kept for testing the history flow.",
    thumbnail: "missing"
  }
];

export const optimizationChanges = [
  {
    setting: "Outer wall speed",
    value: "Slower outer walls",
    reason: "Keeps visible faces cleaner while the rest of the print can stay efficient."
  },
  {
    setting: "Infill pattern",
    value: "Balanced gyroid infill",
    reason: "Spreads strength evenly without making the model overly heavy."
  },
  {
    setting: "Supports",
    value: "Limited to underside overhangs",
    reason: "Protects the front face from support marks whenever possible."
  },
  {
    setting: "Bed adhesion",
    value: "Light brim enabled",
    reason: "Helps the tall bracket stay planted during the first layers."
  },
  {
    setting: "Travel behavior",
    value: "Stringing-reduction tuning",
    reason: "Reduces wispy travel lines on the test functional model."
  },
  {
    setting: "Layer strategy",
    value: "Balanced detail pass",
    reason: "Keeps accuracy and print time in a beginner-friendly range."
  }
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

export const settingsCategories = [
  { id: "general", label: "General" },
  { id: "orca", label: "OrcaSlicer Connection" },
  { id: "ai-routing", label: "AI & Model Routing" },
  { id: "credits", label: "Credits & Usage" },
  { id: "privacy-data", label: "Privacy & AI Data Use" },
  { id: "manual-overrides", label: "Manual Overrides" },
  { id: "optimization-defaults", label: "Optimization Defaults" },
  { id: "history-feedback", label: "History & Feedback" },
  { id: "advanced", label: "Advanced / Developer" }
] as const;

export const settingsSelectOptions = {
  theme: [
    { label: "Dark", value: "dark" },
    { label: "Light", value: "light" }
  ],
  density: [
    { label: "Comfortable", value: "comfortable" },
    { label: "Compact", value: "compact" },
    { label: "Dense", value: "dense" }
  ],
  accent: [
    { label: "AutoSlicer teal", value: "teal" },
    { label: "Cyan", value: "cyan" },
    { label: "Purple", value: "purple" },
    { label: "Blue", value: "blue" }
  ],
  aiMode: [
    { label: "MockProvider", value: "mock" },
    { label: "Managed Cloud AI placeholder", value: "managed" },
    { label: "Bring Your Own API Key placeholder", value: "byok" },
    { label: "Future Local Model placeholder", value: "local" }
  ],
  plan: [
    { label: "Free Trial", value: "trial" },
    { label: "Basic", value: "basic" },
    { label: "Pro", value: "pro" },
    { label: "Max", value: "max" }
  ],
  creditWarning: [
    { label: "Warn above 500 credits", value: "500" },
    { label: "Warn above 1,000 credits", value: "1000" },
    { label: "Warn above 2,500 credits", value: "2500" },
    { label: "Always warn", value: "always" }
  ],
  modelAnalysis: [
    { label: "Full Model AI Analysis - Best Results", value: "full" },
    { label: "Text Summary Only - More Private", value: "summary" }
  ],
  optimizationDepth: [
    { label: "Standard", value: "standard" },
    { label: "Deep Pass", value: "deep" },
    { label: "Ask every time", value: "ask" }
  ],
  orientation: [
    { label: "Keep user orientation", value: "keep" },
    { label: "Let AI choose", value: "ai" },
    { label: "Ask every time", value: "ask" }
  ],
  support: [
    { label: "Supports allowed", value: "allowed" },
    { label: "Avoid supports", value: "avoid" },
    { label: "Ask every time", value: "ask" }
  ],
  conflict: [
    { label: "Ask me", value: "ask" },
    { label: "Use balanced priority", value: "balanced" },
    { label: "Favor reliability", value: "reliability" }
  ],
  feedbackPrivacy: [
    { label: "Local only", value: "local" },
    { label: "Ask every time", value: "ask" },
    { label: "Share anonymous AI logic errors", value: "logic" }
  ]
};

export const settingsProfileStats = [
  ["Printers", "4"],
  ["Filaments", "12"],
  ["Process profiles", "8"],
  ["Bed plates", "3"]
];

export const settingsRoutingGroups = [
  {
    title: "Standard Optimization",
    rows: [
      ["Intake model", "GPT-5 mini"],
      ["Strategy model", "GPT-5.4 mini"],
      ["Setting Value model", "GPT-5 mini"],
      ["Report model", "GPT-5 mini"],
      ["Feedback model", "GPT-5 mini"]
    ]
  },
  {
    title: "Deep Pass",
    rows: [
      ["Intake model", "GPT-5 mini"],
      ["Strategy model", "GPT-5.4 mini or GPT-5.4"],
      ["Setting Value model", "GPT-5 mini or GPT-5.4 mini"]
    ]
  },
  {
    title: "Max Plan / Premium Deep Pass",
    rows: [
      ["Strategy model", "GPT-5.5"],
      ["High-impact setting model", "GPT-5.5"],
      ["Routine setting model", "GPT-5 mini or GPT-5.4 mini"]
    ]
  }
];

export const settingsCreditUsageColumns: TableColumn[] = [
  { key: "action", label: "Action", width: "34%" },
  { key: "mode", label: "Mode", width: "24%" },
  { key: "credits", label: "Estimated credits", width: "22%" },
  { key: "date", label: "Date", width: "20%" }
];

export const settingsCreditUsageRows: TableRow[] = [
  { action: "Bracket prep", mode: "Standard", credits: "42", date: "2026-05-16" },
  { action: "Miniature review", mode: "Deep mock", credits: "110", date: "2026-05-12" },
  { action: "PETG fit check", mode: "Standard", credits: "36", date: "2026-05-10" }
];

export const settingsManualOverrideColumns: TableColumn[] = [
  { key: "setting", label: "Setting", width: "28%" },
  { key: "value", label: "Value", width: "20%" },
  { key: "status", label: "Status", width: "20%" },
  { key: "permission", label: "AI Permission", width: "32%" }
];

export const settingsManualOverrideRows: TableRow[] = [
  { setting: "Ironing", value: "Disabled", status: "Locked", permission: "AI cannot change" },
  { setting: "Infill Density", value: "25%", status: "Locked", permission: "AI cannot change" }
];

export const settingsOptimizationGoals = [
  "Max Detail",
  "Low Waste",
  "Max Strength",
  "Fast Print",
  "Minimal Supports",
  "Best Surface Finish",
  "Dimensional Accuracy",
  "Low Failure Risk"
];

export const settingsPrivacyStatus = [
  ["Agreed", "Yes"],
  ["Date", "2026-05-17 mock"]
];

export const keyRoundIcon = KeyRound;
export const botIcon = Bot;
export const downloadIcon = Download;
