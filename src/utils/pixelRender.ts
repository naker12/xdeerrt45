import type { SwordPixel, SwordPreset } from '../types/sword';

export interface RenderOptions {
  scale?: number;
  diagonal?: boolean;
  outline?: boolean;
  outlineColor?: string;
  padding?: number;
}

const HEX_ABGR_CACHE = new Map<string, number>();

function hexToAbgr(hex: string): number {
  const cached = HEX_ABGR_CACHE.get(hex);
  if (cached !== undefined) return cached;
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const val = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  if (HEX_ABGR_CACHE.size < 2048) HEX_ABGR_CACHE.set(hex, val);
  return val;
}

export function renderPixelsToCanvas(
  pixels: (SwordPixel | null)[][],
  options: RenderOptions = {}
): HTMLCanvasElement {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;
  const scale = options.scale ?? 8;
  const diagonal = options.diagonal ?? false;
  const outline = options.outline ?? false;
  const outlineColor = options.outlineColor ?? '#0e1116';
  const padding = options.padding ?? 0;

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = width;
  baseCanvas.height = height;
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.imageSmoothingEnabled = false;

  const imgData = bCtx.createImageData(width, height);
  const buf = new Uint32Array(imgData.data.buffer);
  const outAbgr = outline ? hexToAbgr(outlineColor) : 0;

  for (let y = 0; y < height; y++) {
    const row = pixels[y];
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const cell = row[x];
      if (cell) {
        buf[rowOffset + x] = hexToAbgr(cell.color);
      } else if (outline) {
        const hasNeighbor =
          (y > 0 && pixels[y - 1][x] !== null) ||
          (y < height - 1 && pixels[y + 1][x] !== null) ||
          (x > 0 && row[x - 1] !== null) ||
          (x < width - 1 && row[x + 1] !== null);
        if (hasNeighbor) buf[rowOffset + x] = outAbgr;
      }
    }
  }
  bCtx.putImageData(imgData, 0, 0);

  const outSizeW = (width + padding * 2) * scale;
  const outSizeH = (height + padding * 2) * scale;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSizeW;
  outCanvas.height = outSizeH;
  const oCtx = outCanvas.getContext('2d')!;
  oCtx.imageSmoothingEnabled = false;

  if (diagonal) {
    oCtx.save();
    oCtx.translate(outSizeW / 2, outSizeH / 2);
    oCtx.rotate(Math.PI / 4);
    const fitScale = 0.78;
    const drawW = width * scale * fitScale;
    const drawH = height * scale * fitScale;
    oCtx.drawImage(baseCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
    oCtx.restore();
  } else {
    oCtx.drawImage(
      baseCanvas,
      padding * scale,
      padding * scale,
      width * scale,
      height * scale
    );
  }

  return outCanvas;
}

/**
 * Generates a 3x3 tiled texture canvas so the user can check seamless repetition for rivers/terrain.
 */
export function renderTiledCanvas(
  pixels: (SwordPixel | null)[][],
  repeats = 3,
  scale = 2
): HTMLCanvasElement {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;
  const tile = renderPixelsToCanvas(pixels, { scale: 1 });
  const out = document.createElement('canvas');
  out.width = width * repeats * scale;
  out.height = height * repeats * scale;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let ry = 0; ry < repeats; ry++) {
    for (let rx = 0; rx < repeats; rx++) {
      ctx.drawImage(tile, rx * width * scale, ry * height * scale, width * scale, height * scale);
    }
  }
  return out;
}

/**
 * Generates a single animation frame for water, lava, or blade shimmer.
 */
