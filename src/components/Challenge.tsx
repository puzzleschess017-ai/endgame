// "Challenge a friend" on the Sprint and Streak pages (utils/challenge.ts has the rules and the link).
import { Swords } from 'lucide-react';
import { currentLang } from '../i18n';
import { translateString } from '../i18n/dom';
import { localizedHref } from '../i18n/paths.ts';
import { challengeMessage, encodeChallenge, outcomeOf, playedRun, resultMessage, type Challenge } from '../utils/challenge';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, StatTile } from './panelUi';
import ShareButton from './ShareButton';

const SITE = 'https://www.chesstacticsguide.com';

function pageLink(c: Challenge, vs = false): string {
  return `${SITE}${localizedHref(currentLang, `/${c.mode}`)}${vs ? `?vs=${encodeChallenge(c)}` : ''}`;
}

/** The button at the end of a run of one's own: the link with this run's puzzles and score. */
export function ChallengeButton({ challenge }: { challenge: Challenge }) {
  return (
    <div className="flex flex-col gap-1.5" data-testid="challenge-friend">
      <ShareButton
        text={`${translateString(challengeMessage(challenge))} ${pageLink(challenge, true)}`}
        label="Challenge a friend"
        icon={Swords}
        testId="challenge-send"
      />
      <p className="text-center text-[13px] font-semibold text-white/60">They get the same puzzles.</p>
    </div>
  );
}

/** Both scores beside each other. */
function Versus({ mine, theirs }: { mine: number; theirs: number }) {
  const outcome = outcomeOf(mine, theirs);
  return (
    <div className="grid grid-cols-2 gap-2.5" data-testid="challenge-versus">
      <StatTile label="You" value={String(mine)} tone={outcome === 'loss' ? undefined : 'good'} />
      <StatTile label="Your friend" value={String(theirs)} tone={outcome === 'win' ? undefined : 'good'} />
    </div>
  );
}

const TITLES = { win: 'You win!', draw: 'It is a draw', loss: 'Your friend wins' } as const;

export function challengeTitle(mine: number, theirs: number): string {
  return TITLES[outcomeOf(mine, theirs)];
}

/** The end of a challenge: the two scores and the button that sends them back. */
export function ChallengeResult({ challenge, mine }: { challenge: Challenge; mine: number }) {
  return (
    <>
      <Versus mine={mine} theirs={challenge.score} />
      <ShareButton text={`${translateString(resultMessage(challenge, mine))} ${pageLink(challenge)}`} label="Send the result" testId="challenge-send" />
    </>
  );
}

interface IntroProps {
  challenge: Challenge;
  name: string;
  loading: boolean;
  error: string | null;
  onStart: () => void;
  /** Leaves the challenge for puzzles of one's own. */
  onLeave: () => void;
}

/** The first screen of somebody who opened the link: the score to beat, and one button. */
export function ChallengeIntro({ challenge, name, loading, error, onStart, onLeave }: IntroProps) {
  const played = playedRun(challenge);
  const subtitle = challenge.minutes ? `${name} · ${challenge.minutes} min` : name;
  const leave = (
    <button type="button" onClick={onLeave} className={SECONDARY_BUTTON_CLASS} data-testid="challenge-leave">
      Play new puzzles
    </button>
  );
  if (played && !loading) {
    return (
      <div className={CARD_CLASS} data-testid="challenge-played">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">{played.friend ? challengeTitle(played.score, challenge.score) : 'This is your own challenge'}</h2>
          <p className="text-sm font-semibold text-white/60">{subtitle}</p>
        </div>
        {played.friend ? (
          <>
            <p className="text-sm font-medium text-white/80 leading-relaxed">You have already played this challenge. Only the first try counts.</p>
            <ChallengeResult challenge={challenge} mine={played.score} />
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-white/80 leading-relaxed">Send the link to a friend, who then tries to beat your score.</p>
            <ChallengeButton challenge={challenge} />
          </>
        )}
        {leave}
      </div>
    );
  }
  return (
    <div className={CARD_CLASS} data-testid="challenge-intro">
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight">Your friend challenges you</h2>
        <p className="text-sm font-semibold text-white/60">{subtitle}</p>
      </div>
      <div className="flex items-end gap-3">
        <span className="text-6xl font-bold text-[#39ff88] leading-none tabular-nums" data-testid="challenge-score">{challenge.score}</span>
        <span className="pb-1 text-sm font-semibold text-white/70 leading-snug">is the score to beat</span>
      </div>
      <p className="text-sm font-medium text-white/80 leading-relaxed">
        {challenge.mode === 'sprint'
          ? 'You get the same puzzles and the same time. They start easy and get harder. Every wrong move costs 10 seconds.'
          : 'You get the same puzzles. They start easy and get harder. One wrong move ends the run, and you may skip one puzzle.'}
      </p>
      {error && (
        <div role="alert" className="text-sm font-medium text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
          {error}
        </div>
      )}
      <button type="button" onClick={onStart} disabled={loading} className={PRIMARY_BUTTON_CLASS} data-testid="challenge-start">
        {loading ? 'Loading puzzles…' : 'Accept the challenge'}
      </button>
      {!loading && leave}
    </div>
  );
}
