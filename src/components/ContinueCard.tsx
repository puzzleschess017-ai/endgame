import { ArrowRight, Flame } from 'lucide-react';
import { RailIcon, railColour } from './RailIcons';
import type { ResumeItem } from '../utils/resume';

/**
 * Home: the training left in the middle ("Woodpecker Method · Cycle 2 of 4 · puzzle 12 / 50") with a button straight
 * back into it. With nothing left in the middle, an invitation to start a Woodpecker set. The woodpecker is the one of the menu.
 */
export default function ContinueCard({ item }: { item: ResumeItem | null }) {
  const streak = item?.mode === 'streak';
  const color = streak ? '#fb7185' : railColour('woodpecker');
  return (
    <section
      aria-labelledby="continue-card-title"
      data-testid="continue-card"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-3"
    >
      <h3 id="continue-card-title" className="text-sm font-semibold text-white/70">{item ? 'Continue where you left off' : 'Start training'}</h3>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl shrink-0" style={{ background: `${color}26` }} aria-hidden="true">
          {streak ? <Flame className="w-6 h-6" style={{ color }} /> : <RailIcon name="woodpecker" size={30} />}
        </span>
        <div className="min-w-0">
          <p className="text-lg font-bold text-white leading-tight">{item ? item.title : 'Woodpecker Method'}</p>
          <p className="text-sm font-medium text-white/60 tabular-nums" data-testid="continue-detail">
            {item ? item.detail : 'Solve one set again and again, faster each time.'}
          </p>
        </div>
      </div>
      {item && item.progress > 0 && (
        <div className="h-2 rounded-full bg-[#101b2f] overflow-hidden" role="progressbar" aria-label="Progress of the set" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.progress * 100)}>
          <div className="h-full rounded-full" style={{ width: `${Math.round(item.progress * 100)}%`, background: color }} />
        </div>
      )}
      <a
        href={item ? item.href : '/woodpecker'}
        data-testid="continue-link"
        className="mt-auto self-start inline-flex items-center gap-2 rounded-xl bg-[#39ff88] hover:bg-[#5cff9d] px-4 py-2.5 text-sm font-bold text-[#0b1424] no-underline"
      >
        {item ? 'Continue' : 'Start a set'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </a>
    </section>
  );
}
