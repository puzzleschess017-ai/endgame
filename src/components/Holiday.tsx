// The holiday look, from 1 December to 14 January (src/utils/season.ts): snow behind the page, lights under the bar at the top, and
// a tree and Santa on the line at the bottom. Nothing of it takes a click or stands over a board. A link at the bottom of the
// page turns it off. The movement is in index.css (.snow, .lights), and stops for people who asked for less motion.
import { memo, useSyncExternalStore, type CSSProperties } from 'react';
import { tr } from '../i18n';
import { holidayLookOn, isChristmasTime, onHolidayLook, setHolidayLook } from '../utils/season';

/** Whether the page wears the holiday look now. */
export function useHoliday(): boolean {
  return useSyncExternalStore(onHolidayLook, holidayLookOn, () => false);
}

const FLAKES = Array.from({ length: 44 }, (_, i) => {
  // Spread evenly, but not in rows: steps of the golden ratio.
  const spread = (i * 0.618034) % 1;
  const other = (i * 0.754878) % 1;
  const size = 3 + other * 5;
  return {
    left: `${(spread * 100).toFixed(1)}%`,
    width: `${size.toFixed(1)}px`,
    height: `${size.toFixed(1)}px`,
    opacity: Number((0.35 + other * 0.5).toFixed(2)),
    animationDuration: `${(10 + (1 - other) * 12).toFixed(1)}s`,
    animationDelay: `${(-((i * 0.5698) % 1) * 22).toFixed(1)}s`,
    '--drift': `${Math.round((spread - 0.5) * 120)}px`,
  } as CSSProperties;
});

