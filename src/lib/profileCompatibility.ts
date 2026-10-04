// A deliberately bounded parser for Orca's common preset expressions. No eval/code execution.
// Unsupported syntax is unknown and must never silently authorize a profile.
export function compatibilityResult(expression: string, settings: Record<string, unknown>): boolean | null {
  if (!expression.trim()) return true;
  if (expression.length > 4096) return null;
  const tokens = expression.match(/\s+|"(?:\\.|[^"\\])*"|'[^']*'|\/(?:\\.|[^/\\])*\/|=~|!~|==|!=|<=|>=|&&|\|\||[()[\]<>=!]|\b(?:and|or|not)\b|[A-Za-z_]\w*|\d+(?:\.\d+)?/g) ?? [];
  if (tokens.join('') !== expression) return null;
  const parts = tokens.filter(t => t.trim()); let index = 0;
  function value(): unknown {
    const token = parts[index++];
    if (!token) throw new Error();
    if (token.startsWith('"')) return JSON.parse(token);
    if (token.startsWith("'")) return token.slice(1, -1);
    if (token.startsWith('/')) return token.slice(1, -1);
    if (/^\d/.test(token)) return Number(token);
    if (token === 'true' || token === 'false') return token === 'true';
    if (!Object.prototype.hasOwnProperty.call(settings, token)) throw new Error();
    let result = settings[token];
    if (parts[index] === '[') { index++; const element = Number(parts[index++]); if (!Number.isInteger(element) || parts[index++] !== ']' || !Array.isArray(result)) throw new Error(); result = result[element]; }
    result = Array.isArray(result) ? result[0] : result;
    if (result === null || result === undefined || !['string', 'number', 'boolean'].includes(typeof result)) throw new Error();
    return result;
  }
  function atom(): boolean {
    if (['not', '!'].includes(parts[index])) { index++; return !atom(); }
    if (parts[index] === '(') { index++; const result = or(); if (parts[index++] !== ')') throw new Error(); return result; }
    if (parts[index] === 'true' || parts[index] === 'false') { const result = parts[index++] === 'true'; return result; }
    const left = value(); const op = parts[index++]; const right = value();
    if (['=', '=='].includes(op)) return String(left) === String(right);
    if (op === '!=') return String(left) !== String(right);
    if (['<', '>', '<=', '>='].includes(op)) {
      const a = Number(left), b = Number(right); if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error();
      return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
    }
    if (['=~', '!~'].includes(op)) {
      // Only literals, simple ASCII classes and two .* wildcards. No groups,
      // backreferences or nested quantifiers; bound both sides before matching.
      if (typeof right !== 'string' || right.length > 256 || String(left).length > 4096 || (right.match(/\.\*/g)?.length ?? 0) > 2) throw new Error();
      const chunks = right.split(/(\.\*|\[\^?[A-Za-z0-9_-]+\])/g);
      if (chunks.some((chunk, i) => i % 2 === 0 && /[^\w\s@:+/.,^$-]/.test(chunk))) throw new Error();
      const pattern = chunks.map((chunk, i) => i % 2 ? chunk : chunk.replace(/[.+?(){}|[\]\\]/g, '\\$&')).join('');
      const match = new RegExp(pattern).test(String(left)); return op === '=~' ? match : !match;
    }
    throw new Error();
  }
  function and(): boolean { let result = atom(); while (['and', '&&'].includes(parts[index])) { index++; const next = atom(); result = result && next; } return result; }
  function or(): boolean { let result = and(); while (['or', '||'].includes(parts[index])) { index++; const next = and(); result = result || next; } return result; }
  try { const result = or(); return index === parts.length ? result : null; } catch { return null; }
}
