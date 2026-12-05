// Translates the page text in the browser. Every text of the site is looked up (English text -> chosen language) in a
// dictionary that is loaded on demand, once per language. Text nodes and the attributes people read (placeholder, title,
// aria-label, alt) are translated; a MutationObserver does the same for everything React adds or changes later.
import { DICTIONARY } from './dictionary';
import { currentLang } from './index';

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);

let dict: Record<string, string> = {};

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

function lookup(text: string): string | null {
  const key = norm(text);
  if (!key) return null;
  const hit = dict[key];
  if (hit) return hit;
  // A text with numbers in it ("Cycle 2 of 5"): try the same sentence with the numbers as {n}.
  if (/\d/.test(key)) {
    const nums: string[] = [];
    const templ = key.replace(/\d+/g, (m) => {
      nums.push(m);
      return '{n}';
    });
    const t = dict[templ];
    if (t) {
      let i = 0;
      return t.replace(/\{n\}/g, () => nums[i++] ?? '');
    }
  }
  return null;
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

function translateAttrs(el: Element): void {
  if (skipped(el)) return;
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

function translateTitle(): void {
  const t = lookup(document.title);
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
    attributeFilter: ATTRS,
  });
}
