import type { AssetCategory, SwordPreset } from '../types/sword';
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

// Palette adopted directly from the user's isla-pixelada_f9303c17.html reference
const K = {
  deep: ['#2f78b8', '#2a6fac'] as const,
  shal: ['#54b9dd', '#4aaed3'] as const,
  sand: ['#ebd78f', '#dcc77c', '#f6ebb8'] as const,
  grass: ['#63b043', '#57a23a', '#73c04f'] as const,
  rock: ['#8e929e', '#7a7e8a', '#a6aab6'] as const,
  dirt: ['#bd8f56', '#aa7b46', '#cda266'] as const,
};

function paintDitherTile(
  pal: readonly [string, string] | readonly [string, string, string],
  seed: number,
  mat: 'wood' | 'crystal' | 'metal' = 'wood'
): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, seed);
      let col = pal[0];
      if (r < 0.12) col = pal[1];
      else if (r > 0.94 && pal[2]) col = pal[2];
      px(g, x, y, col, mat);
    }
  }
  return g;
}

function paintLeafCluster(
  grid: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  palette: [string, string, string, string],
  seed = 1
) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const wobble = (islandHash(x, y, seed) - 0.5) * 0.12;
      if (dx * dx + dy * dy + wobble <= 0.98) {
        const sun = -dx * 0.55 - dy * 0.72 + (islandHash(x, y, seed + 5) - 0.5) * 0.2;
        const c =
          sun > 0.55
            ? palette[3]
            : sun > 0.08
              ? palette[2]
              : sun > -0.35
                ? palette[1]
                : palette[0];
        px(grid, x, y, c);
      }
    }
  }
}

/** Periodic Voronoi cellular distance on a 32x32 torus (guarantees 100% seamless tiling!) */
function periodicVoronoi(
  x: number,
  y: number,
  points: [number, number][],
  size = 32
): { d1: number; d2: number; edge: number } {
  let d1 = 9999;
  let d2 = 9999;
  for (let i = 0; i < points.length; i++) {
    let dx = Math.abs(x - points[i][0]);
    let dy = Math.abs(y - points[i][1]);
    if (dx > size / 2) dx = size - dx;
    if (dy > size / 2) dy = size - dy;
    const d = Math.hypot(dx, dy);
    if (d < d1) {
      d2 = d1;
      d1 = d;
    } else if (d < d2) {
      d2 = d;
    }
  }
  return { d1, d2, edge: d2 - d1 };
}

function makeSeedPoints(count: number, seed: number, size = 32): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    pts.push([
      islandHash(i, 1, seed) * size,
      islandHash(i, 2, seed) * size,
    ]);
  }
  return pts;
}

// =========================================================
// 1. TEXTURAS DE BIOMA (13 mosaicos 32×32 — Mar, Río y Lava mejorados)
// =========================================================

function makeDeepSeaTile(): Grid {
  const g = createEmptyGrid();
  // Base layered ocean swells (100% periodic mod 32)
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = islandHash(x, y, 2026);
      const swellA = Math.sin((y / 32) * Math.PI * 4 + Math.sin((x / 32) * Math.PI * 2) * 1.1);
      const swellB = Math.cos(((x + y * 0.5) / 32) * Math.PI * 2);
      const h = swellA * 0.65 + swellB * 0.35;

      let c = '#27669f'; // deep mid
      if (h < -0.52) c = '#1c4d7d'; // deep trough
      else if (h < -0.15) c = '#235c91';
      else if (h > 0.62) c = '#3e8dca'; // lit crest
      else if (h > 0.28) c = '#2f78b8'; // classic isla-pixelada blue
      if (n < 0.06 && h < 0.1) c = '#1a4773';
      px(g, x, y, c, 'crystal');
    }
  }

  // Hand-placed crescent ocean wave crests wrapping mod 32
  const crests: [number, number, number][] = [
    [4, 4, 7], [20, 7, 6], [11, 14, 8], [26, 18, 6], [3, 23, 7], [17, 27, 8],
  ];
  for (const [cx, cy, len] of crests) {
    for (let i = 0; i < len; i++) {
      const x = (cx + i) % 32;
      const arch = i === 0 || i === len - 1 ? 1 : 0;
      const y = (cy + arch) % 32;
      // Soft dark shadow line directly under wave crest
      px(g, x, (y + 1) % 32, '#1c4d7d', 'crystal');
      // Bright crest highlight
      const col = i >= 2 && i <= len - 3 ? '#8cd0f5' : '#58a4db';
      px(g, x, y, col, i >= 2 && i <= len - 3 ? 'emissive' : 'crystal');
    }
    // Crisp specular pinpoint on middle-left of wave
    px(g, (cx + 2) % 32, cy, '#d6f1ff', 'emissive');
  }

  return g;
}

const SHALLOW_CAUSTIC_PTS = makeSeedPoints(14, 307, 32);

function makeShallowWaterTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = islandHash(x, y, 2030);
      const { edge } = periodicVoronoi(x + 0.5, y + 0.5, SHALLOW_CAUSTIC_PTS, 32);
      const swell = Math.sin(((x + y) / 32) * Math.PI * 2) * 0.15;
      const val = edge + swell;

      let c = '#4cb3d8';
      if (val < 0.72) c = '#b4ecfc'; // crisp sunlit caustic ridge
      else if (val < 1.35) c = '#74d1ec'; // caustic glow
      else if (val > 4.1) c = '#3997bf'; // slightly deeper pool
      else if (n < 0.1) c = '#43a5cc';
      else if (n > 0.94) c = '#63c6e6';

      // Delicate bright intersections where caustic webs meet
      const mat = val < 0.72 ? 'emissive' : 'crystal';
      px(g, x, y, c, mat);
    }
  }
  // Tiny sunlit sparkles
  const sparks: [number, number][] = [[6, 5], [22, 11], [13, 21], [27, 26]];
  for (const [sx, sy] of sparks) {
    px(g, sx, sy, '#e8fbff', 'emissive');
    px(g, (sx + 1) % 32, sy, '#b4ecfc', 'emissive');
  }
  return g;
}

function makeRiverFlowTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const n = islandHash(x, y, 2035);
      // Horizontal flowing river bands
      const lane = Math.sin((y / 32) * Math.PI * 6 + Math.sin((x / 32) * Math.PI * 2) * 0.9);
      const streak = Math.cos(((x * 0.5) / 32) * Math.PI * 4 + y * 0.35);

      let c = '#2b86b5';
      if (lane < -0.55) c = '#1c5f8c'; // deep channel center
      else if (lane < -0.15) c = '#2473a1';
      else if (lane > 0.6) c = '#4eb4da'; // shallow sunlit current
      else if (lane > 0.25) c = '#389bc7';

      if (streak > 0.85 && lane > 0.15) c = '#8cdbf2';
      else if (n < 0.06) c = '#1a5680';
      px(g, x, y, c, streak > 0.85 ? 'emissive' : 'crystal');
    }
  }

  // Flowing white foam streaks indicating current direction
  const foamStreams: [number, number, number][] = [
    [2, 5, 7], [18, 8, 6], [9, 14, 9], [23, 19, 6], [4, 24, 8], [19, 28, 7],
  ];
  for (const [fx, fy, len] of foamStreams) {
    for (let i = 0; i < len; i++) {
      const x = (fx + i) % 32;
      const col = i === 0 || i === len - 1 ? '#72cde9' : i === 2 || i === 3 ? '#eaf9ff' : '#b2ecff';
      px(g, x, fy, col, 'emissive');
    }
  }
  return g;
}

function makeShoreFoamTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 2040);
      const waveA = Math.sin((x / 32) * Math.PI * 2) * 1.9;
      const waveB = Math.cos((x / 32) * Math.PI * 4) * 0.7;
      const shoreY = 12 + waveA + waveB;

      if (y < shoreY - 2.6) {
        // Warm golden dry beach sand
        let c: string = K.sand[0];
        if (r < 0.11) c = K.sand[1];
        else if (r > 0.94) c = K.sand[2];
        px(g, x, y, c);
      } else if (y < shoreY) {
        // Damp darkened sand ribbon kissing the surf
        px(g, x, y, r < 0.35 ? '#bfa45e' : '#ceb36c');
      } else if (y < shoreY + 1.4) {
        // Crisp scalloped bright surf foam
        const gap = (x + Math.round(waveB)) % 6 === 5;
        px(g, x, y, gap ? '#a5e5f7' : '#ffffff', 'emissive');
      } else if (y < shoreY + 2.9) {
        // Secondary retreating lacy foam trail
        const lace = (x * 3 + y) % 5 === 0 || (x + y * 2) % 7 === 0;
        px(g, x, y, lace ? '#daf6ff' : '#65c9e8', lace ? 'emissive' : 'crystal');
      } else if (y < shoreY + 8.5) {
        // Crystal shallow water with gentle caustic hint
        const { edge } = periodicVoronoi(x + 0.5, y + 0.5, SHALLOW_CAUSTIC_PTS, 32);
        const c = edge < 0.9 ? '#8ee0f7' : r < 0.15 ? '#48aed4' : K.shal[0];
        px(g, x, y, c, 'crystal');
      } else {
        // Smooth transition toward deeper blue ocean
        const blend = y > shoreY + 14;
        const c = blend
          ? r < 0.25 ? '#2f78b8' : '#3585c4'
          : r < 0.15 ? '#3c9bc4' : '#43a9d1';
        px(g, x, y, c, 'crystal');
      }
    }
  }
  // Tiny beach shells & pebbles on dry sand
  px(g, 7, 4, '#f8fafc');
  px(g, 8, 4, '#e7c6a5');
  px(g, 24, 5, '#e8b4bc');
  px(g, 16, 3, '#b89f63');
  return g;
}

function makeSandTile(): Grid {
  const g = paintDitherTile(K.sand, 2050);
  // Subtle sculpted warm dune ripples
  for (let x = 3; x < 10; x++) {
    px(g, x, 9, K.sand[2]);
    px(g, x, 10, K.sand[1]);
  }
  for (let x = 18; x < 26; x++) {
    px(g, x, 22, K.sand[2]);
    px(g, x, 23, K.sand[1]);
  }
  return g;
}

function makeGrassTile(): Grid {
  const g = paintDitherTile(K.grass, 2060);
  // Signature 2-px grass blade tufts from isla-pixelada (#3e8a34 base, #4c9a3c tip)
  for (let y = 1; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (islandHash(x, y, 2063) > 0.962) {
        px(g, x, y, '#3e8a34');
        px(g, x, y - 1, '#4c9a3c');
      }
    }
  }
  return g;
}

function makeDirtPathTile(): Grid {
  const g = paintDitherTile(K.dirt, 2070);
  const pebbles: [number, number][] = [[6, 8], [21, 13], [11, 24], [27, 26]];
  for (const [qx, qy] of pebbles) {
    px(g, qx, qy, '#cda266');
    px(g, (qx + 1) % 32, qy, '#8d6437');
  }
  return g;
}

function makeRockCliffTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 2080);
      let c: string = K.rock[0];
      if (r < 0.12) c = K.rock[1];
      else if (r > 0.94) c = K.rock[2];
      px(g, x, y, c, 'metal');
    }
  }
  for (let x = 0; x < 32; x++) {
    px(g, x, 22, '#4a4d58', 'metal');
    for (let y = 23; y < 32; y++) px(g, x, y, '#5d616e', 'metal');
  }
  for (let x = 2; x < 32; x += 5) {
    for (let y = 24; y < 31; y++) px(g, x, y, '#6d717e', 'metal');
  }
  for (let x = 0; x < 32; x += 7) {
    for (let y = 25; y < 32; y++) px(g, x, y, '#4a4d58', 'metal');
  }
  return g;
}

function makeAshSandTile(): Grid {
  const g = paintDitherTile(['#91857c', '#766b63', '#afa49a'], 2090);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dune = Math.sin(((x * 0.5 + y) / 32) * Math.PI * 4);
      if (dune > 0.72) px(g, x, y, '#afa49a');
      else if (dune < -0.72) px(g, x, y, '#6a5f58');
    }
  }
  return g;
}

function makeSnowTile(): Grid {
  const g = paintDitherTile(['#dfeaf5', '#c1d4e8', '#f5f9fe'], 2100);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (islandHash(x, y, 2105) > 0.96) px(g, x, y, '#ffffff');
    }
  }
  return g;
}

function makeIceLakeTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 2110);
      const band = (x + y) % 16;
      let c = '#79c8e8';
      if (band === 2 || band === 3) c = '#b8e8fa';
      else if (band === 4 && r > 0.45) c = '#e5f6ff';
      else if (r < 0.12) c = '#5ab0d4';
      px(g, x, y, c, 'crystal');
    }
  }
  const crack = [[8, 4], [9, 5], [10, 6], [10, 7], [11, 8], [12, 9], [10, 8], [9, 9]];
  for (const [cx, cy] of crack) px(g, cx, cy, '#f4fbff', 'crystal');
  return g;
}

const LAVA_PLATE_PTS = makeSeedPoints(12, 419, 32);

function makeLavaTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 2120);
      // Slight organic warp so fissures look molten & natural, not geometric straight lines
      const wx = x + 0.5 + Math.sin((y / 32) * Math.PI * 2) * 1.1;
      const wy = y + 0.5 + Math.cos((x / 32) * Math.PI * 2) * 1.1;
      const { edge } = periodicVoronoi(wx, wy, LAVA_PLATE_PTS, 32);

      // Cooled dark basalt plates separated by vivid white-yellow-orange molten channels
      if (edge < 0.65) {
        // White-hot / bright yellow core seam
        px(g, x, y, r > 0.65 ? '#fef9c3' : '#fde047', 'emissive');
      } else if (edge < 1.35) {
        // Vivid incandescent orange magma
        px(g, x, y, r > 0.55 ? '#fb923c' : '#f97316', 'emissive');
      } else if (edge < 2.15) {
        // Glowing red heat edge
        px(g, x, y, r > 0.5 ? '#ea580c' : '#c82d16', 'emissive');
      } else if (edge < 2.85) {
        // Dark ember rim heating the basalt crust
        px(g, x, y, r > 0.4 ? '#7f1d1d' : '#57191c', 'dark');
      } else if (edge < 3.6) {
        // Warmed outer basalt bevel
        px(g, x, y, r > 0.5 ? '#432d30' : '#352327', 'dark');
      } else {
        // Cooled obsidian basalt crust plate center
        px(g, x, y, r > 0.72 ? '#2f2326' : r < 0.18 ? '#181012' : '#241a1d', 'dark');
      }
    }
  }
  // Tiny bright magma bubble hotspots along molten rivers
  const bubbles: [number, number][] = [[5, 9], [18, 4], [26, 21], [12, 26]];
  for (const [bx, by] of bubbles) {
    if (g[by][bx]?.material === 'emissive') {
      px(g, bx, by, '#fffbeb', 'emissive');
    }
  }
  return g;
}

function makeLavaBankTile(): Grid {
  const g = createEmptyGrid();
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 2130);
      const edgeY = 12 + Math.sin((x / 32) * Math.PI * 2) * 1.8 + Math.cos((x / 32) * Math.PI * 4) * 0.7;
      if (y < edgeY - 2.2) {
        // Charred volcanic rock ground
        px(g, x, y, r < 0.15 ? '#261e21' : r > 0.88 ? '#4d3e42' : '#382d31', 'dark');
      } else if (y < edgeY) {
        // Scorched rocky lip over magma pit
        px(g, x, y, r < 0.4 ? '#4d2a24' : '#2b1b1e', 'dark');
      } else if (y < edgeY + 1.5) {
        // Glowing red-orange danger rim ("la lava daña si pisas el borde")
        px(g, x, y, r > 0.5 ? '#ef4444' : '#b91c1c', 'emissive');
      } else if (y < edgeY + 3.2) {
        // Hot orange transition
        px(g, x, y, r > 0.55 ? '#fb923c' : '#ea580c', 'emissive');
      } else {
        // Molten Voronoi lava pool below
        const { edge } = periodicVoronoi(x + 0.5, y + 0.5, LAVA_PLATE_PTS, 32);
        const c =
          edge < 0.8
            ? '#fde047'
            : edge < 1.6
              ? '#f97316'
              : edge < 2.6
                ? '#c82d16'
                : edge < 3.4
                  ? '#7f1d1d'
                  : '#291c1f';
        px(g, x, y, c, edge < 2.6 ? 'emissive' : 'dark');
      }
    }
  }
  return g;
}

