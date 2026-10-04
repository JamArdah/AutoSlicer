import { useState } from 'react';
import { useValidation } from './ValidationContext';
import { displaySettingValue } from '../lib/settingValidation';
import { useModelProject, useProjectInput } from './ModelProjectContext';

export function RecommendationReview() {
  const { registry, registryError, review: liveReview, runMock } = useValidation();
  const { historicalReview } = useModelProject();
  const review = liveReview ?? historicalReview;
  const [description, setDescription] = useProjectInput('reviewGoal');
  const [deep, setDeep] = useProjectInput('reviewDeep');
  const [error, setError] = useState('');
  if (!registry) return <p role="alert">Registry unavailable: {registryError}</p>;
  return <section className="validation-workspace" aria-label="Recommendation validation review">
    <p>{registry.testOnly ? 'Offline MockProvider evaluates synthetic test settings. Accepted changes affect this preview only.' : 'Offline recommendations use registry common values. Review them before enabling validated changes in the export dialog. This is not model-specific AI optimization.'}</p>
    <label>Test print goal<input aria-label="Test print goal" value={description} onChange={event => setDescription(event.target.value)}/></label>
    <label className="validation-checkbox"><input type="checkbox" checked={deep} onChange={event => setDeep(event.target.checked)}/>Deep test pass (includes registry conditional/advanced tiers)</label>
    <button type="button" onClick={() => { try { runMock(description, deep, []); setError(''); } catch (reason) { setError(String(reason)); } }}>Run offline mock review</button>
    {error && <p role="alert">{error}</p>}
    {!liveReview && historicalReview && <p role="status">Historical review from {historicalReview.savedAt} · registry {historicalReview.registryVersion}. These results have not been revalidated for the current model, profiles, or overrides. Run again before using them.</p>}
    {!review && <p role="status">Run a review to see accepted, rejected, and skipped settings. Model, profile, or override changes clear the previous result.</p>}
    {review && <>
      <p role="status">Results for: {review.description || 'No test goal'} · {review.deep ? 'Deep test pass' : 'Standard test pass'}. Run again to use edited inputs.</p>
      {review.overrideErrors.map(text => <p className="project-export__error" role="alert" key={text}>{text}</p>)}
      <div className="validation-review-rows">{review.rows.map((row, index) => <article key={`${row.key}:${index}`} data-status={row.status}>
        <header><strong>{registry.byKey.get(row.key)?.display_name ?? row.key}</strong><span>{row.status} · {row.tier ?? 'unregistered'}</span></header>
        <p>Suggested: {displaySettingValue(row.value)} · Preview value: {displaySettingValue(review.settings[row.key])}</p>
        <p>{row.message}</p><small>{row.reason}</small>
      </article>)}</div>
      <details><summary>{review.unknownKeys.length} unregistered base keys preserved unchanged</summary><p>{review.unknownKeys.join(', ') || 'No unregistered keys.'}</p></details>
    </>}
  </section>;
}
