import { SIGNUP_BUTTON_CLASS } from './panelUi';
import { signUpLink } from '../utils/guestTrial';
import { afterSignIn } from '../utils/signup';

/** The end of a guest's trial (Blindfold round, Woodpecker cycle): create a free account to keep the result and go on. */
export default function GuestTrialEnd({ path, text, cta = 'Create a free account' }: { path: string; text: string; cta?: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#ffffff]/40 bg-[#ffffff]/10 p-4" data-testid="guest-trial-end">
      <p className="text-sm font-semibold text-white leading-relaxed">{text}</p>
      <a
        href={signUpLink(path)}
        data-testid="guest-trial-signup"
        className={`${SIGNUP_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
      >
        {cta}
      </a>
      <p className="text-center text-[13px] font-semibold text-white/75">
        Free, no card needed.{' '}
        <a
          href={`/login?next=${encodeURIComponent(afterSignIn(path))}`}
          className="text-white/85 hover:text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#ffffff]"
        >
          I already have an account
        </a>
      </p>
    </div>
  );
}
