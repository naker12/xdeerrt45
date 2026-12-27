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
// Helper: crisp flowing water backdrop inside 64×64 crossings
// =========================================================
function paintRiverWater(g: Grid, x0: number, y0: number, x1: number, y1: number, seed: number) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const r = islandHash(x, y, seed);
      const wave = Math.sin((y / 64) * Math.PI * 8 + Math.cos((x / 64) * Math.PI * 4) * 0.8);
      let c = '#3594c7';
      if (wave > 0.72) c = '#8be0f7';
      else if (wave > 0.35) c = '#4cb3d8';
      else if (wave < -0.58) c = '#216799';
      else if (r < 0.1) c = '#2877ad';
      px(g, x, y, c, wave > 0.72 ? 'emissive' : 'crystal');
    }
  }
}

function drawStoneBlocks(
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
    const off = Math.floor(ry / bh) % 2 === 0 ? 0 : Math.floor(bw / 2);
    for (let rx = -off; rx < w; rx += bw) {
      const bx0 = Math.max(0, rx);
      const bx1 = Math.min(w, rx + bw - 1);
      const by1 = Math.min(h, ry + bh - 1);
      if (bx1 <= bx0 || by1 <= ry) continue;
      const r = islandHash(rx + x, ry + y, seed);
      const col = r < 0.2 ? dark : r > 0.82 ? light : base;
      fillRect(g, x + bx0, y + ry, bx1 - bx0, by1 - ry, col, 'metal');
      fillRect(g, x + bx0, y + ry, bx1 - bx0, 1, light, 'metal');
    }
  }
}

// =========================================================
// 1. Vado (64×64 — río poco profundo con piedras para cruzar)
// =========================================================
function makeFord64(): Grid {
  const g = createEmptyGrid(64, 64);

  // Flowing turquoise shallows spanning the middle vertically
  paintRiverWater(g, 4, 8, 59, 55, 801);

  // Sandy sloping riverbanks on left & right edges
  for (let y = 8; y <= 55; y++) {
    const leftEdge = 11 + Math.round(Math.sin(y * 0.22) * 2);
    const rightEdge = 52 + Math.round(Math.cos(y * 0.2) * 2);
    for (let x = 4; x <= leftEdge; x++) {
      const r = islandHash(x, y, 802);
      px(g, x, y, x >= leftEdge - 1 ? '#ceb36c' : r < 0.14 ? '#dcc77c' : '#ebd78f');
    }
    for (let x = rightEdge; x <= 59; x++) {
      const r = islandHash(x, y, 803);
      px(g, x, y, x <= rightEdge + 1 ? '#ceb36c' : r < 0.14 ? '#dcc77c' : '#ebd78f');
    }
    // Delicate surf foam kissing the shallow banks
    px(g, leftEdge + 1, y, '#dff8ff', 'emissive');
    px(g, rightEdge - 1, y, '#dff8ff', 'emissive');
  }

  // Smooth mossy stepping stones forming walkable ford path
  const stones: [number, number, number, number][] = [
    [16, 31, 4.2, 3.0],
    [25, 29, 4.6, 3.4],
    [34, 33, 5.0, 3.5],
    [43, 30, 4.2, 3.0],
    [21, 38, 3.4, 2.5],
    [39, 22, 3.2, 2.4],
  ];
  for (const [cx, cy, rx, ry] of stones) {
    // Soft water ripple ring around submerged stone base
    fillEllipse(g, cx, cy + 1, rx + 1.2, ry + 0.9, '#c7f4ff', 'emissive');
    fillEllipse(g, cx, cy, rx, ry, '#7a7e8a', 'metal');
    fillEllipse(g, cx - 0.6, cy - 0.6, rx * 0.72, ry * 0.68, '#a6aab6', 'metal');
    px(g, cx - 1, cy - 1, '#cfd4de', 'metal');
    // Tiny moss speck on wet stone edge
    px(g, cx + 1, cy + 1, '#589c42');
  }

  // Riverbank pebbles & reeds
  fillRect(g, 6, 15, 2, 6, '#3e8a34');
  px(g, 6, 14, '#73c04f');
  fillRect(g, 56, 42, 2, 7, '#3e8a34');
  px(g, 57, 41, '#73c04f');

  addOutline(g, '#183447');
  return g;
}

