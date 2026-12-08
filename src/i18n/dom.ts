// Translates the page text in the browser. Every text of the site is looked up (English text -> chosen language) in a
// dictionary that is loaded on demand, once per language. Text nodes and the attributes people read (placeholder, title,
// aria-label, alt) are translated; a MutationObserver does the same for everything React adds or changes later.
import { DICTIONARY } from './dictionary';
import { currentLang } from './index';
import { lookup as lookupText, type Dict } from './lookup.ts';
import { localizedPath, splitLangPath } from './paths.ts';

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

// A link to a page of the site keeps the language: /woodpecker becomes /ru/woodpecker (not /api/..., not files).
const NOT_PAGES = /^\/(?:api|assets|pieces|covers|sounds|welcome|fonts|ebooks)\/|\.[a-z0-9]+$/i;

function localizeLink(el: Element): void {
  if (el.tagName !== 'A') return;
  const href = el.getAttribute('href');
  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
  const [path, rest = ''] = href.split(/(?=[?#])/, 2) as [string, string?];
  if (NOT_PAGES.test(path) || splitLangPath(path).lang !== 'en') return;
  el.setAttribute('href', localizedPath(currentLang, path) + (href.slice(path.length) || rest));
}

function translateAttrs(el: Element): void {
  if (skipped(el)) return;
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

const LOADERS = import.meta.glob('./lang/*.json', { import: 'default' }) as Record<string, () => Promise<Record<string, string>>>;

export async function startDomTranslation(): Promise<void> {
  if (currentLang === 'en' || typeof document === 'undefined') return;
  const load = LOADERS[`./lang/${currentLang}.json`];
  const big = load ? await load() : {};
  const small: Record<string, string> = {};
  for (const [k, v] of Object.entries(DICTIONARY)) if (v[currentLang]) small[k] = v[currentLang];
  dict = { ...big, ...small };

  const run = () => {
    translateTree(document.body);
    translateTitle();
  };
  run();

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
