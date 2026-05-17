import { Bot, Boxes, Rotate3D, Upload } from "lucide-react";
import { BuildPlateMock, SettingsGroup, ToolButton } from "../components/controls";

export function NewProjectPage() {
  return (
    <div className="prepare-layout">
      <div className="build-area">
        <div className="canvas-toolbar">
          <div>
            <h1>Prepare mock model</h1>
            <p>Loaded test asset: bracket-arm-v04.stl</p>
          </div>
          <div className="canvas-toolbar__tools">
            <ToolButton icon={Upload} label="Replace model" />
            <ToolButton icon={Rotate3D} label="Lay flat test" disabled />
            <ToolButton icon={Boxes} label="Center on plate" disabled />
            <ToolButton icon={Bot} label="AI orientation mock" disabled />
          </div>
        </div>
        <BuildPlateMock />
      </div>
      <aside className="right-panel prepare-queue">
        <div className="page-title-row">
          <div>
            <h1>AI prep queue</h1>
            <p>Mock recommendations only</p>
          </div>
        </div>
        <SettingsGroup title="Required context">
          <div className="queue-row"><span className="status-dot" /><div><div className="queue-row__title">Printer setup</div><div className="queue-row__meta">Bambu Lab P1S, Cool Plate</div></div><strong>Ready</strong></div>
          <div className="queue-row"><span className="status-dot" /><div><div className="queue-row__title">Model file</div><div className="queue-row__meta">bracket-arm-v04.stl</div></div><strong>Loaded</strong></div>
          <div className="queue-row"><span className="status-dot" /><div><div className="queue-row__title">Print goal</div><div className="queue-row__meta">Functional bracket, low warp</div></div><strong>Set</strong></div>
          <div className="queue-row"><span className="status-dot status-dot--warn" /><div><div className="queue-row__title">Manual overrides</div><div className="queue-row__meta">Ironing disabled, infill 25%</div></div><strong>2 active</strong></div>
        </SettingsGroup>
        <SettingsGroup title="Output">
          <div className="queue-row"><span className="status-dot status-dot--warn" /><div><div className="queue-row__title">3MF export target</div><div className="queue-row__meta">autoslicer_bracket_mock.3mf</div></div><strong>Mock</strong></div>
          <div className="queue-row"><span className="status-dot status-dot--warn" /><div><div className="queue-row__title">Open in Orca</div><div className="queue-row__meta">Disabled in Phase 1</div></div><strong>Locked</strong></div>
        </SettingsGroup>
      </aside>
    </div>
  );
}
