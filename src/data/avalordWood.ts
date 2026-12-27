import type { SwordPreset } from '../types/sword';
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
// Helper: angled RPG log with end-grain growth rings
// =========================================================
function drawLog(
  g: Grid,
  x0: number,
  y0: number,
  len: number,
  radius: number,
  barkLit: string,
  barkMid: string,
  barkDark: string,
  ringOuter: string,
  ringMid: string,
  ringCore: string,
  seed: number,
  coreMat: 'wood' | 'emissive' | 'crystal' = 'wood'
) {
  // Ground shadow under log
  fillEllipse(g, x0 + len * 0.5, y0 + radius + 1.5, len * 0.52, 2.2, '#141210');

  // Cylindrical bark body
  for (let i = 0; i < len; i++) {
    const x = x0 + i;
    for (let dy = -radius; dy <= radius; dy++) {
      const y = y0 + dy;
      const r = islandHash(x, y, seed);
      let c = barkMid;
      if (dy <= -radius + 1) c = barkLit;
      else if (dy >= radius - 1) c = barkDark;
      else if (r < 0.22) c = barkDark;
      else if (r > 0.85 && dy < 0) c = barkLit;
      px(g, x, y, c);
    }
  }

  // Cut end-grain ellipse on right end with concentric growth rings
  const ex = x0 + len - 1;
  fillEllipse(g, ex, y0, radius * 0.72, radius, ringOuter, coreMat);
  fillEllipse(g, ex, y0, radius * 0.48, radius * 0.68, ringMid, coreMat);
  fillEllipse(g, ex, y0, radius * 0.22, radius * 0.34, ringCore, coreMat);
}

// =========================================================
// 1. Pino — Grado 1 Común
// =========================================================
function makePineWood(): Grid {
  const g = createEmptyGrid(32, 32);
  // Two stacked warm pine logs (classic lumber bundle)
  drawLog(g, 6, 20, 18, 4, '#b87e4b', '#966134', '#69401f', '#e8cfa0', '#d4b077', '#a87c45', 101);
  drawLog(g, 8, 13, 16, 4, '#c48a54', '#a16b3b', '#734824', '#f2dcb0', '#dbb982', '#b0844c', 102);
  // Tiny green pine needle sprig peeking from left
  px(g, 6, 11, '#3e8a34');
  px(g, 5, 10, '#63b043');
  px(g, 7, 10, '#73c04f');
  px(g, 5, 12, '#3e8a34');
  // Subtle resin drop
  px(g, 15, 16, '#fbbf24', 'gold');
  addOutline(g, '#21150c');
  return g;
}

// =========================================================
// 2. Roble — Grado 2 Fino
// =========================================================
function makeOakWood(): Grid {
  const g = createEmptyGrid(32, 32);
  // Heavy stout Valdor oak timber with deep furrowed bark
  drawLog(g, 5, 18, 20, 6, '#966d46', '#755131', '#4a311c', '#d9b582', '#bd9259', '#8a6234', 111);
  // Deep bark ridges
  for (let x = 7; x < 21; x += 4) {
    fillRect(g, x, 14, 2, 1, '#4a311c');
    fillRect(g, x + 1, 19, 2, 1, '#3d2715');
  }
  // Small side branch stub with crisp Valdor oak leaves
  fillRect(g, 12, 9, 2, 4, '#5e3f25');
  fillEllipse(g, 10, 9, 3, 1.8, '#63b043');
  fillEllipse(g, 15, 8, 2.5, 1.6, '#86c453');
  px(g, 15, 8, '#a6db70');
  addOutline(g, '#1c120b');
  return g;
}

// =========================================================
// 3. Nogal — Grado 3 Raro
// =========================================================
function makeWalnutWood(): Grid {
  const g = createEmptyGrid(32, 32);
  // Rich chocolate-mahogany walnut double timber with satin polish sheen
  drawLog(g, 6, 20, 19, 4, '#7d4e38', '#5e3725', '#3b2015', '#c9936a', '#a36e48', '#6b4228', 121);
  drawLog(g, 7, 13, 17, 4, '#8f5a40', '#6b402c', '#45271a', '#d9a479', '#b37b52', '#7a4b2e', 122);
  // Warm carved grain sheen lines
  fillRect(g, 10, 11, 8, 1, '#b57b5b');
  fillRect(g, 9, 18, 9, 1, '#9c6649');
  // Small golden amber sap glint on rare walnut
  px(g, 13, 14, '#f59e0b', 'gold');
  px(g, 19, 13, '#fde68a', 'gold');
  addOutline(g, '#1a0e09');
  return g;
}

