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
// Helpers for crisp 32×32 RPG ore rocks & crystal clusters
// =========================================================

function paintOreBaseRock(
  g: Grid,
  light: string,
  mid: string,
  dark: string,
  deep: string,
  seed: number
) {
  fillEllipse(g, 16, 25, 11, 2.5, '#12141a');
  for (let y = 10; y <= 25; y++) {
    for (let x = 5; x <= 26; x++) {
      const dx = (x - 16) / 10.6;
      const dy = (y - 18.5) / 7.8;
      const jag = Math.sin(x * 0.6 + seed) * 0.08 + Math.cos(y * 0.55 + seed) * 0.07;
      if (dx * dx + dy * dy + jag <= 0.96) {
        const sun = -dx * 0.6 - dy * 0.72;
        const r = islandHash(x, y, seed);
        const col =
          sun > 0.42
            ? light
            : sun > 0.02
              ? mid
              : sun > -0.35
                ? dark
                : deep;
        px(g, x, y, r < 0.08 ? deep : col, 'metal');
      }
    }
  }
}

function paintVeinCluster(
  g: Grid,
  veins: [number, number, number, number][],
  bright: string,
  mid: string,
  dark: string,
  mat: 'metal' | 'gold' | 'crystal' | 'emissive' | 'dark' = 'metal'
) {
  for (const [vx, vy, vw, vh] of veins) {
    fillRect(g, vx, vy, vw, vh, mid, mat);
    px(g, vx, vy, bright, mat);
    if (vw >= 3) px(g, vx + 1, vy, bright, mat);
    if (vh >= 3) px(g, vx + vw - 1, vy + vh - 1, dark, mat);
  }
}

function paintCrystalSpire(
  g: Grid,
  bx: number,
  by: number,
  tx: number,
  ty: number,
  halfW: number,
  edgeDark: string,
  mid: string,
  light: string,
  tip: string,
  mat: 'crystal' | 'emissive' | 'gold' | 'dark' | 'metal' = 'crystal'
) {
  const steps = Math.max(Math.abs(ty - by), Math.abs(tx - bx)) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = bx + (tx - bx) * t;
    const cy = by + (ty - by) * t;
    const hw = halfW * (1 - t * 0.88);
    for (let ox = -Math.ceil(hw); ox <= Math.ceil(hw); ox++) {
      const col =
        t > 0.82
          ? tip
          : ox < 0
            ? light
            : ox === 0
              ? mid
              : edgeDark;
      px(g, cx + ox, cy, col, t > 0.85 ? 'emissive' : mat);
    }
  }
}

// =========================================================
// GRADO 1 — COMÚN
// =========================================================

function makeCoal(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#646873', '#4b4e59', '#363842', '#23252d', 11);
  // Glossy black anthracite chunks
  paintVeinCluster(
    g,
    [[9, 13, 5, 4], [16, 12, 6, 5], [12, 19, 5, 4], [19, 18, 4, 4]],
    '#525663',
    '#1c1d24',
    '#0e0f14',
    'dark'
  );
  // Crisp charcoal specular highlights
  px(g, 10, 14, '#7a8091', 'metal');
  px(g, 17, 13, '#7a8091', 'metal');
  px(g, 13, 20, '#6a7080', 'metal');
  addOutline(g, '#0d0d12');
  return g;
}

function makeCopper(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#968a82', '#7a6e67', '#5c524d', '#403834', 12);
  paintVeinCluster(
    g,
    [[8, 14, 5, 4], [15, 11, 6, 4], [12, 19, 6, 4], [20, 17, 4, 4]],
    '#f6ad7b',
    '#d97745',
    '#9a4522',
    'gold'
  );
  // Subtle turquoise verdigris patina flecks
  px(g, 13, 15, '#4fd1c5', 'crystal');
  px(g, 20, 14, '#38b2ac', 'crystal');
  px(g, 10, 21, '#4fd1c5', 'crystal');
  addOutline(g, '#1c1512');
  return g;
}

function makeIron(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#8e929e', '#727682', '#565a66', '#3e414a', 13);
  paintVeinCluster(
    g,
    [[9, 12, 5, 4], [16, 13, 5, 5], [10, 18, 6, 4], [19, 19, 4, 3]],
    '#e2e8f0',
    '#94a3b8',
    '#475569',
    'metal'
  );
  px(g, 10, 13, '#f8fafc', 'metal');
  px(g, 17, 14, '#f8fafc', 'metal');
  addOutline(g, '#1a1d24');
  return g;
}

// =========================================================
// GRADO 2 — FINO
// =========================================================

