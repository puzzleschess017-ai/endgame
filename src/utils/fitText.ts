// Words never break into two lines in small boxes (rail labels, choice buttons): an element with the class
// "fit-text" keeps one line, and when its text (in any language) is wider than the box, its font gets smaller
// just enough to fit (not below 11px, so it stays readable). Runs again whenever text changes (a language loads, React updates).

// Never smaller than this: words must stay easy to read. A text that still does not fit then goes onto two lines
// between words (never inside a word).
const MIN_PX = 11;

function textWidth(el: HTMLElement): number {
  let width = 0;
  const range = document.createRange();
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      width += range.getBoundingClientRect().width;
    } else if (node instanceof HTMLElement) {
      // Badges in a corner (the lock mark) do not take room in the line.
      if (getComputedStyle(node).position === 'absolute') continue;
      width += node.getBoundingClientRect().width;
    }
  }
  return width;
}

/** What an element looked like when it was fitted: nothing to do until its text or its room changes. */
let fitted = new WeakMap<HTMLElement, { text: string; width: number }>();

function fit(el: HTMLElement): void {
  const text = el.textContent ?? '';
  const width = el.clientWidth;
  const last = fitted.get(el);
  if (width === 0 || (last && last.text === text && last.width === width)) return;
  fitted.set(el, { text, width });
  el.style.fontSize = '';
  el.style.whiteSpace = '';
  const style = getComputedStyle(el);
  const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  if (room <= 0) return;
  let size = parseFloat(style.fontSize);
  let guard = 0;
  while (textWidth(el) > room + 0.5 && size > MIN_PX && guard++ < 20) {
    size -= 0.5;
    el.style.fontSize = `${size}px`;
  }
  if (textWidth(el) > room + 0.5) el.style.whiteSpace = 'normal';
}

let queued = false;
function fitAll(): void {
  queued = false;
  document.querySelectorAll<HTMLElement>('.fit-text').forEach(fit);
}
function queue(): void {
  if (queued) return;
  queued = true;
  requestAnimationFrame(fitAll);
}

export function startFitText(): void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return;
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', queue);
  void document.fonts?.ready.then(() => {
    fitted = new WeakMap(); // the letters have another width now
    queue();
  });
  queue();
}