// =========================================================
// 2. Puente de madera (64×64 — caminos y pueblos)
// =========================================================
function makeWoodBridge64(): Grid {
  const g = createEmptyGrid(64, 64);

  // Flowing river passing beneath the span
  paintRiverWater(g, 6, 6, 57, 57, 811);
  // River shadow beneath deck
  fillRect(g, 6, 42, 52, 5, '#1b537a', 'crystal');

  // Wooden support pilings standing in water
  for (const pxPos of [16, 30, 44]) {
    fillRect(g, pxPos, 40, 4, 10, '#4f2f17');
    fillRect(g, pxPos + 1, 40, 1, 9, '#7a4b26');
    // White water foam curling at piling base
    fillRect(g, pxPos - 1, 49, 6, 1, '#dcf8ff', 'emissive');
    px(g, pxPos - 2, 48, '#8be0f7', 'emissive');
    px(g, pxPos + 5, 48, '#8be0f7', 'emissive');
  }

  // Slightly arched timber deck
  for (let x = 3; x <= 60; x++) {
    const arch = Math.round(Math.sin(((x - 3) / 57) * Math.PI) * 3);
    const yTop = 25 - arch;
    // Lower side beam shadow
    fillRect(g, x, yTop + 16, 1, 3, '#4f2f17');
    // Plank surface
    const plankCol = (x % 4 === 0) ? '#6e4422' : (Math.floor(x / 4) % 2 === 0 ? '#b27f4b' : '#a06f3e');
    fillRect(g, x, yTop, 1, 16, plankCol);
    // Plank top highlight & iron nails
    px(g, x, yTop, '#cfa069');
    if (x % 4 === 2) {
      px(g, x, yTop + 2, '#3a3d47', 'metal');
      px(g, x, yTop + 13, '#3a3d47', 'metal');
    }
    // Back & front wooden safety rails
    fillRect(g, x, yTop - 5, 1, 2, '#8a5b30');
    px(g, x, yTop - 5, '#ba8852');
    fillRect(g, x, yTop + 13, 1, 2, '#8a5b30');
    px(g, x, yTop + 13, '#ba8852');
  }

  // Sturdy corner & mid rail posts with rope lashings
  for (const postX of [4, 17, 30, 43, 56]) {
    const arch = Math.round(Math.sin(((postX - 3) / 57) * Math.PI) * 3);
    const yTop = 25 - arch;
    // Back post
    fillRect(g, postX, yTop - 8, 4, 9, '#5e391c');
    fillRect(g, postX + 1, yTop - 8, 2, 8, '#8a5b30');
    px(g, postX + 1, yTop - 8, '#c4935a');
    // Front post
    fillRect(g, postX, yTop + 11, 4, 7, '#5e391c');
    fillRect(g, postX + 1, yTop + 11, 2, 6, '#8a5b30');
    // Rope lashing knot
    fillRect(g, postX, yTop - 4, 4, 1, '#d6b67c');
  }

  addOutline(g, '#1f1912');
  return g;
}

