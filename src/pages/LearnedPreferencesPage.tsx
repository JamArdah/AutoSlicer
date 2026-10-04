import { WorkspaceFrame } from '../components/SlicerPlate';
import { LocalLessons } from '../components/LocalLibrary';
export function LearnedPreferencesPage() {
  return <WorkspaceFrame title="Learned Preferences" subtitle="Your local lessons; no automatic AI learning" plateVariant="dimmed"><div className="workspace-dock workspace-dock--wide"><LocalLessons/></div></WorkspaceFrame>;
}
