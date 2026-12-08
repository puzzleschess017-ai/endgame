import { Zap } from 'lucide-react';
import { levelFor, loadXp } from '../utils/xp';

/**
 * Under a result: the XP this run gave ("+45 XP"), the level and how far it is to the next one. `since`: the total XP
 * when the run started; or `gained` when the page counted it itself.
 */
export default function XpLine({ since, gained }: { since?: number | null; gained?: number }) {
  const xp = loadXp();
  const info = levelFor(xp.total);
  const plus = gained ?? (since !== undefined && since !== null ? Math.max(0, xp.total - since) : 0);
  return (
    <div className="flex flex-col gap-1.5" data-testid="xp-line">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="flex items-center gap-1.5 text-white">
          <Zap className="w-4 h-4 text-amber-300" aria-hidden="true" />
          <span>{`Level ${info.level}`}</span>
          <span className="text-white/50">·</span>
          <span className="text-white/70">{info.title}</span>
        </span>
        {plus > 0 && <span className="font-bold text-amber-300 tabular-nums" data-testid="xp-gained">{`+${plus} XP`}</span>}
      </div>
      <div className="h-2 rounded-full bg-[#101b2f] overflow-hidden" role="progressbar" aria-label="Level progress" aria-valuemin={0} aria-valuemax={info.needed} aria-valuenow={info.into}>
        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-300" style={{ width: `${Math.round(info.progress * 100)}%` }} />
      </div>
      <span className="text-xs font-medium text-white/50 tabular-nums self-end">{`${info.into} / ${info.needed} XP`}</span>
    </div>
  );
}
