import { PlaceholderPage } from "../components/PlaceholderPage";

export function AISettingsPage() {
  return (
    <PlaceholderPage
      title="AI Settings"
      description="Provider manager, mock mode, future cloud AI placeholders, and credit scaffolding are reserved for later phases."
      status="MockProvider"
    >
      <div className="grid grid--split">
        <article className="panel">
          <h3>Current mode</h3>
          <p>MockProvider only. No real API calls, keys, or billing are active.</p>
        </article>
        <article className="panel">
          <h3>Reserved controls</h3>
          <ul className="bullets">
            <li>Managed Cloud AI placeholder</li>
            <li>Bring Your Own API Key placeholder</li>
            <li>AutoSlicer Credits placeholder</li>
          </ul>
        </article>
      </div>
    </PlaceholderPage>
  );
}