// =========================================================
// 3. Puente de piedra (64×64 — ciudades y caminos principales)
// =========================================================
function makeStoneBridge64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  // Deep royal river beneath bridge arch
  paintRiverWater(g, 4, 12, 59, 57, 821);

  // Massive arched stone masonry facade + wide vault opening
  for (let x = 2; x <= 61; x++) {
    const norm = (x - 32) / 29;
    const roadArch = Math.round((1 - norm * norm) * 4);
    const yRoad = 22 - roadArch;
    const archOpening = Math.abs(x - 32) < 15
      ? 52 - Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((x - 32) / 15, 2))) * 15)
      : 54;

    // Roadway paving slab
    fillRect(g, x, yRoad, 1, 7, (x % 5 === 0) ? '#7a7f8e' : '#a8adb9', 'metal');
    px(g, x, yRoad, '#d0d4e0', 'metal');

    // Arched bridge side wall down to vault or riverbed
    const wallBot = Math.min(54, archOpening);
    for (let y = yRoad + 7; y <= wallBot; y++) {
      const mortar = y % 4 === 0 || (x + Math.floor(y / 4) * 3) % 6 === 0;
      px(g, x, y, mortar ? '#3d404a' : y > wallBot - 3 ? '#5d616e' : '#858a99', 'metal');
    }
    // Arch keystone & voussoir ring framing the tunnel
    if (Math.abs(x - 32) <= 15 && wallBot < 54) {
      fillRect(g, x, wallBot - 2, 1, 2, '#aeb3c2', 'metal');
    }
    // Lower dark water reflection inside vault
    if (Math.abs(x - 32) < 15) {
      fillRect(g, x, wallBot, 1, 5, '#19496e', 'crystal');
    }

    // Thick stone parapet walls along top & bottom edges
    fillRect(g, x, yRoad - 4, 1, 4, (x % 6 === 0) ? '#5d616e' : '#9aa0ae', 'metal');
    px(g, x, yRoad - 4, '#cfd4e0', 'metal');
    fillRect(g, x, yRoad + 6, 1, 3, (x % 6 === 0) ? '#4a4e59' : '#7e8392', 'metal');
  }

  // Carved stone toll pillars & royal crest banners flanking both ends
  for (const pxPos of [3, 55]) {
    drawStoneBlocks(g, pxPos, 15, 6, 16, '#8e929e', '#c0c5d4', '#5d616e', '#383b45', 825, 3, 4);
    fillRect(g, pxPos - 1, 13, 8, 2, '#aeb4c4', 'metal');
    // Royal blue/gold kingdom toll banner
    fillRect(g, pxPos + 1, 20, 4, 6, '#3b73b9');
    px(g, pxPos + 2, 22, '#fde047', 'gold');
    px(g, pxPos + 3, 22, '#fde047', 'gold');
  }

  // Central lantern post marking the kingdom toll gate
  fillRect(g, 31, 11, 2, 6, '#3a3d47', 'metal');
  fillRect(g, 30, 8, 4, 4, '#262933', 'metal');
  fillRect(g, 31, 9, 2, 2, '#fde047', 'emissive');

  addOutline(g, '#181c24');
  return {
    grid: g,
    lights: [{ x: 30, y: 8, w: 4, h: 4, color: '#ffe08a' }],
  };
}

// =========================================================
// 4. Puente de cuerda (64×64 — barrancos y montañas)
// =========================================================
function makeRopeBridge64(): Grid {
  const g = createEmptyGrid(64, 64);

  // Dark deep chasm cliff shadow backdrop
  for (let y = 16; y <= 56; y++) {
    for (let x = 10; x <= 53; x++) {
      const r = islandHash(x, y, 831);
      const depth = (y - 16) / 40;
      const c = depth > 0.68 ? '#11131a' : depth > 0.35 ? '#1b1f29' : '#262b38';
      px(g, x, y, r > 0.9 ? '#303647' : c, 'dark');
    }
  }

  // Rocky cliff ledges anchored on left and right sides
  drawStoneBlocks(g, 2, 20, 12, 34, '#6e7280', '#969ba8', '#4d505c', '#2b2e38', 832, 6, 5);
  drawStoneBlocks(g, 50, 20, 12, 34, '#6e7280', '#969ba8', '#4d505c', '#2b2e38', 833, 6, 5);

  // Stout anchored timber rope-support posts
  for (const ax of [8, 52]) {
    fillRect(g, ax, 11, 4, 15, '#5e391c');
    fillRect(g, ax + 1, 11, 2, 14, '#8a5b30');
    px(g, ax + 1, 11, '#c4935a');
    fillRect(g, ax, 14, 4, 2, '#d6b67c');
    fillRect(g, ax, 21, 4, 2, '#d6b67c');
  }

  // Sagging catenary braided ropes + uneven swaying wooden slats
  for (let x = 10; x <= 53; x++) {
    const t = (x - 10) / 43;
    const sag = Math.round(Math.sin(t * Math.PI) * 9);
    const upperRopeY = 15 + sag;
    const deckY = 23 + sag;
    // Upper handrail cable
    px(g, x, upperRopeY, '#d6b67c');
    px(g, x, upperRopeY + 1, '#9e7f48');
    // Lower main suspension cable
    px(g, x, deckY + 3, '#b89458');
    // Vertical rope ties every 6 pixels
    if ((x - 10) % 6 === 0) {
      for (let ry = upperRopeY + 1; ry <= deckY + 2; ry++) px(g, x, ry, '#a8874f');
    }
    // Weathered swaying wood planks with small air gaps
    if ((x - 10) % 4 !== 3) {
      const wobble = (Math.floor(x / 4) % 2) === 0 ? 0 : 1;
      fillRect(g, x, deckY + wobble, 1, 4, (x % 4 === 0) ? '#784e2b' : '#a87645');
      px(g, x, deckY + wobble, '#c9975e');
    }
  }

  addOutline(g, '#121014');
  return g;
}

