import type { SwordPreset, WindowLightRect } from '../types/sword';
import {
  type Grid,
  addOutline,
  buildAsset,
  createEmptyGrid,
  fillEllipse,
  fillRect,
  islandHash,
  px,
} from './avalordStructures';

// =========================================================
// Shared helpers for detailed 64×64 expansion sprites
// =========================================================

function drawMasonry(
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
  bw = 6,
  bh = 4
) {
  fillRect(g, x, y, w, h, mortar, 'metal');
  for (let ry = 0; ry < h; ry += bh) {
    const offset = Math.floor(ry / bh) % 2 === 0 ? 0 : Math.floor(bw / 2);
    for (let rx = -offset; rx < w; rx += bw) {
      const bx0 = Math.max(0, rx);
      const bx1 = Math.min(w, rx + bw - 1);
      const by1 = Math.min(h, ry + bh - 1);
      if (bx1 <= bx0 || by1 <= ry) continue;
      const r = islandHash(rx + x, ry + y, seed);
      const c = r < 0.22 ? dark : r > 0.82 ? light : base;
      fillRect(g, x + bx0, y + ry, bx1 - bx0, by1 - ry, c, 'metal');
      fillRect(g, x + bx0, y + ry, bx1 - bx0, 1, light, 'metal');
    }
  }
}

function drawRoof(
  g: Grid,
  cx: number,
  topY: number,
  rows: number,
  topHW: number,
  botHW: number,
  main: string,
  light: string,
  dark: string,
  deep: string,
  seed: number
) {
  for (let row = 0; row < rows; row++) {
    const t = rows > 1 ? row / (rows - 1) : 1;
    const hw = Math.round(topHW + (botHW - topHW) * t);
    const y = topY + row;
    const course = Math.floor(row / 3);
    const sub = row % 3;
    for (let x = cx - hw; x <= cx + hw; x++) {
      const r = islandHash(x, row, seed);
      const seam = (x + (course % 2) * 2) % 4 === 0;
      let c = main;
      if (row === 0) c = light;
      else if (row === rows - 1 || sub === 2) c = deep;
      else if (seam) c = dark;
      else if (sub === 0 && x < cx) c = light;
      else if (x >= cx && r < 0.4) c = dark;
      px(g, x, y, c);
    }
  }
}

function drawArchedWindow(g: Grid, x: number, y: number, w: number, h: number, trim = '#4a2e19') {
  fillRect(g, x - 1, y, w + 2, h + 1, trim);
  fillRect(g, x, y - 1, w, 2, trim);
  fillRect(g, x, y + 1, w, h - 1, '#5ca8dc', 'crystal');
  fillRect(g, x + 1, y, w - 2, 1, '#9cd8f5', 'crystal');
  px(g, x, y + 1, '#e0f5ff', 'crystal');
  fillRect(g, x + Math.floor(w / 2), y, 1, h, trim);
  fillRect(g, x - 1, y + h + 1, w + 2, 1, '#a6aab6', 'metal');
}

function drawFoliageBlob(
  g: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  pal: [string, string, string, string],
  seed: number
) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const wob = (islandHash(x, y, seed) - 0.5) * 0.16;
      if (dx * dx + dy * dy + wob <= 0.98) {
        const sun = -dx * 0.5 - dy * 0.72 + (islandHash(x, y, seed + 7) - 0.5) * 0.24;
        const c = sun > 0.5 ? pal[3] : sun > 0.08 ? pal[2] : sun > -0.35 ? pal[1] : pal[0];
        px(g, x, y, c);
      }
    }
  }
}

// =========================================================
// 1. TIERRAS VOLCÁNICAS & SUELO ABISAL (4 tiles 32×32)
// =========================================================