export function getAnimatedFrame(
  pixels: (SwordPixel | null)[][],
  mode: 'water' | 'lava' | 'shimmer' | 'portal' | 'aura',
  frame: number,
  totalFrames = 4
): (SwordPixel | null)[][] {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;

  if (mode === 'water') {
    const shiftX = Math.round((frame / totalFrames) * width);
    return pixels.map((row, y) =>
      row.map((_, x) => {
        const src = pixels[y][x];
        if (!src) return null;
        if (src.material === 'crystal' || src.material === 'emissive') {
          const sx = (x - shiftX + width * 2) % width;
          const shifted = pixels[y][sx];
          if (shifted && (shifted.material === 'crystal' || shifted.material === 'emissive')) {
            return shifted;
          }
        }
        return src;
      })
    );
  }

  if (mode === 'lava') {
    // Coherent molten temperature pulse + gentle 1px drift
    const heatCycle = [0, 0.14, 0.24, 0.1][frame % totalFrames] ?? 0;
    const shiftX = frame % 2;
    return pixels.map((row) => {
      let hasEmissive = false;
      for (let x = 0; x < row.length; x++) {
        if (row[x]?.material === 'emissive') {
          hasEmissive = true;
          break;
        }
      }
      if (!hasEmissive) return row;
      return row.map((src, x) => {
        if (!src || src.material !== 'emissive') return src;
        const sx = (x + shiftX) % width;
        const target = row[sx];
        const baseColor = target && target.material === 'emissive' ? target.color : src.color;
        return {
          ...src,
          color: heatCycle > 0 ? lightenHex(baseColor, heatCycle) : baseColor,
        };
      });
    });
  }

  if (mode === 'portal') {
    const f = ((frame % totalFrames) + totalFrames) % totalFrames;
    const pulse = [0, 0.14, 0.24, 0.1][f] ?? 0;
    const next: (SwordPixel | null)[][] = pixels.map((row, y) =>
      row.map((cell, x) => {
        if (!cell) return null;
        if (cell.material === 'emissive') {
          const wave = ((x * 3 + y * 5 + f * 3) % 7 === 0) ? 0.22 : pulse;
          return {
            ...cell,
            color: wave > 0 ? lightenHex(cell.color, wave) : cell.color,
          };
        }
        return cell;
      })
    );

    // Deterministic rising/orbiting dimensional particles around the breached portal arch
    const seeds: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      big?: boolean;
      phase: number;
    }[] = [
      { x: 25, y: 36, vx: -1, vy: -3.5, color: '#e9d5ff', phase: 0 },
      { x: 32, y: 31, vx: 0.5, vy: -4, color: '#ffffff', big: true, phase: 1 },
      { x: 38, y: 34, vx: 1.5, vy: -3.5, color: '#e879f9', phase: 2 },
      { x: 29, y: 24, vx: -1.5, vy: -3, color: '#c084fc', big: true, phase: 3 },
      { x: 35, y: 26, vx: 2, vy: -3.2, color: '#f5d0fe', phase: 0 },
      { x: 23, y: 28, vx: -1.8, vy: -2.5, color: '#a855f7', phase: 2 },
      { x: 40, y: 29, vx: 1.8, vy: -3.8, color: '#c084fc', big: true, phase: 1 },
      { x: 31, y: 40, vx: -0.8, vy: -3, color: '#e879f9', phase: 3 },
      { x: 36, y: 41, vx: 1.2, vy: -2.8, color: '#f5d0fe', phase: 1 },
      { x: 27, y: 18, vx: -1.2, vy: -2.8, color: '#c084fc', phase: 2 },
      { x: 34, y: 17, vx: 1.2, vy: -3.2, color: '#e9d5ff', big: true, phase: 0 },
      { x: 42, y: 23, vx: 1.5, vy: -2.5, color: '#a855f7', phase: 3 },
      { x: 19, y: 33, vx: -1, vy: -2.4, color: '#c084fc', phase: 1 },
      { x: 45, y: 37, vx: 1, vy: -2.4, color: '#e879f9', phase: 0 },
      { x: 30, y: 11, vx: -0.6, vy: -2.2, color: '#ffffff', phase: 2 },
      { x: 38, y: 13, vx: 0.8, vy: -2.4, color: '#c084fc', phase: 3 },
    ];

    const putSpark = (sx: number, sy: number, col: string) => {
      const rx = Math.round(sx);
      const ry = Math.round(sy);
      if (rx < 0 || rx >= width || ry < 0 || ry >= height) return;
      next[ry][rx] = { color: col, material: 'emissive', depth: 3, part: 'rune' };
    };

    for (const s of seeds) {
      const life = (f + s.phase) % totalFrames;
      const sx = s.x + s.vx * life;
      const sy = s.y + s.vy * life;
      const brightness = life === 0 || life === totalFrames - 1 ? 0 : 0.25;
      const col = brightness > 0 ? lightenHex(s.color, brightness) : s.color;
      putSpark(sx, sy, col);
      // Cross sparkle on peak life frame for larger energy motes
      if (s.big && (life === 1 || life === 2)) {
        putSpark(sx - 1, sy, '#c084fc');
        putSpark(sx + 1, sy, '#c084fc');
        putSpark(sx, sy - 1, '#e879f9');
        putSpark(sx, sy + 1, '#a855f7');
        putSpark(sx, sy, '#ffffff');
      }
    }

    return next;
  }

  if (mode === 'aura') {
    const f = ((frame % totalFrames) + totalFrames) % totalFrames;
    const pulse = [0, 0.14, 0.28, 0.12][f] ?? 0;
    const crystalPulse = [0, 0.06, 0.12, 0.05][f] ?? 0;
    return pixels.map((row, y) =>
      row.map((cell, x) => {
        if (!cell) return null;
        if (cell.material === 'emissive') {
          const boost = (x + y + f) % 5 === 0 ? pulse + 0.12 : pulse;
          return {
            ...cell,
            color: boost > 0 ? lightenHex(cell.color, Math.min(0.45, boost)) : cell.color,
          };
        }
        if (cell.material === 'crystal' && crystalPulse > 0) {
          return { ...cell, color: lightenHex(cell.color, crystalPulse) };
        }
        return cell;
      })
    );
  }

  // shimmer for swords / crystals
  if (frame === 0) return pixels;
  const bandY = Math.round(height - 4 - (frame / totalFrames) * (height - 2));
  return pixels.map((row, y) =>
    row.map((cell, x) => {
      if (!cell) return null;
      const dist = Math.abs(y + (x - width / 2) * 0.6 - bandY);
      if (cell.part === 'blade' && cell.material !== 'dark' && dist < 1.8) {
        return { ...cell, color: '#ffffff' };
      }
      if (cell.material === 'emissive' && frame % 2 === 1) {
        return { ...cell, color: lightenHex(cell.color, 0.2) };
      }
      return cell;
    })
  );
}

