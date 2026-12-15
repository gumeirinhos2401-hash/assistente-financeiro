// Datas como 'YYYY-MM-DD', meses como 'YYYY-MM'.
const pad = (n) => String(n).padStart(2, '0');

export const monthKey = (dateStr) => dateStr.slice(0, 7);

export function prevMonth(key) {
  let [y, m] = key.split('-').map(Number);
  m -= 1;
  if (m === 0) { m = 12; y -= 1; }
  return `${y}-${pad(m)}`;
}

/** Últimos n meses até key (inclusive), do mais antigo ao mais recente. */
export function lastMonths(key, n) {
  const out = [key];
  while (out.length < n) out.unshift(prevMonth(out[0]));
  return out;
}

export function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const toUTC = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };

/** Dias de a até b (b - a). */
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

export function daysInMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(dateStr, n) {
  const d = new Date(toUTC(dateStr) + n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function nextMonth(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1;
  if (m === 13) { m = 1; y += 1; }
  return `${y}-${pad(m)}`;
}