function makeBasaltTile(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 3001);
      const wave = Math.sin((x / 32) * Math.PI * 2 + Math.cos((y / 32) * Math.PI * 2));
      let c = '#352e33';
      if (wave > 0.65) c = '#4a4046';
      else if (wave < -0.62) c = '#221d21';
      else if (r < 0.12) c = '#2a2429';
      else if (r > 0.92) c = '#574b52';
      px(g, x, y, c, 'metal');
    }
  }
  // Crisp angular basalt cooling cracks wrapping mod 32
  const cracks: [number, number][] = [
    [3, 4], [4, 5], [5, 5], [6, 6], [7, 7], [8, 7], [9, 8],
    [22, 14], [23, 15], [24, 15], [24, 16], [25, 17], [26, 18],
    [12, 23], [13, 24], [14, 24], [15, 25], [16, 26], [14, 22],
  ];
  for (const [cx, cy] of cracks) {
    px(g, cx, cy, '#171216', 'dark');
    px(g, (cx + 1) % 32, cy, '#4d4349', 'metal');
  }
  return g;
}

function makeVolcanicAshTile(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 3010);
      const drift = Math.sin(((x * 0.5 + y) / 32) * Math.PI * 4);
      let c = '#423836';
      if (drift > 0.58) c = '#594b47';
      else if (drift < -0.55) c = '#2e2625';
      else if (r < 0.12) c = '#342c2a';
      else if (r > 0.94) c = '#6e5e59';
      px(g, x, y, c, 'wood');
    }
  }
  // Tiny cooling embers resting on volcanic ash
  const embers: [number, number, string][] = [
    [7, 9, '#f97316'], [19, 6, '#dc2626'], [25, 18, '#fb923c'],
    [11, 24, '#f97316'], [28, 27, '#fde047'], [4, 28, '#dc2626'],
  ];
  for (const [ex, ey, c] of embers) px(g, ex, ey, c, 'emissive');
  return g;
}

function makeMagmaFissureTile(): Grid {
  const g = makeBasaltTile();
  for (let x = 0; x < 32; x++) {
    const cy = 16 + Math.sin((x / 32) * Math.PI * 2) * 3.5 + Math.cos((x / 32) * Math.PI * 4) * 1.2;
    const iy = Math.round(cy);
    for (let dy = -4; dy <= 4; dy++) {
      const y = (iy + dy + 32) % 32;
      const dist = Math.abs(y - cy);
      const r = islandHash(x, y, 3020);
      if (dist < 0.95) {
        px(g, x, y, r > 0.55 ? '#fef08a' : '#fde047', 'emissive');
      } else if (dist < 1.85) {
        px(g, x, y, r > 0.5 ? '#fb923c' : '#f97316', 'emissive');
      } else if (dist < 2.8) {
        px(g, x, y, r > 0.5 ? '#dc2626' : '#991b1b', 'emissive');
      } else if (dist < 3.6) {
        px(g, x, y, '#471a1a', 'dark');
      }
    }
  }
  return g;
}

function makeAbyssFloorTile(): Grid {
  const g = createEmptyGrid(32, 32);
  // Dark sunken temple cobblestone grid wrapping mod 32
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 3030);
      const row = Math.floor(y / 8);
      const off = (row % 2) * 4;
      const mortar = y % 8 === 0 || (x + off) % 8 === 0;
      if (mortar) {
        const glow = Math.sin((x + y) * 0.4) > 0.78;
        px(g, x, y, glow ? '#1d6f7a' : '#0c1c29', glow ? 'crystal' : 'dark');
      } else {
        const c = r < 0.14 ? '#122c3d' : r > 0.9 ? '#26586e' : '#193d52';
        px(g, x, y, c, 'crystal');
      }
    }
  }
  // Faint bioluminescent algae dots & abyssal caustic sheen
  const glows: [number, number][] = [[4, 3], [19, 11], [9, 22], [26, 27]];
  for (const [gx, gy] of glows) {
    px(g, gx, gy, '#38bdf8', 'emissive');
    px(g, (gx + 1) % 32, gy, '#0ea5e9', 'crystal');
  }
  return g;
}

// =========================================================
// 2. CASAS NOBLES Y MANSIONES (64×64)
// =========================================================

