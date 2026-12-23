/**
 * "Contains this text" pattern for `.ilike()`.
 * `%`, `_` and `\` are LIKE wildcards/escapes: escape them to match literally.
 * PostgREST reads `*` as `%` and has no escape for it: use `_` (any one character).
 */
export function containsPattern(input: string) {
  return `%${input.replace(/[\\%_]/g, "\\$&").replaceAll("*", "_")}%`;
}

/**
 * Quotes a value for the text syntax of `.or()`, so `,` and parentheses are not read as
 * filter syntax. Inside the quotes, `\` and `"` must be escaped.
 */
export function quoteOrValue(value: string) {
  return `"${value.replace(/[\\"]/g, "\\$&")}"`;
}