// =========================================================
// 2. ÁRBOLES (5 — incluyendo Palmera Costera y paleta exacta TREE_PAL)
// =========================================================

function makeValdorTree(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 28, 8, 2.1, '#1d3b2b');
  fillRect(g, 14, 19, 4, 9, '#6b4226');
  fillRect(g, 14, 19, 2, 9, '#855330');
  fillRect(g, 17, 19, 1, 9, '#4c2e19');
  px(g, 13, 27, '#4c2e19');
  px(g, 18, 27, '#4c2e19');

  const leaves: [string, string, string, string] = [
    '#2f7035',
    '#50a03c',
    '#73c04f',
    '#86c453',
  ];
  paintLeafCluster(g, 10, 15, 5.4, 4.4, leaves, 11);
  paintLeafCluster(g, 22, 15, 5.4, 4.4, leaves, 22);
  paintLeafCluster(g, 16, 17, 7.6, 4.8, leaves, 33);
  paintLeafCluster(g, 12, 11, 5.6, 4.6, leaves, 44);
  paintLeafCluster(g, 20, 11, 5.4, 4.4, leaves, 55);
  paintLeafCluster(g, 16, 8, 6.2, 4.8, leaves, 66);

  for (let x = 13; x <= 18; x++) px(g, x, 20, '#3a2315');
  px(g, 11, 13, '#b8e878');
  px(g, 15, 7, '#b8e878');
  addOutline(g, '#1d3b2b');
  return g;
}

function makeCoastalPalm(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 14, 28, 6.5, 1.8, '#2b2418');
  // Curved sandy palm trunk (#a8793f from PALM_PAL)
  for (let i = 0; i < 16; i++) {
    const y = 27 - i;
    const x = Math.round(13 + Math.sin((i / 16) * Math.PI * 0.75) * 4.5);
    fillRect(g, x, y, 3, 1, i % 3 === 0 ? '#8a6030' : '#a8793f');
    px(g, x, y, '#c49352');
  }
  // Coconuts under fronds
  px(g, 16, 12, '#6b4226');
  px(g, 18, 12, '#6b4226');
  px(g, 17, 13, '#4f2f19');

  // Sweeping lush palm fronds (#3f9a3f / #6cc04a)
  const fronds: { tx: number; ty: number; arc: number }[] = [
    { tx: 6, ty: 11, arc: -4 },
    { tx: 8, ty: 6, arc: -3 },
    { tx: 16, ty: 4, arc: -2 },
    { tx: 25, ty: 7, arc: -3 },
    { tx: 27, ty: 12, arc: -4 },
    { tx: 24, ty: 17, arc: -2 },
    { tx: 9, ty: 16, arc: -2 },
  ];
  for (const f of fronds) {
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const fx = 17 + (f.tx - 17) * t;
      const fy = 11 + (f.ty - 11) * t + Math.sin(t * Math.PI) * f.arc;
      px(g, fx, fy, '#6cc04a');
      px(g, fx, fy + 1, '#3f9a3f');
      if (s % 2 === 0 && t < 0.85) px(g, fx, fy + 2, '#2f7035');
    }
  }
  addOutline(g, '#1d3b2b');
  return g;
}

function makeFrostPine(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 28, 7, 2, '#1f2e40');
  fillRect(g, 14, 23, 4, 5, '#473026');
  fillRect(g, 14, 23, 2, 5, '#664638');
  const tiers = [
    { top: 15, bottom: 24, halfW: 11 },
    { top: 10, bottom: 19, halfW: 9 },
    { top: 5, bottom: 14, halfW: 7 },
    { top: 2, bottom: 9, halfW: 4.5 },
  ];
  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t];
    for (let y = tier.top; y <= tier.bottom; y++) {
      const progress = (y - tier.top) / (tier.bottom - tier.top);
      const hw = Math.round(tier.halfW * progress + (progress > 0.85 ? 1 : 0));
      for (let x = 16 - hw; x <= 16 + hw; x++) {
        if (y === tier.bottom && (x + t) % 3 === 0) continue;
        const leftLight = x <= 15;
        const snowTop = progress < 0.48 || (progress < 0.65 && (x + y) % 2 === 0);
        px(g, x, y, snowTop ? (leftLight ? '#f4f9ff' : '#cfe3f5') : (leftLight ? '#5f879e' : '#3a5970'));
      }
    }
  }
  addOutline(g, '#162433');
  return g;
}

function makeCrystalTree(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 28, 7.5, 2, '#10242c');
  fillRect(g, 14, 18, 4, 10, '#2a2b47');
  fillRect(g, 14, 18, 2, 10, '#414269');
  px(g, 15, 20, '#38bdf8', 'emissive');
  px(g, 15, 23, '#7dd3fc', 'emissive');
  const leaves: [string, string, string, string] = ['#0d5b73', '#0d9488', '#2dd4bf', '#a5f3fc'];
  paintLeafCluster(g, 10, 14, 5.2, 4.4, leaves, 71);
  paintLeafCluster(g, 22, 14, 5.2, 4.4, leaves, 72);
  paintLeafCluster(g, 16, 16, 7.2, 4.5, leaves, 73);
  paintLeafCluster(g, 16, 9, 6.8, 5.0, leaves, 74);
  px(g, 9, 19, '#67e8f9', 'emissive');
  px(g, 22, 19, '#67e8f9', 'emissive');
  addOutline(g, '#0a1924');
  return g;
}

