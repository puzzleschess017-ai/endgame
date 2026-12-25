/** The time of the Christmas tree beside the name: from 1 December to 14 January, so for both Christmases and both New Years. */
export function isChristmasTime(date: Date = new Date()): boolean {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 14);
}

const LOOK_KEY = 'ctg_holiday_look_v1';
const listeners = new Set<() => void>();
let look: boolean | null = null;

/** Whether the page wears the holiday look: in its time, unless the visitor has turned it off. */
export function holidayLookOn(): boolean {
  if (look === null) {
    try {
      look = localStorage.getItem(LOOK_KEY) !== 'off';
    } catch {
      look = true;
    }
  }
  return look && isChristmasTime();
}

export function setHolidayLook(on: boolean): void {
  look = on;
  try {
    localStorage.setItem(LOOK_KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

export function onHolidayLook(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
