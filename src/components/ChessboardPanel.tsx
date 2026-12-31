import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { MutableRefObject } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Config } from 'chessground/config';
import type { DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';

import type { BoardTheme, PieceSet } from '../types';
import { BOARD_FRAME_CLASS, snapBoardSize } from '../utils/appearance';
import {
  getSvgCalibration,
  isCssAutoDarkActive,
  measureOpaqueRange,
  rasterizeSvgExact,
  restoreCanvasContrast,
} from '../utils/forceDark';

export interface PendingPromotion {
  from: Key;
  to: Key;
  color: 'white' | 'black';
}

/**
 * Board editor mode: every piece can be moved anywhere, a piece dragged off the board is deleted and
 * new pieces can be dragged in from outside (through `apiRef`). The board then ignores `dests`.
 */
export interface BoardEditOptions {
  /** Called with the piece placement (first FEN field) after every change made on the board. */
  onChange: (placement: string) => void;
  /** Gives the editor the chessground API (dragNewPiece, setPieces). */
  apiRef: MutableRefObject<Api | null>;
  /** Called when a square is pressed, for placing the piece of the selected tool. */
  onSquare?: (key: Key) => void;
  /** Pieces can be picked up and moved (off while a placing tool is selected). */
  dragEnabled: boolean;
}

/** An arrow of a page's own colour (chessground's brushes), such as the two moves of Spot the Blunder. */
export interface BoardArrow {
  from: Key;
  to: Key;
  brush: 'green' | 'red' | 'blue' | 'yellow';
}

const NO_ARROWS: BoardArrow[] = [];
/** Thinner than the arrow of a hint (10), so that two of them leave the pieces easy to see. */
const ARROW_WIDTH = 6;

interface ChessboardPanelProps {
  fen: string;
  orientation: 'white' | 'black';
  turnColor: 'white' | 'black';
  dests: Map<Key, Key[]>;
  lastMove?: [Key, Key];
  check: 'white' | 'black' | false;
  hintArrow: [Key, Key] | null;
  /** A frame around the piece on this square: the one that has to move (the hint of Mate in 2). */
  hintSquare?: Key | null;
  /** More arrows; keep the list the same between renders (useMemo). */
  arrows?: BoardArrow[];
  viewOnly: boolean;
  syncToken: number;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  onUserMove: (from: Key, to: Key) => void;
  pendingPromotion: PendingPromotion | null;
  onSelectPromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onCancelPromotion: () => void;
  /** Turns the board into a board editor. */
  edit?: BoardEditOptions;
  /** Drawn over the squares (the tap targets of blindfold). */
  overlay?: ReactNode;
}

const PROMO_PIECES: Array<{ role: 'q' | 'r' | 'b' | 'n'; name: string; svgCode: 'Q' | 'R' | 'B' | 'N' }> = [
  { role: 'q', name: 'Queen', svgCode: 'Q' },
  { role: 'r', name: 'Rook', svgCode: 'R' },
  { role: 'b', name: 'Bishop', svgCode: 'B' },
  { role: 'n', name: 'Knight', svgCode: 'N' },
];

const PROMO_LEFT_CLASSES = [
  'left-[0%]',
  'left-[12.5%]',
  'left-[25%]',
  'left-[37.5%]',
  'left-[50%]',
  'left-[62.5%]',
  'left-[75%]',
  'right-0',
];

const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;

const ROLE_TO_CODE: Record<string, 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: 'P',
};

import { BOARD_THEME_PALETTES } from '../utils/appearance';
export { BOARD_THEME_PALETTES };

type PieceSprite = HTMLCanvasElement;

/**
 * The frame of the hint, on a square of 100 x 100: at its edge, so the piece stays whole. (chessground's own ring is thin and half
 * transparent: on a phone it was easy to miss.)
 */
const FRAME =
  '<rect x="4.5" y="4.5" width="91" height="91" rx="5" fill="none" stroke="#06351a" stroke-width="10"/><rect x="4.5" y="4.5" width="91" height="91" rx="5" fill="none" stroke="#39ff88" stroke-width="7"/>';

