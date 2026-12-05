import { Instagram, MessageSquare, Youtube } from 'lucide-react';
import { CONTACT_EMAIL, SOCIAL_LINKS } from '../site';

const STYLE: Record<string, { icon: typeof Instagram; text: string; ring: string }> = {
  Instagram: { icon: Instagram, text: 'text-[#f472b6]', ring: 'border-[#f472b6]/40 hover:border-[#f472b6]' },
  YouTube: { icon: Youtube, text: 'text-[#f87171]', ring: 'border-[#f87171]/40 hover:border-[#f87171]' },
};

const PILL =
  'inline-flex items-center gap-2 rounded-xl border bg-[#0b1424]/95 backdrop-blur px-4 py-2.5 text-sm font-bold no-underline ' +
  'shadow-[0_8px_24px_rgba(4,9,20,0.5)] transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88]';

/**
 * Instagram, YouTube and Feedback as buttons in the bottom right corner of Home, on wide screens only (on a phone
 * they would cover the page; the footer has the same links there).
 */
export default function FloatingSocial() {
  const feedback = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Feedback on Chess Tactics Guide')}`;
  return (
    <nav aria-label="Follow and feedback" className="hidden lg:flex fixed right-5 bottom-5 z-[80] flex-col items-end gap-2.5" data-testid="floating-social">
      {SOCIAL_LINKS.map((link) => {
        const style = STYLE[link.label];
        const Icon = style.icon;
        return (
          <a key={link.href} href={link.href} target="_blank" rel="me noopener" className={`${PILL} ${style.text} ${style.ring}`}>
            <Icon className="w-5 h-5" aria-hidden="true" />
            {link.label}
          </a>
        );
      })}
      <a href={feedback} className={`${PILL} text-white border-white/20 hover:border-white/50`}>
        <MessageSquare className="w-5 h-5" aria-hidden="true" />
        Feedback
      </a>
    </nav>
  );
}