// =========================================================
// 5. Puente antiguo (64×64 — ruinas con runas brillantes)
// =========================================================
function makeAncientBridge64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  // Dark mystical chasm haze underneath
  for (let y = 18; y <= 55; y++) {
    for (let x = 6; x <= 57; x++) {
      const r = islandHash(x, y, 841);
      const dist = Math.abs(x - 32) / 26;
      const c = dist < 0.45 && y < 44 ? '#1e2040' : '#121426';
      px(g, x, y, r > 0.94 ? '#312e81' : c, 'dark');
    }
  }

  // Left & right weathered stone ruin abutments
  drawStoneBlocks(g, 3, 21, 16, 30, '#6c7185', '#959bb0', '#4a4e5e', '#262936', 842, 6, 4);
  drawStoneBlocks(g, 45, 21, 16, 30, '#6c7185', '#959bb0', '#4a4e5e', '#262936', 843, 6, 4);

  // Mossy carved rune pillars standing on ends
  for (const pxPos of [12, 47]) {
    fillRect(g, pxPos, 10, 5, 16, '#7b8096', 'metal');
    fillRect(g, pxPos + 1, 10, 2, 15, '#a6abbf', 'metal');
    px(g, pxPos + 2, 14, '#7dd3fc', 'emissive');
    px(g, pxPos + 2, 18, '#c084fc', 'emissive');
    px(g, pxPos + 2, 22, '#7dd3fc', 'emissive');
    px(g, pxPos, 24, '#4e8f3d');
  }

  // Floating magical rune-stone slabs bridging the central gap!
  const slabs: [number, number, number][] = [
    [20, 24, 7],
    [29, 22, 7],
    [38, 24, 6],
  ];
  for (const [sx, sy, sw] of slabs) {
    // Glowing cyan/violet underside energy beam supporting the slab
    fillRect(g, sx + 1, sy + 6, sw - 2, 2, '#38bdf8', 'emissive');
    fillRect(g, sx, sy, sw, 6, '#7b8096', 'metal');
    fillRect(g, sx, sy, sw, 2, '#b0b5c9', 'metal');
    // Glowing engraved glyph across slab surface
    fillRect(g, sx + 2, sy + 3, sw - 4, 1, '#c084fc', 'emissive');
    px(g, sx + Math.floor(sw / 2), sy + 2, '#e0f2fe', 'emissive');
  }

  // Translucent rune bridge energy aura connecting slabs
  for (let x = 18; x <= 46; x++) {
    if (x % 3 === 0) {
      px(g, x, 29, '#7dd3fc', 'emissive');
      px(g, x, 31, '#c084fc', 'emissive');
    }
  }

  addOutline(g, '#141224');
  return {
    grid: g,
    lights: [
      { x: 13, y: 14, w: 3, h: 9, color: '#7dd3fc' },
      { x: 48, y: 14, w: 3, h: 9, color: '#7dd3fc' },
      { x: 20, y: 26, w: 24, h: 4, color: '#a855f7' },
    ],
  };
}

