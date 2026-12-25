import type { ReactNode } from 'react';
import { EyeOff } from 'lucide-react';

/**
 * One line above the board while a run is on, on phones and tablets only (`TrainerLayout phoneBar`). There the panel is
 * under the board, often below the screen, so what the player must know at once is repeated here: who is to move, the
 * clock, the square to find.
 */
const BAR_CLASS = 'flex items-center gap-2.5 min-h-[44px] rounded-xl border border-white/10 bg-[#16233b] px-3 py-1.5 text-sm font-bold text-white';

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
export function PhoneTask({ side, text, right }: { side?: 'white' | 'black'; text: string; right?: ReactNode }) {
  return (
    <div className={BAR_CLASS} aria-hidden="true" data-testid="phone-task">
      {side && <SideDisc side={side} />}
      <span className="flex-1 min-w-0 leading-tight">{text}</span>
      {right !== undefined && <span className="shrink-0 text-lg tabular-nums text-[#39ff88]">{right}</span>}
    </div>
  );
}

/** Blindfold, while the position shows: the seconds left and the button that hides the pieces sooner. */
export function PhoneMemorize({ seconds, onReady, text = 'Memorize the position' }: { seconds: number; onReady: () => void; text?: string }) {
  return (
    <div className={BAR_CLASS} data-testid="phone-memorize">
      <span className="min-w-7 shrink-0 text-center text-2xl leading-none tabular-nums text-[#39ff88]" aria-hidden="true">{seconds}</span>
      <span className="flex-1 min-w-0 leading-tight">{text}</span>
      <button
        type="button"
        onClick={onReady}
        className="shrink-0 inline-flex items-center gap-1.5 min-h-[36px] rounded-lg bg-[#39ff88] px-3 text-sm font-bold text-[#0b1424] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
      >
        <EyeOff className="w-4 h-4" aria-hidden="true" /> I&apos;m ready
      </button>
    </div>
  );
}
