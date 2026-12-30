import { SECONDARY_BUTTON_CLASS, START_BUTTON_CLASS } from './panelUi';
import { signUpLink } from '../utils/guestTrial';
import { afterSignIn } from '../utils/signup';

/** The way on for a guest in one row, as high as the row of buttons it takes the place of in a panel (Mate in 2). */
export function GuestButtons({ path }: { path: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2" data-testid="guest-buttons">
      <a
        href={signUpLink(path)} rel="nofollow"
        data-testid="guest-trial-signup"
        className={`${START_BUTTON_CLASS} !min-h-[42px] !px-3 !py-1.5 !text-[15px] !leading-tight fit-text whitespace-nowrap overflow-hidden flex items-center justify-center text-center no-underline`}
      >
        Create a free account
      </a>
      <a href={`/login?next=${encodeURIComponent(afterSignIn(path))}`} rel="nofollow" className={`${SECONDARY_BUTTON_CLASS} !w-auto !py-1.5 whitespace-nowrap flex items-center justify-center no-underline`}>
        Log in
      </a>
    </div>
  );
}

/**
 * The end of a guest's trial (Blindfold round, Woodpecker cycle): create a free account to keep the result and go on.
 * `wide`: in the whole width of a page, the button stands next to the text and not under it. `tight`: in a panel that has to fit on one
 * screen, smaller.
 */
export default function GuestTrialEnd({ path, text, cta = 'Create a free account', wide = false, tight = false }: { path: string; text: string; cta?: string; wide?: boolean; tight?: boolean }) {
  return (
    <div className={`flex flex-col rounded-xl border border-[#39ff88]/40 bg-[#39ff88]/10 ${tight ? 'gap-2 p-2.5' : 'gap-2.5 p-3.5'} ${wide ? 'sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5' : ''}`} data-way-on data-testid="guest-trial-end">
      <p className={`${tight ? 'text-[13px]' : 'text-sm'} font-semibold text-white leading-snug ${wide ? 'sm:text-[15px]' : ''}`}>{text}</p>
      <div className={wide ? 'flex flex-col gap-2 sm:shrink-0' : 'contents'}>
        <a
          href={signUpLink(path)} rel="nofollow"
          data-testid="guest-trial-signup"
          className={`${START_BUTTON_CLASS} ${wide ? '!px-6 !py-2.5' : tight ? '!px-3 !py-1.5 !min-h-[44px]' : '!px-3'} max-sm:!text-[15px] flex items-center justify-center gap-2 text-center no-underline`}
        >
          {cta}
        </a>
        <p className="text-center text-[13px] font-semibold text-white/75">
          Free, no card needed.{' '}
          <a
            href={`/login?next=${encodeURIComponent(afterSignIn(path))}`} rel="nofollow"
            className="text-white/85 hover:text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
          >
            I already have an account
          </a>
        </p>
      </div>
    </div>
  );
}
