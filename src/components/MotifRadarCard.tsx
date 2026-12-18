import { ArrowRight } from 'lucide-react';
import { MOTIFS } from '../utils/motifs';
import { motifRows, type MotifRow, type MotifStats } from '../utils/motifStats';

/** At most this many motifs on the web, the most played ones. */
const MAX_AXES = 8;
/** A web needs three corners at least. */
const MIN_AXES = 3;
/** A motif joins the web after this many puzzles, so two lucky answers don't make it a strength. */
export const MIN_PUZZLES = 8;

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 96;
/** Room around the web for the labels. */
const PAD_X = 24;
const PAD_Y = 8;

/** The motifs to draw: the most played (at least MIN_PUZZLES each), in the fixed order of MOTIFS so the shape is stable. */
export function radarRows(stats: MotifStats): MotifRow[] {
  const played = motifRows(stats, MIN_PUZZLES).sort((a, b) => b.solved + b.missed - (a.solved + a.missed));
  const chosen = new Set(played.slice(0, MAX_AXES).map((r) => r.motif));
  const order = MOTIFS.map((m) => m.value as string);
  return played.filter((r) => chosen.has(r.motif)).sort((a, b) => order.indexOf(a.motif) - order.indexOf(b.motif));
}

const played = (r: MotifRow) => r.solved + r.missed;

/** Highest accuracy; on a tie the motif with more puzzles behind it. */
export function pickStrongest(rows: MotifRow[]): MotifRow {
  return rows.reduce((a, b) => (b.accuracy > a.accuracy || (b.accuracy === a.accuracy && played(b) > played(a)) ? b : a));
}

/** Lowest accuracy; on a tie the motif with more puzzles missed. */
export function pickWeakest(rows: MotifRow[]): MotifRow {
  return rows.reduce((a, b) => (b.accuracy < a.accuracy || (b.accuracy === a.accuracy && b.missed > a.missed) ? b : a));
}

function point(i: number, count: number, share: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
  return [CENTER + RADIUS * share * Math.cos(angle), CENTER + RADIUS * share * Math.sin(angle)];
}

function polygon(count: number, share: (i: number) => number): string {
  return Array.from({ length: count }, (_, i) => point(i, count, share(i)).map((n) => n.toFixed(1)).join(',')).join(' ');
}

/** Dashboard: accuracy per tactical motif as a radar ("spider web") chart, with the strongest and weakest motif. */
export default function MotifRadarCard({ stats }: { stats: MotifStats }) {
  const rows = radarRows(stats);
  const enough = rows.length >= MIN_AXES;
  const strongest = enough ? pickStrongest(rows) : null;
  const weakest = enough ? pickWeakest(rows) : null;
  const count = rows.length;

  return (
    <section
      aria-label="Tactical profile"
      data-testid="motif-radar"
      className="bg-[#16233b] border border-white/10 rounded-2xl p-5 flex flex-col gap-3 shadow-[0_16px_44px_rgba(4,9,20,0.45)]"
    >
      <div>
        <h3 className="text-lg font-bold text-white tracking-tight">Tactical profile</h3>
        <p className="text-sm font-medium text-white/60">Accuracy by motif, all time</p>
      </div>

      {enough ? (
        <>
          {/* The web is drawn in SVG; the labels are HTML on top of it, so they wrap and the page translator finds them. */}
          <div
            className="relative w-full max-w-[360px] self-center"
            style={{ aspectRatio: `${SIZE + 2 * PAD_X} / ${SIZE + 2 * PAD_Y}` }}
            data-testid="motif-radar-chart"
          >
            <svg
              viewBox={`${-PAD_X} ${-PAD_Y} ${SIZE + 2 * PAD_X} ${SIZE + 2 * PAD_Y}`}
              className="absolute inset-0 w-full h-full"
              role="img"
              aria-label={`Accuracy by motif: ${rows.map((r) => `${r.label} ${r.accuracy}%`).join(', ')}`}
            >
              {[0.25, 0.5, 0.75, 1].map((level) => (
                <polygon key={level} points={polygon(count, () => level)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
              ))}
              {rows.map((r, i) => {
                const [x, y] = point(i, count, 1);
                return <line key={r.motif} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />;
              })}
              <polygon
                points={polygon(count, (i) => rows[i].accuracy / 100)}
                fill="rgba(57,255,136,0.18)"
                stroke="#39ff88"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {rows.map((r, i) => {
                const [x, y] = point(i, count, r.accuracy / 100);
                return <circle key={r.motif} cx={x} cy={y} r="3.5" fill="#39ff88" />;
              })}
            </svg>
            {rows.map((r, i) => {
              const [x, y] = point(i, count, 1.14);
              const side = Math.abs(x - CENTER) < 6 ? 'middle' : x > CENTER ? 'start' : 'end';
              const top = y - CENTER < -RADIUS * 0.8;
              const bottom = y - CENTER > RADIUS * 0.8;
              const dx = side === 'middle' ? '-50%' : side === 'start' ? '0' : '-100%';
              const dy = top ? '-100%' : bottom ? '0' : '-50%';
              return (
                <div
                  key={r.motif}
                  aria-hidden="true"
                  className={`absolute w-max max-w-[78px] text-[11.5px] leading-tight font-semibold text-white/85 ${
                    side === 'middle' ? 'text-center' : side === 'start' ? 'text-left' : 'text-right'
                  }`}
                  style={{
                    left: `${((x + PAD_X) / (SIZE + 2 * PAD_X)) * 100}%`,
                    top: `${((y + PAD_Y) / (SIZE + 2 * PAD_Y)) * 100}%`,
                    transform: `translate(${dx}, ${dy})`,
                  }}
                >
                  <span className="block">{r.label}</span>
                  <span className="block font-bold text-[#39ff88]">{`${r.accuracy}%`}</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#101b2f] border border-white/10 px-3 py-2.5 flex flex-col gap-0.5 min-w-0" data-testid="motif-strongest">
              <span className="text-xs font-semibold text-white/60">Strongest</span>
              <span className="text-sm font-bold text-white leading-snug">{strongest!.label}</span>
              <span className="text-sm font-bold text-[#39ff88] tabular-nums">{`${strongest!.accuracy}%`}</span>
            </div>
            <div className="rounded-xl bg-[#101b2f] border border-white/10 px-3 py-2.5 flex flex-col gap-0.5 min-w-0" data-testid="motif-weakest">
              <span className="text-xs font-semibold text-white/60">Work on</span>
              <span className="text-sm font-bold text-white leading-snug">{weakest!.label}</span>
              <span className="text-sm font-bold text-amber-300 tabular-nums">{`${weakest!.accuracy}%`}</span>
            </div>
          </div>

          <a
            href={`/woodpecker?motif=${weakest!.motif}`}
            className="mt-auto self-start inline-flex items-center gap-2 rounded-xl bg-[#39ff88] hover:bg-[#6dffa8] px-4 py-2.5 text-sm font-bold text-[#06130b] no-underline"
            data-testid="motif-train"
          >
            Train this motif <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </>
      ) : (
        <p className="flex-1 flex items-center justify-center text-center text-sm font-medium text-white/60 px-2 py-10" data-testid="motif-radar-empty">
          Solve puzzles in Woodpecker, Puzzle Streak or Puzzle Survival and your strengths by motif show up here.
        </p>
      )}
    </section>
  );
}
