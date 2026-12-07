import type { ReactNode } from 'react';
import { LogIn } from 'lucide-react';
import AccessGate, { useGateOpen } from './AccessGate';
import CookieBanner from './CookieBanner';
import SiteLinks from './SiteLinks';
import Sidebar, { AccountControls, currentPath } from './Sidebar';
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
  /** A Login button at the top right, for a guest (Home): the welcome card keeps only Start training and Create account. */
  showLogin?: boolean;
  children: ReactNode;
}

/** The Login button at the top right of the page: light blue like the other Login buttons, small, and still. */
function TopLogin() {
  return (
    <a
      href="/login?next=%2F"
      data-testid="top-login"
      className="flex items-center justify-center gap-1.5 shrink-0 min-h-[40px] px-4 rounded-xl bg-sky-300 hover:bg-sky-200 text-[#0b1a33] text-sm font-bold no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
    >
      <LogIn className="w-4 h-4" aria-hidden="true" /> Login
    </a>
  );
}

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
      <Sidebar username={username} />
      <main className="flex-1 min-w-0 px-4 sm:px-6 py-5 xl:py-7">
        {/* On big screens the account buttons sit at the top right of the page (on small screens they are in the top bar). */}
        <div className={`${hideAccountBar && !heading ? 'hidden' : 'hidden xl:flex'} items-center justify-between gap-4 ${heading ? 'mb-11' : 'mb-2'} min-h-10`} data-testid="topright">
          <div className="min-w-0">{heading}</div>
          <div className="flex items-center gap-2 shrink-0">
            <SignUpPrompt path={path} />
            <LanguageSwitcher up={false} />
            {showLogin && <TopLogin />}
            {!showsSignUp && !showLogin && <ProfileMenu guestName={username} align="right" />}
            <AccountControls />
            <SoundMenu />
          </div>
        </div>
        {/* On small screens (where the account buttons are in the top bar) the button gets a row of its own. */}
        <SignUpPrompt path={path} className="xl:hidden ml-auto mb-4 w-fit" />
        {showLogin && (
          <div className="xl:hidden flex justify-end mb-4">
            <TopLogin />
          </div>
        )}
        {heading && <div className="xl:hidden mb-6">{heading}</div>}
        {children}
        <SiteLinks className="flex mt-10 pt-3 border-t border-white/10" />
      </main>
      <AccessGate />
      <CookieBanner hidden={gateOpen} />
    </div>
  );
}