/**
 * Generates a 4-frame sprite sheet horizontally.
 */
export function renderSpriteSheetCanvas(
  pixels: (SwordPixel | null)[][],
  scale = 4,
  diagonal = false,
  mode: 'water' | 'lava' | 'shimmer' | 'portal' | 'aura' = 'shimmer'
): HTMLCanvasElement {
  const frames = 4;
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;
  const frameW = width * scale;
  const frameH = height * scale;

  const sheet = document.createElement('canvas');
  sheet.width = frameW * frames;
  sheet.height = frameH;
  const ctx = sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let f = 0; f < frames; f++) {
    const frameGrid = getAnimatedFrame(pixels, mode, f, frames);
    const frameCanvas = renderPixelsToCanvas(frameGrid, { scale, diagonal });
    ctx.drawImage(frameCanvas, f * frameW, 0);
  }

  return sheet;
}

/**
 * Packs a list of 32x32 assets into one crisp tileset / spritesheet atlas PNG.
 */
export function renderAtlasCanvas(
  assets: SwordPreset[],
  columns = 4,
  scale = 2,
  gap = 2
): HTMLCanvasElement {
  const maxW = Math.max(32, ...assets.map((a) => a.width || 32));
  const maxH = Math.max(32, ...assets.map((a) => a.height || 32));
  const cellW = maxW * scale;
  const cellH = maxH * scale;
  const pad = gap * scale;
  const rows = Math.max(1, Math.ceil(assets.length / columns));
  const canvas = document.createElement('canvas');
  canvas.width = columns * cellW + (columns - 1) * pad;
  canvas.height = rows * cellH + (rows - 1) * pad;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  assets.forEach((asset, idx) => {
    const col = idx % columns;
    const row = Math.floor(idx / columns);
    const tile = renderPixelsToCanvas(asset.pixels, { scale });
    const dx = col * (cellW + pad) + Math.floor((cellW - tile.width) / 2);
    const dy = row * (cellH + pad) + (cellH - tile.height);
    ctx.drawImage(tile, dx, dy);
  });

  return canvas;
}

function lightenHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + 255 * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + 255 * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + 255 * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'sprite-avalord';
}
