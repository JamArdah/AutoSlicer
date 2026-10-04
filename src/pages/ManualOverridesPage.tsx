import { ManualOverridesEditor } from '../components/ManualOverridesEditor';
import { RecommendationReview } from '../components/RecommendationReview';

export function ManualOverridesPage() {
  return <section className="validation-page" aria-label="Manual Overrides workspace">
    <h2>Manual Overrides</h2><ManualOverridesEditor/>
    <h2>Offline recommendation review</h2><RecommendationReview/>
  </section>;
}
