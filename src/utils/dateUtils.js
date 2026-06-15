// Storage format: yyyy-mm-dd (ISO, for SQLite sorting)
// Display format: dd-mm-yyyy (for UI)

export function toDisplay(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}-${m}-${y}`;
}

export function toISO(displayDate) {
  if (!displayDate) return '';
  const [d, m, y] = displayDate.split('-');
  if (!d || !m || !y) return displayDate;
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function calculateNextDue(fromISO, recurringType) {
  if (!recurringType || recurringType === 'None') return null;
  const d = new Date(fromISO);
  switch (recurringType) {
    case 'Daily':   d.setDate(d.getDate() + 1); break;
    case 'Weekly':  d.setDate(d.getDate() + 7); break;
    case 'Monthly': d.setMonth(d.getMonth() + 1); break;
    case 'Yearly':  d.setFullYear(d.getFullYear() + 1); break;
    default: return null;
  }
  return d.toISOString().slice(0, 10);
}
