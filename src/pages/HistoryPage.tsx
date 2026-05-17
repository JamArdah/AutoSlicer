import { historyColumns, historyRows, recentProjects } from "../data/mock";
import { CompactTable, ProjectTile } from "../components/controls";

export function HistoryPage() {
  return (
    <div className="history-workspace">
      <section className="history-panel">
        <div className="history-toolbar">
          <div>
            <h1>Recent optimization records</h1>
            <p>Local mock history with realistic test metadata</p>
          </div>
        </div>
        <div className="project-strip">
          {recentProjects.slice(0, 3).map((project) => (
          <ProjectTile key={project.name} {...project} />
          ))}
        </div>
        <CompactTable columns={historyColumns} rows={historyRows} />
      </section>
    </div>
  );
}
