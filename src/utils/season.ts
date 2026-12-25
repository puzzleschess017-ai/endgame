/** The time of the Christmas tree beside the name: from 1 December to 14 January, so for both Christmases and both New Years. */
export function isChristmasTime(date: Date = new Date()): boolean {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 14);
}
