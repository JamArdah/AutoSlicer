import { PlaceholderPage } from "../components/PlaceholderPage";

export function LearnedPreferencesPage() {
  return (
    <PlaceholderPage
      title="Learned Preferences"
      description="Local user lessons will be surfaced here after feedback support lands."
      status="Local only later"
    >
      <div className="panel">
        <ul className="bullets">
          <li>You dislike ironing on PLA prints.</li>
          <li>Your Silk PLA tends to string.</li>
          <li>Tall thin prints on textured PEI need stronger adhesion.</li>
        </ul>
      </div>
    </PlaceholderPage>
  );
}
