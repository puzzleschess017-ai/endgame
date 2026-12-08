import { memo, type ReactNode } from 'react';
import LevelBadge from './LevelBadge';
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
const TopRight = memo(function TopRight({ path, username, showLogin, showsSignUp }: { path: string; username?: string; showLogin: boolean; showsSignUp: boolean }) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <SignUpPrompt path={path} />
      <LevelBadge />
      <LanguageSwitcher up={false} />
      {showLogin && <TopLogin />}
      {!showsSignUp && !showLogin && <ProfileMenu guestName={username} align="right" />}
      <AccountControls />
      <SoundMenu />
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
    <div className="min-h-screen app-bg text-white xl:flex">
      <MemoSidebar username={username} />
      <main className="flex-1 min-w-0 px-4 sm:px-6 py-5 xl:py-7">
        {/* On big screens the account buttons sit at the top right of the page (on small screens they are in the top bar). */}
        <div className={`${hideAccountBar && !heading ? 'hidden' : 'hidden xl:flex'} items-center justify-between gap-4 ${heading ? 'mb-11' : 'mb-5'} min-h-10`} data-testid="topright">
          <div className="min-w-0 flex-1">{heading}</div>
          <TopRight path={path} username={username} showLogin={showLogin} showsSignUp={showsSignUp} />
        </div>
        {/* On small screens (where the account buttons are in the top bar) the button gets a row of its own. */}
        <SignUpPrompt path={path} className="xl:hidden ml-auto mb-4 w-fit" />
        {heading && <div className="xl:hidden mb-6">{heading}</div>}
        {children}
        <MemoSiteLinks className="flex mt-10 pt-3 border-t border-white/10" />
      </main>
      <AccessGate />
      <CookieBanner hidden={gateOpen} />
    </div>
  );
}
