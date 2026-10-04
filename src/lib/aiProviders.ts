import type { SettingRegistry } from './settingRegistry.ts';
import type { ManualOverride, Recommendation } from './settingValidation.ts';

export type ProviderId = 'mock' | 'managed-cloud' | 'bring-your-own-key' | 'future-local';
export type MockRequest = { registry: SettingRegistry; description: string; overrides: ManualOverride[] };
export type ProviderResult = { provider: 'MockProvider'; mode: 'offline-rule-based'; recommendations: Recommendation[] };

export function requestRecommendations(provider: ProviderId, request: MockRequest): ProviderResult {
  if (provider !== 'mock') throw new Error('This provider is a placeholder. Only offline MockProvider is available.');
  if (!request.registry.testOnly) throw new Error('Mock recommendations are restricted to the synthetic test registry during this MVP.');
  // ponytail: deterministic common-value selection proves the pipeline, not geometry-aware optimization.
  const strength = /strength|strong|functional/i.test(request.description);
  const recommendations: Recommendation[] = request.registry.entries.flatMap(entry => {
    const choices = entry.common_values ?? [];
    if (!choices.length) return [];
    const value = choices[strength ? choices.length - 1 : Math.floor(choices.length / 2)];
    const locked = request.overrides.find(override => override.key === entry.orca_key);
    return [{ key: entry.orca_key, value, reason: locked
      ? 'MockProvider can see the exact Manual Override. A conflicting test suggestion demonstrates that the validator protects it.'
      : `Offline ${strength ? 'strength' : 'balanced'} test suggestion from registry common values; no model analysis or AI call.` }];
  });
  return { provider: 'MockProvider', mode: 'offline-rule-based', recommendations };
}
