import { WorkspaceFrame } from "../components/SlicerPlate";
import { CompactTable, Panel } from "../components/controls";
import { historyColumns, historyRows, recentProjects } from "../data/mock";

export function HistoryPage() {
  return (
    <WorkspaceFrame title="History" subtitle="Compact local mock records" plateVariant="dimmed">
      <div className="workspace-dock workspace-dock--wide">
        <Panel title="Recent sessions" meta="Desktop list instead of dashboard metrics">
          <div className="history-strip">
            {recentProjects.slice(0, 3).map((project) => (
              <div className="history-card" key={project.name}>
                <span />
                <strong>{project.name}</strong>
                <small>{project.material} / {project.state}</small>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Optimization records" meta="Local mock rows">
          <CompactTable columns={historyColumns} rows={historyRows} />
        </Panel>
      </div>
    </WorkspaceFrame>
  );
}
