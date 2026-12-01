// Every training mode needs an account: a visitor who is not signed in gets this card instead of the page.
// The server refuses them the puzzles as well (requireAccount in server.ts), so the card is not the only lock.
import { useEffect, type ComponentType } from 'react';
import { Lock, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../auth';
import AppShell from './AppShell';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';

function nextParam(): string {
  return typeof window === 'undefined' ? '%2F' : encodeURIComponent(window.location.pathname || '/');
}

/** The "create a free account to play" card. `title` names what is locked, e.g. "Puzzle Streak". */
export function SignInRequired({ title, compact = false }: { title?: string; compact?: boolean }) {
  const next = nextParam();
  return (
    <div
      data-testid="sign-in-required"
      className={`w-full ${compact ? '' : 'max-w-[520px] mx-auto mt-6 sm:mt-12'} bg-[#16233b] border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col gap-5`}
    >
      <div className="flex items-start gap-3">
        <Lock aria-hidden="true" className="h-6 w-6 mt-1 shrink-0 text-[#39ff88]" />
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            {title ? `${title} needs an account` : 'Create a free account to play'}
          </h2>
          <p className="mt-2 text-sm font-medium text-white/80 leading-relaxed">
            Every training mode on Chess Tactics Guide is for registered players. Creating an account is free and
            takes a minute, and your results are kept on every device.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <a
          href={`/login?tab=signup&next=${next}`}
          data-testid="members-create"
          className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
        >
          <UserPlus className="w-5 h-5" aria-hidden="true" /> Create a free account
        </a>
        <a
          href={`/login?next=${next}`}
          data-testid="members-sign-in"
          className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
        >
          <LogIn className="w-4 h-4" aria-hidden="true" /> I already have an account
        </a>
      </div>
    </div>
  );
}

/** Wraps a page so that only a signed-in visitor gets it; everybody else sees the sign-up card in the usual frame. */
export function membersOnly(title: string, Page: ComponentType): ComponentType {
  return function MembersOnlyPage() {
    const { session } = useAuth();
    useEffect(() => {
      if (!session) document.title = `${title} | Chess Tactics Guide`;
    }, [session]);
    if (session) return <Page />;
    return (
      <AppShell>
        <SignInRequired title={title} />
      </AppShell>
    );
  };
}