/** What the site draws on the board for the player: an arrow for a whole move, a frame around the piece only. */
function hintShapes(arrow: [Key, Key] | null, square: Key | null, arrows: BoardArrow[]): DrawShape[] {
  if (arrows.length > 0) return arrows.map(({ from, to, brush }) => ({ orig: from, dest: to, brush, modifiers: { lineWidth: ARROW_WIDTH } }));
  if (arrow) return [{ orig: arrow[0], dest: arrow[1], brush: 'green' }];
  return square ? [{ orig: square, customSvg: { html: FRAME } }] : [];
}

function parseTranslatePx(transform: string): [number, number] | null {
  if (!transform || transform.includes('scale')) return null;
  const idx = transform.indexOf('translate');
  if (idx === -1) return null;
  const open = transform.indexOf('(', idx);
  const close = transform.indexOf(')', open);
  if (open === -1 || close === -1) return null;
  const parts = transform.slice(open + 1, close).split(',');
  if (parts.length < 2) return null;

  const parseVal = (s: string): number => {
    const t = s.trim();
    if (t === '0') return 0;
    if (!t.endsWith('px')) return NaN;
    return parseFloat(t);
  };

  const x = parseVal(parts[0]);
  const y = parseVal(parts[1]);
  if (Number.isNaN(x) || Number.isNaN(y)) return null;
  return [x, y];
}

function keyToRowCol(key: Key, orientation: 'white' | 'black'): { row: number; col: number } | null {
  if (key.length < 2) return null;
  const fileIdx = key.charCodeAt(0) - 97;
  const rankIdx = Number(key[1]) - 1;
  if (fileIdx < 0 || fileIdx > 7 || rankIdx < 0 || rankIdx > 7 || Number.isNaN(rankIdx)) {
    return null;
  }
  return orientation === 'white'
    ? { row: 7 - rankIdx, col: fileIdx }
    : { row: rankIdx, col: 7 - fileIdx };
}

function PromotionPieceCanvas({
  sprite,
  label,
}: {
  sprite?: PieceSprite;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = 64;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (sprite) {
      ctx.drawImage(sprite, 0, 0, size, size);
    }
  }, [sprite]);

  return (
    <canvas
      ref={ref}
      aria-label={label}
      className="w-[86%] h-[86%] pointer-events-none select-none"
    />
  );
}

/** chessground settings of the board editor mode (see BoardEditOptions). */
function editorConfig(editRef: MutableRefObject<BoardEditOptions | undefined>): Partial<Config> {
  const edit = editRef.current;
  const dragEnabled = edit?.dragEnabled ?? true;
  return {
    viewOnly: false,
    // Without this a touch on an empty square would only scroll the page, so tapping to place a piece would not work.
    blockTouchScroll: true,
    lastMove: undefined,
    check: false,
    selected: undefined,
    movable: { free: true, color: dragEnabled ? 'both' : undefined, showDests: false, events: {} },
    draggable: { enabled: dragEnabled, distance: 3, autoDistance: true, showGhost: false, deleteOnDropOff: true },
    selectable: { enabled: false },
    highlight: { lastMove: false, check: false },
    drawable: { enabled: false, visible: false },
    events: {
      change: () => {
        const api = edit?.apiRef.current;
        if (api) edit?.onChange(api.getFen());
      },
      select: (key: Key) => editRef.current?.onSquare?.(key),
    },
  };
}

// Memoised: Woodpecker re-renders its page twice a second for the timer, and the board has no reason to follow.
export default memo(ChessboardPanel);

