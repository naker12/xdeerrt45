import type { SwordPixel, SwordPreset, WindowLightRect } from '../types/sword';

export type Grid = (SwordPixel | null)[][];

export function createEmptyGrid(width = 32, height = width): Grid {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => null));
}

export function px(
  grid: Grid,
  x: number,
  y: number,
  color: string,
  material: SwordPixel['material'] = 'wood'
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (ry < 0 || ry >= grid.length || rx < 0 || rx >= grid[0].length) return;
  grid[ry][rx] = { color, material, depth: 2, part: 'blade' };
}

export function fillRect(
  grid: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  material: SwordPixel['material'] = 'wood'
) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      px(grid, x + dx, y + dy, color, material);
    }
  }
}

export function fillEllipse(
  grid: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  material: SwordPixel['material'] = 'wood'
) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1.0) {
        px(grid, x, y, color, material);
      }
    }
  }
}

export function addOutline(grid: Grid, color: string) {
  const h = grid.length;
  const w = grid[0].length;
  const toOutline: [number, number][] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] !== null) continue;
      const neighbor =
        (y > 0 && grid[y - 1][x] !== null) ||
        (y < h - 1 && grid[y + 1][x] !== null) ||
        (x > 0 && grid[y][x - 1] !== null) ||
        (x < w - 1 && grid[y][x + 1] !== null);
      if (neighbor) toOutline.push([x, y]);
    }
  }
  for (const [x, y] of toOutline) {
    px(grid, x, y, color, 'dark');
  }
}

/** Exact deterministic integer hash from isla-pixelada_f9303c17.html */
export function islandHash(x: number, y: number, s = 2026): number {
  let h =
    (Math.imul(x | 0, 374761393) +
      Math.imul(y | 0, 668265263) +
      Math.imul(s | 0, 1442695041)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function extractPalette(grid: Grid): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const c = grid[y][x]?.color;
      if (c && !seen.has(c)) {
        seen.add(c);
        out.push(c);
      }
      if (out.length >= 12) return out;
    }
  }
  return out;
}

export function buildAsset(
  id: string,
  name: string,
  category: string,
  categoryId: SwordPreset['categoryId'],
  description: string,
  pixels: Grid,
  accentColor: string,
  extra?: {
    isTileable?: boolean;
    isAnimated?: 'water' | 'lava' | 'shimmer' | 'portal' | 'aura';
    nightLights?: WindowLightRect[];
  }
): SwordPreset {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;
  return {
    id,
    name,
    category,
    categoryId,
    description,
    width,
    height,
    pixels,
    suggestedPalette: extractPalette(pixels),
    accentColor,
    ...extra,
  };
}

// =========================================================
// Helpers para estructuras detalladas 64×64 (2× el tamaño del jugador)
// =========================================================

function drawStoneCourse(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  light: string,
  dark: string,
  mortar: string,
  seed: number,
  brickW = 6,
  brickH = 4
) {
  fillRect(g, x, y, w, h, mortar, 'metal');
  for (let ry = 0; ry < h; ry += brickH) {
    const rowIdx = Math.floor(ry / brickH);
    const offset = rowIdx % 2 === 0 ? 0 : Math.floor(brickW / 2);
    for (let rx = -offset; rx < w; rx += brickW) {
      const bx0 = Math.max(0, rx);
      const bx1 = Math.min(w, rx + brickW - 1);
      const by0 = ry;
      const by1 = Math.min(h, ry + brickH - 1);
      if (bx1 <= bx0 || by1 <= by0) continue;
      const r = islandHash(rx + x, ry + y, seed);
      const col = r < 0.2 ? dark : r > 0.82 ? light : base;
      fillRect(g, x + bx0, y + by0, bx1 - bx0, by1 - by0, col, 'metal');
      // Top bevel highlight
      fillRect(g, x + bx0, y + by0, bx1 - bx0, 1, r > 0.6 ? '#b8bdc9' : light, 'metal');
      // Subtle bottom shadow
      if (by1 - by0 >= 3) {
        fillRect(g, x + bx0, y + by1 - 1, bx1 - bx0, 1, dark, 'metal');
      }
    }
  }
}

function drawShingleRoof(
  g: Grid,
  cx: number,
  topY: number,
  rows: number,
  topHalfW: number,
  bottomHalfW: number,
  main: string,
  light: string,
  dark: string,
  deepShadow: string,
  seed: number
) {
  for (let row = 0; row < rows; row++) {
    const t = rows > 1 ? row / (rows - 1) : 1;
    const hw = Math.round(topHalfW + (bottomHalfW - topHalfW) * t);
    const y = topY + row;
    const xStart = cx - hw;
    const xEnd = cx + hw;
    const tileH = 3;
    const course = Math.floor(row / tileH);
    const subRow = row % tileH;

    for (let x = xStart; x <= xEnd; x++) {
      const r = islandHash(x, row, seed);
      const shingleOffset = (course % 2) * 2;
      const seamX = (x + shingleOffset) % 4 === 0;
      const isLeftLit = x < cx - 1;
      const distFromEdge = Math.min(x - xStart, xEnd - x);

      let c = main;
      if (row === 0 || row === 1) {
        c = row === 0 ? light : main;
      } else if (row === rows - 1) {
        c = deepShadow;
      } else if (subRow === tileH - 1) {
        c = deepShadow;
      } else if (seamX) {
        c = dark;
      } else if (subRow === 0 && isLeftLit) {
        c = r > 0.25 ? light : main;
      } else if (!isLeftLit && r < 0.45) {
        c = dark;
      } else if (distFromEdge === 0) {
        c = dark;
      } else if (r > 0.9 && isLeftLit) {
        c = light;
      }
      px(g, x, y, c);
    }
  }
  // Ridge beam cap along very top
  for (let x = cx - topHalfW; x <= cx + topHalfW; x++) {
    px(g, x, topY, x % 4 === 0 ? dark : light);
    px(g, x, topY + 1, main);
  }
}