function makeSilver(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#8e96a8', '#70788a', '#535a6b', '#3a404f', 14);
  paintVeinCluster(
    g,
    [[9, 12, 5, 5], [16, 11, 5, 5], [11, 19, 6, 4], [19, 17, 4, 4]],
    '#ffffff',
    '#dbeafe',
    '#64748b',
    'crystal'
  );
  // Crisp gleaming glint cross
  px(g, 10, 13, '#ffffff', 'emissive');
  px(g, 18, 12, '#ffffff', 'emissive');
  px(g, 17, 12, '#e0f2fe', 'emissive');
  px(g, 19, 12, '#e0f2fe', 'emissive');
  px(g, 18, 11, '#e0f2fe', 'emissive');
  px(g, 18, 13, '#e0f2fe', 'emissive');
  addOutline(g, '#161b26');
  return g;
}

function makeAshIron(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#b09a84', '#8f7964', '#6b5847', '#4a3c30', 15);
  // Sleek dark desert-forged metallic blades protruding from sandstone
  paintCrystalSpire(g, 11, 22, 8, 9, 2.2, '#473e3c', '#7a706e', '#b5aaa7', '#f5ede9', 'metal');
  paintCrystalSpire(g, 16, 22, 16, 6, 3.0, '#3a3231', '#695f5d', '#a89d99', '#fff7ed', 'metal');
  paintCrystalSpire(g, 21, 22, 24, 11, 2.1, '#473e3c', '#7a706e', '#b5aaa7', '#f5ede9', 'metal');
  // Subtle warm bronze ash streak
  px(g, 15, 14, '#d9a074', 'gold');
  px(g, 16, 17, '#c2885c', 'gold');
  addOutline(g, '#1f1713');
  return g;
}

// =========================================================
// GRADO 3 — RARO
// =========================================================

function makeGold(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#8c8882', '#6e6a64', '#524e49', '#383532', 16);
  paintVeinCluster(
    g,
    [[8, 13, 6, 5], [16, 11, 6, 5], [12, 19, 6, 4], [20, 18, 4, 4]],
    '#fef08a',
    '#eab308',
    '#a16207',
    'emissive'
  );
  px(g, 9, 14, '#ffffff', 'emissive');
  px(g, 18, 12, '#ffffff', 'emissive');
  px(g, 14, 20, '#fef9c3', 'emissive');
  addOutline(g, '#1f180b');
  return g;
}

function makePlatinum(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#7c8aa3', '#5f6c85', '#465066', '#2f3747', 17);
  paintCrystalSpire(g, 11, 22, 8, 10, 2.3, '#64748b', '#cbd5e1', '#f1f5f9', '#ffffff', 'crystal');
  paintCrystalSpire(g, 16, 23, 16, 6, 3.3, '#475569', '#94a3b8', '#e2e8f0', '#ffffff', 'crystal');
  paintCrystalSpire(g, 21, 22, 24, 11, 2.3, '#64748b', '#cbd5e1', '#f1f5f9', '#ffffff', 'crystal');
  px(g, 15, 11, '#e0f2fe', 'emissive');
  px(g, 16, 9, '#ffffff', 'emissive');
  addOutline(g, '#121a29');
  return g;
}

function makeFrostSteel(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#6a8ba8', '#4f6d8a', '#385069', '#25374a', 18);
  paintCrystalSpire(g, 10, 22, 7, 10, 2.2, '#0369a1', '#0ea5e9', '#7dd3fc', '#f0f9ff', 'crystal');
  paintCrystalSpire(g, 16, 23, 16, 5, 3.2, '#075985', '#0284c7', '#bae6fd', '#ffffff', 'crystal');
  paintCrystalSpire(g, 22, 22, 25, 10, 2.2, '#0369a1', '#0ea5e9', '#7dd3fc', '#f0f9ff', 'crystal');
  // Floating frost mote
  px(g, 8, 7, '#bae6fd', 'emissive');
  px(g, 24, 8, '#ffffff', 'emissive');
  addOutline(g, '#0b1c2e');
  return g;
}

function makeObsidian(): Grid {
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 16, 25, 10, 2.5, '#110b14');
  // Razor-sharp volcanic purple-black glass spires
  paintCrystalSpire(g, 10, 23, 6, 10, 2.5, '#120b1a', '#2b193d', '#58347a', '#c084fc', 'dark');
  paintCrystalSpire(g, 22, 23, 26, 11, 2.5, '#120b1a', '#2b193d', '#58347a', '#c084fc', 'dark');
  paintCrystalSpire(g, 16, 24, 16, 4, 4.0, '#0d0812', '#1f122b', '#4c266e', '#e879f9', 'dark');
  // Subtle molten orange crack reflecting volcanic origin
  px(g, 15, 20, '#f97316', 'emissive');
  px(g, 16, 19, '#fde047', 'emissive');
  px(g, 17, 18, '#dc2626', 'emissive');
  addOutline(g, '#08050a');
  return g;
}

// =========================================================
// GRADO 4 — ÉPICO
// =========================================================

