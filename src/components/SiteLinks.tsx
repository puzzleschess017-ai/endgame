import { GUIDES_LINK, LEGAL_LINKS, SOCIAL_LINKS } from '../site';
import { HolidayToggle } from './Holiday';
import { tr } from '../i18n';
import { setConsent } from '../utils/consent';

/** About, Privacy and Contact, plus a way to change the cookie choice. Sits at the end of the page. */
export default function SiteLinks({ className = '', cookies = true }: { className?: string; cookies?: boolean }) {
  return (
    <footer className={`flex-wrap items-center justify-center gap-x-4 gap-y-0 text-xs font-semibold text-white/60 ${className}`}>
      {[LEGAL_LINKS[0], GUIDES_LINK, ...LEGAL_LINKS.slice(1)].map((link) => (
        <a key={link.href} href={link.href} className="py-2.5 sm:py-1.5 text-white/70 no-underline hover:text-[#39ff88]">
          {tr(link.label)}
        </a>
      ))}
      {SOCIAL_LINKS.map((link) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="me noopener"
          data-testid={`social-${link.label.toLowerCase()}`}
          className="py-2.5 sm:py-1.5 text-white/70 no-underline hover:text-[#39ff88]"
        >
          {link.label}
        </a>
      ))}
      {cookies && (
        <button
          type="button"
          data-testid="cookie-settings"
          onClick={() => setConsent(null)}
          className="py-2.5 sm:py-1.5 text-white/70 hover:text-[#39ff88] cursor-pointer"
        >
          {tr('Cookies')}
        </button>
      )}
      <HolidayToggle className="py-2.5 sm:py-1.5 text-white/70 hover:text-[#39ff88] cursor-pointer" />
    </footer>
  );
}