function makeNobleHouse64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 59, 26, 3, '#171b21');

  // Dressed ivory-stone ground floor
  drawMasonry(g, 11, 41, 42, 16, '#cfd6df', '#e8edf2', '#9ea8b8', '#687182', 401, 6, 4);

  // Cream noble stucco upper story
  fillRect(g, 10, 23, 44, 18, '#f5f0e1');
  fillRect(g, 10, 23, 2, 18, '#dfd7c3');
  fillRect(g, 52, 23, 2, 18, '#cfc6b0');
  // Gold-trimmed cornice band between stories
  fillRect(g, 9, 40, 46, 2, '#9aa5b5', 'metal');
  fillRect(g, 9, 39, 46, 1, '#efb25a', 'gold');

  // Steep emerald slate roof with gold ridge crest
  drawRoof(g, 32, 7, 17, 14, 27, '#1f6f58', '#339c7d', '#144d3d', '#0d3328', 405);
  fillRect(g, 18, 6, 28, 2, '#efb25a', 'gold');
  fillRect(g, 20, 5, 2, 2, '#fde047', 'gold');
  fillRect(g, 42, 5, 2, 2, '#fde047', 'gold');

  // Central wrought-iron balcony on upper story
  drawArchedWindow(g, 28, 27, 8, 9, '#4a3622');
  fillRect(g, 23, 35, 18, 2, '#7d8594', 'metal');
  fillRect(g, 23, 31, 18, 1, '#262933', 'metal');
  for (let x = 23; x <= 40; x += 2) fillRect(g, x, 31, 1, 5, '#262933', 'metal');

  // Flanking arched upper windows
  drawArchedWindow(g, 15, 27, 5, 8, '#144d3d');
  drawArchedWindow(g, 44, 27, 5, 8, '#144d3d');

  // Grand double entrance doors + marble portico columns
  fillRect(g, 24, 43, 16, 14, '#e2eaf2', 'metal');
  fillRect(g, 27, 45, 10, 12, '#59361c');
  fillRect(g, 28, 46, 4, 11, '#7a4b26');
  fillRect(g, 32, 46, 4, 11, '#6b4226');
  px(g, 30, 51, '#fde047', 'gold');
  px(g, 33, 51, '#fde047', 'gold');
  // Marble columns
  fillRect(g, 23, 43, 2, 14, '#f8fafc');
  fillRect(g, 39, 43, 2, 14, '#f8fafc');
  // Steps
  fillRect(g, 21, 56, 22, 2, '#e2eaf2', 'metal');

  // Ground windows
  drawArchedWindow(g, 15, 45, 5, 7, '#4a3622');
  drawArchedWindow(g, 44, 45, 5, 7, '#4a3622');

  // Trimmed noble cypress hedges flanking entrance
  for (const hx of [5, 55]) {
    fillEllipse(g, hx + 2, 54, 3.2, 5, '#235e3c');
    fillEllipse(g, hx + 1, 52, 2.2, 3.5, '#3b8c58');
    fillRect(g, hx, 56, 4, 2, '#7d4e29');
  }

  addOutline(g, '#181c24');
  return {
    grid: g,
    lights: [
      { x: 28, y: 28, w: 8, h: 7, color: '#ffe599' },
      { x: 15, y: 28, w: 5, h: 7, color: '#ffe08a' },
      { x: 44, y: 28, w: 5, h: 7, color: '#ffe08a' },
      { x: 15, y: 46, w: 5, h: 6, color: '#ffca6b' },
      { x: 44, y: 46, w: 5, h: 6, color: '#ffca6b' },
    ],
  };
}

