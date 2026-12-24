import { START_BUTTON_CLASS } from './panelUi';
import { signUpLink } from '../utils/guestTrial';
import { afterSignIn } from '../utils/signup';

/** The end of a guest's trial (Blindfold round, Woodpecker cycle): create a free account to keep the result and go on. */
export default function GuestTrialEnd({ path, text, cta = 'Create a free account' }: { path: string; text: string; cta?: string }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#39ff88]/40 bg-[#39ff88]/10 p-3.5" data-testid="guest-trial-end">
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
