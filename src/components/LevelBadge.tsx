import { levelFor, type XpState } from '../utils/xp';

/** Next to "Hello, …!" on Home: the level in a gold square, its chess name and a thin bar to the next level. */
export default function LevelBadge({ xp }: { xp: XpState }) {
  const info = levelFor(xp.total);
  return (
    <a
      href="#level"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById('level')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }}
      className="inline-flex items-center gap-3 rounded-2xl bg-[#16233b] border border-white/10 pl-1.5 pr-4 py-1.5 no-underline hover:border-amber-300/50 transition-colors"
      data-testid="level-badge"
      title={`${info.into} / ${info.needed} XP`}
    >
      <span
        className="inline-flex items-center justify-center w-10 h-10 rounded-xl shrink-0 text-lg font-extrabold text-amber-300 tabular-nums"
        style={{ background: 'radial-gradient(circle at 30% 25%, #fbbf2455, #fbbf241a 70%)', boxShadow: 'inset 0 0 0 2px #fbbf24, 0 0 14px #fbbf2440' }}
        aria-hidden="true"
      >
        {info.level}
      </span>
      <span className="flex flex-col gap-1 min-w-[120px]">
        <span className="flex items-baseline gap-1.5 text-sm font-bold text-white leading-none">
          <span>{info.title}</span>
          <span className="text-xs font-semibold text-white/50">{`Level ${info.level}`}</span>
        </span>
        <span className="block h-1.5 rounded-full bg-[#0f1a2c] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
          <span className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300" style={{ width: `${Math.round(info.progress * 100)}%` }} />
        </span>
      </span>
    </a>
  );
}
