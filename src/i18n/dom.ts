// Translates the page text in the browser. Every text of the site is looked up (English text -> chosen language) in a
// dictionary that is loaded on demand, once per language. Text nodes and the attributes people read (placeholder, title,
// aria-label, alt) are translated; a MutationObserver does the same for everything React adds or changes later.
import { DICTIONARY } from './dictionary';
import { currentLang } from './index';
import { lookup as lookupText, type Dict } from './lookup.ts';
import { isTranslatedPath, localizedHref, splitLangPath } from './paths.ts';

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);

let dict: Dict = {};
const lookup = (text: string) => lookupText(dict, currentLang, text);

/** A text for something that is not in the page (a picture drawn on a canvas): translated when the language is loaded. */
export function translateString(text: string): string {
  if (currentLang === 'en') return text;
  return lookup(text) ?? text;
}

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate')) return true;
  }
  return false;
}

// What the node held before we changed it, so a later change by React is told apart from our own.
const original = new WeakMap<Node, string>();
const written = new WeakMap<Node, string>();

function translateText(node: Text): void {
  const value = node.nodeValue ?? '';
  if (written.get(node) === value) return; // our own write
  if (skipped(node.parentElement)) return;
  const t = lookup(value);
  if (t === null) {
    original.delete(node);
    written.delete(node);
    return;
  }
  const lead = value.match(/^\s*/)?.[0] ?? '';
  const trail = value.match(/\s*$/)?.[0] ?? '';
  const next = lead + t + trail;
  original.set(node, value);
  written.set(node, next);
  node.nodeValue = next;
}

const attrWritten = new WeakMap<Element, Record<string, string>>();

// A link to a page of the site keeps the language: /woodpecker becomes /ru/woodpecker (not /api/..., not files). A page that is
// only in English keeps its address: /ru/pricing would only redirect there. A click still keeps the visitor's language
// (utils/navigation.ts).
function localizeLink(el: Element): void {
  if (el.tagName !== 'A') return;
  const href = el.getAttribute('href');
  if (!href || !isTranslatedPath(href.split(/[?#]/, 1)[0])) return;
  const next = localizedHref(currentLang, href);
  if (next !== href) el.setAttribute('href', next);
}

function translateAttrs(el: Element): void {
  // What somebody types in a text field is never translated, its placeholder is.
  if (skipped(el.tagName === 'TEXTAREA' ? el.parentElement : el)) return;
  localizeLink(el);
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const w = attrWritten.get(el);
    if (w && w[a] === v) continue;
    const t = lookup(v);
    if (t === null) continue;
    el.setAttribute(a, t);
    attrWritten.set(el, { ...(w ?? {}), [a]: t });
  }
}

function translateTree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    translateText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  const base = root.nodeType === Node.DOCUMENT_NODE ? (root as Document).body : (root as Element);
  if (!base) return;
  if (base.nodeType === Node.ELEMENT_NODE) translateAttrs(base);
  const walker = document.createTreeWalker(base, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) translateText(n as Text);
    else translateAttrs(n as Element);
  }
}

const SITE_SUFFIX = ' | Chess Tactics Guide';

function translateTitle(): void {
  let t = lookup(document.title);
  // "Lesson title | Chess Tactics Guide": the lesson title is known on its own.
  if (t === null && document.title.endsWith(SITE_SUFFIX)) {
    const head = lookup(document.title.slice(0, -SITE_SUFFIX.length));
    if (head !== null) t = head + SITE_SUFFIX;
  }
  if (t && t !== document.title) document.title = t;
}

// A language is two files (server/langSplit.ts): the words of the site, and the long texts of the lessons and champions.
type Loaders = Record<string, () => Promise<Dict>>;
const CORE = import.meta.glob('./lang/*.json', { import: 'default', query: '?core' }) as Loaders;
const MORE = import.meta.glob('./lang/*.json', { import: 'default', query: '?more' }) as Loaders;

/** The pages made of those long texts: they wait for both files. The same list is in server/preload.ts. */
const CONTENT_PAGES = /^\/(?:endgames|openings|tactics|guides|world-champions|opening-trainer)(?:\/|$)/;

export async function startDomTranslation(): Promise<void> {
  if (currentLang === 'en' || typeof document === 'undefined') return;
  const file = `./lang/${currentLang}.json`;
  const loadMore = MORE[file];
  const needsMore = CONTENT_PAGES.test(splitLangPath(window.location.pathname).path);
  const [core, more] = await Promise.all([CORE[file]?.() ?? {}, needsMore ? loadMore?.() : undefined]);
  const small: Record<string, string> = {};
  for (const [k, v] of Object.entries(DICTIONARY)) if (v[currentLang]) small[k] = v[currentLang];
  dict = { ...core, ...more, ...small };

  const run = () => {
    translateTree(document.body);
    translateTitle();
  };
  run();
  if (!more && loadMore) {
    // The rest comes when the page is up, for the lessons opened from here.
    window.setTimeout(() => {
      loadMore().then(
        (rest) => {
          dict = { ...rest, ...dict };
          run();
        },
        () => {},
      );
    }, 1500);
  }

  let queued = false;
  const pending = new Set<Node>();
  const flush = () => {
    queued = false;
    const nodes = [...pending];
    pending.clear();
    for (const n of nodes) if (n.isConnected) translateTree(n);
    translateTitle();
  };
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') r.addedNodes.forEach((n) => pending.add(n));
      else if (r.type === 'characterData') pending.add(r.target);
      else if (r.type === 'attributes') pending.add(r.target);
    }
    if (!queued) {
      queued = true;
      queueMicrotask(flush);
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS, 'href'],
  });
}
