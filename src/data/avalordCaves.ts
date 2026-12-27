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
// Shared helper for rocky 64×64 cavern shell
// =========================================================
function paintCavernShell(
  g: Grid,
  light: string,
  mid: string,
  dark: string,
  deep: string,
  mouthOuter: string,
  mouthCore: string,
  seed: number
) {
  fillEllipse(g, 32, 57, 27, 4, '#111319');
  for (let y = 10; y <= 55; y++) {
    for (let x = 5; x <= 58; x++) {
      const dx = (x - 32) / 26.5;
      const dy = (y - 36) / 25.5;
      const jag = Math.sin(x * 0.34 + seed) * 0.08 + Math.cos(y * 0.38 + seed) * 0.07;
      if (dx * dx + dy * dy + jag <= 1.0 && y >= 11) {
        const r = islandHash(x, y, seed);
        const lit = -dy * 0.72 - dx * 0.28;
        let c = lit > 0.35 ? light : lit > 0 ? mid : lit > -0.35 ? dark : deep;
        if (r < 0.14) c = deep;
        else if (r > 0.9 && y < 30) c = light;
        px(g, x, y, c, 'metal');
      }
    }
  }
  // Arched cavern doorway
  for (let y = 29; y <= 55; y++) {
    const t = Math.max(0, (42 - y) / 13.5);
    const hw = Math.round(13.5 * Math.sqrt(Math.max(0, 1 - t * t * 0.85)));
    for (let x = 32 - hw; x <= 32 + hw; x++) {
      const dist = hw - Math.abs(x - 32);
      px(g, x, y, dist < 2 ? mouthOuter : mouthCore, 'dark');
    }
  }
}

// =========================================================
// 1. Cueva de costa (Acantilados y playas)
// =========================================================
function makeCoastCave64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  paintCavernShell(g, '#b8a58a', '#968368', '#6e5e49', '#4a3e31', '#26201a', '#0c1621', 901);

  // Sandy beach ground sweeping out from cavern mouth
  for (let y = 50; y <= 58; y++) {
    for (let x = 9; x <= 54; x++) {
      const r = islandHash(x, y, 902);
      if (y <= 54) px(g, x, y, r < 0.18 ? '#d6c076' : '#ebd78f');
      else px(g, x, y, r < 0.3 ? '#3b9cc9' : '#54b9dd', 'crystal');
    }
  }
  // Crisp white surf foam lapping across cave entrance
  for (let x = 11; x <= 52; x++) {
    const fy = 54 + Math.round(Math.sin(x * 0.45) * 0.8);
    px(g, x, fy, '#ffffff', 'emissive');
  }
  // Hanging rock stalactites + sunlit sea grass crown
  for (let x = 12; x <= 50; x++) {
    const drop = Math.round(islandHash(x, 2, 903) * 3);
    for (let y = 11; y <= 14 + drop; y++) {
      if (g[y][x]) px(g, x, y, y < 13 ? '#63b043' : '#3e8a34');
    }
  }
  for (const [sx, len] of [[25, 4], [31, 5], [38, 4]]) {
    fillRect(g, sx, 29, 2, len, '#6e5e49', 'metal');
  }

  // Smuggler treasure chest peeking out inside cave mouth (left)
  fillRect(g, 24, 48, 8, 5, '#7a4b26');
  fillRect(g, 24, 47, 8, 2, '#9c6234');
  fillRect(g, 24, 49, 8, 1, '#efb25a', 'gold');
  px(g, 27, 49, '#fef08a', 'emissive');

  // Tiny crimson giant crab silhouette near sandy right edge
  fillEllipse(g, 41, 52, 2.5, 1.5, '#dc2626');
  px(g, 38, 51, '#ef4444');
  px(g, 44, 51, '#ef4444');

  // Hanging smuggler oil lantern on rock lip
  fillRect(g, 42, 33, 2, 3, '#3a3d47', 'metal');
  fillRect(g, 42, 36, 2, 3, '#fde047', 'emissive');

  addOutline(g, '#181412');
  return {
    grid: g,
    lights: [
      { x: 42, y: 36, w: 2, h: 3, color: '#ffe08a' },
      { x: 26, y: 48, w: 3, h: 2, color: '#fde047' },
    ],
  };
}