function drawDetailedWindow(
  g: Grid,
  x: number,
  y: number,
  w: number,
  h: number,
  shutterColor?: string
) {
  // Optional wooden shutters on left and right
  if (shutterColor) {
    fillRect(g, x - 3, y, 2, h, shutterColor);
    fillRect(g, x + w + 1, y, 2, h, shutterColor);
    for (let sy = y + 1; sy < y + h; sy += 2) {
      px(g, x - 3, sy, '#2a2118');
      px(g, x + w + 2, sy, '#2a2118');
    }
  }
  // Outer timber frame
  fillRect(g, x - 1, y - 1, w + 2, h + 2, '#4a2e19');
  // Sky-blue leaded glass
  fillRect(g, x, y, w, h, '#5ca8dc', 'crystal');
  fillRect(g, x, y, Math.max(1, w - 2), 2, '#9cd8f5', 'crystal');
  px(g, x, y, '#dff5ff', 'crystal');
  px(g, x + 1, y, '#c2ebff', 'crystal');
  px(g, x, y + 1, '#c2ebff', 'crystal');
  // Darkened lower pane reflection
  fillRect(g, x, y + h - 2, w, 2, '#3d7fb0', 'crystal');
  // Cross mullions
  const midX = x + Math.floor(w / 2);
  const midY = y + Math.floor(h / 2);
  fillRect(g, midX, y, 1, h, '#3d2514');
  fillRect(g, x, midY, w, 1, '#3d2514');
  // Stone window sill
  fillRect(g, x - 2, y + h + 1, w + 4, 2, '#8e929e', 'metal');
  fillRect(g, x - 2, y + h + 1, w + 4, 1, '#b8bdc9', 'metal');
}

function drawFlowerBox(g: Grid, x: number, y: number, w: number, accentA: string, accentB: string) {
  fillRect(g, x, y, w, 2, '#6b4226');
  fillRect(g, x, y, w, 1, '#8f5c36');
  for (let i = 0; i < w; i++) {
    px(g, x + i, y - 1, i % 2 === 0 ? '#4e9638' : '#73c04f');
    if (i % 3 === 1) px(g, x + i, y - 2, accentA);
    else if (i % 3 === 2) px(g, x + i, y - 2, accentB);
  }
}

function drawWoodBarrel(g: Grid, x: number, y: number) {
  fillRect(g, x, y + 1, 6, 7, '#8a5b30');
  fillRect(g, x + 1, y, 4, 9, '#a97745');
  fillRect(g, x + 1, y + 1, 1, 7, '#c79358');
  fillRect(g, x + 4, y + 1, 1, 7, '#6b4226');
  // Iron hoops
  fillRect(g, x, y + 2, 6, 1, '#4a4d58', 'metal');
  fillRect(g, x, y + 6, 6, 1, '#4a4d58', 'metal');
  // Top rim
  fillRect(g, x + 1, y, 4, 1, '#5e391e');
}

function drawChimney(g: Grid, x: number, y: number, w: number, h: number, smoke = true) {
  drawStoneCourse(g, x, y + 2, w, h - 2, '#7d818e', '#a6aab6', '#5a5e6b', '#3a3d47', 88, 3, 3);
  // Top flared cap
  fillRect(g, x - 1, y, w + 2, 3, '#5d616e', 'metal');
  fillRect(g, x - 1, y, w + 2, 1, '#9ca1b0', 'metal');
  fillRect(g, x + 1, y + 1, w - 2, 1, '#262933', 'dark');
  if (smoke) {
    fillEllipse(g, x + Math.floor(w / 2), y - 2, 2, 1.2, '#cbd5e1');
    fillEllipse(g, x + Math.floor(w / 2) + 2, y - 4, 2.4, 1.4, '#e2e8f0');
    px(g, x + Math.floor(w / 2) + 4, y - 6, '#f1f5f9');
  }
}

