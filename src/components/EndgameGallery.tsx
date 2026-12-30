// The Endgame Trainer before an endgame is chosen: the chapters side by side and, under them, every endgame of the open one as a
// small board, so the position itself says what it is about.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import DiagramBoard from './DiagramBoard';
import { cardClass, DoneMark, GalleryHead, GalleryTabs, GRID_CLASS, Mark, showNotice } from './gallery';
import { UnlockNotice, type Locks } from './locks';
import { PRIMARY_BUTTON_CLASS } from './panelUi';
import { SideDisc } from './PhoneBar';
import { useAuth } from '../auth';
import { FREE_ENDGAMES, unlockHint, type Tier } from '../utils/access';
import { ENDGAME_GROUPS, ENDGAME_LIST, POSITIONS, type Endgame, type EndgameGroup } from '../utils/endgameTrainer';

interface EndgameGalleryProps {
  title: string;
  chapter: EndgameGroup;
  onChapter: (id: EndgameGroup) => void;
  /** How many of its positions are solved. */
  solved: (id: string) => number;
  /** The open endgames that come back today, and the way to play the first of them. */
  due: Endgame[];
  onReview: () => void;
  /** The lowest plan that may play it. */
  needs: (item: Endgame) => Tier;
  locks: Locks;
  onPick: (item: Endgame) => void;
  /** The endgame the player comes back from, or was sent to: its board comes into view. */
  current?: Endgame;
  /** What Premium adds, for everybody without it. */
  offer: ReactNode;
}

export default function EndgameGallery({ title, chapter, onChapter, solved, due, onReview, needs, locks, onPick, current, offer }: EndgameGalleryProps) {
  const { tier } = useAuth();
  const isDone = (id: string) => solved(id) > 0;
  const premium = tier === 'premium';
  const count = ENDGAME_LIST.filter((e) => isDone(e.id)).length;
  const isFree = (item: Endgame) => FREE_ENDGAMES.includes(item.id);
  const items = ENDGAME_LIST.filter((e) => e.group === chapter);
  // Without Premium the free ones of the chapter stand first.
  if (!premium) items.sort((a, b) => Number(isFree(b)) - Number(isFree(a)));
  const next = premium ? items.find((e) => !isDone(e.id)) : undefined;

  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (current) list.current?.querySelector(`[data-testid="endgame-${current.id}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  return (
    <section className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 sm:gap-5" aria-label={title} data-testid="endgame-trainer">
      <GalleryHead title={title} count={`${count} of ${ENDGAME_LIST.length} solved`} part={count / ENDGAME_LIST.length} countId="endgame-count">
        {`Pick an endgame and play it against the computer. Each one has ${POSITIONS} positions.`}
      </GalleryHead>

      {due.length > 0 && (
        <button type="button" onClick={onReview} className={`${PRIMARY_BUTTON_CLASS} sm:!w-auto sm:self-start sm:!px-8`} data-testid="review-due">
          {due.length === 1 ? 'Review 1 endgame due today' : `Review ${due.length} endgames due today`}
        </button>
      )}

      <GalleryTabs
        label={title}
        active={chapter}
        onPick={onChapter}
        testId={(id) => (id ? `endgame-chapter-${id}` : 'endgame-chapters')}
        className="lg:grid-cols-5"
        tabs={ENDGAME_GROUPS.map(({ id, label }) => {
          const all = ENDGAME_LIST.filter((e) => e.group === id);
          return { id, label, done: all.filter((e) => isDone(e.id)).length, of: all.length };
        })}
      />

      {offer && <div className="max-sm:hidden">{offer}</div>}

      <ul ref={list} className={GRID_CLASS} data-testid="endgame-list">
        {items.map((item, at) => {
          const shut = locks.isLocked(needs(item));
          return [
            <li key={item.id}>
              <button
                type="button"
                aria-disabled={shut || undefined}
                title={shut ? unlockHint(tier, needs(item)) : undefined}
                onClick={locks.choose(item.title, needs(item), () => onPick(item))}
                data-testid={`endgame-${item.id}`}
                className={cardClass(item === next)}
              >
                <DiagramBoard bare fen={item.fen} orientation={item.player} className={`block w-full ${shut ? 'opacity-50' : ''}`} />
                <span className="flex w-full flex-1 flex-col justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3">
                  <span className={`break-words text-balance text-[14px] font-bold leading-snug sm:text-[15px] ${shut ? 'text-white/70' : 'text-white'}`}>{item.title}</span>
                  <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] font-semibold text-white/65">
                    <span className="flex shrink-0 items-center gap-2">
                      <SideDisc side={item.player} />
                      {item.goal === 'win' ? 'Win' : 'Draw'}
                    </span>
                    {shut ? (
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : due.includes(item) ? (
                      <Mark tone="due">Review today</Mark>
                    ) : isDone(item.id) ? (
                      <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
                        {`${solved(item.id)}/${POSITIONS}`}
                        <DoneMark />
                      </span>
                    ) : !premium && isFree(item) ? (
                      <Mark tone="free">Free</Mark>
                    ) : (
                      item === next && <Mark tone="next">Next</Mark>
                    )}
                  </span>
                </span>
              </button>
            </li>,
            shut && locks.notice?.what === item.title && (
              <li key={`${item.id}-notice`} ref={showNotice} className="col-span-full scroll-my-6">
                <UnlockNotice notice={locks.notice} />
              </li>
            ),
            // On a phone the first boards come before the offer.
            offer && at === 1 && (
              <li key="offer" className="col-span-full sm:hidden">
                {offer}
              </li>
            ),
          ];
        })}
      </ul>
    </section>
  );
}
