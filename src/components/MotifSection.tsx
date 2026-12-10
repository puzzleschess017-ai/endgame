import { Target } from 'lucide-react';
import { motifRows, type MotifStats } from '../utils/motifStats';

/** How many motifs the section lists (the weakest first). */
const SHOWN = 6;

/**
 * "Your motifs" on the Dashboard: accuracy per tactical motif, weakest first, and a button that opens Woodpecker with
 * a set of the weakest one.
 */
export default function MotifSection({ stats }: { stats: MotifStats }) {
  const rows = motifRows(stats).slice(0, SHOWN);
  const weakest = rows[0];
  return (
    <section className="flex flex-col gap-4" aria-label="Your motifs" data-testid="motif-section">
      <div>
        <h3 className="text-xl font-bold text-white tracking-tight">Your Motifs</h3>
        <p className="text-sm font-medium text-white/60">Accuracy per tactic, weakest first</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#16233b] p-4 sm:p-5 flex flex-col gap-3">
        {rows.length === 0 ? (
          <p className="text-sm font-medium text-white/60">
            Solve a few puzzles in Woodpecker, Puzzle Streak or Survival to see which tactics you find and which you miss.
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-2.5">
              {rows.map((r) => (
                <li key={r.motif} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
                  <span className="text-sm font-semibold text-white truncate">{r.label}</span>
                  <span className="h-2.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.max(4, r.accuracy)}%`,
                        background: r.accuracy >= 75 ? '#39ff88' : r.accuracy >= 50 ? '#fbbf24' : '#fb7185',
                      }}
                    />
                  </span>
                  <span className="text-sm font-bold text-white/80 tabular-nums">
                    {r.accuracy}%<span className="sr-only">{` (${r.solved} solved, ${r.missed} missed)`}</span>
                  </span>
                </li>
              ))}
            </ul>
            {weakest && weakest.accuracy < 90 && (
              <a
                href={`/woodpecker?motif=${weakest.motif}`}
                className="self-start inline-flex items-center gap-2 rounded-xl bg-[#39ff88] px-4 min-h-[42px] text-sm font-bold text-[#06140c] no-underline hover:bg-[#5cff9d]"
                data-testid="train-weakest-motif"
              >
                <Target className="w-4 h-4" aria-hidden="true" /> Train this motif: {weakest.label}
              </a>
            )}
          </>
        )}
      </div>
    </section>
  );
}