function makeMansion64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 60, 30, 3, '#141720');

  // Wide twin-wing marble estate body
  fillRect(g, 4, 29, 56, 29, '#eaeef2');
  drawMasonry(g, 4, 44, 56, 14, '#d3dae3', '#e8edf2', '#aab4c2', '#7a8494', 420, 6, 4);
  // Wing side shadows
  fillRect(g, 4, 29, 2, 15, '#cfd6df');
  fillRect(g, 58, 29, 2, 15, '#bcc5d1');

  // Twin winged pitched royal-slate roofs
  drawRoof(g, 14, 17, 13, 6, 12, '#304b7a', '#4a70ad', '#203559', '#14223b', 425);
  drawRoof(g, 50, 17, 13, 6, 12, '#304b7a', '#4a70ad', '#203559', '#14223b', 426);
  // Central main hall roof
  drawRoof(g, 32, 19, 11, 14, 16, '#304b7a', '#4a70ad', '#203559', '#14223b', 427);

  // Rising central bell/clock dome tower
  fillRect(g, 25, 11, 14, 10, '#f2f5f8');
  fillRect(g, 24, 10, 16, 2, '#efb25a', 'gold');
  // Ornate blue/gold dome
  for (let row = 0; row < 7; row++) {
    const hw = Math.max(1, Math.round(Math.sqrt(1 - Math.pow((6 - row) / 7, 2)) * 8));
    fillRect(g, 32 - hw, 4 + row, hw * 2, 1, row === 0 ? '#fde047' : row % 2 === 0 ? '#3b73b9' : '#264f85');
  }
  fillRect(g, 31, 1, 2, 4, '#efb25a', 'gold');
  px(g, 31, 1, '#fef9c3', 'emissive');
  // Round golden clock face on tower
  fillEllipse(g, 32, 15, 3, 3, '#efb25a', 'gold');
  fillEllipse(g, 32, 15, 2, 2, '#f8fafc');
  px(g, 32, 14, '#1f2533');
  px(g, 33, 15, '#1f2533');

  // Grand colonnade portico & crimson carpet steps
  fillRect(g, 22, 40, 20, 3, '#efb25a', 'gold');
  for (const cx of [23, 27, 36, 40]) fillRect(g, cx, 43, 2, 15, '#f8fafc');
  fillRect(g, 28, 45, 8, 13, '#542f19');
  fillRect(g, 29, 46, 6, 12, '#754424');
  // Crimson royal carpet on front stairs
  fillRect(g, 26, 57, 12, 3, '#d3dae3', 'metal');
  fillRect(g, 29, 57, 6, 3, '#b91c1c');
  fillRect(g, 30, 57, 4, 3, '#dc2626');

  // Wing windows (upper + ground)
  for (const wx of [9, 16, 43, 50]) {
    drawArchedWindow(g, wx, 32, 4, 6, '#203559');
    drawArchedWindow(g, wx, 46, 4, 7, '#203559');
  }
  // Central hall upper windows
  drawArchedWindow(g, 25, 31, 4, 6, '#203559');
  drawArchedWindow(g, 35, 31, 4, 6, '#203559');

  // Crimson-gold royal banners flanking entrance
  for (const bx of [24, 38]) {
    fillRect(g, bx, 45, 2, 6, '#b91c1c');
    px(g, bx, 47, '#fde047', 'gold');
  }

  addOutline(g, '#161a24');
  return {
    grid: g,
    lights: [
      { x: 9, y: 33, w: 4, h: 5, color: '#ffe599' },
      { x: 16, y: 33, w: 4, h: 5, color: '#ffe599' },
      { x: 43, y: 33, w: 4, h: 5, color: '#ffe599' },
      { x: 50, y: 33, w: 4, h: 5, color: '#ffe599' },
      { x: 25, y: 32, w: 4, h: 5, color: '#ffe599' },
      { x: 35, y: 32, w: 4, h: 5, color: '#ffe599' },
      { x: 9, y: 47, w: 4, h: 6, color: '#ffca6b' },
      { x: 16, y: 47, w: 4, h: 6, color: '#ffca6b' },
      { x: 43, y: 47, w: 4, h: 6, color: '#ffca6b' },
      { x: 50, y: 47, w: 4, h: 6, color: '#ffca6b' },
    ],
  };
}

// =========================================================
// 3. ÁRBOL MADRE & ÁRBOL ANTIGUO (64×64)
// =========================================================

