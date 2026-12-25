import { isChristmasTime } from '../utils/season';

/** A small Christmas tree beside the name at the top. It comes and goes by itself (src/utils/season.ts). */
export default function ChristmasTree({ className = 'w-7 h-7' }: { className?: string }) {
  if (!isChristmasTime()) return null;
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true" data-testid="christmas-tree">
      <path d="M10.4 19h3.2v4h-3.2z" fill="#a16207" />
      <path d="M12 11.5 20.5 20h-17z" fill="#15803d" />
      <path d="M12 7.5 18.8 15H5.2z" fill="#16a34a" />
      <path d="M12 3.5 17 10H7z" fill="#22c55e" />
      <path d="m12 .3 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3L8.7 2.7l2.3-.3z" fill="#fde047" />
      <circle cx="10.3" cy="9" r=".95" fill="#f87171" />
      <circle cx="13.8" cy="12.8" r="1.05" fill="#fbbf24" />
      <circle cx="8.7" cy="13.5" r="1" fill="#60a5fa" />
      <circle cx="11.2" cy="17.6" r="1.1" fill="#f87171" />
      <circle cx="16.3" cy="18" r="1.05" fill="#f9a8d4" />
      <circle cx="6.9" cy="18.4" r=".95" fill="#fde047" />
    </svg>
  );
}
