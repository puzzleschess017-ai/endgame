import { memo, type ReactNode } from 'react';
import { useAuth } from '../auth';
import LevelBadge from './LevelBadge';
import ReviewButton from './ReviewButton';
import AccessGate, { useGateOpen } from './AccessGate';
import CookieBanner from './CookieBanner';
import SiteLinks from './SiteLinks';
import Sidebar, { AccountControls, TopLogin, currentPath } from './Sidebar';
import SignUpPrompt, { useShowsSignUp } from './SignUpPrompt';
import ProfileMenu from './ProfileMenu';
import SoundMenu from './SoundMenu';
import LanguageSwitcher from './LanguageSwitcher';

interface AppShellProps {
  username?: string;
  /** A heading for the top of the page; on big screens it shares the row with the account buttons. */
  heading?: ReactNode;
  /** Leave out the row of account buttons on big screens. */
  hideAccountBar?: boolean;
  /** A Login button at the top right on big screens, for a guest (Home); on small screens it is in the top bar. */
  showLogin?: boolean;
  children: ReactNode;
}

/**
 * The account buttons at the top right. Kept apart (memo), like the menu: a training page renders again twice a second
 * for its clock, and the menu and these buttons then need not render with it, which keeps the board smooth on a slow
 * device.
 */
const TopRight = memo(function TopRight({ path, username, showsSignUp }: { path: string; username?: string; showLogin: boolean; showsSignUp: boolean }) {
  const { session } = useAuth();
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <SignUpPrompt path={path} />
      <ReviewButton />
      <LevelBadge />
      <LanguageSwitcher up={false} />
      <SoundMenu />
      {/* Signed in: the profile menu. A guest: Log in and Sign up on every page, as in the design (on a training page
          that already offers Create account, Log in alone beside it). */}
      {session ? <ProfileMenu guestName={username} align="right" /> : showsSignUp ? <TopLogin compact /> : <TopLogin />}
      <AccountControls />
    </div>
  );
});
const MemoSidebar = memo(Sidebar);
const MemoSiteLinks = memo(SiteLinks);

/**
 * Frame of every page: the menu panel on the left (a bar on top on small screens) and the page
 * content next to it. Home, Statistics and all training modes use it, so the menu never moves.
 */
export default function AppShell({ username, heading, hideAccountBar = false, showLogin = false, children }: AppShellProps) {
  const gateOpen = useGateOpen();
  const path = currentPath();
  const showsSignUp = useShowsSignUp(path);
  return (
    <div className="min-h-screen text-white xl:flex">
      {/* For keyboard and screen-reader users: the first Tab jumps past the menu. Hidden until it has focus. */}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-900">
        Skip to content
      </a>
      <MemoSidebar username={username} />
      <main id="main" className="flex-1 min-w-0">
        {/* Big screens: a bar across the top, as high as the logo row of the menu, with the account buttons on the right. */}
        <div
          className={`${hideAccountBar && !heading ? 'hidden' : 'hidden xl:flex'} sticky top-0 z-[50] h-20 items-center justify-between gap-4 px-6 bg-[#0b1322]/90 backdrop-blur border-b border-white/10`}
          data-testid="topright"
        >
          {/* The heading of the page (the greeting on the dashboard) on the left of the bar, as it was beside the buttons. */}
          <div className="page-fade min-w-0 flex-1">{heading}</div>
          <TopRight path={path} username={username} showLogin={showLogin} showsSignUp={showsSignUp} />
        </div>
        {/* Only the page itself fades in on a move to another page; the bars above stay. */}
        <div className="page-fade px-4 sm:px-6 py-5 xl:py-7">
          {heading && <div className="xl:hidden mb-6">{heading}</div>}
          {children}
          <MemoSiteLinks className="flex mt-10 pt-3 border-t border-white/10" />
        </div>
      </main>
      <AccessGate />
      <CookieBanner hidden={gateOpen} />
    </div>
  );
}
