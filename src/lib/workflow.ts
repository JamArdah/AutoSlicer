import type { ProjectInputs } from './projectFile.ts';

export const requirementKeys = ['purpose', 'priority', 'material', 'supports'] as const;
export type RequirementKey = typeof requirementKeys[number];
export const goalNames = ['Max Detail', 'Max Strength', 'Low Waste', 'Fast Print', 'Best Surface Finish', 'Accurate Fit', 'Low Risk', 'Less Support', 'Low Warp', 'Clean Holes'];
export const canonicalGoal = (name: string) => ({ 'Clean Surface': 'Best Surface Finish', 'Minimal Supports': 'Less Support', 'Dimensional Accuracy': 'Accurate Fit', 'Low Failure Risk': 'Low Risk' }[name] ?? name);

export function missingRequirements(inputs: ProjectInputs, selectedMaterial = ''): RequirementKey[] {
  const text = inputs.description.toLowerCase();
  const detected = {
    purpose: /\b(functional|decorative|figurine|statue|bracket|mount|fixture|prototype|part|tool|cover|holder|case|use|hold|fit)\b/.test(text),
    priority: /\b(strength|strong|surface|quality|resolution|speed|fast|accuracy|accurate|detail|reliable|reliability|waste|clean)\b/.test(text) || inputs.selectedPresets.length > 0,
    material: !!selectedMaterial || /\b(pla|petg|abs|asa|tpu|nylon|hips|pc|pva|pet|pa|pp)\b/.test(text),
    supports: /\b(support|supports|overhang|marks)\b/.test(text)
  };
  // Explicit replies are structured values, not keywords to guess a second time.
  return requirementKeys.filter(key => !inputs.answers[key]?.trim() && !detected[key] && !inputs.safeDefaultsAccepted);
}

export function recommendationDescription(inputs: ProjectInputs, material: string) {
  return [inputs.description, ...requirementKeys.map(key => `${key}: ${key === 'material' && material ? material : inputs.answers[key] || ''}`),
    `Goals: ${inputs.selectedPresets.map(canonicalGoal).join(', ')}`, inputs.safeDefaultsAccepted ? 'Defaults agreed: balanced reliability; supports allowed only when needed; no assumed load or fit requirement.' : ''].filter(Boolean).join('\n');
}

export function reviewInputStamp(inputs: ProjectInputs) {
  // Draft prompt text is not a committed change to the recommendation inputs.
  const { prompt: _prompt, reviewGoal: _reviewGoal, reviewDeep: _reviewDeep, ...committed } = inputs;
  return committed;
}
