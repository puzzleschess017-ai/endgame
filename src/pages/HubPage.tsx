// The page behind an entry of the menu that holds more than one training: Puzzles, Blindfold, Tools and Library. A card for each,
// with what you do there and, once there are results, your best. In Puzzles the first card is the training to
// learn with (Woodpecker), so it stands over the others, wide.
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import AppShell from '../components/AppShell';
import { groupById, MenuIcon, type NavItem } from '../components/menuItems';
import { RailIcon, railColour } from '../components/RailIcons';
import { useSyncVersion } from '../sync';
import { setPageTitle } from '../utils/pageTitle';
import { HUB_TITLES } from '../utils/hubText';
import { readSavedUsername } from '../utils/profile';
import { collectHomeStats, type StatLine } from '../utils/stats';

const CARD =
  'group relative h-full rounded-2xl bg-[#171717] border border-white/10 hover:border-[var(--card)] no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';

function Best({ line }: { line?: StatLine }) {
  if (!line) return null;
  return (
    <span className="self-start rounded-full bg-white/[0.07] px-2.5 py-1 text-xs font-semibold text-white/75 tabular-nums" data-testid="hub-best">
      <span>{line.label}</span>: <strong className="text-white">{line.value}</strong>
    </span>
  );
}

function BigCard({ item, line }: { item: NavItem; line?: StatLine }) {
  return (
    <a href={item.href} data-testid={`hub-${item.id}`} className={`${CARD} flex items-center gap-4 sm:gap-7 p-5 sm:p-7`}>
      <span className="shrink-0 flex items-center justify-center w-[76px] h-[76px] sm:w-[120px] sm:h-[120px] rounded-2xl bg-[#101010]">
        <span className="sm:hidden">
          <MenuIcon id={item.id} size={52} />
        </span>
        <span className="hidden sm:inline">
          <MenuIcon id={item.id} size={84} />
        </span>
      </span>
      <span className="min-w-0 flex-1 flex flex-col gap-2">
        <span className="text-xl sm:text-2xl font-bold leading-tight tracking-tight text-white">{item.label}</span>
        <span className="text-[15px] font-medium leading-relaxed text-white/70 max-w-[52ch]">{item.text}</span>
        <Best line={line} />
      </span>
      <ArrowRight className="hidden sm:block w-6 h-6 shrink-0 text-white/40 group-hover:text-[var(--card)]" aria-hidden="true" />
    </a>
  );
}

function SmallCard({ item, line }: { item: NavItem; line?: StatLine }) {
  return (
    <a href={item.href} data-testid={`hub-${item.id}`} className={`${CARD} flex sm:flex-col items-center sm:items-start gap-4 p-4 sm:p-5`}>
      <MenuIcon id={item.id} size={42} />
      <span className="min-w-0 flex-1 flex flex-col gap-1.5">
        <span className="text-lg font-bold leading-tight text-white">{item.label}</span>
        <span className="text-sm font-medium leading-snug text-white/65">{item.text}</span>
        <Best line={line} />
      </span>
      <ArrowRight className="sm:hidden w-5 h-5 shrink-0 text-white/40" aria-hidden="true" />
    </a>
  );
}

export default function HubPage({ id }: { id: string }) {
  const group = groupById(id);
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const modes = useMemo(() => collectHomeStats().modes, [syncVersion]);
  useEffect(() => setPageTitle(HUB_TITLES[group.href]), [group.href]);
  const learnFirst = id === 'puzzles';
  const [first, ...rest] = group.items;
  const cards = learnFirst ? rest : group.items;
  return (
    <AppShell username={username}>
      <div className="w-full max-w-[960px] mx-auto flex flex-col gap-5 sm:gap-6" data-testid={`hub-page-${id}`} style={{ ['--card' as string]: railColour(group.icon) }}>
        <header className="flex items-center gap-4">
          <RailIcon name={group.icon} size={48} />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{group.label}</h1>
            <p className="mt-0.5 text-[15px] font-medium text-white/70">{group.intro}</p>
          </div>
        </header>
        <div className="flex flex-col gap-3 sm:gap-4">
          {learnFirst && <BigCard item={first} line={modes[first.id]?.[0]} />}
          <ul className={`grid gap-3 sm:gap-4 ${cards.length % 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
            {cards.map((item) => (
              <li key={item.id}>
                <SmallCard item={item} line={modes[item.id]?.[0]} />
              </li>
            ))}
          </ul>
        </div>
        {id === 'training' && (
          <a href="/blindfold/guide" className="self-start inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2" data-testid="blindfold-guide-link">
            How to learn blindfold chess <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </AppShell>
  );
}
