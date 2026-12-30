import type { AppearanceSettings, BoardTheme, PieceSet } from '../types';

export const APPEARANCE_STORAGE_KEY = 'endgame_woodpecker_appearance_v1';
export const BOARD_THEME_STORAGE_KEY = 'endgame_woodpecker_board_theme';
export const PIECE_SET_STORAGE_KEY = 'endgame_woodpecker_piece_set';
export const BOARD_SIZE_STORAGE_KEY = 'endgame_woodpecker_board_size';

export const BOARD_SIZES = [320, 360, 400, 440, 480, 520, 560, 600, 640, 680, 720, 760] as const;
export const DEFAULT_BOARD_SIZE = 560;

/**
 * Look of every board on the site (Woodpecker and each training mode): rounded corners, a hairline
 * ring and a soft shadow, with no frame around it. Use this class on the element that is exactly
 * as big as the board so all modes look and measure the same.
 */
export const BOARD_FRAME_CLASS =
  'rounded-xl overflow-hidden shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_16px_44px_rgba(4,9,20,0.45)]';

/**
 * Board edge length in px for a container of `raw` px: a whole number of 8 px squares, so the
 * squares are crisp and every mode ends up with exactly the same board. Null while unmeasured.
 */
export function snapBoardSize(raw: number, dpr: number = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, squares = 8): number | null {
  const whole = Math.floor(raw);
  if (!Number.isFinite(whole) || whole <= 0) return null;
  if (Number.isInteger(dpr)) return Math.max(squares, Math.floor(whole / squares) * squares);
  // A screen scale such as 125% or 150% (or browser zoom): a square of 8 CSS px would end on half a device pixel, and
  // some squares would come out a pixel bigger than their neighbours. Use a whole number of device pixels per square.
  const square = Math.max(1, Math.floor((raw * dpr) / squares));
  return (square * squares) / dpr;
}

export const BOARD_SIZE_CLASS_MAP: Record<number, string> = {
  320: 'max-w-[min(320px,100%)]',
  360: 'max-w-[min(360px,100%)]',
  400: 'max-w-[min(400px,100%)]',
  440: 'max-w-[min(440px,100%)]',
  480: 'max-w-[min(480px,100%)]',
  520: 'max-w-[min(520px,100%)]',
  560: 'max-w-[min(560px,100%)]',
  600: 'max-w-[min(600px,100%)]',
  640: 'max-w-[min(640px,100%)]',
  680: 'max-w-[min(680px,100%)]',
  720: 'max-w-[min(720px,100%)]',
  760: 'max-w-[min(760px,100%)]',
};

export const BOARD_THEMES: Array<{
  id: BoardTheme;
  name: string;
  lightClass: string;
  darkClass: string;
}> = [
  { id: 'green', name: 'Green', lightClass: 'bg-[#eeeed2]', darkClass: 'bg-[#769656]' },
  { id: 'brown', name: 'Brown', lightClass: 'bg-[#f0d9b5]', darkClass: 'bg-[#b58863]' },
  { id: 'maple', name: 'Maple', lightClass: 'bg-[#debd91]', darkClass: 'bg-[#b87541]' },
  { id: 'blue', name: 'Blue', lightClass: 'bg-[#dee3e6]', darkClass: 'bg-[#8ca2ad]' },
  { id: 'ocean', name: 'Ocean', lightClass: 'bg-[#e4ecf3]', darkClass: 'bg-[#4f7ea6]' },
  { id: 'teal', name: 'Teal', lightClass: 'bg-[#e3efe9]', darkClass: 'bg-[#4f9186]' },
  { id: 'purple', name: 'Purple', lightClass: 'bg-[#e6dff0]', darkClass: 'bg-[#7d5ba6]' },
  { id: 'grey', name: 'Grey', lightClass: 'bg-[#e0e0e0]', darkClass: 'bg-[#888888]' },
  { id: 'pink', name: 'Pink', lightClass: 'bg-[#f4e1e6]', darkClass: 'bg-[#c26a85]' },
];

/**
 * The site sells Premium: add only a set whose licence allows commercial use (the list of Lichess, COPYING.md in its repository,
 * names every licence; Alpha, Staunty and the other sets marked "NC" there do not). The author and the licence stand on the About
 * page and, with the text of the licences, in public/pieces/licences.txt.
 */