// =========================================================
// 6. Barca (64×64 — cruce de ríos grandes con NPC barquero)
// =========================================================
function makeFerryBoat64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);

  // Rippling river patch around boat hull
  paintRiverWater(g, 5, 13, 58, 51, 851);

  // Wake & foam ring hugging wooden boat hull
  fillEllipse(g, 32, 36, 22, 10, '#c7f4ff', 'emissive');
  fillEllipse(g, 32, 38, 20, 8, '#1e5b8a', 'crystal');

  // Curved oak ferry hull
  for (let x = 12; x <= 52; x++) {
    const t = (x - 32) / 20;
    const hw = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 9);
    const yTop = 32 - hw;
    const yBot = 32 + hw;
    for (let y = yTop; y <= yBot; y++) {
      const isRim = y <= yTop + 1 || y >= yBot - 2;
      const isPlankLine = y % 3 === 0;
      const c = isRim ? '#5e381c' : isPlankLine ? '#7d4d27' : '#a87645';
      px(g, x, y, c);
    }
    // Outer lower hull shadow
    fillRect(g, x, yBot, 1, 3, '#472813');
    px(g, x, yTop, '#cc9963');
  }

  // Crossbench timber seating inside ferry
  for (const bx of [22, 31, 40]) {
    fillRect(g, bx, 26, 4, 12, '#8a5b30');
    fillRect(g, bx, 26, 4, 2, '#c4935a');
  }

  // Resting long wooden ferryman oar crossing gunwale
  for (let i = 0; i <= 18; i++) {
    px(g, 26 + i, 21 + Math.round(i * 0.45), '#d4a672');
    px(g, 26 + i, 22 + Math.round(i * 0.45), '#7d4d27');
  }
  fillRect(g, 43, 29, 5, 3, '#b58350');

  // Small coiled docking rope + gold coin pouch!
  fillEllipse(g, 19, 32, 2.2, 1.8, '#d6b67c');
  fillEllipse(g, 33, 31, 1.5, 1.5, '#efb25a', 'gold');

  // Iron bow lantern post glowing softly
  fillRect(g, 47, 17, 2, 12, '#4a4d58', 'metal');
  fillRect(g, 49, 17, 3, 1, '#4a4d58', 'metal');
  fillRect(g, 49, 18, 3, 4, '#262933', 'metal');
  fillRect(g, 50, 19, 1, 2, '#fde047', 'emissive');

  addOutline(g, '#162838');
  return {
    grid: g,
    lights: [{ x: 49, y: 18, w: 3, h: 4, color: '#ffe08a' }],
  };
}

// =========================================================
// 8. Entrada de Mina (64×64 — vías, soporte de madera y farol)
// =========================================================
function makeMineEntrance64(): { grid: Grid; lights: WindowLightRect[] } {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 58, 28, 3.5, '#141317');

  // Rugged ochre-grey mountain rockface
  for (let y = 10; y <= 55; y++) {
    for (let x = 5; x <= 58; x++) {
      const dx = (x - 32) / 27;
      const dy = (y - 36) / 26;
      if (dx * dx + dy * dy + Math.sin(x * 0.4) * 0.06 <= 1.0) {
        const r = islandHash(x, y, 871);
        const col = r < 0.16 ? '#464147' : r > 0.85 ? '#857c7a' : y < 25 ? '#756e6f' : '#5e575a';
        px(g, x, y, col, 'metal');
      }
    }
  }

  // Dark rectangular mine shaft opening
  fillRect(g, 19, 28, 26, 26, '#0c0b10', 'dark');
  // Subtle receding timber tunnel frames deep inside
  fillRect(g, 22, 31, 20, 2, '#362417');
  fillRect(g, 22, 31, 2, 22, '#362417');
  fillRect(g, 40, 31, 2, 22, '#362417');

  // Heavy foreground timber support portal beams
  fillRect(g, 16, 25, 32, 4, '#6b4226');
  fillRect(g, 16, 25, 32, 1, '#a67241');
  fillRect(g, 16, 29, 5, 25, '#5e381c');
  fillRect(g, 17, 29, 2, 25, '#8a5b30');
  fillRect(g, 43, 29, 5, 25, '#5e381c');
  fillRect(g, 44, 29, 2, 25, '#8a5b30');
  // Corner timber gussets & iron bolts
  for (let i = 0; i < 4; i++) {
    px(g, 21 + i, 32 - i, '#7d4d27');
    px(g, 42 - i, 32 - i, '#7d4d27');
  }
  px(g, 18, 27, '#a6aab6', 'metal');
  px(g, 45, 27, '#a6aab6', 'metal');

  // Minecart wooden sleepers & iron rails emerging onto ground
  for (let ry = 46; ry <= 58; ry += 3) {
    fillRect(g, 23, ry, 18, 2, '#6b4226');
  }
  fillRect(g, 26, 44, 2, 16, '#9ca3af', 'metal');
  fillRect(g, 36, 44, 2, 16, '#9ca3af', 'metal');

  // Warm hanging mine oil lantern on right beam
  fillRect(g, 40, 29, 2, 3, '#3a3d47', 'metal');
  fillRect(g, 39, 32, 4, 5, '#262933', 'metal');
  fillRect(g, 40, 33, 2, 3, '#fde047', 'emissive');

  // Ore crate & resting iron pickaxe outside left
  fillRect(g, 7, 47, 8, 8, '#8a5b30');
  fillRect(g, 8, 48, 6, 6, '#b5814b');
  px(g, 9, 47, '#38bdf8', 'crystal');
  px(g, 11, 47, '#fbbf24', 'gold');
  // Pickaxe leaning against beam
  for (let i = 0; i < 7; i++) px(g, 15 - i * 0.4, 49 - i, '#8a5b30');
  fillRect(g, 11, 41, 5, 2, '#a6aab6', 'metal');

  addOutline(g, '#161316');
  return {
    grid: g,
    lights: [{ x: 39, y: 32, w: 4, h: 5, color: '#ffca6b' }],
  };
}

