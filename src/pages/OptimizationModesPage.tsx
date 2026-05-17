import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Field, Panel, SegmentControl, Toggle } from "../components/controls";

export function OptimizationModesPage() {
  return (
    <WorkspaceFrame title="Optimization Modes" subtitle="Mock strategy controls over the slicer workspace" plateVariant="loaded">
      <div className="workspace-dock workspace-dock--control">
        <Panel title="Mode profile" meta="Balanced mode selected for bracket-arm-v04">
          <SegmentControl items={["Balanced", "Surface", "Strength", "Fast"]} active="Balanced" />
          <DataRow label="Quality target" value="High / 82" />
          <DataRow label="Strength target" value="High / 76" />
          <DataRow label="Speed target" value="Medium / 54" />
          <DataRow label="Material use" value="41g test estimate" />
        </Panel>
        <Panel title="Strategy switches" meta="Local mock values">
          <div className="switch-grid">
            <span>Low warp <Toggle checked /></span>
            <span>Clean outer walls <Toggle checked /></span>
            <span>Minimize supports <Toggle checked /></span>
            <span>Use feedback lessons <Toggle checked /></span>
          </div>
          <DataRow label="Mock recommendation" value="3 walls, 25% gyroid, brim enabled" />
          <DataRow label="Estimated print" value="3h 18m" />
          <Field value="No real AI model used" />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