export const PIECE_SETS: Array<{ id: PieceSet; name: string; by: string; licence: string }> = [
  { id: 'merida', name: 'Merida', by: 'Armando Hernandez Marroquin', licence: 'GPL' },
  { id: 'cburnett', name: 'Cburnett', by: 'Colin M.L. Burnett', licence: 'GPL' },
  { id: 'chessnut', name: 'Chessnut', by: 'Alexis Luengas', licence: 'Apache 2.0' },
  { id: 'celtic', name: 'Celtic', by: 'Maurizio Monge', licence: 'MIT' },
  { id: 'spatial', name: 'Spatial', by: 'Maurizio Monge', licence: 'MIT' },
  { id: 'fantasy', name: 'Fantasy', by: 'Maurizio Monge', licence: 'MIT' },
  { id: 'mpchess', name: 'MPChess', by: 'Maxime Chupin', licence: 'GPL' },
  { id: 'papercut', name: 'Papercut', by: 'Nikolay Anzarov', licence: 'CC BY 4.0' },
  { id: 'rhosgfx', name: 'RhosGFX', by: 'RhosGFX', licence: 'CC0' },
];

/** "Merida (Armando Hernandez Marroquin, GPL), Celtic, Spatial, Fantasy (Maurizio Monge, MIT)": the sets of one author together. */
export function pieceCredits(): string {
  const byAuthor = new Map<string, string[]>();
  for (const { name, by, licence } of PIECE_SETS) {
    const whose = by === name ? licence : `${by}, ${licence}`;
    byAuthor.set(whose, [...(byAuthor.get(whose) ?? []), name]);
  }
  return [...byAuthor].map(([whose, names]) => `${names.join(', ')} (${whose})`).join(', ');
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  boardSize: DEFAULT_BOARD_SIZE,
  boardTheme: 'maple',
  pieceSet: 'merida',
};

const VALID_THEMES = new Set<BoardTheme>(BOARD_THEMES.map((theme) => theme.id));
// A set that was taken off the site (saved in someone's browser or account) is not in the list: they get the default one.
const VALID_PIECES = new Set<PieceSet>(PIECE_SETS.map((set) => set.id));

export function clampBoardSize(size: number): number {
  let closest: number = DEFAULT_BOARD_SIZE;
  let bestDiff = Infinity;
  for (const s of BOARD_SIZES) {
    const diff = Math.abs(s - size);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = s;
    }
  }
  return closest;
}

/** Width class for the board column of a given board size (falls back to the default size). */
export function boardSizeClassFor(size: number): string {
  return BOARD_SIZE_CLASS_MAP[size] ?? BOARD_SIZE_CLASS_MAP[DEFAULT_BOARD_SIZE];
}

/**
 * The next smaller (-1) or larger (+1) entry of BOARD_SIZES. Returns `size` itself at either end,
 * and moves a size that is not in the list to its nearest entry first.
 */
export function stepBoardSize(size: number, direction: -1 | 1): number {
  const current = clampBoardSize(size);
  const index = BOARD_SIZES.indexOf(current as (typeof BOARD_SIZES)[number]);
  const next = Math.min(BOARD_SIZES.length - 1, Math.max(0, index + direction));
  return BOARD_SIZES[next];
}

export function loadAppearanceSettings(): AppearanceSettings {
  let boardTheme: BoardTheme = DEFAULT_APPEARANCE.boardTheme;
  let pieceSet: PieceSet = DEFAULT_APPEARANCE.pieceSet;
  let boardSize: number = DEFAULT_APPEARANCE.boardSize;

  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
      if (typeof parsed.boardSize === 'number') {
        boardSize = clampBoardSize(parsed.boardSize);
      }
      if (parsed.boardTheme && VALID_THEMES.has(parsed.boardTheme as BoardTheme)) {
        boardTheme = parsed.boardTheme as BoardTheme;
      }
      if (parsed.pieceSet && VALID_PIECES.has(parsed.pieceSet as PieceSet)) {
        pieceSet = parsed.pieceSet as PieceSet;
      }
    }

    // Direct key fallbacks if saved as individual keys
    const directTheme = (
      localStorage.getItem(BOARD_THEME_STORAGE_KEY) ||
      localStorage.getItem('boardTheme') ||
      localStorage.getItem('board_theme')
    ) as BoardTheme | null;
    if (directTheme && VALID_THEMES.has(directTheme)) {
      boardTheme = directTheme;
    }

    const directPieces = (
      localStorage.getItem(PIECE_SET_STORAGE_KEY) ||
      localStorage.getItem('pieceSet') ||
      localStorage.getItem('piece_set')
    ) as PieceSet | null;
    if (directPieces && VALID_PIECES.has(directPieces)) {
      pieceSet = directPieces;
    }

    const directSize = localStorage.getItem(BOARD_SIZE_STORAGE_KEY) || localStorage.getItem('boardSize');
    if (directSize && !Number.isNaN(Number(directSize))) {
      boardSize = clampBoardSize(Number(directSize));
    }
  } catch {
    // Return defaults on error
  }

  return {
    boardSize,
    boardTheme,
    pieceSet,
  };
}