// =========================================================
// 9. Vagoneta de Mina (64×64 — con minerales y gemas)
// =========================================================
function makeMinecart64(): Grid {
  const g = createEmptyGrid(64, 64);
  fillEllipse(g, 32, 54, 22, 3, '#14151c');

  // Wooden sleepers & iron rails
  for (let x = 8; x <= 55; x += 6) fillRect(g, x, 50, 3, 5, '#6b4226');
  fillRect(g, 5, 49, 54, 2, '#9ca3af', 'metal');
  fillRect(g, 5, 49, 54, 1, '#e5e7eb', 'metal');

  // Sparkling ore mound heaped inside cart (gold, iron & sky crystal!)
  fillEllipse(g, 32, 23, 15, 7, '#4b5563', 'metal');
  const gems: [number, number, string, 'gold' | 'crystal' | 'metal'][] = [
    [23, 21, '#fbbf24', 'gold'], [24, 20, '#fde047', 'gold'],
    [32, 18, '#38bdf8', 'crystal'], [33, 17, '#bae6fd', 'crystal'],
    [39, 20, '#fbbf24', 'gold'], [41, 22, '#94a3b8', 'metal'],
    [28, 22, '#7dd3fc', 'crystal'], [36, 22, '#e2e8f0', 'metal'],
  ];
  for (const [gx, gy, c, m] of gems) fillRect(g, gx, gy, 3, 3, c, m);

  // Heavy riveted iron minecart body
  for (let y = 24; y <= 41; y++) {
    const shrink = y > 34 ? Math.floor((y - 34) * 0.6) : 0;
    const x0 = 14 + shrink;
    const x1 = 50 - shrink;
    for (let x = x0; x <= x1; x++) {
      const col = y <= 26 ? '#9ca3af' : x < 24 ? '#6b7280' : x > 42 ? '#374151' : '#4b5563';
      px(g, x, y, col, 'metal');
    }
  }
  // Vertical iron reinforcement ribs & rivets
  for (const rx of [21, 31, 41]) {
    fillRect(g, rx, 26, 2, 14, '#374151', 'metal');
    px(g, rx, 28, '#d1d5db', 'metal');
    px(g, rx, 36, '#d1d5db', 'metal');
  }
  // Rolled upper rim highlight
  fillRect(g, 13, 24, 38, 2, '#d1d5db', 'metal');

  // Twin heavy flanged iron wheels
  for (const wx of [22, 42]) {
    fillEllipse(g, wx, 45, 5.2, 5.2, '#1f2937', 'metal');
    fillEllipse(g, wx, 45, 3.6, 3.6, '#6b7280', 'metal');
    fillEllipse(g, wx, 45, 1.5, 1.5, '#d1d5db', 'metal');
  }

  addOutline(g, '#111318');
  return g;
}

