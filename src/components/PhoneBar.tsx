import type { ReactNode } from 'react';
import { EyeOff } from 'lucide-react';

/**
 * One line above the board while a run is on, on phones and tablets only (`TrainerLayout phoneBar`). There the panel is
 * under the board, often below the screen, so what the player must know at once is repeated here: who is to move, the
 * clock, the square to find.
 */
const BAR_CLASS = 'flex items-center gap-2.5 min-h-[44px] rounded-xl border border-white/10 bg-[#171717] px-3 py-1.5 text-sm font-bold text-white';

/** The height of the bar with a task over the clock. */
const TALL_CLASS = 'min-h-[92px]';

/** A round disc in the colour of the side to move, as on the daily puzzle. */
export function SideDisc({ side }: { side: 'white' | 'black' }) {
  return (
    <span
      className={`w-4 h-4 rounded-full shrink-0 border-2 ${side === 'white' ? 'bg-white border-white' : 'bg-black border-white/70'}`}
      aria-hidden="true"
    />
  );
}

/** The task ("Find the best move for White") and, on the right, the clock, the score or the lives. The panel says the same to a screen reader. */
export function PhoneTask({ side, text, note, right, tall = false, steady = false }: { side?: 'white' | 'black'; text: string; /** Under the task, in small letters: what to do now. */ note?: ReactNode; right?: ReactNode; /** As high as PhoneMemorize with a task, so the board stays where it is when one takes the place of the other. */ tall?: boolean; /** The same, for PhoneMemorize without a task. */ steady?: boolean }) {
  return (
    <div className={`${BAR_CLASS} ${tall ? `${TALL_CLASS} !text-lg` : steady ? '!min-h-[50px]' : ''} ${note ? 'flex-wrap content-center !gap-y-1.5' : ''}`} aria-hidden="true" data-testid="phone-task">
      {side && <SideDisc side={side} />}
      <span className="flex-1 min-w-0 leading-tight">{text}</span>
      {right !== undefined && <span className="shrink-0 text-lg tabular-nums text-[#39ff88]">{right}</span>}
      {note && <span className="basis-full text-sm font-semibold leading-snug text-white/80" data-testid="phone-note">{note}</span>}
    </div>
  );
}

/** Blindfold, while the position shows: the time left and the button that hides the pieces sooner. */
export function PhoneMemorize({ seconds, onReady, task, side, text = 'Memorize the position', children }: { /** Seconds, or "02:59". */ seconds: number | string; onReady: () => void; /** What to find, in the first line. */ task?: string; side?: 'white' | 'black'; text?: string; /** Under the clock: the list of the pieces, when that is what there is to memorize. */ children?: ReactNode }) {
  return (
    <div className={`${BAR_CLASS} ${task ? `${TALL_CLASS} flex-wrap content-center gap-y-1` : ''}`} data-testid="phone-memorize">
      {task && (
        <span className="basis-full flex items-center gap-2.5 text-lg leading-tight text-[#39ff88]">
          {side && <SideDisc side={side} />}
          {task}
        </span>
      )}
      <span className="min-w-7 shrink-0 text-center text-2xl leading-none tabular-nums text-[#39ff88]" aria-hidden="true">{seconds}</span>
      <span className="flex-1 min-w-0 leading-tight">{text}</span>
      <button
        type="button"
        onClick={onReady}
        className="shrink-0 inline-flex items-center gap-1.5 min-h-[36px] rounded-lg bg-[#39ff88] px-3 text-sm font-bold text-[#0a0a0a] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
      >
        <EyeOff className="w-4 h-4" aria-hidden="true" /> I&apos;m ready
      </button>
      {children && <div className="basis-full py-1" aria-hidden="true">{children}</div>}
    </div>
  );
}
