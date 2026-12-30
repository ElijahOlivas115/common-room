/**
 * Count valid answers by their first two letters.
 *
 * @param {string[]} words
 * @returns {Record<string, number>}
 */
export function buildTwoLetterHints(words) {
  const counts = {};

  for (const word of words) {
    const prefix = word.slice(0, 2).toLowerCase();

    counts[prefix] = (counts[prefix] ?? 0) + 1;
  }

  return Object.fromEntries(
    Object.entries(counts).sort(
      ([a], [b]) => a.localeCompare(b)
    )
  );
}