// =========================================================
// 10. Suelo de Cueva (32×32 tileable para cuevas y minas)
// =========================================================
function makeCaveFloorTile(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const r = islandHash(x, y, 890);
      const damp = Math.sin((x / 32) * Math.PI * 2) * Math.cos((y / 32) * Math.PI * 2);
      let c = '#2b2d38';
      if (damp > 0.58) c = '#3b3e4f';
      else if (damp < -0.55) c = '#1f212b';
      else if (r < 0.12) c = '#22242e';
      else if (r > 0.93) c = '#484c5e';
      px(g, x, y, c, 'metal');
    }
  }
  // Scattered smooth cave pebbles
  for (const [qx, qy] of [[5, 7], [22, 12], [11, 25], [27, 21]]) {
    px(g, qx, qy, '#5a5f73', 'metal');
    px(g, (qx + 1) % 32, qy, '#181a24', 'dark');
  }
  return g;
}

const stoneBridge = makeStoneBridge64();
const ancientBridge = makeAncientBridge64();
const ferryBoat = makeFerryBoat64();
const mineEntrance = makeMineEntrance64();

export const AVALORD_EXPLORATION_TEXTURES: SwordPreset[] = [
  buildAsset(
    'tile-cave-floor',
    'Suelo de Cueva',
    'Texturas de bioma',
    'texturas',
    'Suelo rocoso húmedo repetible de 32 × 32 px para interiores de cuevas y minas.',
    makeCaveFloorTile(),
    '#484c5e',
    { isTileable: true }
  ),
];

export const AVALORD_EXPLORATION_STRUCTURES: SwordPreset[] = [
  buildAsset(
    'struct-ford',
    'Vado',
    'Estructuras',
    'estructuras',
    'Cruce poco profundo (64 × 64 px) con piedras pisables y agua animada; lento y con riesgo de monstruos.',
    makeFord64(),
    '#54b9dd',
    { isAnimated: 'water' }
  ),
  buildAsset(
    'struct-bridge-wood',
    'Puente de madera',
    'Estructuras',
    'estructuras',
    'Puente económico de tablones (64 × 64 px) para caminos y pueblos; destruible en asedios.',
    makeWoodBridge64(),
    '#a97745',
    { isAnimated: 'water' }
  ),
  buildAsset(
    'struct-bridge-stone',
    'Puente de piedra',
    'Estructuras',
    'estructuras',
    'Arco resistente de sillería (64 × 64 px) con estandartes de peaje y farol central.',
    stoneBridge.grid,
    '#a6aab6',
    { isAnimated: 'water', nightLights: stoneBridge.lights }
  ),
  buildAsset(
    'struct-bridge-rope',
    'Puente de cuerda',
    'Estructuras',
    'estructuras',
    'Pasarela colgante (64 × 64 px) sobre barrancos y montañas; se mece con el viento.',
    makeRopeBridge64(),
    '#d6b67c'
  ),
  buildAsset(
    'struct-bridge-ancient',
    'Puente antiguo',
    'Estructuras',
    'estructuras',
    'Losa flotante con runas brillantes (64 × 64 px) en ruinas que se activa con objeto mágico.',
    ancientBridge.grid,
    '#7dd3fc',
    { isAnimated: 'aura', nightLights: ancientBridge.lights }
  ),
  buildAsset(
    'struct-ferry-boat',
    'Barca',
    'Estructuras',
    'estructuras',
    'Embarcación de cruce (64 × 64 px) con remo, farol de proa y agua animada para ríos grandes.',
    ferryBoat.grid,
    '#a87645',
    { isAnimated: 'water', nightLights: ferryBoat.lights }
  ),
  buildAsset(
    'struct-mine-entrance',
    'Entrada de Mina',
    'Estructuras',
    'estructuras',
    'Galería reforzada con vigas, vías de metal, farol de aceite, caja de mineral y pico.',
    mineEntrance.grid,
    '#efb25a',
    { isAnimated: 'aura', nightLights: mineEntrance.lights }
  ),
  buildAsset(
    'struct-minecart',
    'Vagoneta de Mina',
    'Estructuras',
    'estructuras',
    'Carro de hierro sobre rieles cargado con oro, hierro y cristales listos para extraer.',
    makeMinecart64(),
    '#fbbf24'
  ),
];
