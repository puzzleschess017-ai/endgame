// Woodpecker and Blindfold Training need an account: a visitor who is not signed in sees the page blurred, with this card over it.
// The server refuses them the puzzles as well (requireAccount in server.ts), so the card is not the only lock.
import { useEffect, useRef, type ComponentType } from 'react';
import { Lock, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../auth';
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
            This training mode is for registered players. Creating an account is free and takes a minute, and your
            results are kept on every device.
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

/**
 * Wraps a page so that only a signed-in visitor can use it. Everybody else sees the page itself, blurred and
 * not clickable, with the sign-up card over it. The menu (the aside[data-site-menu] of the page) is lifted above the blur, so the
 * visitor can still go to another page (see .members-gate in index.css).
 */
export function membersOnly(title: string, Page: ComponentType): ComponentType {
  return function MembersOnlyPage() {
    const { session } = useAuth();
    const card = useRef<HTMLDivElement | null>(null);
    const page = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
      if (session) return;
      card.current?.querySelector<HTMLAnchorElement>('a')?.focus();
      // The content under the blur can not be reached with the keyboard either (the menu stays reachable).
      const mains = Array.from(page.current?.querySelectorAll('main') ?? []);
      const setInert = () => mains.forEach((m) => m.setAttribute('inert', ''));
      setInert();
      const later = window.setTimeout(() => {
        mains.splice(0, mains.length, ...Array.from(page.current?.querySelectorAll('main') ?? []));
        setInert();
      }, 500);
      return () => {
        window.clearTimeout(later);
        mains.forEach((m) => m.removeAttribute('inert'));
      };
    }, [session]);
    if (session) return <Page />;
    return (
      <div ref={page} className="members-gate">
        <Page />
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`${title} needs an account`}
          data-testid="members-gate"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 xl:pl-[120px] bg-[#0b1424]/60 backdrop-blur-md overflow-y-auto"
        >
          <div ref={card} className="w-full max-w-[520px] shadow-[0_16px_44px_rgba(4,9,20,0.6)] rounded-2xl">
            <SignInRequired title={title} compact />
          </div>
        </div>
      </div>
    );
  };
}