function makeMotherTree64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 57, 25, 4, '#13241c');

  // Colossal sprawling sacred roots
  const roots = [
    [13, 55, 8], [18, 52, 9], [23, 47, 18], [41, 52, 9], [46, 55, 8],
  ];
  for (const [rx, ry, rw] of roots) {
    fillRect(g, rx, ry, rw, 4, '#5e4330');
    fillRect(g, rx, ry, rw, 1, '#8c694a');
  }
  // Towering silver-oak trunk
  for (let y = 26; y <= 55; y++) {
    const flare = y > 44 ? Math.floor((y - 44) * 0.9) : 0;
    const hw = 7 + flare;
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      const r = islandHash(x, y, 501);
      const col = x < 29 ? '#8f6d52' : x > 36 ? '#4a3527' : r > 0.72 ? '#7d5d45' : '#634835';
      px(g, x, y, col);
    }
  }
  // Glowing golden-emerald Savia viva rune heart nestled in trunk hollow
  fillEllipse(g, 32, 42, 4, 6, '#1f2b22', 'dark');
  fillEllipse(g, 32, 42, 2.5, 4, '#10b981', 'emissive');
  fillEllipse(g, 32, 42, 1.4, 2.4, '#a7f3d0', 'emissive');
  px(g, 32, 41, '#fef08a', 'emissive');
  // Glowing sap veins climbing trunk
  const veins: [number, number][] = [
    [29, 36], [30, 35], [31, 34], [34, 36], [35, 34],
    [28, 49], [27, 51], [35, 48], [36, 50],
  ];
  for (const [vx, vy] of veins) px(g, vx, vy, '#6ee7b7', 'emissive');

  // Majestic layered luminous canopy
  const leafPal: [string, string, string, string] = ['#1b5e43', '#2e8f59', '#67c768', '#c8f582'];
  drawFoliageBlob(g, 16, 29, 11, 9, leafPal, 510);
  drawFoliageBlob(g, 48, 29, 11, 9, leafPal, 511);
  drawFoliageBlob(g, 24, 22, 14, 10, leafPal, 512);
  drawFoliageBlob(g, 40, 22, 14, 10, leafPal, 513);
  drawFoliageBlob(g, 32, 14, 15, 10, leafPal, 514);
  drawFoliageBlob(g, 32, 24, 18, 9, leafPal, 515);

  // Hanging golden spirit vines & glowing blossoms
  const vines: [number, number, number][] = [[15, 36, 6], [22, 34, 8], [43, 35, 7], [49, 36, 5]];
  for (const [vx, vy, len] of vines) {
    for (let i = 0; i < len; i++) {
      px(g, vx, vy + i, i % 2 === 0 ? '#4ade80' : '#22c55e');
    }
    px(g, vx, vy + len, '#fde047', 'emissive');
  }
  const blossoms: [number, number][] = [
    [18, 25], [27, 13], [36, 11], [44, 20], [32, 19], [23, 28], [40, 27], [14, 30], [50, 28],
  ];
  for (const [bx, by] of blossoms) {
    px(g, bx, by, '#fef08a', 'emissive');
    px(g, bx + 1, by, '#6ee7b7', 'emissive');
  }

  addOutline(g, '#14261c');
  return {
    grid: g,
    lights: [{ x: 30, y: 39, w: 4, h: 6, color: '#6ee7b7' }],
  };
}

function makeAncientTree64(): Grid {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 57, 21, 3.5, '#171d18');

  // Gnarled veteran roots & twisted wide oak trunk
  for (let y = 29; y <= 55; y++) {
    const flare = y > 45 ? Math.floor((y - 45) * 0.85) : 0;
    const twist = Math.round(Math.sin(y * 0.25) * 1.4);
    const hw = 6 + flare;
    for (let x = 32 + twist - hw; x <= 32 + twist + hw; x++) {
      const r = islandHash(x, y, 540);
      px(g, x, y, x < 29 + twist ? '#73533a' : x > 35 + twist ? '#38271b' : r > 0.7 ? '#5c422e' : '#4a3424');
    }
  }
  // Dark hollow knot hole
  fillEllipse(g, 31, 43, 2.5, 3.2, '#1f1610', 'dark');
  // Small glowing forest mushrooms near roots
  fillRect(g, 20, 53, 2, 3, '#e8dcc0');
  fillEllipse(g, 21, 52, 2.5, 1.5, '#d97706');
  fillRect(g, 43, 54, 1, 2, '#e8dcc0');
  fillEllipse(g, 43.5, 53, 2, 1.2, '#ca8a04');

  // Deep ancient moss-emerald canopy
  const darkPal: [string, string, string, string] = ['#193b26', '#265c36', '#3d8546', '#65ab55'];
  drawFoliageBlob(g, 17, 28, 10, 8.5, darkPal, 550);
  drawFoliageBlob(g, 47, 28, 10, 8.5, darkPal, 551);
  drawFoliageBlob(g, 25, 20, 12, 9, darkPal, 552);
  drawFoliageBlob(g, 39, 20, 12, 9, darkPal, 553);
  drawFoliageBlob(g, 32, 14, 13, 8.5, darkPal, 554);
  drawFoliageBlob(g, 32, 25, 16, 8, darkPal, 555);

  // Hanging beards of forest moss
  for (const [mx, my, len] of [[14, 34, 7], [21, 33, 6], [42, 33, 8], [50, 34, 5]]) {
    for (let i = 0; i < len; i++) px(g, mx, my + i, i % 2 === 0 ? '#5c914b' : '#3d6936');
  }

  addOutline(g, '#162119');
  return g;
}

