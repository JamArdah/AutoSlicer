import type { ModelTransform } from './modelImport.ts';
export type TransformHistory = { past: ModelTransform[]; future: ModelTransform[] };
export function recordTransform(history: TransformHistory, before: ModelTransform, after: ModelTransform): TransformHistory {
  if (JSON.stringify(before) === JSON.stringify(after)) return history;
  return { past: [...history.past, structuredClone(before)].slice(-50), future: [] };
}
export function stepTransform(history: TransformHistory, current: ModelTransform, redo: boolean) {
  const stack = redo ? history.future : history.past, transform = stack[stack.length - 1];
  if (!transform) return null;
  return { transform: structuredClone(transform), history: redo
    ? { past: [...history.past, structuredClone(current)].slice(-50), future: stack.slice(0, -1) }
    : { past: stack.slice(0, -1), future: [...history.future, structuredClone(current)].slice(-50) } };
}