export const Snow = memo(function Snow() {
  if (!useHoliday()) return null;
  return (
    <div className="snow" aria-hidden="true" data-testid="snow">
      {FLAKES.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
});

/** A string of lights that hangs from the edge above it. */
export const Lights = memo(function Lights() {
  if (!useHoliday()) return null;
  return (
    <div className="lights" aria-hidden="true" data-testid="lights">
      <i />
      <i />
    </div>
  );
});

function Tree() {
  return (
    <svg viewBox="0 0 100 120" className="w-16 sm:w-24 h-auto">
      <ellipse cx="50" cy="114" rx="42" ry="6" fill="#e8f1fb" />
      <rect x="44" y="94" width="12" height="18" rx="1.5" fill="#92530e" />
      <path d="M50 48 92 97q-8 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0-7 6-14 0-6 6-14 0z" fill="#15803d" />
      <path d="M50 30 82 72q-6 6-11 0-5 6-11 0-5 6-10 0-5 6-10 0-6 6-11 0-5 6-11 0z" fill="#16a34a" />
      <path d="M50 14 72 46q-5 5-9 0-4 5-8 0-3 4-5 0-2 4-5 0-4 5-8 0-4 5-9 0z" fill="#22c55e" />
      <path d="M50 14 58 26q-4 4-8 1-4 3-8-1z" fill="#f1f7ff" />
      <path d="M34 51 42 41l3 8q-5 5-11 2zM22 80l9-11 5 9q-7 6-14 2z" fill="#f1f7ff" opacity=".9" />
      <path d="M50 1 53 8.5l8 .6-6.2 5 2 7.7L50 17.5l-6.8 4.3 2-7.7-6.2-5 8-.6z" fill="#fde047" />
      <g>
      <circle cx="45" cy="38" r="3" fill="#f87171" />
      <circle cx="60" cy="42" r="3" fill="#60a5fa" />
      <circle cx="55" cy="58" r="3.4" fill="#fbbf24" />
      <circle cx="38" cy="64" r="3.4" fill="#c084fc" />
      <circle cx="68" cy="66" r="3.2" fill="#f87171" />
      <circle cx="48" cy="80" r="3.6" fill="#f87171" />
      <circle cx="64" cy="86" r="3.5" fill="#60a5fa" />
      <circle cx="32" cy="90" r="3.5" fill="#fbbf24" />
      <circle cx="79" cy="91" r="3.2" fill="#f9a8d4" /></g>
      <rect x="68" y="99" width="16" height="13" rx="1.5" fill="#dc2626" />
      <path d="M74.5 99h3v13h-3z" fill="#fde047" />
      <path d="M76 99c-6-6-9 0 0 0 9 0 6-6 0 0z" fill="#fde047" />
      <rect x="19" y="102" width="13" height="10" rx="1.5" fill="#2563eb" />
      <path d="M24 102h3v10h-3z" fill="#f1f7ff" />
    </svg>
  );
}

function Santa() {
  return (
    <svg viewBox="0 0 100 120" className="w-16 sm:w-24 h-auto">
      <ellipse cx="50" cy="114" rx="44" ry="6" fill="#e8f1fb" />
      <path d="M66 56c14-8 30 4 30 28 0 20-6 28-18 28H62z" fill="#a16207" />
      <path d="M68 60c4-10 14-12 20-6l-6 6q-8-3-14 0z" fill="#854d0e" />
      <path d="M71 57.5q7-4 13 1" stroke="#fde68a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M30 100h16v12H27q-2-6 3-7zM52 100h16v5q6 1 4 7H52z" fill="#1f2937" />
      <path d="M49 48c18 0 25 22 25 42 0 8-2 12-4 13H28c-2-1-4-5-4-13 0-20 7-42 25-42z" fill="#dc2626" />
      <path d="M25 98h48q3 0 3 3.5t-3 3.5H25q-3 0-3-3.5T25 98z" fill="#fff" />
      <path d="M24.5 82h49v7h-49z" fill="#1f2937" />
      <rect x="43" y="80" width="12" height="11" rx="2" fill="#fbbf24" />
      <rect x="46.5" y="83.5" width="5" height="4" rx=".8" fill="#1f2937" />
      <path d="M31 57c-10 4-16 13-17 22l9 3c2-7 6-11 11-13z" fill="#b91c1c" />
      <path d="M12 77q6-2 13 2l-2 6q-6-3-12-2z" fill="#fff" />
      <circle cx="16.5" cy="87" r="5.5" fill="#15803d" />
      <path d="M66 57c9 1 15 5 17 11l-7 7c-3-4-8-5-12-5z" fill="#b91c1c" />
      <circle cx="80.5" cy="66" r="5.5" fill="#15803d" />
      <path d="M30 36q0-16 19-16t19 16-19 18-19-18z" fill="#fcd3b0" />
      <path d="M29 38c-3 18 6 34 20 34s23-16 20-34c-3 5-7 6-10 4-4-3-16-3-20 0-3 2-7 1-10-4z" fill="#fff" />
      <path d="M36 46q6-5 13-1 7-4 13 1-5 6-13 3-8 3-13-3z" fill="#e5edf7" />
      <path d="M45.5 51.5q3.5 3 7 0-1 4-3.5 4t-3.5-4z" fill="#b91c1c" />
      <circle cx="42" cy="36" r="1.9" fill="#1f2937" />
      <circle cx="56" cy="36" r="1.9" fill="#1f2937" />
      <circle cx="49" cy="41" r="3.3" fill="#f59e8b" />
      <circle cx="37" cy="41" r="2.6" fill="#fb9d8d" opacity=".7" />
      <circle cx="61" cy="41" r="2.6" fill="#fb9d8d" opacity=".7" />
      <path d="M30 28C32 8 48 2 62 6c10 3 16 12 16 24l-6-1c-1-6-3-9-6-10l2 10z" fill="#dc2626" />
      <rect x="27" y="24" width="44" height="8" rx="4" fill="#fff" />
      <circle cx="75.5" cy="32" r="5" fill="#fff" />
    </svg>
  );
}

/** Stands on the line over the links at the bottom, a tree on the left and Santa on the right, behind whatever is on the page. */
export const HolidayScene = memo(function HolidayScene() {
  if (!useHoliday()) return null;
  return (
    <div className="absolute inset-x-0 bottom-full -z-[1] flex justify-between pointer-events-none" aria-hidden="true" data-testid="holiday-scene">
      <Tree />
      <Santa />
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
