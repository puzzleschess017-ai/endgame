// A picture of a result to share (Instagram story, WhatsApp, Reddit): drawn on a canvas in the browser, 1080 × 1350
// (portrait, fits a feed post and a story). The texts are given in English and translated into the visitor's language.
import { translateString } from '../i18n/dom';

export interface ShareCardStat {
  label: string;
  value: string;
}

export interface ShareCardSpec {
  /** Small line at the top: the mode ("Woodpecker Method"). */
  kicker: string;
  /** The headline under it ("Cycle 3 of 5"). */
  title: string;
  /** The one big number ("1:32", "27"). */
  big: string;
  /** What the big number is ("total time"). */
  bigLabel: string;
  /** Up to four smaller results. */
  stats?: ShareCardStat[];
  /** A line at the bottom, above the address ("Can you beat it?"). */
  footer?: string;
}

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;
const SITE = 'chesstacticsguide.com';
const GREEN = '#ffffff';
const FONT = '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** The big number is made smaller when it is long, so it always fits. */
export function bigFontSize(text: string): number {
  const length = [...text].length;
  if (length <= 4) return 300;
  if (length <= 6) return 230;
  if (length <= 9) return 170;
  return 120;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight: number): number {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (s > 20 && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Draws the card on a canvas (exported for the tests in the browser). */
export async function drawShareCard(canvas: HTMLCanvasElement, spec: ShareCardSpec): Promise<void> {
  const t = translateString;
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  try {
    await document.fonts?.ready;
  } catch {
    // the system font is fine
  }

  // Background: the site's black, a soft white glow, and a faint chessboard in the corner.
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#111111');
  bg.addColorStop(1, '#000000');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 620);
  glow.addColorStop(0, 'rgba(255,255,255,0.16)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const sq = 70;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if ((r + c) % 2 === 0) continue;
      ctx.fillStyle = `rgba(255,255,255,${0.05 - (r + c) * 0.005})`;
      ctx.fillRect(W - (c + 1) * sq, r * sq, sq, sq);
    }
  }

  // Header: the site's icon and name.
  const icon = await loadImage('/icon-192.png');
  const pad = 90;
  if (icon) {
    ctx.save();
    roundRect(ctx, pad, 90, 84, 84, 20);
    ctx.clip();
    ctx.drawImage(icon, pad, 90, 84, 84);
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 40px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Chess Tactics Guide', icon ? pad + 108 : pad, 132);

  // The mode and the headline.
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GREEN;
  const kicker = t(spec.kicker).toUpperCase();
  fitText(ctx, kicker, W - 2 * pad, 38, 800);
  ctx.fillText(kicker, pad, 300);
  ctx.fillStyle = '#ffffff';
  const title = t(spec.title);
  fitText(ctx, title, W - 2 * pad, 72, 800);
  ctx.fillText(title, pad, 390);

  // The big number.
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN;
  ctx.shadowColor = 'rgba(255,255,255,0.45)';
  ctx.shadowBlur = 60;
  fitText(ctx, spec.big, W - 2 * pad, bigFontSize(spec.big), 800);
  ctx.fillText(spec.big, W / 2, 700);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const bigLabel = t(spec.bigLabel);
  fitText(ctx, bigLabel, W - 2 * pad, 46, 600);
  ctx.fillText(bigLabel, W / 2, 790);

  // Up to four small results, side by side.
  const stats = (spec.stats ?? []).slice(0, 4);
  if (stats.length) {
    const gap = 24;
    const top = 880;
    const h = 170;
    const w = (W - 2 * pad - gap * (stats.length - 1)) / stats.length;
    stats.forEach((stat, i) => {
      const x = pad + i * (w + gap);
      roundRect(ctx, x, top, w, h, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      fitText(ctx, stat.value, w - 30, 64, 800);
      ctx.fillText(stat.value, x + w / 2, top + 88);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      const label = t(stat.label);
      fitText(ctx, label, w - 30, 30, 600);
      ctx.fillText(label, x + w / 2, top + 136);
    });
  }

  // Footer: a line and the address.
  if (spec.footer) {
    ctx.fillStyle = '#ffffff';
    const footer = t(spec.footer);
    fitText(ctx, footer, W - 2 * pad, 46, 700);
    ctx.fillText(footer, W / 2, 1160);
  }
  roundRect(ctx, W / 2 - 300, 1205, 600, 78, 39);
  ctx.fillStyle = GREEN;
  ctx.fill();
  ctx.fillStyle = '#000000';
  fitText(ctx, SITE, 540, 38, 800);
  ctx.fillText(SITE, W / 2, 1257);
  ctx.textAlign = 'left';
}

/** The card as a PNG file, or null where a canvas can not be drawn. */
export async function renderShareCard(spec: ShareCardSpec): Promise<Blob | null> {
  try {
    const canvas = document.createElement('canvas');
    await drawShareCard(canvas, spec);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  } catch {
    return null;
  }
}

/** A file name for the picture: "chess-tactics-guide-woodpecker.png". */
export function shareFileName(kicker: string): string {
  const slug = kicker.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `chess-tactics-guide-${slug || 'result'}.png`;
}
