// Board Analysis on Home, for a visitor: the field for a link, and under it what comes out of it, shown on Morphy's Opera Game. The marks
// and the numbers are the ones Board Analysis gives that game (the engine may differ by a move or two from one look to the next).
import { ArrowRight } from 'lucide-react';
import { GameLinkForm } from './GameLinkBox';
import MiniBoard from './MiniBoard';
import MoveIcon, { BoardMark } from './MoveIcon';
import type { MoveRating } from '../utils/moveRating';
import { ACCESS } from '../utils/access';

/** After 16. Qb8+, the queen sacrifice. */
const AFTER = '1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4';
const SHOWN = 16;
const OPERA_PGN =
  '[White "Paul Morphy"]\n[Black "Duke Karl"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';

interface Marked {
  san: string;
  rating: MoveRating;
}

/** The end of the game: the number, White's move and Black's. */
const MOVES: Array<[number, Marked, Marked?]> = [
  [10, { san: 'Nxb5', rating: 'great' }, { san: 'cxb5', rating: 'inaccuracy' }],
  [11, { san: 'Bxb5+', rating: 'best' }, { san: 'Nbd7', rating: 'good' }],
  [12, { san: 'O-O-O', rating: 'best' }, { san: 'Rd8', rating: 'excellent' }],
  [13, { san: 'Rxd7', rating: 'brilliant' }, { san: 'Rxd7', rating: 'excellent' }],
  [14, { san: 'Rd1', rating: 'great' }, { san: 'Qe6', rating: 'inaccuracy' }],
  [15, { san: 'Bxd7+', rating: 'best' }, { san: 'Nxd7', rating: 'best' }],
  [16, { san: 'Qb8+', rating: 'brilliant' }, { san: 'Nxb8', rating: 'forced' }],
  [17, { san: 'Rd8#', rating: 'best' }],
];

const SIDES = [
  { name: 'Paul Morphy', dot: 'bg-white', accuracy: '97%' },
  { name: 'Duke Karl', dot: 'bg-black border border-white/60', accuracy: '84%' },
];

function MarkedMove({ move }: { move?: Marked }) {
  return move ? (
    <span className="flex items-center gap-2" translate="no">
      <MoveIcon rating={move.rating} className="w-5 h-5" />
      {move.san}
    </span>
  ) : (
    <span />
  );
}

export default function AnalyzeShow() {
  return (
    <section aria-labelledby="home-link-title" data-testid="home-link" className="scroll-mt-24 flex flex-col items-center gap-7">
      <div className="flex w-full max-w-[680px] flex-col items-center gap-4 text-center">
        <h2 id="home-link-title" className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.1]">
          Analyze your game
        </h2>
        <p className="text-base sm:text-lg font-medium text-white/75 leading-relaxed">Paste its link and see every move marked, from brilliant to blunder.</p>
        <GameLinkForm stacked />
        <p className="text-sm font-semibold text-white/65">
          Your first game is free, no account needed. <span>{`A free account analyzes ${ACCESS.free.reviews.most} games a day.`}</span>
        </p>
      </div>

      <div
        data-testid="analyze-example"
        className="grid w-full max-w-[420px] overflow-hidden rounded-3xl border border-white/15 bg-[#131313] md:max-w-[720px] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:max-w-none lg:grid-cols-[400px_minmax(0,1fr)_260px]"
      >
        <div className="p-4 sm:p-5">
          <div className="relative" aria-hidden="true">
            <MiniBoard fen={AFTER} lit={['b3', 'b8']} className="max-w-none" />
            <BoardMark rating="brilliant" square="b8" orientation="white" />
          </div>
        </div>
        {/* A phone has the board and the numbers only: with the moves the example was a screen and a half long. */}
        <ol className="max-md:hidden flex flex-col justify-center border-s border-white/10 p-4 lg:p-5 text-[15px] font-bold text-white" dir="ltr">
          {MOVES.map(([number, white, black]) => (
            <li key={number} className={`grid grid-cols-[30px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-lg px-2 py-[7px] ${number === SHOWN ? 'bg-[#39ff88]/15' : ''}`}>
              <span className="text-white/60 tabular-nums">{number}.</span>
              <MarkedMove move={white} />
              <MarkedMove move={black} />
            </li>
          ))}
        </ol>
        <div className="flex flex-col justify-center gap-3 lg:gap-4 border-white/10 px-5 pb-5 md:col-span-2 md:border-t md:pt-5 lg:col-span-1 lg:border-t-0 lg:border-s">
          <p className="text-sm font-semibold text-white/60">Accuracy</p>
          {SIDES.map(({ name, dot, accuracy }) => (
            <p key={name} className="flex items-center justify-between gap-3 font-bold text-white" translate="no">
              <span className="flex min-w-0 items-center gap-2 text-[15px]">
                <span className={`h-3 w-3 shrink-0 rounded-full ${dot}`} aria-hidden="true" /> {name}
              </span>
              <span className="text-3xl tracking-tight tabular-nums">{accuracy}</span>
            </p>
          ))}
          <a
            href={`/analysis?review=1&pgn=${encodeURIComponent(OPERA_PGN)}`}
            rel="nofollow"
            data-testid="analyze-example-open"
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-bold text-[#39ff88] hover:text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
          >
            See this game analyzed <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
