// The username goes in here, on Home and on the Dashboard, and Your Games searches it at once (utils/gamesStart.ts). A visitor
// sees something of their own before anybody asks for an account.
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { SEGMENT_FRAME_CLASS, segmentClass } from './panelUi';
import { RailIcon } from './RailIcons';
import { leaveGamesStart } from '../utils/gamesStart';
import { goTo } from '../utils/goTo';
import { isUsername, type GameSite } from '../utils/ownGames';

/** The violet box of Your Games, on Home and on the Dashboard: the colour of its icon in the menu. */
export const GAMES_BOX_CLASS = 'rounded-2xl border border-white/45 bg-white/[0.13]';

export const GAMES_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-white hover:bg-neutral-200 px-5 text-[15px] font-bold text-[#0d0d0d] whitespace-nowrap no-underline cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300';

const SITES: Array<{ id: GameSite; label: string }> = [
  { id: 'lichess', label: 'Lichess' },
  { id: 'chesscom', label: 'Chess.com' },
];

/** `wide`: one row on a big screen; otherwise the choice of the site stands beside the title. `guest`: for a visitor (Home), who is told that no account is needed. */
export default function GamesSearch({ wide = false, guest = !wide }: { wide?: boolean; guest?: boolean }) {
  const [site, setSite] = useState<GameSite>('lichess');
  const [user, setUser] = useState('');
  const [error, setError] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = user.trim();
    if (!isUsername(name)) {
      setError(true);
      return;
    }
    leaveGamesStart({ site, user: name });
    goTo('/games');
  };

  const ask = site === 'lichess' ? 'Your username on Lichess' : 'Your username on Chess.com';
  const choice = (
    <div className={`grid grid-cols-2 w-full sm:w-[190px] shrink-0 ${SEGMENT_FRAME_CLASS}`}>
      {SITES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={site === id}
          data-testid={`home-site-${id}`}
          onClick={() => {
            setSite(id);
            setError(false);
          }}
          className={segmentClass(site === id, true, true)}
        >
          {label}
        </button>
      ))}
    </div>
  );
  const note = error ? (
    <p role="alert" className="text-[13px] font-semibold text-[#ffd2cc]">
      {site === 'lichess' ? 'Type your username on Lichess.' : 'Type your username on Chess.com.'}
    </p>
  ) : (
    <p className="text-[13px] font-medium text-white/65">
      {!guest ? 'The tactics you missed, the ones you found and the ones your opponent had.' : 'Free, and no account needed to look.'}
    </p>
  );

  return (
    <section aria-labelledby="home-games-title" data-testid="home-games" className={`${GAMES_BOX_CLASS} p-4 flex flex-col gap-2.5 ${wide ? 'lg:flex-row lg:items-center lg:gap-5' : ''}`}>
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 ${wide ? 'lg:flex-1 lg:min-w-0' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <RailIcon name="games" size={wide ? 34 : 28} />
          <div className="min-w-0">
            <h2 id="home-games-title" className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">
              What do you miss in your own games?
            </h2>
            {wide && note}
          </div>
        </div>
        {!wide && choice}
      </div>
      <form className={`flex flex-col sm:flex-row gap-2.5 ${wide ? 'lg:w-[600px] lg:shrink-0' : ''}`} onSubmit={submit}>
        {wide && choice}
        <input
          value={user}
          onChange={(e) => {
            setUser(e.target.value);
            setError(false);
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={ask}
          placeholder={ask}
          data-testid="home-user"
          className="flex-1 min-w-0 min-h-[48px] rounded-xl bg-[#0d0d0d] border border-white/20 px-3.5 text-[15px] font-bold text-white placeholder:text-sm placeholder:font-semibold placeholder:text-white/45 focus:outline-none focus:border-white"
        />
        <button type="submit" data-testid="home-games-go" className={GAMES_BUTTON_CLASS}>
          <Search className="w-4 h-4" aria-hidden="true" /> Show me
        </button>
      </form>
      {!wide && note}
    </section>
  );
}
