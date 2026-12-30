// The page behind an entry of the menu that holds more than one training: Challenges, Blindfold and Tools (with the Library). A card for each,
// with what you do there and, once there are results, your best.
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

function Card({ item, line }: { item: NavItem; line?: StatLine }) {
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
  const split = group.part ? group.items.findIndex((item) => item.id === group.part!.from) : group.items.length;
  const first = group.items.slice(0, split);
  const cards = (items: NavItem[]) => (
    <ul className={`grid gap-3 sm:gap-4 ${items.length % 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
      {items.map((item) => (
        <li key={item.id}>
          <Card item={item} line={modes[item.id]?.[0]} />
        </li>
      ))}
    </ul>
  );
  // /tools#library: the page is drawn after the browser has looked for that place.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, []);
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
        {cards(first)}
        {group.part && (
          <section id={group.part.id} className="flex scroll-mt-24 flex-col gap-3 sm:gap-4">
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl font-bold text-white tracking-tight">
              <MenuIcon id={group.part.id} size={32} />
              {group.part.label}
            </h2>
            {cards(group.items.slice(first.length))}
          </section>
        )}
        {id === 'training' && (
          <a href="/blindfold/guide" className="self-start inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2" data-testid="blindfold-guide-link">
            How to learn blindfold chess <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </AppShell>
  );
}