function makeAshDeadTree(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 28, 7, 1.8, '#1a1719');
  const trunk = [
    [14, 27, 4], [14, 26, 4], [14, 25, 4], [14, 24, 3], [15, 23, 3],
    [15, 22, 3], [15, 21, 3], [15, 20, 3], [15, 19, 3], [15, 18, 2],
    [16, 17, 2], [16, 16, 2], [16, 15, 2],
  ];
  for (const [x, y, w] of trunk) {
    for (let dx = 0; dx < w; dx++) {
      px(g, x + dx, y, dx === 0 ? '#696266' : dx === w - 1 ? '#363136' : '#4f494d');
    }
  }
  const branches: [number, number, string][] = [
    [14, 20, '#696266'], [13, 19, '#696266'], [12, 18, '#4f494d'], [11, 17, '#4f494d'],
    [10, 16, '#4f494d'], [9, 14, '#4f494d'], [8, 13, '#696266'], [15, 15, '#696266'],
    [14, 14, '#696266'], [13, 13, '#4f494d'], [12, 11, '#696266'], [17, 15, '#4f494d'],
    [18, 14, '#4f494d'], [19, 13, '#4f494d'], [20, 12, '#696266'], [21, 10, '#696266'],
    [17, 19, '#4f494d'], [18, 18, '#4f494d'], [19, 17, '#696266'], [21, 16, '#4f494d'],
    [22, 15, '#696266'], [16, 14, '#696266'], [16, 13, '#4f494d'], [15, 12, '#696266'],
    [16, 10, '#696266'], [16, 8, '#696266'], [17, 7, '#696266'],
  ];
  for (const [bx, by, c] of branches) px(g, bx, by, c);
  px(g, 11, 16, '#d97745', 'emissive');
  px(g, 20, 16, '#d97745', 'emissive');
  addOutline(g, '#171417');
  return g;
}

// =========================================================
// 3. ROCAS (4)
// =========================================================

function makeBigRock(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 25, 10.5, 2.5, '#191d24');
  for (let y = 9; y <= 24; y++) {
    for (let x = 5; x <= 26; x++) {
      const dx = (x - 16) / 10.2;
      const dy = (y - 18.2) / 8.0;
      const wobble = Math.sin(x * 0.45) * 0.08 + Math.cos(y * 0.55) * 0.07;
      if (dx * dx + dy * dy + wobble <= 0.96) {
        const sun = -dx * 0.65 - dy * 0.7;
        const c = sun > 0.55 ? '#b9bdc7' : sun > 0.15 ? K.rock[2] : sun > -0.28 ? K.rock[0] : K.rock[1];
        px(g, x, y, c, 'metal');
      }
    }
  }
  for (let x = 11; x <= 19; x++) px(g, x, 13, '#cfd3dc');
  px(g, 18, 17, '#4a4d58');
  px(g, 19, 18, '#4a4d58');
  px(g, 8, 22, '#50a03c');
  px(g, 9, 22, '#73c04f');
  addOutline(g, '#262933');
  return g;
}

function makeSmallPebbles(): Grid {
  const g = createEmptyGrid();
  const stones = [
    { cx: 11, cy: 20, rx: 4.5, ry: 3.2 },
    { cx: 21, cy: 22, rx: 3.6, ry: 2.6 },
    { cx: 15, cy: 25, rx: 2.8, ry: 2.0 },
    { cx: 18, cy: 16, rx: 2.3, ry: 1.7 },
  ];
  for (const s of stones) {
    for (let y = Math.floor(s.cy - s.ry - 1); y <= Math.ceil(s.cy + s.ry + 1); y++) {
      for (let x = Math.floor(s.cx - s.rx - 1); x <= Math.ceil(s.cx + s.rx + 1); x++) {
        const dx = (x - s.cx) / s.rx;
        const dy = (y - s.cy) / s.ry;
        if (dx * dx + dy * dy <= 1) {
          const sun = -dx * 0.6 - dy * 0.7;
          px(g, x, y, sun > 0.45 ? '#c8ccd6' : sun > 0 ? K.rock[2] : sun > -0.4 ? K.rock[0] : '#5d616e');
        }
      }
    }
  }
  addOutline(g, '#262933');
  return g;
}

function makeVolcanicRock(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 25, 10, 2.2, '#140c0c');
  for (let y = 9; y <= 24; y++) {
    for (let x = 6; x <= 25; x++) {
      const dx = (x - 16) / 9.5;
      const dy = (y - 18) / 8.0;
      const jag = Math.sin(x * 0.7) * 0.1 + Math.cos(y * 0.65) * 0.08;
      if (dx * dx + dy * dy + jag <= 0.94) {
        const sun = -dx * 0.6 - dy * 0.7;
        px(g, x, y, sun > 0.55 ? '#574c52' : sun > 0.15 ? '#3f363c' : sun > -0.25 ? '#2d262b' : '#1f191d');
      }
    }
  }
  const fissure: [number, number, string][] = [
    [13, 12, '#fde047'], [14, 13, '#fb923c'], [14, 14, '#f97316'],
    [15, 15, '#fde047'], [16, 16, '#fb923c'], [16, 17, '#ea580c'],
    [17, 18, '#f97316'], [18, 19, '#fde047'], [19, 20, '#dc2626'],
  ];
  for (const [fx, fy, c] of fissure) px(g, fx, fy, c, 'emissive');
  addOutline(g, '#120d10');
  return g;
}

