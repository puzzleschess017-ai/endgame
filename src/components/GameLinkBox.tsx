// A link to a game goes in here, on Home (AnalyzeShow.tsx) and on the Dashboard, and Board Analysis opens it (utils/gameLinkStart.ts). A game
// on Chess.com needs the name of a player too: that page asks for it.
import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { MenuIcon } from './menuItems';
import MoveIcon from './MoveIcon';
import type { MoveRating } from '../utils/moveRating';
import { readGameLink } from '../utils/gameLink';
import { leaveGameLink } from '../utils/gameLinkStart';
import { goTo } from '../utils/goTo';

/** `stacked`: the button under the field on a phone, in the big section of Home. */
export function GameLinkForm({ stacked = false }: { stacked?: boolean }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!readGameLink(text)) {
      setError(true);
      return;
    }
    leaveGameLink(text.trim());
    goTo('/analysis');
  };

  return (
    <form className="flex w-full min-w-0 flex-col gap-2" onSubmit={submit}>
      <div className={`flex gap-2.5 ${stacked ? 'max-sm:flex-col' : ''}`}>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(false);
          }}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Link to a game on Chess.com or Lichess"
          placeholder="Link to a game on Chess.com or Lichess"
          data-testid="home-link-input"
          className="flex-1 min-w-0 min-h-[48px] rounded-xl bg-[#0d0d0d] border border-white/20 px-3.5 text-[15px] font-bold text-white placeholder:text-sm placeholder:font-semibold placeholder:text-white/45 focus:outline-none focus:border-[#39ff88]"
        />
        <button
          type="submit"
          data-testid="home-link-go"
          className={`inline-flex shrink-0 items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#39ff88] hover:bg-[#5cff9e] text-[15px] font-bold text-[#0d0d0d] whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${stacked ? 'px-6' : 'px-4 sm:px-5'}`}
        >
          Analyze <ArrowRight className={`w-4 h-4 ${stacked ? '' : 'max-sm:hidden'}`} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-semibold text-[#ffd2cc]">
          That is not a link to a game on Chess.com or Lichess.
        </p>
      )}
    </form>
  );
}

const SHOWN: MoveRating[] = ['brilliant', 'great', 'best', 'inaccuracy', 'mistake', 'blunder'];

/** The first thing on the Dashboard. */
export default function GameLinkBox() {
  return (
    <section
      aria-labelledby="home-link-title"
      data-testid="home-link"
      className="rounded-2xl border border-[#39ff88]/45 bg-[#39ff88]/[0.08] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6"
    >
      <div className="flex items-center gap-3 min-w-0 lg:flex-1">
        <MenuIcon id="analyze" size={36} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id="home-link-title" className="text-[17px] sm:text-xl font-bold text-white tracking-tight leading-snug">
              Analyze your game
            </h2>
            <span className="flex items-center gap-1" aria-hidden="true">
              {SHOWN.map((rating) => (
                <MoveIcon key={rating} rating={rating} title={false} className="w-[18px] h-[18px]" />
              ))}
            </span>
          </div>
          <p className="text-[13px] font-medium text-white/70">Paste its link and see every move marked, from brilliant to blunder.</p>
        </div>
      </div>
      <div className="lg:w-[520px] lg:shrink-0">
        <GameLinkForm />
      </div>
    </section>
  );
}
