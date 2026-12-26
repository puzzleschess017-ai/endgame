// The holiday look, from 1 December to 14 January (src/utils/season.ts): snow behind the pages without a board and lights under
// the bar at the top. Nothing of it takes a click or stands over a board. A link at the bottom of the page turns it off.
// The movement is in index.css (.snow, .lights), and stops for people who asked for less motion.
import { memo, useSyncExternalStore } from 'react';
import { tr } from '../i18n';
import { holidayLookOn, isChristmasTime, onHolidayLook, setHolidayLook } from '../utils/season';

/** Whether the page wears the holiday look now. */
export function useHoliday(): boolean {
  return useSyncExternalStore(onHolidayLook, holidayLookOn, () => false);
}

/** Not on a page with a board: the movement made those slow on a weak laptop. */
export const Snow = memo(function Snow() {
  if (!useHoliday()) return null;
  return (
    <div className="snow" aria-hidden="true" data-testid="snow">
      <i />
      <i />
    </div>
  );
});

/** A string of lights that hangs from the edge above it. `still`: they do not blink. */
export const Lights = memo(function Lights({ still }: { still: boolean }) {
  if (!useHoliday()) return null;
  return (
    <div className={still ? 'lights lights-still' : 'lights'} aria-hidden="true" data-testid="lights">
      <i />
      <i />
    </div>
  );
});

/** The link at the bottom that turns the look off and on. */
export function HolidayToggle({ className }: { className: string }) {
  const on = useHoliday();
  if (!isChristmasTime()) return null;
  return (
    <button type="button" className={className} onClick={() => setHolidayLook(!on)} data-testid="holiday-toggle">
      {on ? tr('Snow off') : tr('Snow on')}
    </button>
  );
}
