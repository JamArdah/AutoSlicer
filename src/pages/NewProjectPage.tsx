import { CheckCircle2 } from "lucide-react";
import { WorkspaceFrame } from "../components/SlicerPlate";
import { DataRow, Panel } from "../components/controls";

export function NewProjectPage() {
  return (
    <WorkspaceFrame title="New Project" subtitle="AI-guided mock setup for bracket-arm-v04.stl">
      <div className="project-floating project-floating--info">
        <Panel title="Model ready" meta="Visual mock, not a real 3D viewer">
          <DataRow label="File" value="bracket-arm-v04.stl" />
          <DataRow label="Purpose" value="Functional load bracket" />
          <DataRow label="Next step" value="Describe the print goal" />
        </Panel>
      </div>
      <div className="plate-toast">
        <CheckCircle2 size={14} />
        Test model centered on the mock plate.
      </div>
    </WorkspaceFrame>
  );
}
