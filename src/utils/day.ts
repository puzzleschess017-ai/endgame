/** Local calendar day, "2026-11-24". */
export function dayKey(time: number): string {
  const d = new Date(time);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  // Noon avoids trouble on the days the clocks change.
  return dayKey(new Date(y, m - 1, d + delta, 12).getTime());
}
