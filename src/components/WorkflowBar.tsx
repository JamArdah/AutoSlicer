import { Check } from 'lucide-react';
import { useModelProject } from './ModelProjectContext';
import { useOrca } from './OrcaContext';
import { useFilaments } from './FilamentContext';
import { useValidation } from './ValidationContext';
import { useProjectExport } from './ProjectExportContext';
import { missingRequirements } from '../lib/workflow';

export function WorkflowBar() {
  const { importedModel, inputs } = useModelProject();
  const orca = useOrca(); const colors = useFilaments(); const validation = useValidation(); const exported = useProjectExport().exported;
  const reviewed = !!validation.review && validation.review.fingerprint === validation.fingerprint;
  const described = !!inputs.description && !missingRequirements(inputs, colors.filaments.map(s => s.profile.material.join(', ')).join(' / ')).length;
  const done = [!!importedModel, inputs.orientationConfirmed, described, colors.ready, reviewed, exported];
  const labels = ['Upload', 'Orient', 'Describe', 'Orca setup', 'Review', 'Export'];
  const help = ['Import an STL or single-plate Orca 3MF.', 'Confirm orientation after changing placement.', 'Describe the purpose and print requirements.', 'Select compatible base profiles for an exportable printer.', 'Run and inspect the current offline recommendation review.', 'Save a separate 3MF for review and slicing in OrcaSlicer.'];
  const first = done.findIndex(value => !value);
  return <footer className="workflow-bar"><div className="workflow-steps" role="list" aria-label="Project progress">{labels.map((label, index) => <div className="workflow-step-wrap" key={label} title={help[index]}><div className={`workflow-step workflow-step--${done[index] ? 'done' : index === first ? 'active' : 'next'}`} role="listitem" aria-label={`${label}: ${done[index] ? 'complete' : 'needed'}. ${help[index]}`}><span>{done[index] ? <Check size={13}/> : index + 1}</span><strong>{label}</strong></div></div>)}</div></footer>;
}