// =========================================================
// 1. Casa de Aldea (64×64)
// =========================================================
function makeVillageHouse64(
  roofMain: string,
  roofLight: string,
  roofDark: string,
  roofDeep: string,
  shutterColor: string,
  variant: 'village' | 'coastal'
): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  // Soft ground contact shadow
  fillEllipse(g, 32, 58, 25, 3, '#171b21');

  // Cream plaster body
  fillRect(g, 11, 27, 42, 29, '#f1e4c3');
  // Subtle plaster texture flecks & light/shadow gradient
  for (let y = 28; y < 50; y++) {
    for (let x = 11; x < 53; x++) {
      const r = islandHash(x, y, variant === 'coastal' ? 41 : 31);
      if (x <= 14) px(g, x, y, '#dfd0ab');
      else if (x >= 50) px(g, x, y, '#cbb992');
      else if (r < 0.08) px(g, x, y, '#e5d6b0');
      else if (r > 0.94) px(g, x, y, '#faf2dc');
    }
  }

  // Timber half-timber framing beams (entramado)
  const timber = variant === 'coastal' ? '#36587a' : '#5e3c22';
  const timberLit = variant === 'coastal' ? '#4a739c' : '#7d5230';
  fillRect(g, 11, 27, 2, 23, timber);
  fillRect(g, 11, 27, 1, 23, timberLit);
  fillRect(g, 51, 27, 2, 23, timber);
  fillRect(g, 24, 27, 2, 23, timber);
  fillRect(g, 38, 27, 2, 23, timber);
  // Horizontal mid-beam
  fillRect(g, 11, 38, 42, 2, timber);
  fillRect(g, 11, 38, 42, 1, timberLit);
  // Diagonal corner braces on plaster
  for (let i = 0; i < 6; i++) {
    px(g, 13 + i, 37 - i, timber);
    px(g, 14 + i, 37 - i, timber);
    px(g, 50 - i, 37 - i, timber);
    px(g, 49 - i, 37 - i, timber);
  }

  // Detailed stone masonry foundation
  drawStoneCourse(g, 10, 49, 44, 8, '#8e929e', '#a8acb8', '#686c78', '#3c404a', 17, 6, 4);

  // Carved wooden doorway with arched stone lintel
  fillRect(g, 26, 40, 12, 17, '#4a4e5c', 'metal');
  fillRect(g, 27, 39, 10, 2, '#686c78', 'metal');
  fillRect(g, 28, 42, 8, 15, '#59361c');
  fillRect(g, 29, 43, 6, 13, '#7d4e29');
  // Vertical oak planks
  fillRect(g, 31, 43, 1, 13, '#59361c');
  fillRect(g, 33, 43, 1, 13, '#59361c');
  // Iron strap hinges + brass doorknob
  fillRect(g, 29, 46, 3, 1, '#3a3d47', 'metal');
  fillRect(g, 29, 52, 3, 1, '#3a3d47', 'metal');
  px(g, 34, 49, '#efb25a', 'gold');
  px(g, 34, 50, '#d08a2e', 'gold');
  // Stone doorstep
  fillRect(g, 25, 56, 14, 2, '#a6aab6', 'metal');
  fillRect(g, 26, 56, 12, 1, '#c8cdd9', 'metal');

  // Detailed front windows with shutters & flower boxes
  drawDetailedWindow(g, 15, 41, 6, 6, shutterColor);
  drawDetailedWindow(g, 43, 41, 6, 6, shutterColor);
  if (variant === 'village') {
    drawFlowerBox(g, 14, 48, 8, '#ff6f91', '#f4d03f');
    drawFlowerBox(g, 42, 48, 8, '#f4d03f', '#fb923c');
  } else {
    drawFlowerBox(g, 14, 48, 8, '#7dd3fc', '#f8fafc');
    drawFlowerBox(g, 42, 48, 8, '#f8fafc', '#ff6f91');
  }

  // Tall chimney rising behind roof on right
  drawChimney(g, 42, 8, 7, 16, true);

  // Pitched shingled roof
  drawShingleRoof(g, 32, 11, 19, 12, 26, roofMain, roofLight, roofDark, roofDeep, variant === 'coastal' ? 91 : 77);

  // Roof eaves underside shadow
  fillRect(g, 6, 29, 52, 2, '#2a2118');
  fillRect(g, 11, 31, 42, 1, '#b8a987');

  // Central attic dormer window peaking out of roof
  fillRect(g, 27, 17, 10, 9, '#f1e4c3');
  fillRect(g, 27, 17, 1, 9, timber);
  fillRect(g, 36, 17, 1, 9, timber);
  drawDetailedWindow(g, 29, 19, 6, 5);
  // Dormer mini-gable roof
  for (let r = 0; r < 5; r++) {
    fillRect(g, 26 + (4 - r), 13 + r, 12 - (4 - r) * 2, 1, r === 0 ? roofLight : r === 4 ? roofDeep : roofMain);
  }

  // Variant extras
  if (variant === 'coastal') {
    // Striped coastal awning over doorway
    for (let x = 25; x <= 38; x++) {
      const stripe = Math.floor((x - 25) / 2) % 2 === 0;
      px(g, x, 39, stripe ? '#3b73b9' : '#f8fafc');
      px(g, x, 40, stripe ? '#2b5891' : '#e2e8f0');
      px(g, x, 41, stripe ? '#1f3f69' : '#cbd5e1');
    }
    // Red/white life buoy hanging on right wall
    fillEllipse(g, 48, 33, 2.6, 2.6, '#d4452f');
    px(g, 48, 31, '#f8fafc');
    px(g, 48, 35, '#f8fafc');
    px(g, 46, 33, '#f8fafc');
    px(g, 50, 33, '#f8fafc');
    px(g, 48, 33, '#f1e4c3');
    // Cargo crate & barrel beside porch
    fillRect(g, 4, 49, 7, 8, '#a97745');
    fillRect(g, 4, 49, 7, 1, '#c9975e');
    fillRect(g, 4, 56, 7, 1, '#6b4226');
    for (let i = 0; i < 6; i++) px(g, 4 + i, 50 + i, '#6b4226');
    drawWoodBarrel(g, 53, 49);
  } else {
    // Stacked firewood pile on left + barrel on right
    fillRect(g, 4, 51, 7, 6, '#59361c');
    fillEllipse(g, 6, 55, 1.4, 1.4, '#d9b57c');
    fillEllipse(g, 9, 55, 1.4, 1.4, '#c79e62');
    fillEllipse(g, 7, 52, 1.4, 1.4, '#d9b57c');
    drawWoodBarrel(g, 53, 49);
    // Warm hanging wall lantern near door
    px(g, 24, 43, '#3a3d47', 'metal');
    fillRect(g, 24, 44, 2, 3, '#fde047', 'emissive');
  }

  addOutline(g, '#211912');

  const lights: WindowLightRect[] = [
    { x: 15, y: 41, w: 6, h: 6, color: '#ffe08a' },
    { x: 43, y: 41, w: 6, h: 6, color: '#ffe08a' },
    { x: 29, y: 19, w: 6, h: 5, color: '#ffe08a' },
  ];
  if (variant === 'village') {
    lights.push({ x: 24, y: 44, w: 2, h: 3, color: '#ffb84d' });
  }
  return { grid: g, lights };
}

