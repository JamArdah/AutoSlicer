import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";
import { Icon } from "../components/Icon";

export function NewProjectPage() {
  return (
    <PlaceholderPage
      title="New Project"
      subtitle="Workflow entry"
      description="This page is laid out like a slicer preparation workspace, but the actual model, viewer, and optimization logic remain intentionally mocked."
      status="Viewer later"
      icon="project"
    >
      <div className="grid-2">
        <section className="panel panel--stack panel--workspace">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Project intake</div>
              <h3>Model and intent</h3>
            </div>
            <Badge tone="accent">Upload pending</Badge>
          </div>

          <div className="workspace-placeholder">
            <div className="workspace-placeholder__grid" />
            <div className="workspace-placeholder__plate">
              <div className="workspace-placeholder__plate-label">Build plate</div>
              <div className="workspace-placeholder__plate-copy">
                A future 3D viewer will sit here with orientation tools, transform handles, and plate controls.
              </div>
            </div>
          </div>

          <div className="inline-actions">
            <button className="primary-button" type="button">
              <Icon name="upload" className="icon icon--small" />
              Add model
            </button>
            <button className="ghost-button" type="button">
              <Icon name="folder" className="icon icon--small" />
              Choose base setup
            </button>
          </div>
        </section>

        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Workflow</div>
              <h3>Preparation steps</h3>
            </div>
            <Badge tone="neutral">Mock only</Badge>
          </div>
          <div className="workflow-track workflow-track--compact">
            <div className="workflow-step">
              <div className="workflow-step__index">1</div>
              <div className="workflow-step__label">Upload STL or 3MF</div>
            </div>
            <div className="workflow-step">
              <div className="workflow-step__index">2</div>
              <div className="workflow-step__label">Inspect in the future viewer</div>
            </div>
            <div className="workflow-step">
              <div className="workflow-step__index">3</div>
              <div className="workflow-step__label">Choose printer, filament, process, and plate</div>
            </div>
            <div className="workflow-step">
              <div className="workflow-step__index">4</div>
              <div className="workflow-step__label">Describe print intent and constraints</div>
            </div>
            <div className="workflow-step">
              <div className="workflow-step__index">5</div>
              <div className="workflow-step__label">Generate a mocked recommendation package</div>
            </div>
          </div>
        </section>
      </div>

      <section className="grid-3">
        <article className="panel panel--feature">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Orientation</div>
              <h3>Keep mine / let AI choose</h3>
            </div>
          </div>
          <p>Later phases will preserve or adjust model transform based on user preference and AI routing.</p>
        </article>
        <article className="panel panel--feature">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Transform</div>
              <h3>Move, rotate, scale</h3>
            </div>
          </div>
          <p>Tooling is reserved, but the screen already feels like a slicer preparation workspace.</p>
        </article>
        <article className="panel panel--feature">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Output</div>
              <h3>Orca-ready project</h3>
            </div>
          </div>
          <p>The final step will be an Orca-ready .3mf and a launch action back into OrcaSlicer.</p>
        </article>
      </section>
    </PlaceholderPage>
  );
}
