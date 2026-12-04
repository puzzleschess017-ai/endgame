// A thin bar at the top of the page for guests while a promotion runs (src/utils/promo.ts says which and until when).
// It can be closed, and stays closed on this device.
import { useState } from 'react';
import { Gift, X } from 'lucide-react';
import { useAuth } from '../auth';
import { PROMO, dismissPromo, promoDismissed, promoRunning } from '../utils/promo';
import { signUpHref } from '../utils/signup';

export default function PromoBanner({ path }: { path: string }) {
  const { tier } = useAuth();
  const [closed, setClosed] = useState(promoDismissed);
  if (tier !== 'guest' || closed || !promoRunning() || path.startsWith('/login')) return null;
  return (
    <div
      role="region"
      aria-label="Giveaway"
      data-testid="promo-banner"
      className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[#4ade80]/40 bg-[#4ade80]/10 px-3 py-2.5 sm:px-4"
    >
      <Gift className="w-5 h-5 shrink-0 text-[#4ade80]" aria-hidden="true" />
      <p className="flex-1 min-w-[12rem] text-sm leading-snug text-white">{PROMO.text}</p>
      <a
        href={signUpHref(path)}
        data-testid="promo-signup"
        className="shrink-0 rounded-lg bg-[#4ade80] hover:bg-[#6ee7a0] px-3 py-1.5 min-h-[36px] flex items-center text-sm font-bold text-[#252e3b] no-underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80]"
      >
        {PROMO.cta}
      </a>
      <button
        type="button"
        aria-label="Close"
        data-testid="promo-close"
        onClick={() => {
          dismissPromo();
          setClosed(true);
        }}
        className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80]"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
