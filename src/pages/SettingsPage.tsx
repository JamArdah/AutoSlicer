import { PlaceholderPage } from "../components/PlaceholderPage";

export function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      description="General preferences and diagnostics will be added later. Phase 1 keeps this page as a clean placeholder."
      status="Shell only"
    >
      <div className="panel">
        <ul className="bullets">
          <li>Theme and layout preferences</li>
          <li>Startup behavior</li>
          <li>Future diagnostics and local storage options</li>
        </ul>
      </div>
    </PlaceholderPage>
  );
}
