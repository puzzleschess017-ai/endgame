import { useState } from 'react';
import { Lock, Target } from 'lucide-react';
import { motifRows, type MotifStats } from '../utils/motifStats';
import { MOTIFS, type Motif } from '../utils/motifs';
import { ACCESS, type Tier } from '../utils/access';
import type { Difficulty } from '../types';

const DIFFICULTIES: Array<{ value: Exclude<Difficulty, 'mixed'>; label: string }> = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'expert', label: 'Expert' },
];

const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

/** A ring that fills with the accuracy; empty with a dash when the motif has not been played yet. */
function Ring({ accuracy }: { accuracy: number | null }) {
  const filled = accuracy === null ? 0 : (accuracy / 100) * RING_C;
  return (
    <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
      <circle cx="32" cy="32" r={RING_R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
      {accuracy !== null && (
        <circle
          cx="32"
          cy="32"
          r={RING_R}
          fill="none"
          stroke="#39ff88"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${RING_C}`}
          transform="rotate(-90 32 32)"
        />
      )}
      <text x="32" y="37" textAnchor="middle" fontSize="14" fontWeight="700" fill={accuracy === null ? 'rgba(255,255,255,0.4)' : '#fff'}>
        {accuracy === null ? '–' : `${accuracy}%`}
      </text>
    </svg>
  );
}

/**
 * "Your motifs" on the Dashboard: every tactical motif as a ring with the visitor's accuracy (weakest first, then the
 * ones not played yet). Pick a motif and a difficulty, and the button starts a Woodpecker set of that motif only.
 */
export default function MotifSection({ stats, tier }: { stats: MotifStats; tier: Tier }) {
  const played = motifRows(stats);
  const accuracyOf = new Map(played.map((r) => [r.motif, r.accuracy] as const));
  const order: Array<{ motif: Motif; label: string; accuracy: number | null }> = [
    ...played.map((r) => ({ motif: r.motif, label: r.label, accuracy: r.accuracy })),
    ...MOTIFS.filter((m) => !accuracyOf.has(m.value)).map((m) => ({ motif: m.value, label: m.label, accuracy: null })),
  ];
  const allowed = ACCESS[tier].woodpecker.difficulties;
  const [motif, setMotif] = useState<Motif>(order[0].motif);
  const [difficulty, setDifficulty] = useState<Difficulty>(allowed.includes('medium') ? 'medium' : allowed[0]);
  const chosen = order.find((o) => o.motif === motif) ?? order[0];
  const weakest = played[0]?.motif;

  return (
    <section className="flex flex-col gap-4" aria-label="Your motifs" data-testid="motif-section">
      <div>
        <h3 className="text-xl font-bold text-white tracking-tight">Your Motifs</h3>
        <p className="text-sm font-medium text-white/60">Pick a tactic and a difficulty, then solve puzzles of that tactic only.</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#16233b] p-4 sm:p-5 flex flex-col gap-5">
        <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2" role="radiogroup" aria-label="Tactic">
          {order.map((o) => {
            const active = o.motif === motif;
            return (
              <li key={o.motif}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMotif(o.motif)}
                  className={`w-full h-full flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 transition-colors ${
                    active ? 'border-[#39ff88] bg-[#39ff88]/10' : 'border-white/10 hover:border-white/30'
                  }`}
                  data-testid={`motif-${o.motif}`}
                >
                  <Ring accuracy={o.accuracy} />
                  <span className="text-xs font-semibold text-white text-center leading-tight hyphens-auto">{o.label}</span>
                  {o.motif === weakest && o.accuracy !== null && o.accuracy < 90 ? (
                    <span className="text-[11px] font-bold text-[#39ff88]">Weakest</span>
                  ) : o.accuracy === null ? (
                    <span className="text-[11px] font-medium text-white/40">Not played yet</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-white/70">Difficulty</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Difficulty">
            {DIFFICULTIES.map((d) => {
              const open = allowed.includes(d.value);
              const active = d.value === difficulty;
              return open ? (
                <button
                  key={d.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDifficulty(d.value)}
                  className={`rounded-xl px-4 min-h-[40px] text-sm font-bold border transition-colors ${
                    active ? 'bg-[#39ff88] text-[#06140c] border-[#39ff88]' : 'border-white/15 text-white hover:border-white/40'
                  }`}
                >
                  {d.label}
                </button>
              ) : (
                <a
                  key={d.value}
                  href="/pricing"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 min-h-[40px] text-sm font-bold border border-white/10 text-white/40 no-underline hover:text-white/70"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  {d.label}
                </a>
              );
            })}
          </div>
        </div>

        <a
          href={`/woodpecker?motif=${chosen.motif}&difficulty=${difficulty}&start=1`}
          className="self-start inline-flex items-center gap-2 rounded-xl bg-[#39ff88] px-5 min-h-[44px] text-sm font-bold text-[#06140c] no-underline hover:bg-[#5cff9d]"
          data-testid="train-motif"
        >
          <Target className="w-4 h-4" aria-hidden="true" />
          <span>Start training</span>
          <span aria-hidden="true">·</span>
          <span>{chosen.label}</span>
        </a>
      </div>
    </section>
  );
}