// =========================================================
// 4. CIUDADES ANTIGUAS EN RUINAS & CIUDAD HUNDIDA (64×64)
// =========================================================

function makeAncientRuins64(): Grid {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 57, 26, 3.5, '#191d21');

  // Cracked mossy stone courtyard slab
  drawMasonry(g, 7, 51, 50, 6, '#7a7e8a', '#9ea3b0', '#5a5e6b', '#383b45', 601, 6, 3);

  // Tall intact fluted left column + broken right column
  fillRect(g, 13, 16, 8, 35, '#9ea3b0', 'metal');
  fillRect(g, 13, 16, 2, 35, '#c4c9d6', 'metal');
  fillRect(g, 19, 16, 2, 35, '#6d717e', 'metal');
  // Column grooves
  fillRect(g, 16, 18, 1, 32, '#7d818e', 'metal');
  fillRect(g, 11, 14, 12, 3, '#b8bdc9', 'metal');
  fillRect(g, 11, 48, 12, 3, '#8e929e', 'metal');

  // Mid broken column (half height)
  fillRect(g, 28, 33, 7, 18, '#8e929e', 'metal');
  fillRect(g, 28, 33, 2, 18, '#b8bdc9', 'metal');
  fillRect(g, 30, 30, 3, 3, '#6d717e', 'metal');
  fillRect(g, 26, 48, 11, 3, '#7a7e8a', 'metal');

  // Right leaning broken column + collapsed arch beam
  fillRect(g, 43, 24, 8, 27, '#8e929e', 'metal');
  fillRect(g, 43, 24, 2, 27, '#b0b5c2', 'metal');
  fillRect(g, 49, 24, 2, 27, '#5d616e', 'metal');
  fillRect(g, 41, 22, 12, 3, '#a6aab6', 'metal');
  // Fractured top lintel resting diagonally
  fillRect(g, 13, 10, 23, 5, '#a6aab6', 'metal');
  fillRect(g, 13, 10, 23, 1, '#cfd4e0', 'metal');
  fillRect(g, 36, 12, 4, 3, '#7a7e8a', 'metal');
  // Fallen rubble chunks on right
  fillRect(g, 38, 52, 8, 5, '#7a7e8a', 'metal');
  fillRect(g, 49, 49, 6, 4, '#9ea3b0', 'metal');

  // Lush creeping ivy & moss across ruined stone
  const ivy: [number, number][] = [
    [14, 10], [15, 11], [15, 12], [16, 13], [16, 14], [14, 18], [14, 19],
    [29, 10], [30, 11], [30, 12], [31, 13], [44, 22], [45, 23], [45, 24],
    [20, 50], [21, 50], [33, 49], [34, 50], [42, 49], [43, 50],
  ];
  for (const [ix, iy] of ivy) {
    px(g, ix, iy, '#4e8f3d');
    px(g, ix + 1, iy, '#6db553');
  }

  addOutline(g, '#1e222b');
  return g;
}