// =========================================================
// 2. Cueva de bosque (Bosque y pantano)
// =========================================================
function makeForestCave64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  paintCavernShell(g, '#70786c', '#545c51', '#3d453b', '#282e26', '#182419', '#09120b', 911);

  // Damp mossy swamp puddle spilling out of threshold
  fillEllipse(g, 32, 55, 14, 3.2, '#1f5e4d', 'crystal');
  fillEllipse(g, 31, 55, 9, 1.8, '#2f8a70', 'crystal');
  px(g, 28, 54, '#6ee7b7', 'emissive');

  // Thick ancient roots embracing the stone arch
  for (let y = 18; y <= 55; y++) {
    const waveL = Math.round(Math.sin(y * 0.22) * 1.4);
    fillRect(g, 15 + waveL, y, 4, 1, y < 35 ? '#6e4f37' : '#523a27');
    fillRect(g, 45 - waveL, y, 4, 1, y < 35 ? '#6e4f37' : '#523a27');
  }
  // Thick mossy forest canopy & hanging ivy vines
  for (let x = 10; x <= 53; x++) {
    const drop = Math.round(islandHash(x, 1, 912) * 5);
    for (let y = 10; y <= 17 + drop; y++) {
      if (g[y][x] || y < 14) px(g, x, y, y < 13 ? '#63b043' : y < 16 ? '#3f8a38' : '#265c2b');
    }
  }
  for (const [vx, len] of [[23, 9], [28, 6], [37, 8], [42, 7]]) {
    for (let i = 0; i < len; i++) px(g, vx, 28 + i, i % 2 === 0 ? '#4ade80' : '#22c55e');
  }

  // Glowing rare mushrooms & emerald herbs flanking entrance
  for (const [mx, my, col] of [
    [16, 51, '#c084fc'],
    [19, 53, '#4ade80'],
    [45, 52, '#a78bfa'],
    [48, 50, '#fde047'],
  ] as [number, number, string][]) {
    fillRect(g, mx, my + 1, 1, 3, '#e8dcc0');
    fillRect(g, mx - 1, my, 3, 2, col, 'emissive');
  }

  addOutline(g, '#101a12');
  return {
    grid: g,
    lights: [
      { x: 15, y: 50, w: 5, h: 4, color: '#c084fc' },
      { x: 44, y: 49, w: 5, h: 4, color: '#6ee7b7' },
    ],
  };
}

// =========================================================
// 3. Cueva de hielo (Montañas heladas)
// =========================================================
function makeIceCave64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  paintCavernShell(g, '#bae6fd', '#60a5fa', '#2563eb', '#1e3a8a', '#163d66', '#08182e', 921);

  // Crisp snowdrift crown on top & drifted floor
  for (let x = 9; x <= 54; x++) {
    const d = Math.round(islandHash(x, 3, 922) * 3);
    for (let y = 11; y <= 15 + d; y++) {
      if (g[y][x]) px(g, x, y, y < 14 ? '#f8fafc' : '#dbeafe');
    }
  }
  fillEllipse(g, 32, 55, 22, 3.5, '#dbeafe');
  fillEllipse(g, 32, 54, 16, 2.2, '#ffffff');

  // Jagged translucent hanging icicles across arch ceiling
  for (const [ix, len] of [[22, 7], [26, 5], [30, 9], [35, 6], [39, 8], [43, 4]]) {
    for (let i = 0; i < len; i++) {
      const w = i < len * 0.5 ? 2 : 1;
      fillRect(g, ix, 29 + i, w, 1, i === len - 1 ? '#ffffff' : i % 2 === 0 ? '#bae6fd' : '#38bdf8', 'crystal');
    }
  }

  // Ancient frozen relic encased in radiant cyan ice block inside mouth
  fillRect(g, 28, 44, 8, 9, '#38bdf8', 'crystal');
  fillRect(g, 29, 45, 6, 7, '#bae6fd', 'crystal');
  // Golden relic glint preserved inside the ice
  fillRect(g, 31, 47, 2, 4, '#fde047', 'emissive');
  px(g, 30, 48, '#fef08a', 'emissive');
  px(g, 33, 48, '#fef08a', 'emissive');

  // Ground crystal frost shards outside
  fillRect(g, 14, 51, 2, 4, '#7dd3fc', 'crystal');
  fillRect(g, 16, 49, 2, 6, '#e0f2fe', 'emissive');
  fillRect(g, 47, 50, 2, 5, '#38bdf8', 'crystal');

  addOutline(g, '#0b1c36');
  return {
    grid: g,
    lights: [
      { x: 28, y: 44, w: 8, h: 9, color: '#7dd3fc' },
      { x: 30, y: 47, w: 4, h: 4, color: '#fde047' },
    ],
  };
}

