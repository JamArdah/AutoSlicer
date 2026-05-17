import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";
import { Icon } from "../components/Icon";

export function ConnectOrcaPage() {
  return (
    <PlaceholderPage
      title="Connect Orca"
      subtitle="Local setup"
      description="This page reserves the future Orca discovery flow, local config path selection, and profile scanning. For Phase 1 it is only a polished placeholder."
      status="Stubbed"
      icon="plug"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Connection</div>
              <h3>OrcaSlicer location</h3>
            </div>
            <Badge tone="neutral">Not configured</Badge>
          </div>
          <div className="field-stack">
            <div className="field-row">
              <span>Application path</span>
              <strong>Not set</strong>
            </div>
            <div className="field-row">
              <span>Config folder</span>
              <strong>Not set</strong>
            </div>
            <div className="field-row">
              <span>Profile scan</span>
              <strong>Waiting for implementation</strong>
            </div>
          </div>
          <div className="inline-actions">
            <button className="ghost-button" type="button">
              <Icon name="folder" className="icon icon--small" />
              Locate OrcaSlicer
            </button>
            <button className="primary-button" type="button">
              <Icon name="refresh" className="icon icon--small" />
              Rescan profiles
            </button>
          </div>
        </section>

        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Plan</div>
              <h3>What this will eventually read</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>Printer profiles</li>
            <li>Filament profiles</li>
            <li>Process profiles</li>
            <li>Bed plate options</li>
            <li>Local configuration metadata</li>
          </ul>
        </section>
      </div>
    </PlaceholderPage>
  );
}
