// Board Analysis on Home, for a visitor: the field for a link, and beside it what comes out of it, shown on Morphy's Opera Game. The marks
// and the numbers are the ones Board Analysis gives that game (the engine may differ by a move or two from one look to the next).
import { ArrowRight } from 'lucide-react';
import { GameLinkForm } from './GameLinkBox';
import MiniBoard from './MiniBoard';
import MoveIcon, { BoardMark, MOVE_LOOKS } from './MoveIcon';
import type { MoveRating } from '../utils/moveRating';
import { ACCESS } from '../utils/access';

/** After 16. Qb8+, the queen sacrifice. */
const AFTER = '1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4';
export const OPERA_PGN =
  '[White "Paul Morphy"]\n[Black "Duke Karl"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';

const KINDS: MoveRating[] = ['brilliant', 'great', 'best', 'inaccuracy', 'mistake'];
const SIDES = [
  { name: 'Paul Morphy', dot: 'bg-white', accuracy: '97%', counts: [2, 2, 7, 1, 0] },
  { name: 'Duke Karl', dot: 'bg-black border border-white/60', accuracy: '84%', counts: [0, 0, 3, 4, 2] },
];

export default function AnalyzeShow() {
  return (
    <section
      aria-labelledby="home-link-title"
      data-testid="home-link"
      className="rounded-3xl border border-[#39ff88]/45 bg-gradient-to-br from-[#39ff88]/[0.14] to-[#171717] to-60% p-5 sm:p-8 lg:py-6 grid gap-7 scroll-mt-24 lg:gap-12 lg:grid-cols-[1fr_1.1fr] items-center"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <h2 id="home-link-title" className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.05]">
            Analyze your game
          </h2>
          <p className="max-w-[46ch] text-base sm:text-lg font-medium text-white/75 leading-relaxed">Paste its link and see every move marked, from brilliant to blunder.</p>
        </div>
        <GameLinkForm stacked />
        <p className="text-sm font-semibold text-white/65">
          Your first game is free, no account needed. <span>{`A free account analyzes ${ACCESS.free.reviews.most} games a day.`}</span>
        </p>
      </div>

      {/* On a big screen the board stands on the left: the one of the introduction over it is on the right. */}
      <div className="lg:order-first mx-auto flex w-full max-w-[420px] lg:max-w-[350px] flex-col gap-3" data-testid="analyze-example">
        <div className="relative" aria-hidden="true">
          <MiniBoard fen={AFTER} lit={['b3', 'b8']} className="max-w-none" />
          <BoardMark rating="brilliant" square="b8" orientation="white" size={9} />
        </div>
        <p className="flex items-center gap-2 text-[15px] font-semibold text-white">
          <MoveIcon rating="brilliant" title={false} className="w-6 h-6" />
          <strong translate="no" dir="ltr">Qb8+</strong>
          <span>{MOVE_LOOKS.brilliant.label}</span>
        </p>
        <table className="w-full rounded-xl bg-[#0d0d0d] border border-separate border-spacing-0 border-white/10 px-3 py-1.5 text-sm font-bold text-white tabular-nums">
          <thead>
            <tr>
              <th className="py-1 pr-2 text-left font-semibold text-white/60" colSpan={2}>Accuracy</th>
              {KINDS.map((rating) => (
                <th key={rating} className="px-0.5 py-1">
                  <MoveIcon rating={rating} className="mx-auto w-5 h-5" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIDES.map(({ name, dot, accuracy, counts }) => (
              <tr key={name}>
                <th scope="row" className="py-0.5 pr-2 text-left font-bold">
                  <span className="flex items-center gap-2" translate="no">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${dot}`} aria-hidden="true" /> {name}
                  </span>
                </th>
                <td className="pr-2">{accuracy}</td>
                {counts.map((count, i) => (
                  <td key={KINDS[i]} className={`px-0.5 text-center ${count ? '' : 'text-white/40'}`}>{count}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <a
          href={`/analysis?review=1&pgn=${encodeURIComponent(OPERA_PGN)}`}
          rel="nofollow"
          data-testid="analyze-example-open"
          className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-bold text-[#39ff88] hover:text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        >
          See this game analyzed <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
