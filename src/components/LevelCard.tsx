import { Zap } from 'lucide-react';
import { levelFor, xpInLastDays, type XpState } from '../utils/xp';

/** Home: the level, its chess name, the bar to the next level and the XP of this week. */
export default function LevelCard({ xp }: { xp: XpState }) {
  const info = levelFor(xp.total);
  const week = xpInLastDays(xp, 7);
  return (
    <section
      aria-label="Level"
      data-testid="level-card"
      className="bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)] px-5 py-4 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            className="relative inline-flex items-center justify-center w-14 h-14 rounded-2xl shrink-0"
            style={{ background: 'radial-gradient(circle at 30% 25%, #fbbf2455, #fbbf241a 70%)', boxShadow: 'inset 0 0 0 2px #fbbf24, 0 0 18px #fbbf2440' }}
            aria-hidden="true"
          >
            <span className="text-2xl font-extrabold text-amber-300 tabular-nums">{info.level}</span>
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white/70">{`Level ${info.level}`}</h3>
            <p className="text-2xl font-bold tracking-tight text-white" data-testid="level-title">{info.title}</p>
          </div>
        </div>
        {week > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums bg-amber-300/10 text-amber-300" data-testid="xp-week">
            <Zap className="w-4 h-4" aria-hidden="true" />
            {`+${week} XP this week`}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="h-2.5 rounded-full bg-[#101b2f] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-300" style={{ width: `${Math.round(info.progress * 100)}%` }} />
        </div>
        <div className="flex justify-between text-sm font-medium text-white/60 tabular-nums">
          <span>{`${info.into} / ${info.needed} XP`}</span>
          <span>{`${info.needed - info.into} XP to level ${info.level + 1}`}</span>
        </div>
      </div>
      <p className="text-sm font-medium text-white/60">
        {xp.total === 0 ? 'Solve puzzles to earn XP: the harder the puzzle, the more XP.' : `${xp.total} XP in all · harder puzzles give more XP`}
      </p>
    </section>
  );
}
