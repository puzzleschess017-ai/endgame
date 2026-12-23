// Looking a text up in a language's dictionary (English text -> translation): the same rules in the browser
// (src/i18n/dom.ts) and on the server (server/i18n.ts), so a page reads the same either way.

export type Dict = Record<string, string>;

export const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * Fill the {n} / {sq} / {m} placeholders of a translation, in order, with the values taken out of the English text.
 * A language that needs another word order numbers them: {n#2} is the second value of the English text.
 */
function fill(t: string, values: string[]): string {
  let i = 0;
  return t.replace(/\{(?:n|sq|m)(?:#(\d+))?\}/g, (_, at?: string) => (at ? values[Number(at) - 1] : values[i++]) ?? '');
}

/** A move in chess notation (Qh7#, exd5, O-O), a square (e4) or a number. */
const MOVE_OR_NUMBER =
  /\b(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|[a-h][1-8])(?:=[QRBN])?[+#]?|\bO-O(?:-O)?[+#]?|\d+/g;

function lookupOne(dict: Dict, key: string): string | null {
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
    if (t) return fill(t, nums);
    // A text with squares or moves in it ("Is e4 light or dark?", "Correct! Qh7#"): a square as {sq}, a move as {m},
    // any other number as {n}.
    const values: string[] = [];
    const templ2 = key.replace(MOVE_OR_NUMBER, (m) => {
      values.push(m);
      return /^[a-h][1-8]$/.test(m) ? '{sq}' : /^\d+$/.test(m) ? '{n}' : '{m}';
    });
    const t2 = dict[templ2];
    if (t2) return fill(t2, values);
  }
  return null;
}

/** A whole date the way the account pages write it: "December 27, 2026". */
const LONG_DATE = /\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), (\d{4})\b/g;

/**
 * A sentence with a whole date in it ("Your subscription renews on December 27, 2026."): the sentence stands in the
 * dictionary with the date as {d}, and the date is written the way the language writes "27 December 2026".
 */
function lookupDated(dict: Dict, key: string): string | null {
  const dates: string[] = [];
  const templ = key.replace(LONG_DATE, (_, month: string, day: string, year: string) => {
    dates.push(`${day} ${month} ${year}`);
    return '{d}';
  });
  if (dates.length === 0) return null;
  const sentence = templ === '{d}' ? templ : dict[templ];
  const written = dates.map((date) => lookupOne(dict, date));
  if (!sentence || written.includes(null)) return null;
  let i = 0;
  return sentence.replace(/\{d\}/g, () => written[i++] ?? '');
}

// A move or a square on its own ("Qh7#", "e4", "O-O") reads the same in every language.
const NOTATION = /^(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?|O-O(?:-O)?)[+#]?$/;

/**
 * A sentence made of parts ("White rook on a1, black king on e8. Is it check?"), or one whose end mark is not in the
 * key: translate it part by part, but only when every part is known, so a sentence is never shown half translated.
 */
// Japanese and Chinese write their own commas and full stops between the parts of a sentence.
const CJK_MARKS: Record<string, string> = { '. ': '。', ': ': '：', '; ': '；', '? ': '？', '.': '。', '?': '？', ':': '：' };
const mark = (lang: string, m: string) => {
  if (lang !== 'ja' && lang !== 'zh') return m;
  if (m === ', ') return lang === 'ja' ? '、' : '，';
  return CJK_MARKS[m] ?? m;
};

function lookupParts(dict: Dict, lang: string, key: string): string | null {
  const parts = key.split(/(, |\. |: |; |\? | · )/);
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (i % 2 === 1) {
      out += mark(lang, part);
      continue;
    }
    if (part === '' || NOTATION.test(part) || !/[A-Za-z]{2}/.test(part)) {
      out += part;
      continue;
    }
    let t = lookupOne(dict, part);
    if (t === null) {
      const m = part.match(/^(.*?)([.?!:]+)$/);
      const inner = m ? lookupOne(dict, m[1]) : null;
      if (inner === null || !m) return null;
      t = inner + m[2].replace(/[.?:]/g, (x) => mark(lang, x));
    }
    out += t;
  }
  return out;
}

/** The translation of a text, or null when the dictionary does not have it (the text then stays English). */
export function lookup(dict: Dict, lang: string, text: string): string | null {
  const key = norm(text);
  if (!key) return null;
  const hit = lookupOne(dict, key) ?? lookupDated(dict, key) ?? lookupParts(dict, lang, key);
  if (hit !== null) return hit;
  // The text after a link in a list ("<a>Lesson</a>: what it teaches") starts with its separator: keep the separator
  // and translate the rest.
  const lead = /^([:;,·–—-]\s+)(.+)$/.exec(key);
  if (lead) {
    const rest = lookupOne(dict, lead[2]) ?? lookupParts(dict, lang, lead[2]);
    if (rest !== null) return mark(lang, lead[1].trimEnd() === ':' ? ': ' : lead[1]) + rest;
  }
  return null;
}

