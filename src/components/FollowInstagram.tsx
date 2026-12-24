import { Camera } from 'lucide-react';
import { SOCIAL_LINKS } from '../site';
import { SECONDARY_BUTTON_CLASS } from './panelUi';

const INSTAGRAM = SOCIAL_LINKS.find((link) => link.label === 'Instagram')!.href;

/** "Follow on Instagram", for someone who has just finished a puzzle: the next ones are shown there every day. */
export default function FollowInstagram() {
  return (
    <a
      href={INSTAGRAM}
      target="_blank"
      rel="noopener"
      data-testid="follow-instagram"
      className={`${SECONDARY_BUTTON_CLASS} !px-2 !text-[13px] leading-tight flex items-center justify-center gap-1.5 text-center no-underline`}
    >
      <Camera className="w-4 h-4 shrink-0" aria-hidden="true" /> Follow on Instagram
    </a>
  );
}
