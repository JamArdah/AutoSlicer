import { Badge } from "../components/Badge";
import { PlaceholderPage } from "../components/PlaceholderPage";

const lessons = [
  "You dislike ironing on PLA prints.",
  "Your Silk PLA tends to string.",
  "Tall thin prints on textured PEI need stronger adhesion."
];

export function LearnedPreferencesPage() {
  return (
    <PlaceholderPage
      title="Learned Preferences"
      subtitle="Local learning"
      description="The future app will show local lessons here. For now it is a realistic placeholder for the learning surface."
      status="Local only later"
      icon="learn"
    >
      <div className="grid-2">
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Lessons</div>
              <h3>Known preference examples</h3>
            </div>
            <Badge tone="purple">Editable later</Badge>
          </div>
          <ul className="bullet-list">
            {lessons.map((lesson) => (
              <li key={lesson}>{lesson}</li>
            ))}
          </ul>
        </section>
        <section className="panel panel--stack">
          <div className="panel__head">
            <div>
              <div className="panel__eyebrow">Controls</div>
              <h3>User control model</h3>
            </div>
          </div>
          <ul className="bullet-list">
            <li>Keep</li>
            <li>Edit</li>
            <li>Delete</li>
          </ul>
        </section>
      </div>
    </PlaceholderPage>
  );
}
