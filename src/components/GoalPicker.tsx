import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Target } from 'lucide-react';
import { GOAL_OPTIONS } from '../utils/goal';

/**
 * The daily goal as a small button ("Goal 20"), opening a little panel with the choices: in the site's own style,
 * not the browser's plain menu. Closes on a choice, a click outside, or Escape.
 */
export default function GoalPicker({ goal, onPick }: { goal: number; onPick: (goal: number) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-testid="goal-picker"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold transition-colors cursor-pointer ${
          open ? 'border-[#39ff88] bg-[#39ff88]/10 text-white' : 'border-white/15 bg-[#101b2f] text-white hover:border-white/40'
        }`}
      >
        <Target className="w-4 h-4 text-[#39ff88]" aria-hidden="true" />
        <span className="text-white/60 font-semibold">Goal</span>
        <span className="tabular-nums">{goal}</span>
        <ChevronDown className={`w-4 h-4 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label="Daily goal in puzzles"
          className="goal-pop absolute right-0 bottom-full mb-2 z-30 w-56 rounded-2xl border border-white/15 bg-[#16233b] p-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
        >
          <p className="px-2 pt-1 pb-2 text-xs font-semibold text-white/55">Puzzles a day</p>
          <div className="grid grid-cols-3 gap-1.5">
            {GOAL_OPTIONS.map((option) => {
              const chosen = option === goal;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={chosen}
                  data-testid={`goal-${option}`}
                  onClick={() => {
                    onPick(option);
                    setOpen(false);
                  }}
                  className={`relative rounded-xl py-2.5 text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                    chosen ? 'bg-[#39ff88] text-[#0b1424]' : 'bg-[#101b2f] text-white hover:bg-white/10 border border-white/10'
                  }`}
                >
                  {option}
                  {chosen && <Check className="absolute top-1 right-1 w-3 h-3" strokeWidth={3} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