function makeCrystalCluster(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 25, 9, 2.2, '#0d1a26');
  const drawSpire = (bx: number, by: number, tx: number, ty: number, halfW: number, pal: [string, string, string, string]) => {
    const steps = Math.max(Math.abs(ty - by), Math.abs(tx - bx)) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = bx + (tx - bx) * t;
      const cy = by + (ty - by) * t;
      const hw = halfW * (1 - t * 0.85);
      for (let ox = -Math.ceil(hw); ox <= Math.ceil(hw); ox++) {
        px(g, cx + ox, cy, t > 0.8 ? pal[3] : ox < 0 ? pal[2] : ox === 0 ? pal[1] : pal[0], 'crystal');
      }
    }
  };
  const cPal: [string, string, string, string] = ['#0284c7', '#38bdf8', '#7dd3fc', '#f0f9ff'];
  drawSpire(11, 24, 7, 13, 2.6, ['#0369a1', '#0ea5e9', '#7dd3fc', '#e0f2fe']);
  drawSpire(21, 24, 25, 14, 2.6, ['#075985', '#0284c7', '#38bdf8', '#bae6fd']);
  drawSpire(16, 25, 16, 6, 3.6, cPal);
  for (let x = 9; x <= 23; x++) px(g, x, 24, x < 16 ? K.rock[0] : K.rock[1]);
  addOutline(g, '#081726');
  return g;
}

// =========================================================
// 4. RAMAS Y ARBUSTOS (4)
// =========================================================

function makeGreenBush(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 24, 9.5, 2, '#1d3b2b');
  const pal: [string, string, string, string] = ['#2f7035', '#50a03c', '#73c04f', '#86c453'];
  paintLeafCluster(g, 10, 19, 4.8, 4.2, pal, 101);
  paintLeafCluster(g, 22, 19, 4.8, 4.2, pal, 102);
  paintLeafCluster(g, 16, 16, 6.2, 5.2, pal, 103);
  paintLeafCluster(g, 15, 20, 6.8, 3.6, pal, 104);
  addOutline(g, '#1d3b2b');
  return g;
}

function makeBerryBush(): Grid {
  const g = makeGreenBush();
  const berries: [number, number][] = [[10, 18], [13, 15], [17, 13], [21, 18], [15, 19], [19, 21]];
  for (const [bx, by] of berries) {
    px(g, bx, by, '#d4452f');
    px(g, bx, by - 1, '#ff9c8a');
  }
  return g;
}

function makeFallenBranch(): Grid {
  const g = createEmptyGrid();
  for (let x = 6; x <= 25; x++) px(g, x, 21, '#261b12');
  for (let i = 0; i <= 19; i++) {
    const x = 6 + i;
    const y = Math.round(20 - i * 0.25 + Math.sin(i * 0.35) * 0.8);
    px(g, x, y, '#6b4226');
    px(g, x, y - 1, '#a8793f');
    px(g, x, y + 1, '#4a2e19');
  }
  px(g, 18, 12, '#6cc04a');
  px(g, 19, 13, '#3f9a3f');
  px(g, 25, 14, '#6cc04a');
  px(g, 26, 13, '#86c453');
  addOutline(g, '#261b12');
  return g;
}

function makeTreeStump(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 25, 8.5, 2.2, '#261b12');
  for (let y = 16; y <= 24; y++) {
    const flared = y >= 22 ? 2 : y >= 20 ? 1 : 0;
    for (let x = 10 - flared; x <= 22 + flared; x++) {
      px(g, x, y, x < 14 ? '#8a5b30' : x < 18 ? '#6b4226' : '#4a2e19');
    }
  }
  fillEllipse(g, 16, 16, 6.2, 2.8, '#e3be84');
  fillEllipse(g, 16, 16, 4.2, 1.8, '#bd8f56');
  fillEllipse(g, 16, 16, 2.2, 1.0, '#e3be84');
  px(g, 23, 17, '#6b4226');
  px(g, 24, 16, '#6cc04a');
  px(g, 25, 15, '#86c453');
  addOutline(g, '#261b12');
  return g;
}

// =========================================================
// 5. FLORES (4 — usando acentos FLOWERS de isla-pixelada)
// =========================================================

function makeMeadowFlower(): Grid {
  const g = createEmptyGrid();
  for (let y = 14; y <= 24; y++) px(g, 15, y, '#50a03c');
  px(g, 13, 21, '#6cc04a');
  px(g, 17, 20, '#50a03c');
  fillEllipse(g, 15, 12, 4, 3.2, '#ffffff');
  fillEllipse(g, 15, 12, 1.8, 1.8, '#f4d03f');
  for (let y = 19; y <= 24; y++) px(g, 21, y, '#3f9a3f');
  fillEllipse(g, 21, 17, 2.2, 2.2, '#ff6f91');
  px(g, 21, 17, '#f4d03f');
  addOutline(g, '#1d3b2b');
  return g;
}

function makeCrimsonFlower(): Grid {
  const g = createEmptyGrid();
  for (let y = 15; y <= 25; y++) px(g, 16, y, '#3f9a3f');
  for (let i = 0; i < 6; i++) {
    px(g, 15 - i, 24 - Math.floor(i * 0.9), '#50a03c');
    px(g, 17 + i, 24 - Math.floor(i * 0.7), '#2f7035');
  }
  fillEllipse(g, 16, 12, 3.8, 4, '#ff6f91');
  px(g, 14, 10, '#ffc2d1');
  px(g, 18, 13, '#d4456a');
  addOutline(g, '#261419');
  return g;
}

