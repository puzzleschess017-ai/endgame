// Moves read aloud (blindfold training): a move in the usual notation ("Nxf3+") becomes words ("Knight takes f 3,
// check") and the browser's own speech says them, in English whatever the site's language. Off by default; the choice is kept in the browser.
// Browsers without speech simply say nothing.

export type SpeechLang = 'en' | 'sr' | 'de' | 'es' | 'fr' | 'pt' | 'ru' | 'hi' | 'ja' | 'zh' | 'tr' | 'fa';

interface Words {
  K: string;
  Q: string;
  R: string;
  B: string;
  N: string;
  takes: string;
  check: string;
  mate: string;
  short: string;
  long: string;
  promotes: string;
  voice: string;
}

const WORDS: Record<SpeechLang, Words> = {
  en: { K: 'King', Q: 'Queen', R: 'Rook', B: 'Bishop', N: 'Knight', takes: 'takes', check: 'check', mate: 'checkmate', short: 'castles short', long: 'castles long', promotes: 'promotes to', voice: 'en-US' },
  sr: { K: 'kralj', Q: 'dama', R: 'top', B: 'lovac', N: 'skakač', takes: 'uzima', check: 'šah', mate: 'mat', short: 'mala rokada', long: 'velika rokada', promotes: 'postaje', voice: 'sr-RS' },
  de: { K: 'König', Q: 'Dame', R: 'Turm', B: 'Läufer', N: 'Springer', takes: 'schlägt', check: 'Schach', mate: 'Schachmatt', short: 'kurze Rochade', long: 'lange Rochade', promotes: 'wird zur', voice: 'de-DE' },
  es: { K: 'rey', Q: 'dama', R: 'torre', B: 'alfil', N: 'caballo', takes: 'captura', check: 'jaque', mate: 'jaque mate', short: 'enroque corto', long: 'enroque largo', promotes: 'corona', voice: 'es-ES' },
  fr: { K: 'roi', Q: 'dame', R: 'tour', B: 'fou', N: 'cavalier', takes: 'prend', check: 'échec', mate: 'échec et mat', short: 'petit roque', long: 'grand roque', promotes: 'promotion en', voice: 'fr-FR' },
  pt: { K: 'rei', Q: 'dama', R: 'torre', B: 'bispo', N: 'cavalo', takes: 'captura', check: 'xeque', mate: 'xeque-mate', short: 'roque pequeno', long: 'roque grande', promotes: 'promove a', voice: 'pt-BR' },
  ru: { K: 'король', Q: 'ферзь', R: 'ладья', B: 'слон', N: 'конь', takes: 'берёт', check: 'шах', mate: 'мат', short: 'короткая рокировка', long: 'длинная рокировка', promotes: 'превращается в', voice: 'ru-RU' },
  hi: { K: 'राजा', Q: 'वज़ीर', R: 'हाथी', B: 'ऊँट', N: 'घोड़ा', takes: 'मारता है', check: 'शह', mate: 'शह और मात', short: 'छोटा कैसलिंग', long: 'बड़ा कैसलिंग', promotes: 'बनता है', voice: 'hi-IN' },
  ja: { K: 'キング', Q: 'クイーン', R: 'ルーク', B: 'ビショップ', N: 'ナイト', takes: '取る', check: 'チェック', mate: 'チェックメイト', short: 'キングサイドキャスリング', long: 'クイーンサイドキャスリング', promotes: '昇格', voice: 'ja-JP' },
  tr: { K: 'şah', Q: 'vezir', R: 'kale', B: 'fil', N: 'at', takes: 'alır', check: 'şah', mate: 'mat', short: 'kısa rok', long: 'uzun rok', promotes: 'terfi eder', voice: 'tr-TR' },
  fa: { K: 'شاه', Q: 'وزیر', R: 'رخ', B: 'فیل', N: 'اسب', takes: 'می‌گیرد', check: 'کیش', mate: 'مات', short: 'قلعه کوتاه', long: 'قلعه بلند', promotes: 'ارتقا به', voice: 'fa-IR' },
  zh: { K: '王', Q: '后', R: '车', B: '象', N: '马', takes: '吃', check: '将军', mate: '将杀', short: '短易位', long: '长易位', promotes: '升变为', voice: 'zh-CN' },
};

function wordsFor(lang: string): Words {
  return WORDS[(lang in WORDS ? lang : 'en') as SpeechLang];
}

/** A square said letter and number apart ("f 3"), so every voice reads it as a square. */
function square(sq: string): string {
  return `${sq[0]} ${sq[1]}`;
}

/** "Nxf3+" → "Knight takes f 3, check"; "exd8=Q#" → "e takes d 8, promotes to Queen, checkmate"; "O-O" → "castles short". */
export function sanToWords(san: string, lang = 'en'): string {
  const w = wordsFor(lang);
  const clean = san.trim();
  const ending = clean.endsWith('#') ? w.mate : clean.endsWith('+') ? w.check : '';
  const body = clean.replace(/[+#!?]+$/, '');
  let main: string;
  if (/^O-O-O$|^0-0-0$/.test(body)) main = w.long;
  else if (/^O-O$|^0-0$/.test(body)) main = w.short;
  else {
    const m = body.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?$/);
    if (!m) return clean;
    const [, piece, fromFile, fromRank, takes, to, promo] = m;
    const parts: string[] = [];
    if (piece) parts.push(w[piece as keyof Words]);
    const from = `${fromFile ?? ''}${fromRank ?? ''}`;
    if (from) parts.push(from.length === 2 ? square(from) : from);
    if (takes) parts.push(w.takes);
    parts.push(square(to));
    main = parts.join(' ');
    if (promo) main += `, ${w.promotes} ${w[promo as keyof Words]}`;
  }
  return ending ? `${main}, ${ending}` : main;
}

export const SPEAK_KEY = 'ctg_speak_moves_v1';

export function loadSpeakMoves(): boolean {
  try {
    return localStorage.getItem(SPEAK_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSpeakMoves(on: boolean): void {
  try {
    if (on) localStorage.setItem(SPEAK_KEY, '1');
    else localStorage.removeItem(SPEAK_KEY);
  } catch {
    // ignore storage errors
  }
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/**
 * Says a move (in the usual notation) aloud, when reading aloud is on. Always in English: the browsers' voices for
 * other languages (Serbian above all) read chess moves badly. `_lang` is kept for the callers.
 */
export function speakMove(san: string, _lang?: string, force = false): void {
  if (!san || !canSpeak() || (!force && !loadSpeakMoves())) return;
  const lang = 'en';
  const words = sanToWords(san, lang);
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.lang = wordsFor(lang).voice;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  } catch {
    // speech failed: the move is still shown as text
  }
}