// =========================================================
// 4. Cueva de lava (Volcanes)
// =========================================================
function makeLavaCave64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  paintCavernShell(g, '#59484a', '#3d3133', '#292023', '#191315', '#521515', '#210608', 931);

  // Glowing crimson-orange magma floor roaring out from cavern depths!
  for (let y = 41; y <= 56; y++) {
    for (let x = 20; x <= 44; x++) {
      const dx = (x - 32) / 12.5;
      if (Math.abs(dx) <= 1.0 && g[y][x]?.material === 'dark') {
        const heat = (y - 40) / 16;
        const r = islandHash(x, y, 932);
        const col =
          heat > 0.72
            ? r > 0.5 ? '#fef08a' : '#fde047'
            : heat > 0.42
              ? r > 0.5 ? '#fb923c' : '#f97316'
              : '#dc2626';
        px(g, x, y, col, 'emissive');
      }
    }
  }
  // Spillover molten stream leaking out onto scorched rock
  fillEllipse(g, 32, 55, 11, 2.5, '#f97316', 'emissive');
  fillEllipse(g, 32, 55, 6, 1.3, '#fef08a', 'emissive');

  // Jagged obsidian stalactites glowing red along lower edge
  for (const [sx, len] of [[24, 5], [29, 7], [34, 6], [39, 5]]) {
    fillRect(g, sx, 29, 2, len, '#292023', 'dark');
    px(g, sx, 29 + len - 1, '#ea580c', 'emissive');
  }

  // Hot glowing magma cracks splitting the basalt cliff exterior
  const fissures: [number, number][] = [
    [13, 31], [14, 32], [14, 33], [15, 34], [14, 35],
    [49, 28], [50, 29], [50, 30], [49, 31], [48, 32],
    [22, 18], [23, 19], [23, 20],
  ];
  for (const [fx, fy] of fissures) {
    px(g, fx, fy, '#f97316', 'emissive');
    px(g, fx + 1, fy, '#fde047', 'emissive');
  }

  addOutline(g, '#140808');
  return {
    grid: g,
    lights: [
      { x: 22, y: 45, w: 20, h: 10, color: '#ff7828' },
      { x: 26, y: 53, w: 12, h: 3, color: '#fde047' },
    ],
  };
}

