/**
 * SRP: Slug generation is a single, well-defined responsibility.
 * Pure utility — no side effects, no dependencies → easily testable.
 * Uses linear O(n) character-code trimming to avoid polynomial regex backtracking (S8786).
 */
export function generateSlug(text: string): string {
  const normalized = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-');

  let start = 0;
  let end = normalized.length;
  while (start < end && normalized.charCodeAt(start) === 45) start++;
  while (end > start && normalized.charCodeAt(end - 1) === 45) end--;
  return normalized.slice(start, end);
}

export function ensureUniqueSlug(base: string, suffix: number): string {
  return suffix === 0 ? base : `${base}-${suffix}`;
}