// =========================================================
// 2. Taberna del Puerto (64×64 — 2 pisos con letrero colgante)
// =========================================================
function makeTavern64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  fillEllipse(g, 32, 59, 28, 3, '#171b21');

  // Stone ground floor
  drawStoneCourse(g, 9, 39, 46, 18, '#858996', '#a4a8b5', '#616572', '#383b45', 55, 6, 4);

  // Overhanging upper timber-framed story (jettied floor!)
  fillRect(g, 7, 22, 50, 17, '#f1e4c3');
  fillRect(g, 7, 22, 2, 17, '#d9c89f');
  fillRect(g, 55, 22, 2, 17, '#cbb992');
  // Timber beams & X-bracing
  const beam = '#59361c';
  fillRect(g, 7, 37, 50, 3, beam);
  fillRect(g, 7, 37, 50, 1, '#855530');
  for (const bx of [7, 19, 31, 43, 55]) {
    fillRect(g, bx, 22, 2, 16, beam);
  }
  // Wooden corbel brackets supporting jetty
  for (const cx of [11, 20, 31, 42, 51]) {
    fillRect(g, cx, 40, 2, 2, '#4a2e19');
    px(g, cx, 42, '#3a2211');
  }

  // Twin glowing upper windows + small central window
  drawDetailedWindow(g, 11, 27, 6, 6, '#99621d');
  drawDetailedWindow(g, 24, 27, 5, 6);
  drawDetailedWindow(g, 35, 27, 5, 6);
  drawDetailedWindow(g, 47, 27, 6, 6, '#99621d');
  drawFlowerBox(g, 11, 34, 6, '#fb923c', '#f4d03f');
  drawFlowerBox(g, 47, 34, 6, '#fb923c', '#f4d03f');

  // Heavy double tavern doors with warm transom
  fillRect(g, 24, 43, 16, 14, '#4a2e19');
  fillRect(g, 25, 44, 7, 13, '#7d4e29');
  fillRect(g, 33, 44, 6, 13, '#6b4226');
  fillRect(g, 32, 44, 1, 13, '#3a2211');
  px(g, 30, 50, '#efb25a', 'gold');
  px(g, 34, 50, '#efb25a', 'gold');
  // Small glowing door glass panes
  fillRect(g, 27, 46, 3, 2, '#ffd875', 'emissive');
  fillRect(g, 35, 46, 3, 2, '#ffd875', 'emissive');
  // Stone entrance step
  fillRect(g, 22, 56, 20, 2, '#a6aab6', 'metal');

  // Ground floor windows
  drawDetailedWindow(g, 13, 44, 6, 6);
  drawDetailedWindow(g, 45, 44, 6, 6);

  // Two lanterns flanking the tavern entrance
  for (const lx of [22, 40]) {
    fillRect(g, lx, 44, 2, 1, '#3a3d47', 'metal');
    fillRect(g, lx, 45, 2, 3, '#fde047', 'emissive');
    px(g, lx, 48, '#3a3d47', 'metal');
  }

  // Hanging wrought-iron tavern sign (left side)
  fillRect(g, 1, 31, 6, 1, '#3a3d47', 'metal');
  fillRect(g, 2, 32, 1, 2, '#3a3d47', 'metal');
  fillRect(g, 5, 32, 1, 2, '#3a3d47', 'metal');
  fillRect(g, 1, 34, 6, 7, '#6b4226');
  fillRect(g, 2, 35, 4, 5, '#d08a2e');
  // Tiny amber beer mug icon
  fillRect(g, 3, 36, 2, 3, '#fef08a');
  px(g, 5, 37, '#fef08a');

  // Stacked ale barrels outside on right
  drawWoodBarrel(g, 55, 49);
  drawWoodBarrel(g, 51, 50);

  // Chimney
  drawChimney(g, 46, 4, 7, 14, true);

  // Wide amber shingled tavern roof
  drawShingleRoof(g, 32, 7, 16, 15, 29, '#d08a2e', '#efb25a', '#99621d', '#6e4512', 123);

  addOutline(g, '#211912');

  return {
    grid: g,
    lights: [
      { x: 11, y: 27, w: 6, h: 6, color: '#ffe08a' },
      { x: 24, y: 27, w: 5, h: 6, color: '#ffe08a' },
      { x: 35, y: 27, w: 5, h: 6, color: '#ffe08a' },
      { x: 47, y: 27, w: 6, h: 6, color: '#ffe08a' },
      { x: 13, y: 44, w: 6, h: 6, color: '#ffca6b' },
      { x: 45, y: 44, w: 6, h: 6, color: '#ffca6b' },
      { x: 22, y: 45, w: 2, h: 3, color: '#fde047' },
      { x: 40, y: 45, w: 2, h: 3, color: '#fde047' },
      { x: 27, y: 46, w: 3, h: 2, color: '#fde047' },
      { x: 35, y: 46, w: 3, h: 2, color: '#fde047' },
    ],
  };
}

// =========================================================
// 3. Forja de Karzan (64×64)
// =========================================================
function makeKarzanForge64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  fillEllipse(g, 32, 59, 28, 3, '#141013');

  // Heavy dark volcanic basalt walls
  drawStoneCourse(g, 8, 25, 48, 32, '#4f5361', '#6e7385', '#393c47', '#23252d', 66, 7, 5);

  // Monumental furnace chimney rising at right-center
  drawStoneCourse(g, 38, 4, 12, 24, '#474a57', '#676b7c', '#333640', '#1d1f26', 69, 4, 4);
  fillRect(g, 36, 4, 16, 3, '#333640', 'metal');
  fillRect(g, 36, 4, 16, 1, '#787d91', 'metal');
  // Hot ember glow inside chimney smoke
  fillEllipse(g, 44, 2, 3, 1.5, '#64748b');
  fillEllipse(g, 47, 1, 2.5, 1.2, '#94a3b8');
  px(g, 42, 3, '#fb923c', 'emissive');
  px(g, 45, 2, '#fde047', 'emissive');

  // Sloped iron-slate forged roof with rivets
  drawShingleRoof(g, 32, 12, 14, 16, 28, '#3f4452', '#646a7d', '#2b2f3a', '#1b1e26', 73);
  // Roof iron ridge spikes
  for (let x = 18; x <= 46; x += 7) {
    fillRect(g, x, 10, 2, 2, '#787d91', 'metal');
    px(g, x, 10, '#aeb4c7', 'metal');
  }

  // Wide arched open furnace hearth
  fillRect(g, 22, 34, 20, 23, '#262124', 'dark');
  fillRect(g, 24, 32, 16, 4, '#3a3438', 'metal');
  // Arch masonry stones framing fire
  for (let ax = 21; ax <= 42; ax += 3) {
    px(g, ax, 33, '#6e7385', 'metal');
  }
  // Roaring molten furnace fire
  fillRect(g, 24, 37, 16, 18, '#991b1b', 'emissive');
  fillRect(g, 25, 39, 14, 16, '#dc2626', 'emissive');
  fillRect(g, 26, 43, 12, 12, '#f97316', 'emissive');
  fillRect(g, 28, 47, 8, 8, '#fde047', 'emissive');
  fillRect(g, 30, 50, 4, 5, '#fef9c3', 'emissive');
  // Grate bars across lower mouth
  fillRect(g, 24, 54, 16, 3, '#2b2e38', 'metal');

  // Left barred forge window
  drawDetailedWindow(g, 12, 33, 6, 6);
  fillRect(g, 12, 33, 6, 6, '#ea580c', 'emissive');
  fillRect(g, 13, 35, 4, 4, '#fb923c', 'emissive');
  fillRect(g, 14, 33, 1, 6, '#262933', 'metal');
  fillRect(g, 16, 33, 1, 6, '#262933', 'metal');

  // Right blacksmith tool rack
  fillRect(g, 46, 33, 7, 10, '#3a2211');
  fillRect(g, 47, 34, 1, 7, '#a6aab6', 'metal'); // tongs
  fillRect(g, 49, 34, 2, 2, '#c8cdd9', 'metal'); // hammer head
  fillRect(g, 50, 36, 1, 5, '#8a5b30'); // handle
  fillRect(g, 52, 34, 1, 8, '#94a3b8', 'metal'); // sword blank

  // Outdoor iron anvil on stone stump (front left)
  fillRect(g, 9, 52, 9, 6, '#5d616e', 'metal');
  fillRect(g, 7, 48, 12, 2, '#a6aab6', 'metal');
  fillRect(g, 6, 48, 2, 1, '#c8cdd9', 'metal'); // anvil horn
  fillRect(g, 10, 50, 6, 2, '#6d717e', 'metal');
  // Glowing hot ingot resting on anvil
  fillRect(g, 11, 47, 4, 1, '#fde047', 'emissive');
  px(g, 10, 47, '#f97316', 'emissive');

  // Water quenching trough (front right)
  fillRect(g, 45, 51, 12, 6, '#6b4226');
  fillRect(g, 46, 51, 10, 3, '#38bdf8', 'crystal');
  fillRect(g, 47, 51, 5, 1, '#bae6fd', 'crystal');
  // Iron corner bands
  fillRect(g, 45, 54, 12, 1, '#3a3d47', 'metal');
  // Tiny steam puff
  px(g, 50, 49, '#e2e8f0');
  px(g, 52, 47, '#f1f5f9');

  addOutline(g, '#171417');

  return {
    grid: g,
    lights: [
      { x: 24, y: 39, w: 16, h: 15, color: '#ff9d3b' },
      { x: 12, y: 33, w: 6, h: 6, color: '#fb923c' },
      { x: 11, y: 47, w: 4, h: 1, color: '#fde047' },
    ],
  };
}