function makeMithril(): Grid {
  const g = createEmptyGrid(32, 32);
  paintOreBaseRock(g, '#667b99', '#4c5f7a', '#35455c', '#232f40', 20);
  paintCrystalSpire(g, 10, 22, 7, 9, 2.3, '#0d9488', '#2dd4bf', '#99f6e4', '#ffffff', 'crystal');
  paintCrystalSpire(g, 16, 23, 16, 5, 3.4, '#0284c7', '#38bdf8', '#a5f3fc', '#ffffff', 'crystal');
  paintCrystalSpire(g, 22, 22, 25, 10, 2.3, '#0d9488', '#2dd4bf', '#99f6e4', '#ffffff', 'crystal');
  // Radiant shimmer sparkles
  px(g, 6, 6, '#ccfbf1', 'emissive');
  px(g, 25, 6, '#e0f2fe', 'emissive');
  px(g, 16, 3, '#ffffff', 'emissive');
  addOutline(g, '#091b26');
  return g;
}

function makeSapCrystal(): Grid {
  const g = createEmptyGrid(32, 32);
  // Dark ancient bark base instead of regular stone
  paintOreBaseRock(g, '#7d5b42', '#5e4330', '#453022', '#2e1f16', 21);
  // Glowing golden-emerald living tree crystals
  paintCrystalSpire(g, 11, 21, 9, 10, 2.3, '#15803d', '#22c55e', '#86efac', '#fef08a', 'emissive');
  paintCrystalSpire(g, 16, 22, 16, 5, 3.5, '#166534', '#4ade80', '#bbf7d0', '#fef9c3', 'emissive');
  paintCrystalSpire(g, 21, 21, 23, 10, 2.3, '#15803d', '#22c55e', '#86efac', '#fef08a', 'emissive');
  // Tiny golden sap dew drops
  px(g, 13, 15, '#fde047', 'emissive');
  px(g, 19, 14, '#fef08a', 'emissive');
  addOutline(g, '#102114');
  return g;
}

function makeStarlite(): Grid {
  const g = createEmptyGrid(32, 32);
  // Scorched cosmic indigo meteorite rock
  paintOreBaseRock(g, '#4f4673', '#362f54', '#241e3b', '#161126', 22);
  // Radiant star-metal golden/white veins bursting from impact crack
  paintVeinCluster(
    g,
    [[9, 13, 5, 4], [15, 11, 6, 5], [12, 18, 6, 4], [20, 16, 4, 4]],
    '#ffffff',
    '#fde047',
    '#6366f1',
    'emissive'
  );
  // Floating miniature fallen-star sparkle above meteorite
  px(g, 16, 5, '#ffffff', 'emissive');
  px(g, 15, 6, '#fde047', 'emissive');
  px(g, 17, 6, '#fde047', 'emissive');
  px(g, 16, 7, '#a5b4fc', 'emissive');
  px(g, 8, 9, '#fef08a', 'emissive');
  px(g, 24, 9, '#c7d2fe', 'emissive');
  addOutline(g, '#0d091a');
  return g;
}

// =========================================================
// GRADO 5 — LEGENDARIO
// =========================================================

function makeOrichalcum(): Grid {
  const g = createEmptyGrid(32, 32);
  // Volcanic obsidian-gold ancient base
  paintOreBaseRock(g, '#663830', '#4a2620', '#331915', '#1f0e0c', 23);
  paintCrystalSpire(g, 10, 22, 7, 8, 2.5, '#991b1b', '#ea580c', '#fbbf24', '#fef08a', 'emissive');
  paintCrystalSpire(g, 16, 23, 16, 4, 3.8, '#b91c1c', '#f97316', '#fde047', '#ffffff', 'emissive');
  paintCrystalSpire(g, 22, 22, 25, 9, 2.5, '#991b1b', '#ea580c', '#fbbf24', '#fef08a', 'emissive');
  // Floating royal fiery sparks
  px(g, 6, 6, '#fde047', 'emissive');
  px(g, 26, 7, '#fb923c', 'emissive');
  px(g, 16, 2, '#ffffff', 'emissive');
  addOutline(g, '#1f0909');
  return g;
}

