import { WorkspaceFrame } from '../components/SlicerPlate';
import { PrivacyControls } from '../components/LocalDataContext';
export function PrivacyPage() {
  return <WorkspaceFrame title="Privacy & AI Data Use" subtitle="Saved on this device; all uploads disabled" plateVariant="dimmed">
    <div className="workspace-dock workspace-dock--control"><PrivacyControls/></div>
  </WorkspaceFrame>;
}
