import { Badge } from "./Badge";
import { Icon } from "./Icon";
import type { ProjectStatus } from "../types";

type TopChromeProps = {
  project: ProjectStatus;
};

export function TopChrome({ project }: TopChromeProps) {
  return (
    <header className="top-chrome">
      <div className="top-chrome__left">
        <div className="window-controls">
          <span className="window-controls__dot" />
          <span className="window-controls__dot" />
          <span className="window-controls__dot" />
        </div>
        <div className="top-chrome__path">
          <Icon name="folder" className="icon icon--small" />
          <span>AutoSlicer</span>
          <span className="top-chrome__slash">/</span>
          <span>{project.projectName}</span>
        </div>
      </div>

      <div className="top-chrome__center">
        <div className="toolbar-tab is-active">
          <Icon name="home" className="icon icon--small" />
          <span>Prepare</span>
        </div>
        <div className="toolbar-tab">
          <Icon name="layout" className="icon icon--small" />
          <span>Preview</span>
        </div>
        <div className="toolbar-tab">
          <Icon name="settings" className="icon icon--small" />
          <span>Device</span>
        </div>
        <div className="toolbar-tab">
          <Icon name="project" className="icon icon--small" />
          <span>Project</span>
        </div>
        <div className="toolbar-tab">
          <Icon name="spark" className="icon icon--small" />
          <span>Calibration</span>
        </div>
      </div>

      <div className="top-chrome__right">
        <Badge tone="accent">MockProvider</Badge>
        <Badge tone="purple">Text Summary Only</Badge>
        <Badge tone="warning">Credits placeholder</Badge>
      </div>
    </header>
  );
}