// =========================================================
// 4. Capilla de la Aurora (64×64)
// =========================================================
function makeAuroraChapel64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  fillEllipse(g, 32, 59, 25, 3, '#181e29');

  // Marble stepped plaza base
  fillRect(g, 10, 55, 44, 3, '#9aa5b5', 'metal');
  fillRect(g, 13, 53, 38, 2, '#c7d2df', 'metal');
  fillRect(g, 15, 51, 34, 2, '#e2eaf2', 'metal');

  // Pale marble sanctuary walls
  fillRect(g, 15, 29, 34, 23, '#e8eef5');
  fillRect(g, 15, 29, 3, 23, '#f8fafc');
  fillRect(g, 46, 29, 3, 23, '#bcc8d6');
  // Carved horizontal cornice
  fillRect(g, 14, 29, 36, 2, '#9eb0c4');
  fillRect(g, 14, 29, 36, 1, '#f8fafc');

  // Tall buttressed corner pillars with golden finials
  for (const pxPos of [13, 47]) {
    fillRect(g, pxPos, 26, 4, 27, '#cbd5e1');
    fillRect(g, pxPos, 26, 2, 27, '#f1f5f9');
    fillRect(g, pxPos - 1, 24, 6, 2, '#9eb0c4');
    fillRect(g, pxPos + 1, 21, 2, 3, '#efb25a', 'gold');
    px(g, pxPos + 1, 21, '#fef08a', 'emissive');
  }

  // Tall pointed royal-blue spire roof trimmed in gold
  for (let row = 0; row < 23; row++) {
    const y = 7 + row;
    const hw = Math.min(20, Math.round(row * 0.92) + 1);
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      const isEdge = x === 32 - hw || x === 32 + hw;
      const isCenterStripe = x === 31 || x === 32;
      let c = x < 32 ? '#3b73b9' : '#2a568f';
      if (isEdge || row === 22) c = '#efb25a';
      else if (isCenterStripe) c = '#d49a3c';
      else if ((x + row) % 5 === 0) c = x < 32 ? '#548fd4' : '#214470';
      px(g, x, y, c);
    }
  }

  // Radiant golden sunburst crest at peak
  fillRect(g, 31, 2, 2, 6, '#efb25a', 'gold');
  fillRect(g, 29, 4, 6, 2, '#fde047', 'emissive');
  px(g, 31, 2, '#fef9c3', 'emissive');
  px(g, 32, 2, '#fef9c3', 'emissive');

  // Ornate glowing rose window centered above entrance
  fillEllipse(g, 32, 35, 5.2, 5.2, '#efb25a', 'gold');
  fillEllipse(g, 32, 35, 4.0, 4.0, '#3b73b9', 'crystal');
  fillEllipse(g, 32, 35, 2.2, 2.2, '#fde047', 'emissive');
  px(g, 32, 35, '#fef9c3', 'emissive');
  px(g, 29, 35, '#7fc8f0', 'crystal');
  px(g, 35, 35, '#7fc8f0', 'crystal');
  px(g, 32, 32, '#7fc8f0', 'crystal');
  px(g, 32, 38, '#7fc8f0', 'crystal');

  // Side tall lancet stained-glass windows
  for (const wx of [19, 41]) {
    fillRect(g, wx, 34, 4, 11, '#1d3b5c');
    fillRect(g, wx + 1, 35, 2, 9, '#7fc8f0', 'crystal');
    fillRect(g, wx + 1, 38, 2, 3, '#fde047', 'emissive');
    fillRect(g, wx, 33, 4, 1, '#efb25a', 'gold');
  }

  // Grand arched double doors
  fillRect(g, 26, 43, 12, 10, '#4a2e19');
  fillRect(g, 27, 42, 10, 2, '#efb25a', 'gold');
  fillRect(g, 27, 44, 4, 9, '#7d4e29');
  fillRect(g, 33, 44, 4, 9, '#6b4226');
  fillRect(g, 31, 44, 2, 9, '#3a2211');
  px(g, 30, 49, '#fde047', 'gold');
  px(g, 33, 49, '#fde047', 'gold');

  // Flanking stone braziers with golden flames
  for (const bx of [21, 40]) {
    fillRect(g, bx, 51, 3, 4, '#7d8594', 'metal');
    fillRect(g, bx, 49, 3, 2, '#f97316', 'emissive');
    px(g, bx + 1, 48, '#fde047', 'emissive');
  }

  addOutline(g, '#1c2433');

  return {
    grid: g,
    lights: [
      { x: 29, y: 32, w: 6, h: 6, color: '#ffe599' },
      { x: 20, y: 35, w: 2, h: 9, color: '#ffe08a' },
      { x: 42, y: 35, w: 2, h: 9, color: '#ffe08a' },
      { x: 21, y: 48, w: 3, h: 3, color: '#fbbf24' },
      { x: 40, y: 48, w: 3, h: 3, color: '#fbbf24' },
    ],
  };
}

