import { FolderOpen, Plus } from "lucide-react";
import { recentProjects } from "../data/mock";
import { BuildPlateMock, ProjectTile, ToolButton } from "../components/controls";

export function DashboardPage() {
  return (
    <div className="home-layout">
      <section className="home-actions">
        <button className="home-action" type="button">
          <div className="home-action__icon"><Plus size={22} /></div>
          <div>
            <strong>New Project</strong>
            <span>Start bracket-arm-v04 prep</span>
          </div>
        </button>
        <button className="home-action" type="button">
          <div className="home-action__icon"><FolderOpen size={22} /></div>
          <div>
            <strong>Open Project</strong>
            <span>Load autoslicer_bracket_mock.3mf</span>
          </div>
        </button>
      </section>
      <section className="workspace-split">
        <div className="workspace-main">
          <div className="workspace-heading">
            <h1>Recently opened</h1>
            <ToolButton icon={FolderOpen} label="Browse" disabled />
          </div>
          <div className="project-grid">
            {recentProjects.map((project) => (
              <ProjectTile key={project.name} {...project} />
            ))}
          </div>
        </div>
        <aside className="right-panel">
          <h2>Active session preview</h2>
          <BuildPlateMock compact />
          <div className="panel-note">Test model loaded for mockup: bracket-arm-v04.stl. Export and Orca launch remain disabled in Phase 1.</div>
        </aside>
      </section>
    </div>
  );
}
