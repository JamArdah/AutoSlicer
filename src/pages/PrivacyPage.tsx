import { PlaceholderPage } from "../components/PlaceholderPage";

export function PrivacyPage() {
  return (
    <PlaceholderPage
      title="Privacy & AI Data Use"
      description="Consent, privacy mode selection, and data-sharing choices are represented here as mock content."
      status="Default locked"
    >
      <div className="grid grid--split">
        <article className="panel">
          <h3>Analysis modes</h3>
          <ul className="bullets">
            <li>Full Model AI Analysis - Best Results</li>
            <li>Text Summary Only - More Private</li>
          </ul>
        </article>
        <article className="panel">
          <h3>Privacy defaults</h3>
          <ul className="bullets">
            <li>Photo analysis off by default</li>
            <li>Anonymous feedback sharing off by default</li>
            <li>No cloud uploads in MVP shell</li>
          </ul>
        </article>
      </div>
    </PlaceholderPage>
  );
}
