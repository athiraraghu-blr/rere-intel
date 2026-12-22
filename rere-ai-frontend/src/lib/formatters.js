// Small display helpers shared across pages.

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US');
}

export function formatPercent(value, decimals = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0%';
  return `${n.toFixed(decimals).replace(/\.0$/, '')}%`;
}

/** "2026-05-03" -> "3 May 2026" */
export function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${d} ${months[m - 1]} ${y}`;
}

/** "2026-05" -> "May 2026" */
export function formatMonth(month) {
  if (!month) return '—';
  const [y, m] = String(month).split('-').map(Number);
  if (!y || !m) return String(month);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[m - 1]} ${y}`;
}

/** Short month label for chart axes: "2026-05" -> "May" */
export function shortMonth(month) {
  if (!month) return '';
  const [y, m] = String(month).split('-').map(Number);
  if (!m) return String(month);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${String(y).slice(2)}`;
}

/**
 * The backend's top-reason entries may use different key names depending on
 * version, so read the first available one instead of assuming a shape.
 */
export function topReasonLabel(item) {
  if (!item) return '—';
  if (typeof item === 'string') return item;
  return item.label || item.reason || item.raw_reason || item.name || '—';
}

export function topReasonCount(item) {
  if (!item || typeof item === 'string') return null;
  const value = item.count ?? item.total ?? item.quantity;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

/** Turn an API error into a plain-language message for the user. */
export function humanMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  return error.message || fallback;
}