// =========================================================
// 5. Muelle de Madera (64×64 tileable sobre agua animada)
// =========================================================
function makeWoodenDock64(): Grid {
  const g = createEmptyGrid(64, 64);

  // Turquoise shallow water visible above & below the pier (wraps mod 64)
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const r = islandHash(x, y, 512);
      const wave = Math.sin((x / 64) * Math.PI * 4 + Math.cos((y / 64) * Math.PI * 4));
      let c = '#4cb3d8';
      if (wave > 0.72) c = '#8be0f7';
      else if (wave < -0.55) c = '#3997bf';
      else if (r < 0.14) c = '#42a5cc';
      px(g, x, y, c, wave > 0.72 ? 'emissive' : 'crystal');
    }
  }

  // Water shadow beneath pier deck
  fillRect(g, 0, 44, 64, 5, '#25669c', 'crystal');
  fillRect(g, 0, 49, 64, 2, '#3483bd', 'crystal');

  // Thick timber deck (rows 17..43)
  fillRect(g, 0, 18, 64, 26, '#a97745');
  // Upper & lower stringer beams / safety rails
  fillRect(g, 0, 17, 64, 3, '#6b4423');
  fillRect(g, 0, 17, 64, 1, '#c48f55');
  fillRect(g, 0, 41, 64, 3, '#6b4423');
  fillRect(g, 0, 41, 64, 1, '#9e6b38');

  // Staggered vertical deck planks with grain & iron nail heads
  for (let x = 0; x < 64; x += 4) {
    const shade = (x / 4) % 3;
    const base = shade === 0 ? '#b27f4b' : shade === 1 ? '#a47240' : '#9c6b3a';
    fillRect(g, x + 1, 20, 3, 21, base);
    fillRect(g, x, 20, 1, 21, '#6e4726');
    // Subtle grain lines
    const grainY = 23 + ((x * 3) % 12);
    fillRect(g, x + 2, grainY, 1, 4, '#8a5b30');
    // Iron bolt nails near edges
    px(g, x + 2, 21, '#3a3d47', 'metal');
    px(g, x + 2, 39, '#3a3d47', 'metal');
  }

  // Heavy wooden mooring bollards / pilings wrapping nicely across 64px
  for (const pxPos of [6, 26, 46]) {
    // Upper piling
    fillRect(g, pxPos, 13, 5, 7, '#6b4423');
    fillRect(g, pxPos + 1, 13, 2, 6, '#9c6b3a');
    fillRect(g, pxPos + 1, 13, 3, 1, '#c9975e');
    // Lower piling extending into water
    fillRect(g, pxPos, 40, 5, 11, '#543319');
    fillRect(g, pxPos + 1, 40, 2, 10, '#855530');
    // Rope coil wrapped around lower piling
    fillRect(g, pxPos, 43, 5, 2, '#d6b67c');
    px(g, pxPos + 2, 43, '#b59359');
    // Bright water foam ring around piling base
    fillRect(g, pxPos - 1, 50, 7, 1, '#daf7ff', 'emissive');
    px(g, pxPos - 2, 49, '#9ae2f7', 'emissive');
    px(g, pxPos + 6, 49, '#9ae2f7', 'emissive');
  }

  // Harbor props resting on deck: coiled rope & wooden crate
  fillEllipse(g, 18, 28, 3.2, 2.2, '#c9a66b');
  fillEllipse(g, 18, 28, 1.5, 1.0, '#7d522b');
  fillRect(g, 35, 23, 8, 8, '#8f5e32');
  fillRect(g, 36, 24, 6, 6, '#bd8951');
  for (let i = 0; i < 6; i++) px(g, 36 + i, 24 + i, '#7a4d24');
  // Small glowing dock lantern on central bollard
  fillRect(g, 27, 10, 3, 4, '#3a3d47', 'metal');
  fillRect(g, 28, 11, 1, 2, '#fde047', 'emissive');

  return g;
}

// =========================================================
// 6. Muralla de Piedra (64×64 tileable horizontal)
// =========================================================
function makeCityWall64(): Grid {
  const g = createEmptyGrid(64, 64);

  // Deep base ground shadow
  fillRect(g, 0, 56, 64, 4, '#181c24');

  // Towering stone fortress masonry (rows 22..55)
  drawStoneCourse(g, 0, 22, 64, 34, '#8e929e', '#aeb2be', '#696d7a', '#3d404a', 101, 8, 5);

  // Subtle moss patches creeping up base
  for (let x = 0; x < 64; x++) {
    const r = islandHash(x, 53, 109);
    if (r > 0.62) {
      px(g, x, 54, '#4c823c');
      px(g, x, 55, '#3b662f');
      if (r > 0.85) px(g, x, 53, '#63a349');
    }
  }

  // Dark arrow-slit loopholes (wraps mod 64)
  for (const lx of [16, 48]) {
    fillRect(g, lx, 32, 2, 11, '#1d2029', 'dark');
    fillRect(g, lx - 1, 36, 4, 2, '#1d2029', 'dark');
    px(g, lx - 1, 32, '#5d616e', 'metal');
    px(g, lx + 2, 32, '#5d616e', 'metal');
  }

  // Glowing iron wall torches
  for (const tx of [31]) {
    fillRect(g, tx, 38, 2, 6, '#333640', 'metal');
    fillRect(g, tx - 1, 37, 4, 2, '#4a4d58', 'metal');
    fillRect(g, tx, 34, 2, 3, '#f97316', 'emissive');
    px(g, tx + 1, 33, '#fde047', 'emissive');
  }

  // Upper battlement parapet walkway & corbel overhang
  fillRect(g, 0, 17, 64, 5, '#a6aab6', 'metal');
  fillRect(g, 0, 21, 64, 2, '#4a4d58', 'metal');
  for (let x = 0; x < 64; x += 4) {
    fillRect(g, x, 22, 2, 3, '#6d717e', 'metal');
    fillRect(g, x, 24, 2, 1, '#3d404a', 'metal');
  }

  // Tall stepped crenellated merlons (wraps seamlessly mod 64!)
  for (let x = 0; x < 64; x += 16) {
    fillRect(g, x + 2, 8, 10, 10, '#a6aab6', 'metal');
    fillRect(g, x + 2, 8, 10, 2, '#cbd0dc', 'metal');
    fillRect(g, x + 2, 16, 10, 2, '#696d7a', 'metal');
    fillRect(g, x + 1, 8, 1, 10, '#4a4d58', 'metal');
    fillRect(g, x + 12, 8, 1, 10, '#4a4d58', 'metal');
    // Capstone overhang
    fillRect(g, x + 1, 6, 12, 2, '#b8bdc9', 'metal');
    fillRect(g, x + 1, 6, 12, 1, '#dbe0eb', 'metal');
  }

  return g;
}

