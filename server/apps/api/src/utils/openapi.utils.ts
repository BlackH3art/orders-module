/**
 * Removes the regex `pattern` zod emits next to a `format` (email, uuid, date-time): the
 * format already says it, and generated clients don't need the long regexes.
 */
export function removeFormatPatterns<T>(node: T): T {
  if (Array.isArray(node)) {
    return node.map((item: unknown) => removeFormatPatterns(item)) as T;
  }

  if (node === null || typeof node !== 'object') return node;

  const entries = Object.entries(node as Record<string, unknown>)
    .filter(([key]) => !(key === 'pattern' && 'format' in node))
    .map(([key, value]) => [key, removeFormatPatterns(value)]);

  return Object.fromEntries(entries) as T;
}
