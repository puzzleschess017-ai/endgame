import { ArrowRight, Check, Flame } from 'lucide-react';
import { useAuth } from '../auth';
import { ACCESS, FREE_ENDGAMES } from '../utils/access';
import { dayKey } from '../utils/activity';
import { dayDone, loadTraining, stepDone, TRAINING_GOAL, trainingRow, type TrainingStep } from '../utils/dailyTraining';
import { ENDGAME_LIST, loadEndgames, type Endgame } from '../utils/endgameTrainer';
import { dueItems, loadReview, openReview } from '../utils/mistakeReview';
import { chances, loadShownGames } from '../utils/ownGames';
import { PremiumOfferLink } from './PremiumOffer';
import { RailIcon, type RailIconName } from './RailIcons';

interface Task {
  step: TrainingStep;
  icon: RailIconName;
  title: string;
  detail: string;
  href: string;
}

/** The endgame of the day: the first one open to the player that is not done yet; when all are, another one every day. */
function endgameOf(day: string, premium: boolean): Endgame {
  const open = premium ? ENDGAME_LIST : ENDGAME_LIST.filter((e) => FREE_ENDGAMES.includes(e.id));
  const done = loadEndgames();
  return open.find((e) => done[e.id] !== 'solved') ?? open[Number(day.slice(-2)) % open.length];
}

/** The puzzles come from the player's own games or mistakes, and from Rated Puzzles for somebody who has neither. Any puzzle solved counts. */
function puzzlesOf(reviewLimit: number): Pick<Task, 'icon' | 'detail' | 'href'> {
  const store = loadShownGames();
  if (store && chances(store).some((p) => !p.solved)) return { icon: 'games', detail: 'From your own games', href: '/games' };
  if (dueItems(openReview(loadReview(), reviewLimit), new Date()).length > 0) return { icon: 'puzzles', detail: 'The ones you missed before', href: '/review' };
  return { icon: 'puzzles', detail: 'At your level', href: '/rated-puzzles' };
}

/** The training of the day, first on the Dashboard: three short things to do, in this order, and the days in a row they were all done. */
export default function DailyTrainingCard({ loading = false }: { loading?: boolean }) {
  const { tier } = useAuth();
  if (loading) return <div className="h-[262px] md:h-[150px] rounded-2xl border border-white/10 bg-[#171717] animate-pulse" aria-hidden="true" />;

  const day = dayKey(Date.now());
  const log = loadTraining();
  const today = log[day];
  const row = trainingRow(log, day);
  const over = dayDone(today);
  const endgame = endgameOf(day, tier === 'premium');
  /** A free account that has done its endgames repeats one of them every day: it is told so, and where the new ones are. */
  const repeats = tier === 'free' && loadEndgames()[endgame.id] === 'solved' && !stepDone(today, 'endgame');
  const tasks: Task[] = [
    { step: 'puzzles', title: 'Five puzzles', ...puzzlesOf(ACCESS[tier].review) },
    { step: 'mate', icon: 'mate', title: 'One mate in 2', detail: 'Hard: take your time', href: '/mate-in-2' },
    { step: 'endgame', icon: 'endgameTrainer', title: 'One endgame', detail: endgame.title, href: `/endgame-trainer?endgame=${endgame.id}` },
  ];
  /** The one to go on with is green, the others wait. */
  const next = tasks.find(({ step }) => !stepDone(today, step))?.step;

  return (
    <section aria-labelledby="training-title" data-testid="daily-training" className="rounded-2xl border border-[#39ff88]/40 bg-[#39ff88]/[0.06] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id="training-title" className="text-[17px] sm:text-lg font-bold text-white tracking-tight leading-snug">
          {over ? "Today's training is done!" : "Today's training"}
        </h2>
        {row > 0 && (
          <p className="shrink-0 inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] tabular-nums" data-testid="training-row">
            <Flame className="w-4 h-4" aria-hidden="true" /> {row === 1 ? '1 day in a row' : `${row} days in a row`}
          </p>
        )}
      </div>
      <ol className="grid md:grid-cols-3 gap-2 sm:gap-2.5">
        {tasks.map(({ step, icon, title, detail, href }) => {
          const done = stepDone(today, step);
          const first = step === next;
          return (
            <li key={step} className="min-w-0">
              <a
                href={href}
                data-testid={`training-${step}`}
                data-done={done}
                className={`h-full min-h-[60px] flex items-center gap-3 rounded-xl border px-3.5 py-2 no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88] ${
                  first ? 'border-[#39ff88] bg-[#39ff88]/15 hover:bg-[#39ff88]/25' : done ? 'border-white/10 bg-[#0d0d0d]/60' : 'border-white/20 bg-[#0d0d0d] hover:border-white'
                }`}
              >
                <RailIcon name={icon} size={28} />
                <span className="flex-1 min-w-0">
                  <span className={`block text-[15px] font-bold leading-tight ${done ? 'text-white/65' : 'text-white'}`}>{title}</span>
                  <span className="block truncate text-[13px] font-medium text-white/65 leading-snug">{detail}</span>
                </span>
                {done ? (
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#39ff88] flex items-center justify-center">
                    <Check className="w-4 h-4 text-[#0d0d0d]" strokeWidth={3} aria-hidden="true" />
                    <span className="sr-only">Done</span>
                  </span>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-2 text-sm font-bold text-white tabular-nums">
                    {TRAINING_GOAL[step] > 1 && <span data-testid={`training-count-${step}`}>{`${today?.[step] ?? 0}/${TRAINING_GOAL[step]}`}</span>}
                    <ArrowRight className={`w-4 h-4 rtl:rotate-180 ${first ? 'text-[#39ff88]' : 'text-white/60'}`} aria-hidden="true" />
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ol>
      {repeats && (
        <p className="text-[13px] font-semibold text-white/65 leading-snug" data-testid="training-repeats">
          <span>{`You have done all ${FREE_ENDGAMES.length} free endgames, so today you repeat one.`}</span> <PremiumOfferLink from="training" text={`Premium opens ${ENDGAME_LIST.length - FREE_ENDGAMES.length} more`} />
        </p>
      )}
    </section>
  );
}
