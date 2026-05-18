import { useState } from "react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Field, Panel, SegmentControl, Toggle } from "../components/controls";
import { useMockUI } from "../components/MockUI";

export function OptimizationModesPage() {
  const { showToast } = useMockUI();
  const [mode, setMode] = useState("Balanced");
  const [switches, setSwitches] = useState({
    lowWarp: true,
    cleanWalls: true,
    supports: true,
    lessons: true
  });

  function toggleSwitch(key: keyof typeof switches, value: boolean) {
    setSwitches((current) => ({ ...current, [key]: value }));
    if (key === "supports" && !value && mode === "Surface") {
      showToast("Mock warning: surface mode may need supports for overhangs.", "warn");
    }
  }

  return (
    <WorkspaceFrame title="Optimization Modes" subtitle="Mock strategy controls over the slicer workspace" plateVariant="loaded">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Mode profile" meta="Balanced mode selected for bracket-arm-v04">
          <SegmentControl
            items={["Balanced", "Surface", "Strength", "Fast"]}
            active={mode}
            onChange={(nextMode) => {
              setMode(nextMode);
              if (nextMode === "Fast" && switches.cleanWalls) {
                showToast("Mock warning: Fast mode can conflict with clean outer walls.", "warn");
              } else {
                showToast(`${nextMode} mock mode selected.`, "info");
              }
            }}
          />
          <DataRow label="Quality target" value="High / 82" />
          <DataRow label="Strength target" value="High / 76" />
          <DataRow label="Speed target" value="Medium / 54" />
          <DataRow label="Material use" value="41g test estimate" />
        </Panel>
        <Panel title="Strategy switches" meta="Local mock values">
          <div className="switch-grid">
            <span>Low warp <Toggle checked={switches.lowWarp} onChange={(value) => toggleSwitch("lowWarp", value)} /></span>
            <span>Clean outer walls <Toggle checked={switches.cleanWalls} onChange={(value) => toggleSwitch("cleanWalls", value)} /></span>
            <span>Minimize supports <Toggle checked={switches.supports} onChange={(value) => toggleSwitch("supports", value)} /></span>
            <span>Use feedback lessons <Toggle checked={switches.lessons} onChange={(value) => toggleSwitch("lessons", value)} /></span>
          </div>
          <DataRow label="Mock recommendation" value="3 walls, 25% gyroid, brim enabled" />
          <DataRow label="Estimated print" value="3h 18m" />
          <Field value="No real AI model used" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
