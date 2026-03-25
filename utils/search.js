/**
 * search.js — Fuzzy search utility for helpline database
 *
 * Uses Fuse.js for fuzzy matching across multiple fields.
 * Falls back to simple substring matching if Fuse.js isn't available.
 */

let Fuse;

try {
  Fuse = (await import("fuse.js")).default;
} catch {
  Fuse = null;
}

/**
 * Search helplines using fuzzy matching.
 *
 * @param {Array} helplines - Array of helpline objects
 * @param {string} query - Search query
 * @param {Object} options - Search options
 * @param {number} options.limit - Max results (default: 20)
 * @param {number} options.threshold - Fuse.js threshold 0-1 (default: 0.4)
 * @returns {Array} Matching helplines, sorted by relevance
 */
export function searchHelplines(helplines, query, { limit = 20, threshold = 0.4 } = {}) {
  if (!query || !helplines?.length) return [];

  if (Fuse) {
    const fuse = new Fuse(helplines, {
      keys: [
        { name: "country_name", weight: 3 },
        { name: "name", weight: 2 },
        { name: "categories", weight: 1.5 },
        { name: "populations", weight: 1.5 },
        { name: "languages", weight: 1 },
        { name: "notes", weight: 0.5 },
      ],
      threshold,
      includeScore: true,
    });

    return fuse
      .search(query)
      .slice(0, limit)
      .map((result) => result.item);
  }

  // Fallback: simple substring matching
  const q = query.toLowerCase();
  return helplines
    .filter((h) => {
      const searchable = [
        h.country_name,
        h.name,
        ...(h.categories || []),
        ...(h.populations || []),
        ...(h.languages || []),
        h.notes || "",
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    })
    .slice(0, limit);
}