// =========================================================
// 7. Portal Destruido (64×64)
// =========================================================
function makeBrokenPortal64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  fillEllipse(g, 32, 56, 26, 4, '#140f1c');

  // Two-tier cracked stone ritual dais
  drawStoneCourse(g, 8, 51, 48, 6, '#585c6b', '#7a7f91', '#3f424f', '#262833', 201, 6, 3);
  drawStoneCourse(g, 13, 47, 38, 4, '#6d7182', '#9196a8', '#4c4f5e', '#262833', 202, 6, 2);

  // Intact towering left rune pillar
  drawStoneCourse(g, 12, 13, 9, 35, '#64687a', '#8e92a6', '#4a4d5c', '#262833', 203, 5, 5);
  // Decorative carved cap & base plinth
  fillRect(g, 10, 44, 13, 4, '#7d8296', 'metal');
  fillRect(g, 10, 12, 13, 3, '#8e92a6', 'metal');
  // Glowing engraved runes down left pillar
  const leftRunes: [number, number][] = [
    [16, 18], [15, 19], [16, 20], [17, 21],
    [16, 27], [15, 28], [17, 28], [16, 29], [16, 30],
    [15, 36], [17, 36], [16, 37], [16, 38],
  ];
  for (const [rx, ry] of leftRunes) px(g, rx, ry, '#c084fc', 'emissive');

  // Broken curved arch segment hanging from left side
  fillRect(g, 13, 7, 19, 7, '#757a8f', 'metal');
  fillRect(g, 15, 6, 16, 3, '#989eb5', 'metal');
  fillRect(g, 20, 14, 11, 2, '#4a4d5c', 'metal');
  // Jagged broken edge on arch end
  px(g, 32, 7, '#4a4d5c', 'metal');
  px(g, 33, 8, '#3a3d4a', 'metal');
  px(g, 32, 10, '#64687a', 'metal');
  px(g, 31, 12, '#3a3d4a', 'metal');
  // Trailing moss & vine over arch
  for (const [vx, vy] of [[16, 6], [17, 7], [17, 8], [18, 9], [18, 10], [23, 6], [23, 7], [24, 8]]) {
    px(g, vx, vy, '#4c8f3a');
  }

  // Right pillar shattered halfway down!
  drawStoneCourse(g, 43, 27, 9, 21, '#585c6b', '#7d8296', '#3f424f', '#262833', 204, 5, 5);
  fillRect(g, 41, 44, 13, 4, '#6d7182', 'metal');
  // Jagged broken top teeth
  fillRect(g, 43, 25, 3, 2, '#4a4d5c', 'metal');
  fillRect(g, 46, 23, 4, 4, '#6d7182', 'metal');
  px(g, 47, 22, '#9196a8', 'metal');
  px(g, 50, 26, '#3f424f', 'metal');
  // Faint fading rune on right pillar
  px(g, 47, 33, '#a855f7', 'emissive');
  px(g, 47, 34, '#7e22ce', 'emissive');
  px(g, 47, 38, '#a855f7', 'emissive');

  // Fallen rubble chunks scattered around right base
  fillRect(g, 41, 52, 8, 5, '#6d7182', 'metal');
  fillRect(g, 42, 52, 6, 1, '#989eb5', 'metal');
  fillRect(g, 50, 50, 6, 5, '#585c6b', 'metal');
  px(g, 52, 50, '#8e92a6', 'metal');
  fillRect(g, 37, 54, 4, 3, '#7d8296', 'metal');
  fillRect(g, 53, 55, 5, 3, '#4a4d5c', 'metal');
  // Broken glowing shard resting in rubble
  px(g, 44, 53, '#c084fc', 'emissive');
  px(g, 45, 53, '#e9d5ff', 'emissive');

  // Crackling residual dimensional vortex inside breached arch
  const cx = 31;
  const cy = 31;
  for (let y = 16; y <= 45; y++) {
    for (let x = 21; x <= 42; x++) {
      const dx = (x - cx) / 10.5;
      const dy = (y - cy) / 13.5;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const swirl = Math.sin(angle * 3 + dist * 6);
      const r = islandHash(x, y, 299);
      if (dist < 0.24) {
        px(g, x, y, r > 0.4 ? '#f5d0fe' : '#e9d5ff', 'emissive');
      } else if (dist < 0.56 && swirl > -0.1) {
        px(g, x, y, r > 0.5 ? '#c084fc' : '#a855f7', 'emissive');
      } else if (dist < 0.85 && swirl > 0.32 && r > 0.32) {
        px(g, x, y, r > 0.6 ? '#9333ea' : '#6b21a8', 'emissive');
      }
    }
  }

  addOutline(g, '#140f1c');

  // Floating ambient portal particles outside the outline so even static PNGs sparkle
  const staticParticles: [number, number, string][] = [
    [26, 20, '#e9d5ff'],
    [36, 17, '#c084fc'],
    [38, 12, '#f5d0fe'],
    [31, 4, '#c084fc'],
    [24, 15, '#a855f7'],
    [40, 22, '#e879f9'],
    [34, 24, '#ffffff'],
    [27, 42, '#c084fc'],
    [39, 39, '#e9d5ff'],
    [45, 19, '#a855f7'],
    [22, 30, '#e879f9'],
    [42, 16, '#c084fc'],
    [29, 10, '#f5d0fe'],
  ];
  for (const [spX, spY, col] of staticParticles) {
    px(g, spX, spY, col, 'emissive');
  }
  // Small glowing 2-px diamond spark above the shattered right side
  px(g, 36, 16, '#e879f9', 'emissive');
  px(g, 35, 17, '#c084fc', 'emissive');
  px(g, 37, 17, '#c084fc', 'emissive');
  px(g, 36, 18, '#a855f7', 'emissive');
  px(g, 36, 17, '#ffffff', 'emissive');

  return {
    grid: g,
    lights: [
      { x: 28, y: 26, w: 6, h: 10, color: '#c084fc' },
      { x: 15, y: 18, w: 3, h: 3, color: '#c084fc' },
      { x: 15, y: 27, w: 3, h: 4, color: '#c084fc' },
      { x: 35, y: 16, w: 3, h: 3, color: '#e879f9' },
    ],
  };
}