function makeGlowMushroom(): Grid {
  const g = createEmptyGrid();
  fillEllipse(g, 16, 25, 6.5, 1.8, '#101c2b');
  fillRect(g, 14, 16, 4, 9, '#f1e4c3');
  fillRect(g, 17, 16, 1, 9, '#cbb992');
  fillEllipse(g, 16, 12, 8.2, 4.8, '#b58cff', 'emissive');
  fillRect(g, 8, 14, 16, 3, '#8057c4');
  px(g, 12, 11, '#f3e8ff', 'emissive');
  px(g, 17, 10, '#f3e8ff', 'emissive');
  px(g, 20, 12, '#e9d5ff', 'emissive');
  addOutline(g, '#1a1426');
  return g;
}

function makeFrostFlower(): Grid {
  const g = createEmptyGrid();
  for (let y = 16; y <= 25; y++) px(g, 16, y, '#476f8a');
  const rays: [number, number][] = [
    [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];
  for (const [dx, dy] of rays) {
    for (let s = 1; s <= 5; s++) {
      if (dx !== 0 && dy !== 0 && s > 4) continue;
      px(g, 16 + dx * s, 12 + dy * s, s === 5 ? '#ffffff' : s >= 3 ? '#bae6fd' : '#54b9dd', 'crystal');
    }
  }
  px(g, 16, 12, '#ffffff', 'emissive');
  addOutline(g, '#162d42');
  return g;
}

export const AVALORD_TEXTURE_ASSETS: SwordPreset[] = [
  buildAsset(
    'tile-deep-sea',
    'Mar Profundo',
    'Texturas de bioma',
    'texturas',
    'Oleaje en capas (#1c4d7d a #3e8dca) con crestas en arco y destellos animados.',
    makeDeepSeaTile(),
    '#2f78b8',
    { isTileable: true, isAnimated: 'water' }
  ),
  buildAsset(
    'tile-shallow-water',
    'Aguas Bajas',
    'Texturas de bioma',
    'texturas',
    'Agua turquesa costera con cáusticas de Voronoi periódicas y reflejos de sol.',
    makeShallowWaterTile(),
    '#54b9dd',
    { isTileable: true, isAnimated: 'water' }
  ),
  buildAsset(
    'tile-river-flow',
    'Río Corriente',
    'Texturas de bioma',
    'texturas',
    'Bandas de corriente fluvial direccional con estelas de espuma blanca animadas.',
    makeRiverFlowTile(),
    '#389bc7',
    { isTileable: true, isAnimated: 'water' }
  ),
  buildAsset(
    'tile-shore-foam',
    'Orilla con Espuma',
    'Texturas de bioma',
    'texturas',
    'Arena dorada, franja húmeda, espuma festoneada, encaje de resaca y conchitas.',
    makeShoreFoamTile(),
    '#f6ebb8',
    { isTileable: true, isAnimated: 'water' }
  ),
  buildAsset(
    'tile-sand',
    'Arena de Playa',
    'Texturas de bioma',
    'texturas',
    'Arena dorada cálida (#ebd78f / #dcc77c / #f6ebb8) igual a la isla de referencia.',
    makeSandTile(),
    '#ebd78f',
    { isTileable: true }
  ),
  buildAsset(
    'tile-grass',
    'Pasto de Valdor',
    'Texturas de bioma',
    'texturas',
    'Césped vibrante (#63b043) con briznas de 2 píxeles (#3e8a34 / #4c9a3c).',
    makeGrassTile(),
    '#63b043',
    { isTileable: true }
  ),
  buildAsset(
    'tile-dirt',
    'Camino de Tierra',
    'Texturas de bioma',
    'texturas',
    'Sendero cálido (#bd8f56 / #aa7b46 / #cda266) con guijarros suaves.',
    makeDirtPathTile(),
    '#bd8f56',
    { isTileable: true }
  ),
  buildAsset(
    'tile-rock-cliff',
    'Roca y Acantilado',
    'Texturas de bioma',
    'texturas',
    'Suelo rocoso (#8e929e) con borde de acantilado sur sombreado (#5d616e).',
    makeRockCliffTile(),
    '#8e929e',
    { isTileable: true }
  ),
  buildAsset(
    'tile-ash-sand',
    'Arena de Ceniza',
    'Texturas de bioma',
    'texturas',
    'Dunas grises y ocres repetibles para el Desierto de Ceniza.',
    makeAshSandTile(),
    '#afa49a',
    { isTileable: true }
  ),
  buildAsset(
    'tile-snow',
    'Nieve de Escarcha',
    'Texturas de bioma',
    'texturas',
    'Nieve luminosa con sombreado celeste para la Tundra de Escarcha.',
    makeSnowTile(),
    '#dfeaf5',
    { isTileable: true }
  ),
  buildAsset(
    'tile-ice',
    'Hielo de Lago',
    'Texturas de bioma',
    'texturas',
    'Hielo resbaladizo con reflejos diagonales y grieta fina.',
    makeIceLakeTile(),
    '#b8e8fa',
    { isTileable: true }
  ),
  buildAsset(
    'tile-lava',
    'Lava Volcánica',
    'Texturas de bioma',
    'texturas',
    'Placas de basalto enfriado sobre canales de magma incandescente y pulso térmico.',
    makeLavaTile(),
    '#f97316',
    { isTileable: true, isAnimated: 'lava' }
  ),
  buildAsset(
    'tile-lava-bank',
    'Orilla de Lava',
    'Texturas de bioma',
    'texturas',
    'Roca volcánica con borde rojo de peligro hacia magma fundido (Karzan).',
    makeLavaBankTile(),
    '#ef4444',
    { isTileable: true, isAnimated: 'lava' }
  ),
];

export const AVALORD_NATURE_ASSETS: SwordPreset[] = [
  ...AVALORD_TEXTURE_ASSETS,
  buildAsset(
    'tree-valdor',
    'Árbol de Valdor',
    'Árboles',
    'arboles',
    'Árbol frondoso en la paleta exacta de Isla Pixelada (#50a03c / #86c453).',
    makeValdorTree(),
    '#63b043'
  ),
  buildAsset(
    'tree-palm',
    'Palmera Costera',
    'Árboles',
    'arboles',
    'Palmera curva de playa con cocos y hojas abiertas (#3f9a3f / #6cc04a).',
    makeCoastalPalm(),
    '#6cc04a'
  ),
  buildAsset(
    'tree-frost-pine',
    'Pino de Escarcha',
    'Árboles',
    'arboles',
    'Pino cubierto de nieve en capas para la Tundra de Escarcha.',
    makeFrostPine(),
    '#bae6fd'
  ),
  buildAsset(
    'tree-crystal',
    'Árbol de Cristal',
    'Árboles',
    'arboles',
    'Árbol luminoso de la Selva de Cristal con vetas turquesa.',
    makeCrystalTree(),
    '#2dd4bf'
  ),
  buildAsset(
    'tree-ash-dead',
    'Árbol Seco',
    'Árboles',
    'arboles',
    'Árbol carbonizado sin hojas para Desierto de Ceniza y zonas volcánicas.',
    makeAshDeadTree(),
    '#d97745'
  ),
  buildAsset(
    'rock-big',
    'Roca Grande',
    'Rocas',
    'rocas',
    'Peñasco facetado en gris piedra (#8e929e) con musgo en la base.',
    makeBigRock(),
    '#8e929e'
  ),
  buildAsset(
    'rock-pebbles',
    'Piedras Pequeñas',
    'Rocas',
    'rocas',
    'Guijarros simples para dispersar por caminos, playas y bosques.',
    makeSmallPebbles(),
    '#a6aab6'
  ),
  buildAsset(
    'rock-volcanic',
    'Roca Volcánica',
    'Rocas',
    'rocas',
    'Basalto oscuro con veta caliente de magma para Karzan.',
    makeVolcanicRock(),
    '#f97316'
  ),
  buildAsset(
    'rock-crystal',
    'Cristal de Roca',
    'Rocas',
    'rocas',
    'Aglomeración de cristales celestes recolectables.',
    makeCrystalCluster(),
    '#38bdf8'
  ),
  buildAsset(
    'bush-green',
    'Arbusto Verde',
    'Ramas y arbustos',
    'arbustos',
    'Arbusto sencillo a juego con el césped y árboles de Valdor.',
    makeGreenBush(),
    '#63b043'
  ),
  buildAsset(
    'bush-berries',
    'Arbusto con Bayas',
    'Ramas y arbustos',
    'arbustos',
    'Arbusto frondoso con bayas rojas recolectables.',
    makeBerryBush(),
    '#d4452f'
  ),
  buildAsset(
    'branch-fallen',
    'Rama Caída',
    'Ramas y arbustos',
    'arbustos',
    'Rama de madera con brotes verdes para decorar senderos.',
    makeFallenBranch(),
    '#a8793f'
  ),
  buildAsset(
    'branch-stump',
    'Tocón con Brote',
    'Ramas y arbustos',
    'arbustos',
    'Tronco cortado con anillos de edad y brote lateral.',
    makeTreeStump(),
    '#bd8f56'
  ),
  buildAsset(
    'flower-meadow',
    'Flores de Pradera',
    'Flores',
    'flores',
    'Margarita blanca y flor rosa (#ff6f91 / #f4d03f) para praderas.',
    makeMeadowFlower(),
    '#f4d03f'
  ),
  buildAsset(
    'flower-crimson',
    'Flor Rosa',
    'Flores',
    'flores',
    'Tulipán rosa brillante para bordes de caminos y jardines nobles.',
    makeCrimsonFlower(),
    '#ff6f91'
  ),
  buildAsset(
    'flower-glow-shroom',
    'Hongo Luminoso',
    'Flores',
    'flores',
    'Seta mágica violeta (#b58cff) de la Selva de Cristal.',
    makeGlowMushroom(),
    '#b58cff'
  ),
  buildAsset(
    'flower-frost',
    'Flor de Escarcha',
    'Flores',
    'flores',
    'Flor cristalina celeste de la Tundra de Escarcha.',
    makeFrostFlower(),
    '#54b9dd'
  ),
];

export const CATEGORY_TABS: { id: 'todos' | AssetCategory; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'texturas', label: 'Texturas de bioma' },
  { id: 'estructuras', label: 'Estructuras' },
  { id: 'cuevas', label: 'Cuevas' },
  { id: 'arboles', label: 'Árboles' },
  { id: 'rocas', label: 'Rocas' },
  { id: 'arbustos', label: 'Ramas y arbustos' },
  { id: 'flores', label: 'Flores' },
  { id: 'minerales', label: 'Minerales' },
  { id: 'madera', label: 'Madera' },
  { id: 'nucleos', label: 'Núcleos mágicos' },
  { id: 'globos', label: 'Globos de diálogo' },
];