function ChessboardPanel({
  fen,
  orientation,
  turnColor,
  dests,
  lastMove,
  check,
  hintArrow,
  hintSquare = null,
  arrows = NO_ARROWS,
  viewOnly,
  syncToken,
  boardTheme,
  pieceSet,
  onUserMove,
  pendingPromotion,
  onSelectPromotion,
  onCancelPromotion,
  edit,
  overlay,
}: ChessboardPanelProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const piecesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cgApiRef = useRef<Api | null>(null);
  const onUserMoveRef = useRef(onUserMove);
  onUserMoveRef.current = onUserMove;
  const editRef = useRef(edit);
  editRef.current = edit;
  const drawPiecesRef = useRef<() => void>(() => {});
  const useCanvasPiecesRef = useRef(false);
  const prevFenRef = useRef<string>(fen);
  const prevSyncTokenRef = useRef<number>(syncToken);
  const spritesRef = useRef<Map<string, PieceSprite>>(new Map());
  const [spritesVersion, setSpritesVersion] = useState(0);
  const [boardPx, setBoardPx] = useState<number | null>(null);
  const [useCanvasPieces, setUseCanvasPieces] = useState(false);

  useCanvasPiecesRef.current = useCanvasPieces;

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1;
  const spritePx = boardPx ? Math.max(48, Math.round((boardPx / 8) * dpr)) : null;

  // Detect Force Dark on SVGs/CSS; only enable canvas piece overlay when browser alters colors
  useEffect(() => {
    if (!spritePx) return;
    let cancelled = false;

    (async () => {
      const cal = await getSvgCalibration();
      if (cancelled) return;

      const cssForced = isCssAutoDarkActive();
      let effectiveCal = cal;
      let shouldUseCanvasPieces = cal.needsRestore || cssForced;

      // Also check a real white piece SVG in case classifier skips simple geometric test SVGs
      const sampleCanvas = await rasterizeSvgExact(`/pieces/${pieceSet}/wP.svg`, spritePx);
      if (cancelled) return;

      if (!effectiveCal.needsRestore && sampleCanvas) {
        const range = measureOpaqueRange(sampleCanvas);
        if (range && range.max < 215 && range.max > range.min + 20) {
          effectiveCal = {
            needsRestore: true,
            blackRgb: [range.min, range.min, range.min],
            whiteRgb: [range.max, range.max, range.max],
          };
          shouldUseCanvasPieces = true;
        }
      }

      if (!shouldUseCanvasPieces) {
        if (!cancelled) {
          setUseCanvasPieces(false);
        }
        return;
      }

      const entries = await Promise.all(
        PIECE_CODES.map(async (code) => {
          if (code === 'wP' && sampleCanvas) {
            return [code, sampleCanvas] as const;
          }
          const canvas = await rasterizeSvgExact(`/pieces/${pieceSet}/${code}.svg`, spritePx);
          return [code, canvas] as const;
        })
      );
      if (cancelled) return;

      const nextMap = new Map<string, PieceSprite>();
      for (const [code, canvas] of entries) {
        if (!canvas) continue;
        if (effectiveCal.needsRestore) {
          restoreCanvasContrast(canvas, effectiveCal);
        }
        nextMap.set(code, canvas);
      }

      if (!cancelled) {
        spritesRef.current = nextMap;
        setUseCanvasPieces(true);
        setSpritesVersion((v) => v + 1);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pieceSet, spritePx]);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let rafId: number | null = null;

    const measure = () => {
      const rect = stageEl.getBoundingClientRect();
      const snapped = snapBoardSize(Math.min(rect.width, rect.height));
      if (snapped === null) return;
      setBoardPx((prev) => (prev === snapped ? prev : snapped));
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(measure);
      });
      ro.observe(stageEl);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }

    window.addEventListener('resize', measure);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    const canvas = boardCanvasRef.current;
    if (!canvas || !boardPx) return;
    const curDpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(boardPx * curDpr);
    canvas.height = Math.round(boardPx * curDpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
    const palette = BOARD_THEME_PALETTES[boardTheme] ?? BOARD_THEME_PALETTES.green;
    const sq = boardPx / 8;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const isLight = (row + col) % 2 === 0;
        ctx.fillStyle = isLight ? palette.light : palette.dark;
        ctx.fillRect(col * sq, row * sq, sq, sq);
      }
    }

    if (lastMove) {
      ctx.fillStyle = palette.lastMove;
      for (const k of lastMove) {
        const rc = keyToRowCol(k, orientation);
        if (rc) {
          ctx.fillRect(rc.col * sq, rc.row * sq, sq, sq);
        }
      }
    }

    const fontSize = Math.max(9, Math.min(12, Math.round(boardPx * 0.024)));
    ctx.font = `700 ${fontSize}px "Inter Variable", Inter, system-ui, sans-serif`;

    const files =
      orientation === 'white'
        ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
        : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];
    const ranks =
      orientation === 'white'
        ? ['8', '7', '6', '5', '4', '3', '2', '1']
        : ['1', '2', '3', '4', '5', '6', '7', '8'];

    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    for (let col = 0; col < 8; col++) {
      const isLight = (7 + col) % 2 === 0;
      ctx.fillStyle = isLight ? palette.coordLight : palette.coordDark;
      ctx.fillText(files[col], col * sq + 3, boardPx - 2);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    for (let row = 0; row < 8; row++) {
      const isLight = (row + 7) % 2 === 0;
      ctx.fillStyle = isLight ? palette.coordLight : palette.coordDark;
      ctx.fillText(ranks[row], boardPx - 3, row * sq + 3);
    }
  }, [boardPx, boardTheme, orientation, lastMove]);

  const drawPiecesCanvas = useCallback(() => {
    if (!useCanvasPiecesRef.current) return;
    const canvas = piecesCanvasRef.current;
    const containerEl = containerRef.current;
    if (!canvas || !containerEl || !boardPx) return;

    const boardEl = containerEl.querySelector('cg-board');
    if (!boardEl) return;

    const curDpr = Math.min(window.devicePixelRatio || 1, 3);
    const targetW = Math.round(boardPx * curDpr);
    const targetH = Math.round(boardPx * curDpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
    ctx.clearRect(0, 0, boardPx, boardPx);

    const sq = boardPx / 8;
    const pieces = boardEl.getElementsByTagName('piece');
    let cachedBoardRect: DOMRect | null = null;
    let draggingEl: HTMLElement | null = null;

    const drawOnePiece = (el: HTMLElement) => {
      const cls = el.classList;
      const color = cls.contains('white') ? 'w' : cls.contains('black') ? 'b' : null;
      if (!color) return;

      let roleChar: string | null = null;
      for (const [roleClass, code] of Object.entries(ROLE_TO_CODE)) {
        if (cls.contains(roleClass)) {
          roleChar = code;
          break;
        }
      }
      if (!roleChar) return;

      const sprite = spritesRef.current.get(`${color}${roleChar}`);
      if (!sprite) return;

      let x = 0;
      let y = 0;
      let w = sq;
      let h = sq;

      const parsed = parseTranslatePx(el.style.transform);
      if (parsed) {
        x = parsed[0];
        y = parsed[1];
      } else {
        if (!cachedBoardRect) {
          cachedBoardRect = boardEl.getBoundingClientRect();
        }
        if (cachedBoardRect.width <= 0) return;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        x = r.left - cachedBoardRect.left;
        y = r.top - cachedBoardRect.top;
        w = r.width;
        h = r.height;
      }

      const isGhost = cls.contains('ghost');
      const isFading = cls.contains('fading');
      if (isGhost || isFading) {
        ctx.save();
        ctx.globalAlpha = isGhost ? 0.32 : 0.45;
        ctx.drawImage(sprite, x, y, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, x, y, w, h);
      }
    };

    for (let i = 0; i < pieces.length; i++) {
      const el = pieces[i] as HTMLElement;
      if (el.classList.contains('dragging')) {
        draggingEl = el;
      } else {
        drawOnePiece(el);
      }
    }

    if (draggingEl) {
      drawOnePiece(draggingEl);
    }
  }, [boardPx]);

  drawPiecesRef.current = drawPiecesCanvas;

  useEffect(() => {
    if (boardPx === null) return;
    const rafId = window.requestAnimationFrame(() => {
      cgApiRef.current?.redrawAll();
      drawPiecesRef.current();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [boardPx, drawPiecesCanvas]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const interactive = !viewOnly;
    const api = Chessground(el, {
      fen,
      orientation,
      turnColor,
      lastMove,
      check,
      viewOnly: false,
      coordinates: false,
      autoCastle: true,
      blockTouchScroll: true,
      animation: {
        enabled: true,
        duration: 180,
      },
      highlight: {
        lastMove: true,
        check: true,
      },
      movable: {
        free: false,
        color: interactive ? turnColor : undefined,
        dests: interactive ? dests : new Map(),
        showDests: true,
        events: {
          after: (orig, dest) => {
            onUserMoveRef.current(orig, dest);
          },
        },
      },
      draggable: {
        enabled: interactive,
        distance: 3,
        autoDistance: true,
        showGhost: true,
        deleteOnDropOff: false,
      },
      premovable: {
        enabled: false,
      },
      predroppable: {
        enabled: false,
      },
      selectable: {
        enabled: interactive,
      },
      drawable: {
        enabled: true,
        visible: true,
        autoShapes: hintShapes(hintArrow, hintSquare, arrows),
      },
    });

    cgApiRef.current = api;
    if (editRef.current) {
      editRef.current.apiRef.current = api;
      api.set(editorConfig(editRef));
    }

    let lastDrawAt = 0;
    let pendingRaf: number | null = null;
    let observer: MutationObserver | null = null;

    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (!useCanvasPiecesRef.current) return;
        const now = performance.now();
        if (now - lastDrawAt >= 12) {
          lastDrawAt = now;
          drawPiecesRef.current();
        } else if (pendingRaf === null) {
          pendingRaf = window.requestAnimationFrame(() => {
            pendingRaf = null;
            lastDrawAt = performance.now();
            drawPiecesRef.current();
          });
        }
      });
      observer.observe(el, {
        childList: true,
        attributes: true,
        subtree: true,
        attributeFilter: ['style', 'class'],
      });
    }

    drawPiecesRef.current();

    // The board keeps where it is on the screen and measures it again only on a resize or a scroll. Something
    // above it that appears later (a line of text, a message) moves it without either, and a tap then landed on the
    // square below (on a phone, the first taps did nothing). Measured again at the start of every touch or click.
    const freshBounds = () => api.state.dom.bounds.clear();
    el.addEventListener('touchstart', freshBounds, { capture: true, passive: true });
    el.addEventListener('mousedown', freshBounds, { capture: true });

    return () => {
      el.removeEventListener('touchstart', freshBounds, { capture: true });
      el.removeEventListener('mousedown', freshBounds, { capture: true });
      if (pendingRaf !== null) window.cancelAnimationFrame(pendingRaf);
      observer?.disconnect();
      api.destroy();
      cgApiRef.current = null;
      if (editRef.current) editRef.current.apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    const api = cgApiRef.current;
    if (!api) return;

    const interactive = !viewOnly;
    const shouldClearSelection =
      !interactive || prevFenRef.current !== fen || prevSyncTokenRef.current !== syncToken;
    prevFenRef.current = fen;
    prevSyncTokenRef.current = syncToken;

    api.set({
      fen,
      orientation,
      turnColor,
      lastMove,
      check,
      ...(shouldClearSelection ? { selected: undefined } : {}),
      movable: {
        free: false,
        color: interactive ? turnColor : undefined,
        dests: interactive ? dests : new Map(),
        showDests: true,
        events: {
          after: (orig, dest) => {
            onUserMoveRef.current(orig, dest);
          },
        },
      },
      draggable: {
        enabled: interactive,
        distance: 3,
        autoDistance: true,
        showGhost: true,
        deleteOnDropOff: false,
      },
      premovable: {
        enabled: false,
      },
      predroppable: {
        enabled: false,
      },
      selectable: {
        enabled: interactive,
      },
      drawable: {
        enabled: true,
        visible: true,
        autoShapes: hintShapes(hintArrow, hintSquare, arrows),
      },
    });

    if (editRef.current) api.set(editorConfig(editRef));

    if (useCanvasPiecesRef.current) {
      const rafId = window.requestAnimationFrame(() => {
        drawPiecesRef.current();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [fen, orientation, turnColor, dests, lastMove, check, hintArrow, hintSquare, arrows, viewOnly, syncToken, drawPiecesCanvas, edit?.dragEnabled]);

  useEffect(() => {
    if (useCanvasPieces) {
      drawPiecesRef.current();
    }
  }, [spritesVersion, useCanvasPieces, drawPiecesCanvas]);

  useEffect(() => {
    if (!pendingPromotion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancelPromotion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPromotion, onCancelPromotion]);

  let promoHorizontalClass = PROMO_LEFT_CLASSES[0];
  let promoAtTop = true;
  if (pendingPromotion) {
    const fileIndex = pendingPromotion.to.charCodeAt(0) - 97;
    const col = Math.max(0, Math.min(7, orientation === 'white' ? fileIndex : 7 - fileIndex));
    promoHorizontalClass = PROMO_LEFT_CLASSES[col];
    promoAtTop = pendingPromotion.color === orientation;
  }

  const colorPrefix = pendingPromotion?.color === 'black' ? 'b' : 'w';

  return (
    <div className="w-full flex flex-col gap-2.5">
      <div
        className={`board-shell board-theme-${boardTheme} piece-set-${pieceSet} ${
          useCanvasPieces ? 'canvas-pieces-active' : ''
        } relative w-full`}
      >
        {/* Two arrows that say different things have to be told apart: they are drawn stronger than a hint. */}
        <div ref={stageRef} className={`relative w-full aspect-square flex items-center justify-center ${arrows.length > 0 ? '[&_.cg-shapes]:!opacity-90' : ''}`}>
          <div
            style={boardPx ? { width: `${boardPx}px`, height: `${boardPx}px` } : undefined}
            className={
              boardPx
                ? `relative ${BOARD_FRAME_CLASS} shrink-0`
                : `relative w-full h-full ${BOARD_FRAME_CLASS}`
            }
          >
            <canvas
              ref={boardCanvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none z-0"
            />

            <div ref={containerRef} className="w-full h-full relative" />

            {useCanvasPieces && (
              <canvas
                ref={piecesCanvasRef}
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none z-20"
              />
            )}

            {overlay}

            {pendingPromotion && (
              <div
                className="absolute inset-0 z-30 bg-[#0d0d0d]/60"
                onClick={onCancelPromotion}
                role="dialog"
                aria-modal="true"
                aria-label="Choose promotion piece"
              >
                <div
                  className={`absolute w-[12.5%] min-w-[44px] bg-[#e5e5e5] border-2 border-[#39ff88] shadow-2xl overflow-hidden flex divide-y divide-[#0d0d0d]/15 ${
                    promoAtTop ? 'top-0 rounded-b-xl flex-col' : 'bottom-0 rounded-t-xl flex-col-reverse'
                  } ${promoHorizontalClass}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {PROMO_PIECES.map((p) => (
                    <button
                      key={p.role}
                      type="button"
                      onClick={() => onSelectPromotion(p.role)}
                      className="relative w-full aspect-square min-h-[44px] bg-[#e5e5e5] hover:bg-[#39ff88]/45 active:bg-[#39ff88]/65 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#39ff88] transition-colors flex items-center justify-center cursor-pointer p-1"
                      aria-label={`Promote to ${p.name}`}
                      title={`Promote to ${p.name}`}
                    >
                      {useCanvasPieces ? (
                        <PromotionPieceCanvas
                          sprite={spritesRef.current.get(`${colorPrefix}${p.svgCode}`)}
                          label={`${pendingPromotion.color} ${p.name}`}
                        />
                      ) : (
                        <img
                          src={`/pieces/${pieceSet}/${colorPrefix}${p.svgCode}.svg`}
                          alt=""
                          className="w-[86%] h-[86%] object-contain pointer-events-none select-none"
                          draggable={false}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