function makeRuinObelisk64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 57, 20, 3.5, '#191c24');

  // Stepped mossy altar base
  drawMasonry(g, 14, 50, 36, 7, '#646878', '#8e92a3', '#464954', '#272a33', 610, 6, 3);
  drawMasonry(g, 19, 46, 26, 4, '#7a7f91', '#a6aab8', '#565966', '#272a33', 611, 5, 2);

  // Tall tapered monolithic stone obelisk with diagonal crack
  for (let y = 7; y <= 46; y++) {
    const t = (y - 7) / 39;
    const hw = Math.round(3 + t * 5);
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      const r = islandHash(x, y, 615);
      let col = x < 31 ? '#9ea3b2' : x > 34 ? '#5d6170' : '#7c8191';
      if (r < 0.14) col = '#656978';
      if (y === 7) col = '#cfd4e0';
      px(g, x, y, col, 'metal');
    }
  }
  // Sharp pyramidion cap
  for (let r = 0; r < 5; r++) {
    fillRect(g, 32 - r, 2 + r, r * 2 + 1, 1, r === 0 ? '#dbe1ed' : '#aeb4c4', 'metal');
  }
  // Diagonal ancient crack + glowing cyan/amber sacred glyph line
  for (let y = 16; y <= 40; y += 3) {
    px(g, 32, y, '#7dd3fc', 'emissive');
    px(g, 31, y + 1, '#38bdf8', 'emissive');
    px(g, 33, y + 1, '#38bdf8', 'emissive');
  }
  // Moss clinging to pedestal corners
  for (const [mx, my] of [[15, 50], [16, 51], [47, 50], [46, 51], [20, 46], [42, 46]]) {
    px(g, mx, my, '#4e8f3d');
    px(g, mx, my - 1, '#6db553');
  }
  addOutline(g, '#181c24');
  return {
    grid: g,
    lights: [{ x: 30, y: 16, w: 4, h: 25, color: '#7dd3fc' }],
  };
}

function makeSunkenCity64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  // Subtle deep abyssal water halo framing the submerged temple
  for (let y = 4; y < 60; y++) {
    for (let x = 4; x < 60; x++) {
      const dx = (x - 32) / 28;
      const dy = (y - 32) / 28;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.96) {
        const r = islandHash(x, y, 701);
        const col = dist < 0.55 ? '#164d63' : dist < 0.8 ? '#0f3647' : '#0a2533';
        px(g, x, y, r > 0.92 ? '#1f6e87' : col, 'crystal');
      }
    }
  }

  // Submerged marble foundation
  drawMasonry(g, 11, 48, 42, 8, '#3d7080', '#5b9aab', '#264b59', '#122c38', 705, 6, 4);

  // Crumbling classical temple dome
  for (let row = 0; row < 12; row++) {
    const hw = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((11 - row) / 12, 2))) * 15);
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      if (row < 4 && x > 36) continue; // breached ruined corner!
      const c = x < 30 ? '#5c9aa8' : x > 36 ? '#2a5a69' : '#407a8a';
      px(g, x, 13 + row, c, 'crystal');
    }
  }
  fillRect(g, 15, 25, 34, 3, '#6cb0bf', 'crystal');

  // Four ancient submerged columns
  for (const cx of [16, 25, 37, 45]) {
    fillRect(g, cx, 28, 4, 20, '#4f8c9c', 'crystal');
    fillRect(g, cx, 28, 1, 20, '#85c7d4', 'crystal');
    fillRect(g, cx + 3, 28, 1, 20, '#2a5a69', 'crystal');
  }

  // Glowing Abisal pearl shrine suspended inside dark doorway
  fillEllipse(g, 32, 39, 5, 7, '#081b26', 'dark');
  fillEllipse(g, 32, 39, 3, 3, '#2dd4bf', 'emissive');
  px(g, 31, 38, '#ccfbf1', 'emissive');
  px(g, 32, 38, '#ffffff', 'emissive');

  // Coral formations & swaying kelp
  const coral: [number, number, string][] = [
    [12, 47, '#fb7185'], [13, 46, '#f43f5e'], [14, 47, '#fda4af'],
    [49, 47, '#fb923c'], [50, 45, '#f97316'], [51, 46, '#fdba74'],
  ];
  for (const [cx, cy, c] of coral) px(g, cx, cy, c);
  for (const [kx, ky] of [[8, 52], [9, 50], [8, 48], [54, 52], [53, 49], [54, 46]]) {
    fillRect(g, kx, ky, 1, 3, '#10b981');
  }

  // Rising air bubbles sparkling through submerged ruins
  for (const [bx, by] of [[21, 18], [22, 11], [41, 19], [43, 13], [31, 7], [14, 22]]) {
    px(g, bx, by, '#bae6fd', 'emissive');
    px(g, bx + 1, by + 1, '#38bdf8', 'crystal');
  }

  addOutline(g, '#081a24');
  return {
    grid: g,
    lights: [{ x: 29, y: 36, w: 6, h: 6, color: '#5eead4' }],
  };
}

