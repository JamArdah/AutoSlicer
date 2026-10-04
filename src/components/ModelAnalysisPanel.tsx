import { useModelProject } from './ModelProjectContext';

export function ModelAnalysisPanel() {
  const { analysis, retryAnalysis } = useModelProject();
  if (analysis.status === 'idle') return null;
  if (analysis.status === 'running') return <p className="model-analysis-status" role="status">Analyzing current geometry locally…</p>;
  if (!analysis.result) return <div className="model-analysis-status"><p role="status">Limited analysis available. {analysis.message}</p><button onClick={retryAnalysis}>Retry model analysis</button></div>;
  const r = analysis.result, format = (n: number | null, unit: string) => n == null ? 'Unavailable' : `${Number(n.toFixed(2)).toLocaleString()} ${unit}`;
  return <details className="model-analysis" aria-label="Offline model analysis">
    <summary>Model analysis · {r.shellCount == null || r.overhangAreaMm2 == null ? 'limited checks' : r.warnings.length ? `${r.warnings.length} warning${r.warnings.length === 1 ? '' : 's'}` : 'checks complete'}</summary>
    <p>Local, advisory checks of the current transform. {r.traits.join(' · ')}</p>
    <dl>
      <div><dt>Shell volume</dt><dd>{format(r.volumeMm3 == null ? null : r.volumeMm3 / 1000, 'cm³')}</dd></div>
      <div><dt>Surface</dt><dd>{format(r.surfaceAreaMm2, 'mm²')}</dd></div>
      <div><dt>Bed contact</dt><dd>{format(r.bedContactMm2, 'mm²')}</dd></div>
      <div><dt>Overhang area</dt><dd>{format(r.overhangAreaMm2, 'mm²')}</dd></div>
      <div><dt>Shells</dt><dd>{r.shellCount ?? 'Unavailable'}</dd></div>
      <div><dt>Sampled thickness</dt><dd>{format(r.minimumSampledThicknessMm, 'mm')}</dd></div>
      <div><dt>Wall samples</dt><dd>{r.thicknessSamples} / up to 256</dd></div>
      <div><dt>Nozzle reference</dt><dd>{format(r.nozzleReferenceMm, 'mm')}</dd></div>
    </dl>
    {!r.warnings.length && <p>No issues found by these checks. This does not certify printability or exclude smaller defects.</p>}
    {r.warnings.map(w => <p className="model-info-card__warning" key={w.code}>{w.message}</p>)}
    <details><summary>How to interpret these estimates</summary><ul>{r.limitations.map(text => <li key={text}>{text}</li>)}</ul></details>
  </details>;
}
