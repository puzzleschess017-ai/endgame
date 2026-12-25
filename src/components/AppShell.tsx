import { memo, type ReactNode } from 'react';
import { useAuth } from '../auth';
import LevelBadge from './LevelBadge';
import ReviewButton from './ReviewButton';
import AccessGate, { useGateOpen } from './AccessGate';
import ChristmasTree from './ChristmasTree';
import CookieBanner from './CookieBanner';
import SiteLinks from './SiteLinks';
import Sidebar, { AccountControls, TopLogin, currentPath } from './Sidebar';
import ProfileMenu, { PremiumCrown } from './ProfileMenu';
import SoundMenu from './SoundMenu';
import { HolidayScene, Lights, Snow, useHoliday } from './Holiday';
import LanguageSwitcher from './LanguageSwitcher';

interface AppShellProps {
  username?: string;
  /** A heading for the top of the page; on big screens it shares the row with the account buttons. */
  heading?: ReactNode;
  children: ReactNode;
  /** A page with a board: nothing moves around it (the holiday look). */
  calm?: boolean;
}

/**
 * The account buttons at the top right. Kept apart (memo), like the menu: a training page renders again twice a second
 * for its clock, and the menu and these buttons then need not render with it, which keeps the board smooth on a slow
 * device.
 */
const TopRight = memo(function TopRight({ username }: { username?: string }) {
  const { session } = useAuth();
  return (
    // The same buttons in the same order on every page: for someone signed in Review, Level, language, sound and the
    // profile; for a guest language, sound, Log in and Sign up. Nothing comes or goes from one tab to the next.
    <div className="flex items-center gap-2.5 shrink-0">
      {/* Review only for an account. The level for an account, and for a guest once they have played something (not on a
          first visit). */}
      {session && <ReviewButton />}
      <LevelBadge hideUntilPlayed={!session} />
      <LanguageSwitcher up={false} />
      <SoundMenu />
      {session ? <ProfileMenu guestName={username} align="right" /> : <TopLogin />}
      <AccountControls />
    </div>
  );
});
const MemoSidebar = memo(Sidebar);
const MemoSiteLinks = memo(SiteLinks);

/** Left side of the bar on big screens: the site's name, or "Hello, name!" for someone signed in; the same on every page. */
const BarGreeting = memo(function BarGreeting({ username }: { username?: string }) {
  const { session, name, tier, status } = useAuth();
  // The sign-in page leaves this place empty, so the site's name is never seen turning into the greeting: the
  // greeting is simply there on the next page.
  if (currentPath() === '/login') return <span className="me-auto" />;
  if (!session) {
    return (
      <p className="brand-name me-auto min-w-0 flex items-center gap-2.5 text-2xl text-white truncate" data-testid="bar-brand" translate="no">
        Chess Tactics Guide
        <ChristmasTree />
      </p>
    );
  }
  // The account's name is still on its way: keep the place empty rather than show one name and then another.
  if (status === 'loading') return <span className="me-auto" />;
  return (
    <h2 className="brand-name me-auto min-w-0 flex items-center gap-2.5 text-2xl text-white truncate" data-testid="bar-greeting">
      {'Hello, '}
      {name || username || 'Guest'}
      {'!'}
      {tier === 'premium' && <PremiumCrown className="w-6 h-6" />}
      <ChristmasTree />
    </h2>
  );
});

/**
 * Frame of every page: the menu on the left (a bar on top on small screens) and the page
 * content next to it. Home, Statistics and all training modes use it, so the menu never moves.
 */
export default function AppShell({ username, heading, children, calm = false }: AppShellProps) {
  const gateOpen = useGateOpen();
  const holiday = useHoliday();
  return (
    <div className="relative isolate min-h-screen text-white flex flex-col xl:flex-row">
      {/* For keyboard and screen-reader users: the first Tab jumps past the menu. Hidden until it has focus. */}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-900">
        Skip to content
      </a>
      {!calm && <Snow />}
      <MemoSidebar username={username} />
      <main id="main" className="flex-1 min-w-0 flex flex-col">
        <CookieBanner hidden={gateOpen} />
        {/* Big screens: a bar across the top, as high as the logo row of the menu, with the account buttons on the right. */}
        <div
          className="hidden xl:flex sticky top-0 z-[50] h-20 items-center justify-end gap-4 px-6 bg-[#0b1322] border-b border-white/10"
          data-testid="topright"
        >
          {/* Before the buttons, so that their menus open over it. */}
          <Lights still={calm} />
          <BarGreeting username={username} />
          <TopRight username={username} />
        </div>
        <div className="relative xl:hidden">
          <Lights still={calm} />
        </div>
        {/* Only the page itself fades in on a move to another page; the bars above stay. */}
        <div className="page-fade flex-1 flex flex-col px-4 sm:px-6 pt-5 pb-3 xl:pt-6">
          {/* On big screens the greeting is in the bar above, so here it shows only on smaller screens. */}
          {heading && <div className="mb-6 xl:hidden">{heading}</div>}
          <div className={`min-w-0 ${holiday ? 'pb-24 sm:pb-32' : 'pb-10'} xl:pb-5`}>{children}</div>
          {/* On a short page the links stand at the bottom of the window, not right under the content. */}
          <div className="relative mt-auto">
            <HolidayScene />
            <MemoSiteLinks className="flex pt-3 border-t border-white/10" />
          </div>
        </div>
      </main>
      <AccessGate />
    </div>
  );
}
