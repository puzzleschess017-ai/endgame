// Samsung Internet's dark mode (and Chrome's "Auto Dark Mode for Web Contents") recolours pages that declare a
// dark colour scheme anyway: board squares get darker and black SVG pieces turn light. These helpers find out whether
// the browser does that and draw the pieces on a canvas with their real colours. Used by every board on the site.

export interface SvgCalibration {
  needsRestore: boolean;
  blackRgb: [number, number, number];
  whiteRgb: [number, number, number];
}

let cachedCalibration: Promise<SvgCalibration> | null = null;
const svgTextCache = new Map<string, Promise<string | null>>();

function fetchSvgTextCached(url: string): Promise<string | null> {
  let pending = svgTextCache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((res) => (res.ok ? res.text() : null))
      .catch(() => null);
    svgTextCache.set(url, pending);
  }
  return pending;
}

export function isCssAutoDarkActive(): boolean {
  try {
    const div = document.createElement('div');
    div.style.position = 'fixed';
    div.style.left = '-9999px';
    div.style.width = '1px';
    div.style.height = '1px';
    div.style.backgroundColor = 'canvas';
    div.style.colorScheme = 'light';
    document.body.appendChild(div);
    const bg = getComputedStyle(div).backgroundColor;
    document.body.removeChild(div);
    return bg !== 'rgb(255, 255, 255)';
  } catch {
    return false;
  }
}

function measureCalibrationSvg(): Promise<SvgCalibration> {
  return new Promise((resolve) => {
    const fallback: SvgCalibration = {
      needsRestore: false,
      blackRgb: [0, 0, 0],
      whiteRgb: [255, 255, 255],
    };

    const testSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
      <rect x="12" y="12" width="40" height="40" fill="#000000"/>
      <rect x="76" y="76" width="40" height="40" fill="#ffffff"/>
    </svg>`;

    const blob = new Blob([testSvg], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        // Drawn only to be read back: without the hint the browser draws it on the graphics card and has to wait for it.
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, 128, 128);
        const b = ctx.getImageData(32, 32, 1, 1).data;
        const w = ctx.getImageData(96, 96, 1, 1).data;
        if (b[3] < 200 || w[3] < 200) {
          resolve(fallback);
          return;
        }
        const blackRgb: [number, number, number] = [b[0], b[1], b[2]];
        const whiteRgb: [number, number, number] = [w[0], w[1], w[2]];
        const maxBlack = Math.max(b[0], b[1], b[2]);
        const minWhite = Math.min(w[0], w[1], w[2]);
        const needsRestore = (minWhite < 242 || maxBlack > 15) && minWhite > maxBlack + 20;
        resolve({ needsRestore, blackRgb, whiteRgb });
      } catch {
        resolve(fallback);
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      resolve(fallback);
    };

    img.src = blobUrl;
  });
}

export function getSvgCalibration(): Promise<SvgCalibration> {
  if (!cachedCalibration) {
    cachedCalibration = measureCalibrationSvg();
  }
  return cachedCalibration;
}

export function restoreCanvasContrast(canvas: HTMLCanvasElement, cal: SvgCalibration): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  try {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const spanR = Math.max(1, cal.whiteRgb[0] - cal.blackRgb[0]);
    const spanG = Math.max(1, cal.whiteRgb[1] - cal.blackRgb[1]);
    const spanB = Math.max(1, cal.whiteRgb[2] - cal.blackRgb[2]);

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const r = ((data[i] - cal.blackRgb[0]) / spanR) * 255;
      const g = ((data[i + 1] - cal.blackRgb[1]) / spanG) * 255;
      const b = ((data[i + 2] - cal.blackRgb[2]) / spanB) * 255;
      data[i] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
    }
    ctx.putImageData(imageData, 0, 0);
  } catch {
    // Ignore readback errors
  }
}

export function measureOpaqueRange(canvas: HTMLCanvasElement): { min: number; max: number } | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  try {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let min = 255;
    let max = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 245) continue;
      const luma = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (luma < min) min = luma;
      if (luma > max) max = luma;
      count++;
    }
    if (count < 40) return null;
    return { min, max };
  } catch {
    return null;
  }
}

export async function rasterizeSvgExact(url: string, size: number): Promise<HTMLCanvasElement | null> {
  try {
    let svgText = await fetchSvgTextCached(url);
    if (!svgText) return null;

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svgEl = doc.documentElement;
    if (svgEl && svgEl.nodeName.toLowerCase() === 'svg') {
      if (!svgEl.getAttribute('viewBox')) {
        const wAttr = parseFloat(svgEl.getAttribute('width') || '45') || 45;
        const hAttr = parseFloat(svgEl.getAttribute('height') || '45') || 45;
        svgEl.setAttribute('viewBox', `0 0 ${wAttr} ${hAttr}`);
      }
      svgEl.setAttribute('width', String(size));
      svgEl.setAttribute('height', String(size));
      svgText = new XMLSerializer().serializeToString(svgEl);
    }

    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = blobUrl;
      });
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, size, size);
      return c;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  } catch {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        resolve(c);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }
}

/**
 * The pieces `codes` ("wK", "bP"...) of `pieceSet` drawn on canvases of `size` pixels, in their real colours even when
 * the browser darkens the page (the same check the big board makes). Pieces that fail to load are left out.
 */
export async function loadPieceSprites(
  pieceSet: string,
  codes: readonly string[],
  size: number
): Promise<Map<string, HTMLCanvasElement>> {
  const [cal, sprites] = await Promise.all([
    getSvgCalibration(),
    Promise.all(codes.map(async (code) => [code, await rasterizeSvgExact(`/pieces/${pieceSet}/${code}.svg`, size)] as const)),
  ]);

  let effective = cal;
  if (!effective.needsRestore) {
    // A simple test SVG can be left alone while real pieces are darkened: measure a white piece too.
    const white = sprites.find(([code, c]) => code[0] === 'w' && c)?.[1];
    const range = white ? measureOpaqueRange(white) : null;
    if (range && range.max < 215 && range.max > range.min + 20) {
      effective = { needsRestore: true, blackRgb: [range.min, range.min, range.min], whiteRgb: [range.max, range.max, range.max] };
    }
  }

  const map = new Map<string, HTMLCanvasElement>();
  for (const [code, canvas] of sprites) {
    if (!canvas) continue;
    if (effective.needsRestore) restoreCanvasContrast(canvas, effective);
    map.set(code, canvas);
  }
  return map;
}