const motherTree = makeMotherTree64();
const ruinObelisk = makeRuinObelisk64();
const sunkenCity = makeSunkenCity64();

export const AVALORD_EXPANSION_TEXTURES: SwordPreset[] = [
  buildAsset(
    'tile-basalt',
    'Suelo de Basalto',
    'Texturas de bioma',
    'texturas',
    'Roca volcánica oscura y agrietada para los caminos y mesetas de las Tierras Volcánicas.',
    makeBasaltTile(),
    '#4a4046',
    { isTileable: true }
  ),
  buildAsset(
    'tile-volcanic-ash',
    'Ceniza Volcánica',
    'Texturas de bioma',
    'texturas',
    'Ceniza carbonizada repetible salpicada con brasas vivas aún humeantes.',
    makeVolcanicAshTile(),
    '#f97316',
    { isTileable: true, isAnimated: 'lava' }
  ),
  buildAsset(
    'tile-magma-fissure',
    'Fisura de Magma',
    'Texturas de bioma',
    'texturas',
    'Grieta incandescente que cruza el suelo de basalto con pulso térmico animado.',
    makeMagmaFissureTile(),
    '#fde047',
    { isTileable: true, isAnimated: 'lava' }
  ),
  buildAsset(
    'tile-abyss-floor',
    'Suelo Abisal',
    'Texturas de bioma',
    'texturas',
    'Baldosas antiguas sumergidas con grietas bioluminiscentes para la Ciudad Hundida.',
    makeAbyssFloorTile(),
    '#38bdf8',
    { isTileable: true, isAnimated: 'water' }
  ),
];

export const AVALORD_EXPANSION_STRUCTURES: SwordPreset[] = [
  buildAsset(
    'struct-ancient-ruins',
    'Ruinas Antiguas',
    'Estructuras',
    'estructuras',
    'Pórtico clásico derruido (64 × 64 px) con columnas estriadas, escombros y hiedra trepadora.',
    makeAncientRuins64(),
    '#9ea3b0'
  ),
  buildAsset(
    'struct-ruin-obelisk',
    'Obelisco en Ruinas',
    'Estructuras',
    'estructuras',
    'Monolito tallado de 64 × 64 px sobre altar escalonado con runas celestes brillantes.',
    ruinObelisk.grid,
    '#7dd3fc',
    { isAnimated: 'aura', nightLights: ruinObelisk.lights }
  ),
  buildAsset(
    'struct-sunken-city',
    'Ciudad Hundida',
    'Estructuras',
    'estructuras',
    'Templo sumergido de 64 × 64 px con cúpula partida, corales, burbujas y perla abisal brillante.',
    sunkenCity.grid,
    '#2dd4bf',
    { isAnimated: 'aura', nightLights: sunkenCity.lights }
  ),
];

export const AVALORD_EXPANSION_TREES: SwordPreset[] = [
  buildAsset(
    'tree-mother',
    'Árbol Madre',
    'Árboles',
    'arboles',
    'Árbol sagrado gigante (64 × 64 px) con corazón de Savia viva, vetas luminosas y copa dorada.',
    motherTree.grid,
    '#6ee7b7',
    { isAnimated: 'aura', nightLights: motherTree.lights }
  ),
  buildAsset(
    'tree-ancient',
    'Árbol Antiguo',
    'Árboles',
    'arboles',
    'Roble milenario retorcido (64 × 64 px) con musgo colgante, hueco en el tronco y hongos.',
    makeAncientTree64(),
    '#3d8546'
  ),
];
