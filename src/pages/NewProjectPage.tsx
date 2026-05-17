import { PlaceholderPage } from "../components/PlaceholderPage";

export function NewProjectPage() {
  return (
    <PlaceholderPage
      title="New Project"
      description="Phase 1 provides the workflow shell that will later host upload, model analysis, and the 3D viewer."
      status="Viewer pending"
    >
      <div className="grid grid--split">
        <article className="panel">
          <h3>Workflow steps</h3>
          <ol className="steps">
            <li>Upload model</li>
            <li>Inspect in 3D</li>
            <li>Choose Orca base setup</li>
            <li>Enter print goal</li>
            <li>Review placeholder recommendations</li>
          </ol>
        </article>
        <article className="panel">
          <h3>Later phase hooks</h3>
          <ul className="bullets">
            <li>Model viewer</li>
            <li>Orientation preference</li>
            <li>Manual transform persistence</li>
            <li>Orca-ready .3mf export</li>
          </ul>
        </article>
      </div>
    </PlaceholderPage>
  );
}
