import { Filter, FolderOpen, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { materialOptions, pages, printerOptions, processOptions } from "../data/mock";
import type { PageId } from "../types";
import {
  ControlRow,
  IconButton,
  MockCheckbox,
  MockInput,
  MockSelect,
  MockToggle,
  SegmentedTabs,
  SettingsGroup,
  StatusChip
} from "./controls";

export function InspectorPanel({ activePage }: { activePage: PageId }) {
  const page = pages.find((item) => item.id === activePage) ?? pages[0];

  return (
    <aside className="inspector">
      <div className="inspector__titlebar">
        <div className="inspector__title">
          <div>
            <h2>{page.label}</h2>
            <span className="inspector__subtitle">{page.panelTitle} panel / mock data</span>
          </div>
        </div>
        <IconButton icon={SlidersHorizontal} label="Panel options" />
      </div>
      <div className="inspector__body">
        <InspectorContent activePage={activePage} />
      </div>
    </aside>
  );
}

function InspectorContent({ activePage }: { activePage: PageId }) {
  if (activePage === "connect-orca") {
    return (
      <>
        <SettingsGroup title="Orca connection" tools={<IconButton icon={RefreshCw} label="Rescan test profiles" />}>
          <ControlRow label="App path"><MockInput value="C:\\Program Files\\OrcaSlicer\\orca-slicer.exe" /></ControlRow>
          <ControlRow label="Config path"><MockInput value="%APPDATA%\\OrcaSlicer\\user" /></ControlRow>
          <ControlRow label="Profile scan"><StatusChip tone="warn">Mock scan loaded</StatusChip></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Detected profiles">
          <ControlRow label="Printers"><MockInput value="4 test profiles" /></ControlRow>
          <ControlRow label="Filaments"><MockInput value="12 material presets" /></ControlRow>
          <ControlRow label="Processes"><MockInput value="8 process presets" /></ControlRow>
        </SettingsGroup>
      </>
    );
  }

  if (activePage === "manual-overrides") {
    return (
      <>
        <SettingsGroup title="Override editor" tools={<IconButton icon={Search} label="Search settings" />}>
          <ControlRow label="Setting"><MockSelect value="infill" options={[{ label: "Infill Density", value: "infill" }, { label: "Ironing", value: "ironing" }]} /></ControlRow>
          <ControlRow label="Manual value"><MockInput value="25%" /></ControlRow>
          <ControlRow label="Validate"><StatusChip tone="ok">Test value valid</StatusChip></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Rules">
          <ControlRow label="AI can edit"><MockToggle checked={false} /></ControlRow>
          <ControlRow label="Warn on risk"><MockToggle checked /></ControlRow>
          <ControlRow label="Block invalid"><MockToggle checked /></ControlRow>
        </SettingsGroup>
      </>
    );
  }

  if (activePage === "ai-settings") {
    return (
      <>
        <SettingsGroup title="Provider mode">
          <ControlRow label="Current"><StatusChip tone="ai">MockProvider</StatusChip></ControlRow>
          <ControlRow label="Cloud AI"><StatusChip tone="idle">Future mode</StatusChip></ControlRow>
          <ControlRow label="BYO key"><StatusChip tone="idle">Disabled</StatusChip></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Credit guardrails">
          <ControlRow label="Balance"><MockInput value="1,240 test credits" /></ControlRow>
          <ControlRow label="Deep pass confirm"><MockToggle checked /></ControlRow>
          <ControlRow label="Photo confirm"><MockToggle checked /></ControlRow>
        </SettingsGroup>
      </>
    );
  }

  if (activePage === "privacy") {
    return (
      <>
        <SettingsGroup title="Consent">
          <ControlRow label="Agreement"><StatusChip tone="ok">Test consent accepted</StatusChip></ControlRow>
          <ControlRow label="Model mode"><MockSelect value="summary" options={[{ label: "Text Summary Only", value: "summary" }, { label: "Full Model AI Analysis", value: "full" }]} /></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Sharing">
          <ControlRow label="Photo analysis"><MockToggle checked={false} /></ControlRow>
          <ControlRow label="Anonymous feedback"><MockToggle checked={false} /></ControlRow>
          <ControlRow label="Logic error sharing"><MockToggle checked={false} /></ControlRow>
        </SettingsGroup>
      </>
    );
  }

  if (activePage === "settings") {
    return (
      <>
        <SettingsGroup title="General">
          <ControlRow label="Language"><MockSelect value="en" options={[{ label: "English", value: "en" }]} /></ControlRow>
          <ControlRow label="Units"><MockSelect value="metric" options={[{ label: "Metric (mm, g)", value: "metric" }]} /></ControlRow>
          <ControlRow label="Default page"><MockSelect value="new" options={[{ label: "New Project", value: "new" }]} /></ControlRow>
        </SettingsGroup>
        <SettingsGroup title="Startup">
          <ControlRow label="Show setup"><MockToggle checked /></ControlRow>
          <ControlRow label="Restore last page"><MockToggle checked={false} /></ControlRow>
        </SettingsGroup>
      </>
    );
  }

  return (
    <>
      {activePage === "new-project" ? (
        <SettingsGroup title="Project intake">
          <ControlRow label="Model"><MockInput value="bracket-arm-v04.stl" /></ControlRow>
          <ControlRow label="Dimensions"><MockInput value="82.4 x 48.0 x 31.6" unit="mm" /></ControlRow>
          <ControlRow label="Goal"><MockInput value="Functional, low-warp" /></ControlRow>
        </SettingsGroup>
      ) : null}
      <SettingsGroup title="Printer" tools={<IconButton icon={FolderOpen} label="Select profile" />}>
        <ControlRow label="Machine"><MockSelect value="p1s" options={printerOptions} /></ControlRow>
        <ControlRow label="Bed type"><MockSelect value="cool" options={[{ label: "Cool Plate SuperTack", value: "cool" }, { label: "Textured PEI Plate", value: "pei" }]} /></ControlRow>
      </SettingsGroup>
      <SettingsGroup title="Filament" tools={<IconButton icon={Filter} label="Filter profiles" />}>
        <ControlRow label="Slot 1"><MockSelect value="pla-white" options={materialOptions} /></ControlRow>
        <ControlRow label="Slot 2"><MockInput value="PETG black standby" /></ControlRow>
      </SettingsGroup>
      <SettingsGroup title="Process">
        <SegmentedTabs tabs={["Global", "Objects"]} active="Global" />
        <ControlRow label="Profile"><MockSelect value="standard" options={processOptions} /></ControlRow>
        <ControlRow label="Layer height"><MockInput value="0.20" unit="mm" /></ControlRow>
        <ControlRow label="Wall loops"><MockInput value="3" /></ControlRow>
        <ControlRow label="Infill"><MockInput value="25" unit="%" /></ControlRow>
        <ControlRow label="Supports"><MockToggle checked /></ControlRow>
        <ControlRow label="Manual overrides"><MockCheckbox checked={activePage === "manual-overrides"} /></ControlRow>
      </SettingsGroup>
    </>
  );
}