// =========================================================
// 5. Cueva de ruina (Ciudades antiguas)
// =========================================================
function makeRuinCave64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  paintCavernShell(g, '#8e92a3', '#6b7080', '#4c505e', '#323540', '#2b1938', '#0a0712', 941);

  // Carved ancient ashlar doorframe arch built into cliff mouth
  fillRect(g, 17, 25, 30, 5, '#9ea3b2', 'metal');
  fillRect(g, 17, 25, 30, 1, '#c8cdd9', 'metal');
  // Twin ruined fluted stone pillars framing entrance
  for (const pxPos of [16, 43]) {
    fillRect(g, pxPos, 29, 5, 26, '#7b8091', 'metal');
    fillRect(g, pxPos, 29, 1, 26, '#aeb3c4', 'metal');
    fillRect(g, pxPos + 4, 29, 1, 26, '#464954', 'metal');
    // Glowing violet-crimson ancient warning runes
    px(g, pxPos + 2, 34, '#c084fc', 'emissive');
    px(g, pxPos + 2, 40, '#e879f9', 'emissive');
    px(g, pxPos + 2, 46, '#c084fc', 'emissive');
  }

  // Cracked stone steps leading down into demonic darkness
  fillRect(g, 19, 53, 26, 2, '#6b7080', 'metal');
  fillRect(g, 21, 51, 22, 2, '#4c505e', 'metal');

  // Flickering twin purple soul braziers flanking steps
  for (const bx of [11, 49]) {
    fillRect(g, bx, 49, 4, 6, '#464954', 'metal');
    fillRect(g, bx, 47, 4, 2, '#a855f7', 'emissive');
    px(g, bx + 1, 46, '#f0abfc', 'emissive');
    px(g, bx + 2, 45, '#ffffff', 'emissive');
  }

  // Faint crimson-violet demonic eyes glowing deep inside cavern!
  px(g, 29, 40, '#f43f5e', 'emissive');
  px(g, 35, 40, '#f43f5e', 'emissive');

  // Overgrown moss & golden relic shard in rubble
  for (const [mx, my] of [[18, 24], [19, 25], [27, 24], [42, 25], [44, 54]]) {
    px(g, mx, my, '#4e8f3d');
    px(g, mx + 1, my, '#73c04f');
  }
  px(g, 24, 54, '#fde047', 'emissive');

  addOutline(g, '#120d1c');
  return {
    grid: g,
    lights: [
      { x: 11, y: 45, w: 4, h: 4, color: '#e879f9' },
      { x: 49, y: 45, w: 4, h: 4, color: '#e879f9' },
      { x: 28, y: 39, w: 8, h: 3, color: '#f43f5e' },
    ],
  };
}

const coastCave = makeCoastCave64();
const forestCave = makeForestCave64();
const iceCave = makeIceCave64();
const lavaCave = makeLavaCave64();
const ruinCave = makeRuinCave64();

export const AVALORD_CAVES: SwordPreset[] = [
  buildAsset(
    'cave-coast',
    'Cueva de costa',
    'Cuevas',
    'cuevas',
    'Acantilados y playas · Contrabandistas, cangrejos gigantes y tesoros de naufragios.',
    coastCave.grid,
    '#54b9dd',
    { isAnimated: 'water', nightLights: coastCave.lights }
  ),
  buildAsset(
    'cave-forest',
    'Cueva de bosque',
    'Cuevas',
    'cuevas',
    'Bosque y pantano · Bestias, hongos luminosos y hierbas raras.',
    forestCave.grid,
    '#4ade80',
    { isAnimated: 'aura', nightLights: forestCave.lights }
  ),
  buildAsset(
    'cave-ice',
    'Cueva de hielo',
    'Cuevas',
    'cuevas',
    'Montañas heladas · Bestias de frío e hielo antiguo con objetos conservados.',
    iceCave.grid,
    '#7dd3fc',
    { isAnimated: 'aura', nightLights: iceCave.lights }
  ),
  buildAsset(
    'cave-lava',
    'Cueva de lava',
    'Cuevas',
    'cuevas',
    'Volcanes · Minerales de fuego, gusanos de lava y calor que hace daño.',
    lavaCave.grid,
    '#f97316',
    { isAnimated: 'lava', nightLights: lavaCave.lights }
  ),
  buildAsset(
    'cave-ruin',
    'Cueva de ruina',
    'Cuevas',
    'cuevas',
    'Ciudades antiguas · Demonios, trampas y reliquias.',
    ruinCave.grid,
    '#c084fc',
    { isAnimated: 'aura', nightLights: ruinCave.lights }
  ),
];