function makeAvalordCrystal(): Grid {
  const g = createEmptyGrid(32, 32);
  // Deep royal sapphire pedestal stone
  paintOreBaseRock(g, '#4f6899', '#374c75', '#253554', '#162036', 24);
  // Towering iconic crown crystal of Avalord (cyan-sapphire-gold!)
  paintCrystalSpire(g, 9, 22, 5, 9, 2.4, '#1d4ed8', '#38bdf8', '#a5f3fc', '#ffffff', 'emissive');
  paintCrystalSpire(g, 23, 22, 27, 9, 2.4, '#1d4ed8', '#38bdf8', '#a5f3fc', '#ffffff', 'emissive');
  paintCrystalSpire(g, 12, 22, 11, 7, 2.5, '#0284c7', '#67e8f9', '#e0f2fe', '#ffffff', 'emissive');
  paintCrystalSpire(g, 20, 22, 21, 7, 2.5, '#0284c7', '#67e8f9', '#e0f2fe', '#ffffff', 'emissive');
  paintCrystalSpire(g, 16, 24, 16, 3, 4.0, '#1e40af', '#06b6d4', '#cffafe', '#ffffff', 'emissive');
  // Subtle golden royal core embedded in center
  fillEllipse(g, 16, 15, 2.2, 3.0, '#fde047', 'emissive');
  px(g, 16, 14, '#ffffff', 'emissive');
  // Orbiting radiant sparkles
  px(g, 6, 4, '#fde047', 'emissive');
  px(g, 26, 4, '#bae6fd', 'emissive');
  px(g, 16, 1, '#ffffff', 'emissive');
  addOutline(g, '#0a1429');
  return g;
}

export const AVALORD_MINERALS: SwordPreset[] = [
  // Grado 1 — Común
  buildAsset(
    'ore-coal',
    'Carbón',
    'Minerales',
    'minerales',
    'Grado 1 Común · Casi todas las regiones · Combustible de forjas y para fundir metal.',
    makeCoal(),
    '#525663'
  ),
  buildAsset(
    'ore-copper',
    'Cobre',
    'Minerales',
    'minerales',
    'Grado 1 Común · Colinas y costas · Moneda de cobre y objetos básicos.',
    makeCopper(),
    '#d97745'
  ),
  buildAsset(
    'ore-iron',
    'Hierro',
    'Minerales',
    'minerales',
    'Grado 1 Común · Isla de Bruma y montañas · Armas y armaduras de inicio.',
    makeIron(),
    '#94a3b8'
  ),
  // Grado 2 — Fino
  buildAsset(
    'ore-silver',
    'Plata',
    'Minerales',
    'minerales',
    'Grado 2 Fino · Montañas y ruinas · Moneda de plata y armas contra demonios y no muertos.',
    makeSilver(),
    '#dbeafe'
  ),
  buildAsset(
    'ore-ash-iron',
    'Hierro de ceniza',
    'Minerales',
    'minerales',
    'Grado 2 Fino · Desierto · Armas ligeras y afiladas.',
    makeAshIron(),
    '#b5aaa7'
  ),
  // Grado 3 — Raro
  buildAsset(
    'ore-gold',
    'Oro',
    'Minerales',
    'minerales',
    'Grado 3 Raro · Cuevas profundas y ríos · Moneda de oro, joyas y accesorios.',
    makeGold(),
    '#eab308',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-platinum',
    'Platino',
    'Minerales',
    'minerales',
    'Grado 3 Raro · Montañas altas · Armaduras finas resistentes a la magia.',
    makePlatinum(),
    '#e2e8f0',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-frost-steel',
    'Acero helado',
    'Minerales',
    'minerales',
    'Grado 3 Raro · Tundra de Nerhim · Armas pesadas con frío.',
    makeFrostSteel(),
    '#38bdf8',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-obsidian',
    'Obsidiana',
    'Minerales',
    'minerales',
    'Grado 3 Raro · Volcanes de Karzan · Armas de fuego y filos duros.',
    makeObsidian(),
    '#c084fc',
    { isAnimated: 'aura' }
  ),
  // Grado 4 — Épico
  buildAsset(
    'ore-mithril',
    'Mitril',
    'Minerales',
    'minerales',
    'Grado 4 Épico · Montañas muy altas · Armas y armaduras ligeras de arqueros y magos.',
    makeMithril(),
    '#2dd4bf',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-sap-crystal',
    'Cristal de savia',
    'Minerales',
    'minerales',
    'Grado 4 Épico · Bosque antiguo · Armas de luz y bastones.',
    makeSapCrystal(),
    '#4ade80',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-starlite',
    'Estelita',
    'Minerales',
    'minerales',
    'Grado 4 Épico · Donde cayó una estrella · Encantamientos y núcleos mágicos.',
    makeStarlite(),
    '#fde047',
    { isAnimated: 'aura' }
  ),
  // Grado 5 — Legendario
  buildAsset(
    'ore-orichalcum',
    'Oricalco',
    'Minerales',
    'minerales',
    'Grado 5 Legendario · Ruinas y núcleo del volcán · Armas legendarias.',
    makeOrichalcum(),
    '#f97316',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'ore-avalord-crystal',
    'Cristal de Avalord',
    'Minerales',
    'minerales',
    'Grado 5 Legendario · Cuevas de cristal bajo ciudades antiguas · Moneda homónima y núcleos de poder.',
    makeAvalordCrystal(),
    '#38bdf8',
    { isAnimated: 'aura' }
  ),
];
