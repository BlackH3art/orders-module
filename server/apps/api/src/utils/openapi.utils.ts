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

/** Names of `#/components/schemas/*` refs that point at no schema in the document. */
export function findDanglingSchemaRefs(document: {
  components?: { schemas?: Record<string, unknown> };
}): string[] {
  const schemas = new Set(Object.keys(document.components?.schemas ?? {}));
  const dangling = new Set<string>();

  JSON.stringify(document, (key, value: unknown) => {
    if (key === '$ref' && typeof value === 'string') {
      const name = value.replace('#/components/schemas/', '');

      if (!schemas.has(name)) dangling.add(name);
    }

    return value;
  });

  return [...dangling];
}
