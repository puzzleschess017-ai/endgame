import { useEffect } from 'react';
import { SOLVED_EVENT } from '../utils/xp';

/** The board on the screen (a training page can have only one), or null. */
function visible(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** A soft green glow over the board that fades out. */
function flashBoard(board: HTMLElement): void {
  const glow = document.createElement('div');
  glow.className = 'solve-flash';
  glow.setAttribute('aria-hidden', 'true');
  board.appendChild(glow);
  window.setTimeout(() => glow.remove(), 1000);
}

/** "+15 XP" rises from the board and flies into the level at the top, which then bumps. */
function flyXp(gained: number, from: DOMRect): void {
  const chip = document.createElement('div');
  chip.className = 'xp-fly';
  chip.setAttribute('aria-hidden', 'true');
  chip.textContent = `+${gained} XP`;
  document.body.appendChild(chip);
  const startX = from.left + from.width / 2;
  const startY = from.top + from.height / 2;
  chip.style.left = `${startX}px`;
  chip.style.top = `${startY}px`;

  const badge = visible('[data-testid="level-badge"], [data-testid="level-badge-compact"]');
  const target = badge?.getBoundingClientRect();
  const dx = target ? target.left + Math.min(target.width, 44) / 2 - startX : 0;
  const dy = target ? target.top + target.height / 2 - startY : -90;

  const flight = chip.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, calc(-50% - 36px)) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, calc(-50% - 36px)) scale(1)', opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.45)`, opacity: target ? 0.9 : 0 },
    ],
    { duration: 1100, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' },
  );
  flight.onfinish = () => {
    chip.remove();
    if (badge) {
      badge.classList.remove('level-badge-bump');
      void badge.offsetWidth; // start the bump again
      badge.classList.add('level-badge-bump');
    }
  };
}

/**
 * A small celebration when a puzzle is solved: the board glows green for a moment and the XP it gave flies into the level
 * at the top. Nothing moves for people who ask for less motion. Mounted once for the whole site (src/main.tsx).
 */
export default function SolveCelebration() {
  useEffect(() => {
    const onSolved = (event: Event) => {
      if (reducedMotion()) return;
      const gained = (event as CustomEvent<{ gained: number }>).detail?.gained ?? 0;
      const board = visible('[data-board-frame]');
      if (board) flashBoard(board);
      if (gained > 0) {
        const from = board?.getBoundingClientRect() ?? new DOMRect(window.innerWidth / 2 - 1, window.innerHeight / 2 - 1, 2, 2);
        flyXp(gained, from);
      }
    };
    window.addEventListener(SOLVED_EVENT, onSolved);
    return () => window.removeEventListener(SOLVED_EVENT, onSolved);
  }, []);
  return null;
}
