import { SECONDARY_BUTTON_CLASS, START_BUTTON_CLASS } from './panelUi';
import { signUpLink } from '../utils/guestTrial';
import { afterSignIn } from '../utils/signup';

/** The way on for a guest in one row, as high as the row of buttons it takes the place of in a panel (Mate in 2). */
export function GuestButtons({ path }: { path: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" data-testid="guest-buttons">
      <a
        href={signUpLink(path)}
        data-testid="guest-trial-signup"
        className={`${START_BUTTON_CLASS} !min-h-[42px] !px-3 !py-1.5 !text-[15px] !leading-tight fit-text whitespace-nowrap overflow-hidden flex items-center justify-center text-center no-underline`}
      >
        Create a free account
      </a>
      <a href={`/login?next=${encodeURIComponent(afterSignIn(path))}`} className={`${SECONDARY_BUTTON_CLASS} !w-auto !py-1.5 whitespace-nowrap flex items-center justify-center no-underline`}>
        Log in
      </a>
    </div>
  );
}

/** The end of a guest's trial (Blindfold round, Woodpecker cycle): create a free account to keep the result and go on. */
export default function GuestTrialEnd({ path, text, cta = 'Create a free account' }: { path: string; text: string; cta?: string }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#39ff88]/40 bg-[#39ff88]/10 p-3.5" data-way-on data-testid="guest-trial-end">
      <p className="text-sm font-semibold text-white leading-snug">{text}</p>
      <a
        href={signUpLink(path)}
        data-testid="guest-trial-signup"
        className={`${START_BUTTON_CLASS} !px-3 max-sm:!text-[15px] flex items-center justify-center gap-2 text-center no-underline`}
      >
        {cta}
      </a>
      <p className="text-center text-[13px] font-semibold text-white/75">
        Free, no card needed.{' '}
        <a
          href={`/login?next=${encodeURIComponent(afterSignIn(path))}`}
          className="text-white/85 hover:text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        >
          I already have an account
        </a>
      </p>
    </div>
  );
}
