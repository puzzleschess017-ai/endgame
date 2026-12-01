import { useConsent, setConsent } from '../utils/consent';

// Small, low bar: on a phone it must not cover the page (most visitors arrive on a phone from social media).
const BUTTON_BASE =
  'shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-bold cursor-pointer min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]';

/** Asks once whether Google Analytics may be used. Hidden while the welcome window is open. */
export default function CookieBanner({ hidden }: { hidden: boolean }) {
  const consent = useConsent();
  if (hidden || consent !== null) return null;
  return (
    <div
      role="region"
      aria-label="Cookies"
      data-testid="cookie-banner"
      className="fixed inset-x-2 bottom-2 z-[90] mx-auto max-w-[620px] rounded-xl border border-white/15 bg-[#16233b]/95 backdrop-blur px-3 py-2 shadow-[0_8px_24px_rgba(4,9,20,0.55)] flex items-center gap-2.5"
    >
      <p className="flex-1 text-xs leading-snug text-white/80">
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