export function saveAppearanceSettings(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings));
    localStorage.setItem(BOARD_THEME_STORAGE_KEY, settings.boardTheme);
    localStorage.setItem(PIECE_SET_STORAGE_KEY, settings.pieceSet);
    localStorage.setItem(BOARD_SIZE_STORAGE_KEY, String(settings.boardSize));
    // Additional shorthand keys for developer convenience
    localStorage.setItem('boardTheme', settings.boardTheme);
    localStorage.setItem('pieceSet', settings.pieceSet);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveBoardTheme(theme: BoardTheme): void {
  try {
    const current = loadAppearanceSettings();
    saveAppearanceSettings({ ...current, boardTheme: theme });
  } catch {}
}

export function savePieceSet(pieceSet: PieceSet): void {
  try {
    const current = loadAppearanceSettings();
    saveAppearanceSettings({ ...current, pieceSet });
  } catch {}
}

/** The colours of each board theme, for every board of the site (the big board and the small pictures). */
export const BOARD_THEME_PALETTES: Record<
  BoardTheme,
  { light: string; dark: string; lastMove: string; coordLight: string; coordDark: string }
> = {
  green: {
    light: '#eeeed2',
    dark: '#769656',
    lastMove: 'rgba(155, 199, 0, 0.42)',
    coordLight: '#5b783e',
    coordDark: '#eeeed2',
  },
  brown: {
    light: '#f0d9b5',
    dark: '#b58863',
    lastMove: 'rgba(155, 199, 0, 0.42)',
    coordLight: '#8a6142',
    coordDark: '#f0d9b5',
  },
  maple: {
    light: '#debd91',
    dark: '#b87541',
    lastMove: 'rgba(155, 199, 0, 0.42)',
    coordLight: '#8c5426',
    coordDark: '#debd91',
  },
  blue: {
    light: '#dee3e6',
    dark: '#8ca2ad',
    lastMove: 'rgba(155, 199, 0, 0.41)',
    coordLight: '#4f6773',
    coordDark: '#dee3e6',
  },
  ocean: {
    light: '#e4ecf3',
    dark: '#4f7ea6',
    lastMove: 'rgba(155, 199, 0, 0.42)',
    coordLight: '#33597b',
    coordDark: '#e4ecf3',
  },
  teal: {
    light: '#e3efe9',
    dark: '#4f9186',
    lastMove: 'rgba(170, 205, 0, 0.46)',
    coordLight: '#2f655c',
    coordDark: '#e3efe9',
  },
  purple: {
    light: '#e6dff0',
    dark: '#7d5ba6',
    lastMove: 'rgba(210, 185, 40, 0.42)',
    coordLight: '#553978',
    coordDark: '#e6dff0',
  },
  grey: {
    light: '#e0e0e0',
    dark: '#888888',
    lastMove: 'rgba(165, 199, 40, 0.42)',
    coordLight: '#525252',
    coordDark: '#e0e0e0',
  },
  pink: {
    light: '#f4e1e6',
    dark: '#c26a85',
    lastMove: 'rgba(215, 185, 45, 0.42)',
    coordLight: '#823952',
    coordDark: '#f4e1e6',
  },
};

/**
 * The sizes behind the - and + buttons where the window has `room` px for the board. A board bigger than the room is shown as
 * big as the room, so + stops there, and - goes one step down from what is seen, not from the size that was chosen.
 */
export function boardSteps(size: number, room: number): { smaller: number | null; larger: number | null } {
  const chosen = clampBoardSize(size);
  const shown = Math.min(chosen, room);
  // Less than this cannot be seen as a step.
  const least = 16;
  return {
    smaller: BOARD_SIZES.filter((s) => s <= shown - least).at(-1) ?? null,
    larger: room - shown < least ? null : (BOARD_SIZES.find((s) => s > chosen) ?? null),
  };
}
