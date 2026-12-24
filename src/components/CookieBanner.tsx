import { useConsent, setConsent } from '../utils/consent';

// On a phone it is a row of the page under the menu, so it never covers a Start button (most visitors arrive on a phone
// from social media); on a tablet it is a small bar at the bottom of the screen, and on a big screen it stands in the empty
// middle of the bar at the top (at the bottom it covered the search box of Home).
const BUTTON_BASE =
  'shrink-0 rounded-lg px-2.5 sm:px-3.5 py-1.5 text-sm font-bold cursor-pointer min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';

/** Asks once whether Google Analytics may be used. Hidden while the welcome window is open. */
export default function CookieBanner({ hidden }: { hidden: boolean }) {
  const consent = useConsent();
  if (hidden || consent !== null) return null;
  return (
    <div
      role="region"
      aria-label="Cookies"
      data-testid="cookie-banner"
      className="max-sm:mx-4 max-sm:mt-2 sm:fixed sm:inset-x-2 sm:bottom-2 sm:z-[90] sm:mx-auto sm:max-w-[620px] xl:bottom-auto xl:top-3 xl:start-auto xl:end-[400px] xl:mx-0 xl:w-[455px] rounded-xl border border-white/15 bg-[#16233b] px-3 py-1.5 sm:py-2 sm:shadow-[0_8px_24px_rgba(4,9,20,0.55)] flex items-center gap-2 sm:gap-2.5"
    >
      {/* On a phone one short row, so the Start button under it stays on the screen; the question leads to the details. */}
      <a href="/privacy" className="sm:hidden flex-1 min-w-0 text-xs leading-snug text-white underline underline-offset-2">
        Cookies for statistics?
      </a>
      <p className="max-sm:hidden flex-1 text-xs leading-snug text-white/80">
        We use Google Analytics cookies only if you accept.{' '}
        <a href="/privacy" className="underline underline-offset-2 text-white hover:text-[#39ff88]">
          Privacy
        </a>
      </p>
      <button
        type="button"
        data-testid="cookie-decline"
        onClick={() => setConsent('denied')}
        className={`${BUTTON_BASE} bg-transparent border border-white/20 text-white hover:border-white`}
      >
        Decline
      </button>
      <button
        type="button"
        data-testid="cookie-accept"
        onClick={() => setConsent('granted')}
        className={`${BUTTON_BASE} bg-[#39ff88] hover:bg-[#5cff9d] text-[#101b2f]`}
      >
        Accept
      </button>
    </div>
  );
}
