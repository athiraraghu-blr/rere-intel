// Category helpers. Labels always come from the API ("label" field) —
// nothing about categories is hardcoded in the UI.

const PALETTE = [
  '#2563eb', // brand blue
  '#0ea5e9',
  '#14b8a6',
  '#8b5cf6',
  '#f59e0b', // accent
  '#ef4444',
  '#22c55e',
  '#64748b',
  '#ec4899',
  '#84cc16',
];

/** Stable color per category so charts stay consistent between loads. */
export function categoryColor(category, index = 0) {
  const key = String(category || '');
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  if (key) return PALETTE[hash % PALETTE.length];
  return PALETTE[index % PALETTE.length];
}

export function paletteFor(categories = []) {
  return categories.map((c, i) => categoryColor(c.category ?? c, i));
}

/** Options for a <select> built from API category objects. */
export function categoryOptions(items = []) {
  return items.map((item) => ({
    value: item.category,
    label: item.label || item.category,
  }));
}

/** Count how many returns fall in each category for a list of return rows. */
export function tallyCategories(rows = []) {
  const counts = new Map();
  rows.forEach((row) => {
    const key = row.category || 'other';
    const entry = counts.get(key) || { category: key, label: row.category_label || row.label || key, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  });
  return Array.from(counts.values()).sort((a, b) => b.count - a.count);
}