// =========================================================
// 8. Tablón de Misiones (64×64)
// =========================================================
function makeQuestBoard64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  fillEllipse(g, 32, 57, 23, 3, '#1a1612');

  // Stone footing blocks under posts
  fillRect(g, 11, 53, 8, 4, '#7d8290', 'metal');
  fillRect(g, 11, 53, 8, 1, '#a6aab6', 'metal');
  fillRect(g, 45, 53, 8, 4, '#7d8290', 'metal');
  fillRect(g, 45, 53, 8, 1, '#a6aab6', 'metal');

  // Heavy oak support posts with diagonal braces
  fillRect(g, 13, 19, 4, 35, '#59361c');
  fillRect(g, 13, 19, 2, 35, '#8a5b30');
  fillRect(g, 47, 19, 4, 35, '#59361c');
  fillRect(g, 47, 19, 2, 35, '#8a5b30');
  // Diagonal braces
  for (let i = 0; i < 6; i++) {
    px(g, 17 + i, 44 + i, '#6b4226');
    px(g, 46 - i, 44 + i, '#6b4226');
  }

  // Thick timber cork-board housing
  fillRect(g, 10, 19, 44, 26, '#59361c');
  fillRect(g, 12, 21, 40, 22, '#9e6c3b');
  fillRect(g, 13, 22, 38, 20, '#b37f4a');
  // Iron corner reinforcement brackets
  for (const [bx, by] of [[10, 19], [52, 19], [10, 43], [52, 43]]) {
    fillRect(g, bx, by, 2, 2, '#3a3d47', 'metal');
  }

  // Peaked shingled terracotta roof canopy
  drawShingleRoof(g, 32, 9, 11, 20, 27, '#c0432b', '#dc6a4c', '#8e2d1b', '#631d11', 311);

  // Hanging brass lantern on left roof eave
  fillRect(g, 5, 19, 5, 1, '#3a3d47', 'metal');
  fillRect(g, 6, 20, 3, 5, '#3a3d47', 'metal');
  fillRect(g, 7, 21, 1, 3, '#fde047', 'emissive');

  // Rich array of parchment quest flyers pinned to the board
  const drawFlyer = (fx: number, fy: number, fw: number, fh: number, bg: string, pin: string) => {
    fillRect(g, fx, fy, fw, fh, bg);
    fillRect(g, fx, fy + fh - 1, fw, 1, '#c4b187');
    px(g, fx + Math.floor(fw / 2), fy + 1, pin);
    for (let ly = fy + 3; ly < fy + fh - 2; ly += 2) {
      fillRect(g, fx + 2, ly, fw - 4, 1, '#857555');
    }
  };
  drawFlyer(15, 24, 9, 11, '#f6ebb8', '#d4452f');
  drawFlyer(26, 23, 10, 9, '#f1e4c3', '#3b73b9');
  drawFlyer(39, 25, 9, 12, '#faf2dc', '#d4452f');
  drawFlyer(21, 34, 8, 7, '#f1e4c3', '#efb25a');
  drawFlyer(31, 33, 7, 8, '#f6ebb8', '#3b73b9');

  // Small wooden notice ledge & flower tuft
  fillRect(g, 19, 53, 8, 4, '#8a5b30');
  fillRect(g, 19, 53, 8, 1, '#b8834d');
  fillEllipse(g, 36, 55, 3.5, 2, '#4e9638');
  px(g, 35, 54, '#f4d03f');
  px(g, 38, 54, '#ff6f91');

  addOutline(g, '#211912');

  return {
    grid: g,
    lights: [{ x: 6, y: 20, w: 3, h: 5, color: '#ffe08a' }],
  };
}

const forgeKarzan = makeKarzanForge64();
const chapelAurora = makeAuroraChapel64();
const portalBroken = makeBrokenPortal64();
const questBoard = makeQuestBoard64();

export const AVALORD_STRUCTURES: SwordPreset[] = [
  buildAsset(
    'struct-forge-karzan',
    'Forja de Karzan',
    'Estructuras',
    'estructuras',
    'Herrería de basalto de 64 × 64 px con horno ardiente, yunque, lingote al rojo y tina de temple.',
    forgeKarzan.grid,
    '#f97316',
    { nightLights: forgeKarzan.lights }
  ),
  buildAsset(
    'struct-chapel-aurora',
    'Capilla de la Aurora',
    'Estructuras',
    'estructuras',
    'Templo de mármol (64 × 64 px) con escalinata, rosetón, vitrales, aguja dorada y braseros.',
    chapelAurora.grid,
    '#efb25a',
    { nightLights: chapelAurora.lights }
  ),
  buildAsset(
    'struct-dock',
    'Muelle de Madera',
    'Estructuras',
    'estructuras',
    'Tramo repetible de 64 × 64 px con tablones clavados, cabos, cajas, farol y pilotes en agua animada.',
    makeWoodenDock64(),
    '#a97745',
    { isTileable: true, isAnimated: 'water' }
  ),
  buildAsset(
    'struct-city-wall',
    'Muralla de Piedra',
    'Estructuras',
    'estructuras',
    'Sección almenada de 64 × 64 px con aspilleras, antorcha, musgo y ménsulas de fortaleza.',
    makeCityWall64(),
    '#a6aab6',
    { isTileable: true }
  ),
  buildAsset(
    'struct-broken-portal',
    'Portal Destruido',
    'Estructuras',
    'estructuras',
    'Arco monumental de 64 × 64 px partido entre escombros con vórtice violeta y partículas animadas.',
    portalBroken.grid,
    '#c084fc',
    { isAnimated: 'portal', nightLights: portalBroken.lights }
  ),
  buildAsset(
    'struct-quest-board',
    'Tablón de Misiones',
    'Estructuras',
    'estructuras',
    'Cartelera de madera de 64 × 64 px con tejado, farol colgante y cinco avisos en pergamino.',
    questBoard.grid,
    '#f6ebb8',
    { nightLights: questBoard.lights }
  ),
];