// =========================================================
// 4. Ébano — Grado 4 Épico
// =========================================================
function makeEbonyWood(): Grid {
  const g = createEmptyGrid(32, 32);
  // Dense obsidian-charcoal swamp ebony timber with sleek violet sheen
  drawLog(g, 5, 18, 20, 5, '#4c465e', '#2f2b3d', '#191621', '#887fa6', '#5e5678', '#2a2438', 131, 'crystal');
  // Sleek glossy sheen stripe along upper bark
  fillRect(g, 8, 14, 12, 1, '#796fa1', 'crystal');
  // Subtle swamp bioluminescent violet-green moss clinging to bark
  for (const [mx, my, col] of [
    [9, 19, '#4ade80'], [10, 20, '#22c55e'], [15, 15, '#c084fc'],
    [16, 15, '#e879f9'], [18, 21, '#4ade80'],
  ] as [number, number, string][]) {
    px(g, mx, my, col, 'emissive');
  }
  addOutline(g, '#0d0b14');
  return g;
}

// =========================================================
// 5. Madera del Árbol Madre — Grado 5 Legendario
// =========================================================
function makeMotherTreeWood(): Grid {
  const g = createEmptyGrid(32, 32);
  // Sacred silver-barked log glowing with golden-emerald Savia viva heartwood!
  drawLog(g, 5, 18, 20, 6, '#cfd6c5', '#9da692', '#646e5d', '#6ee7b7', '#fde047', '#fef9c3', 141, 'emissive');
  // Glowing sacred sap veins pulsing along bark
  const veins: [number, number][] = [
    [8, 16], [9, 17], [10, 17], [11, 18], [12, 18],
    [14, 15], [15, 16], [16, 16], [17, 17],
    [11, 21], [12, 20], [16, 20], [17, 21],
  ];
  for (const [vx, vy] of veins) {
    px(g, vx, vy, (vx + vy) % 2 === 0 ? '#6ee7b7' : '#fde047', 'emissive');
  }
  // Golden sacred sprout & floating healing motes above log
  fillRect(g, 13, 8, 2, 4, '#6b8c58');
  fillEllipse(g, 11, 8, 2.8, 1.6, '#4ade80', 'emissive');
  fillEllipse(g, 16, 8, 2.8, 1.6, '#fef08a', 'emissive');
  px(g, 8, 6, '#fef08a', 'emissive');
  px(g, 22, 7, '#6ee7b7', 'emissive');
  px(g, 19, 10, '#ffffff', 'emissive');
  addOutline(g, '#18241c');
  return g;
}

export const AVALORD_WOOD: SwordPreset[] = [
  buildAsset(
    'wood-pine',
    'Pino',
    'Madera',
    'madera',
    'Grado 1 Común · Casi todas las regiones · Chozas, cabañas y tablones.',
    makePineWood(),
    '#c48a54'
  ),
  buildAsset(
    'wood-oak',
    'Roble',
    'Madera',
    'madera',
    'Grado 2 Fino · Campos de Valdor · Casas, puentes y empuñaduras.',
    makeOakWood(),
    '#966d46'
  ),
  buildAsset(
    'wood-walnut',
    'Nogal',
    'Madera',
    'madera',
    'Grado 3 Raro · Colinas y bosque · Muebles y casas finas.',
    makeWalnutWood(),
    '#8f5a40'
  ),
  buildAsset(
    'wood-ebony',
    'Ébano',
    'Madera',
    'madera',
    'Grado 4 Épico · Pantano · Armas, bastones y casas de lujo.',
    makeEbonyWood(),
    '#796fa1',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'wood-mother-tree',
    'Madera del Árbol Madre',
    'Madera',
    'madera',
    'Grado 5 Legendario · Bosque antiguo · Arcos y bastones legendarios.',
    makeMotherTreeWood(),
    '#6ee7b7',
    { isAnimated: 'aura' }
  ),
];
