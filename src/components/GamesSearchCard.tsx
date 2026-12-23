// Home, for a visitor without an account: the username goes in here, and From Your Games searches it at once
// (utils/gamesStart.ts). It shows something of the visitor's own before anybody asks for an account.
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { PRIMARY_BUTTON_CLASS, SEGMENT_FRAME_CLASS, segmentClass } from './panelUi';
import { ACCESS } from '../utils/access';
import { leaveGamesStart } from '../utils/gamesStart';
import { goTo } from '../utils/goTo';
import { isUsername, type GameSite } from '../utils/ownGames';

const SITES: Array<{ id: GameSite; label: string }> = [
  { id: 'lichess', label: 'Lichess' },
  { id: 'chesscom', label: 'Chess.com' },
];

export default function GamesSearchCard() {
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

  return (
    <section
      aria-labelledby="home-games-title"
      data-testid="home-games"
      className="rounded-3xl border border-violet-400/25 bg-gradient-to-b from-violet-400/[0.12] to-[#16233b] to-70% p-5 sm:p-8 grid gap-5 lg:gap-12 lg:grid-cols-[1.1fr_1fr] items-center"
    >
      <div className="flex flex-col gap-2">
        <h2 id="home-games-title" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          What do you miss in your own games?
        </h2>
        <p className="text-base font-medium text-white/70 leading-relaxed">
          {`Type your username. The engine goes through your last ${ACCESS.guest.games.counts[0]} games and shows every mate and winning move you missed.`}
        </p>
      </div>
      <form className="flex flex-col gap-2.5" onSubmit={submit}>
        <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`}>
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
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={user}
            onChange={(e) => {
              setUser(e.target.value);
              setError(false);
            }}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={site === 'lichess' ? 'Your username on Lichess' : 'Your username on Chess.com'}
            placeholder={site === 'lichess' ? 'Your username on Lichess' : 'Your username on Chess.com'}
            data-testid="home-user"
            className="flex-1 min-w-0 min-h-[48px] rounded-xl bg-[#101b2f] border border-white/20 px-3.5 text-base font-bold text-white placeholder:text-white/45 focus:outline-none focus:border-[#39ff88]"
          />
          <button type="submit" data-testid="home-games-go" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-6 flex items-center justify-center gap-2 whitespace-nowrap`}>
            <Search className="w-4 h-4" aria-hidden="true" /> Show me
          </button>
        </div>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-[#ffd2cc]">
            {site === 'lichess' ? 'Type your username on Lichess.' : 'Type your username on Chess.com.'}
          </p>
        ) : (
          <p className="text-sm font-medium text-white/60">Free, and no account needed to look.</p>
        )}
      </form>
    </section>
  );
}
