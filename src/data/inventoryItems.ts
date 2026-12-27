import type { SwordPixel } from '../types/sword';
import { addOutline, createEmptyGrid, fillEllipse, fillRect, px, type Grid } from './avalordStructures';
import { ALL_ASSETS } from './swords';

export type InventoryCategory =
  | 'minerales'
  | 'madera'
  | 'nucleos'
  | 'consumibles'
  | 'equipo'
  | 'bolsa'
  | 'aura';
export type EquipSlot =
  | 'helmet'
  | 'mask'
  | 'necklace'
  | 'chest'
  | 'back'
  | 'weaponMain'
  | 'weaponOff'
  | 'pants'
  | 'boots'
  | 'ring1'
  | 'ring2'
  | 'ring3'
  | 'ring4'
  | 'bag1'
  | 'bag2'
  | 'bag3'
  | 'aura';
export type BagEquipSlot = 'bag1' | 'bag2' | 'bag3';
export type RarityGrade = 1 | 2 | 3 | 4 | 5 | 6;

export interface ItemStatBonuses {
  hp?: number;
  mp?: number;
  stamina?: number;
  damageMin?: number;
  damageMax?: number;
  hpRegen?: number;
  mpRegen?: number;
  luck?: number;
  agility?: number;
  critDamage?: number; // percentage points, e.g. 15 => +15%
  critChance?: number; // percentage points, e.g. 5 => +5%
}

export interface InventoryItemDef {
  id: string;
  name: string;
  category: InventoryCategory;
  grade: RarityGrade;
  weight: number;
  valueCopper: number;
  maxStack: number;
  description: string;
  origin: string;
  pixels: Grid;
  sourceAssetId?: string;
  equipSlot?: EquipSlot | 'bag';
  auraStyle?: 'unstoppable' | 'weak';
  bagBonusSlots?: number;
  bagRank?: 'D' | 'C' | 'B' | 'A' | 'S';
  notForSale?: boolean;
  statBonuses?: ItemStatBonuses;
}

export interface InventorySlotEntry {
  itemId: string;
  quantity: number;
}

export const GRADE_META: Record<RarityGrade, { label: string; border: string; text: string; bg: string }> = {
  1: {
    label: 'Grado 1 · Común',
    border: '#68553b',
    text: '#b4bccb',
    bg: 'radial-gradient(circle at 50% 45%, #2b313d 0%, #171b22 72%, #101319 100%)',
  },
  2: {
    label: 'Grado 2 · Fino',
    border: '#68553b',
    text: '#86efac',
    bg: 'radial-gradient(circle at 50% 45%, #1e462e 0%, #13281c 72%, #0c1811 100%)',
  },
  3: {
    label: 'Grado 3 · Raro',
    border: '#68553b',
    text: '#93c5fd',
    bg: 'radial-gradient(circle at 50% 45%, #1b3d69 0%, #11243f 72%, #0a1424 100%)',
  },
  4: {
    label: 'Grado 4 · Épico',
    border: '#68553b',
    text: '#d8b4fe',
    bg: 'radial-gradient(circle at 50% 45%, #3d2266 0%, #22143a 72%, #130b21 100%)',
  },
  5: {
    label: 'Grado 5 · Legendario',
    border: '#68553b',
    text: '#fcd34d',
    bg: 'radial-gradient(circle at 50% 45%, #664212 0%, #36220a 72%, #1c1205 100%)',
  },
  6: {
    label: 'Rango S · Única',
    border: '#4f483d',
    text: '#fda4af',
    bg: 'radial-gradient(circle at 50% 45%, #7a1c3b 0%, #3a0d1e 72%, #1b050e 100%)',
  },
};

export const EQUIP_SLOT_LABELS: Record<EquipSlot, string> = {
  helmet: 'Casco',
  mask: 'Máscara',
  necklace: 'Collar',
  chest: 'Pechera',
  back: 'Espaldar',
  weaponMain: 'Principal',
  weaponOff: 'Secundaria',
  pants: 'Pantalón',
  boots: 'Botas',
  ring1: 'Anillo 1',
  ring2: 'Anillo 2',
  ring3: 'Anillo 3',
  ring4: 'Anillo 4',
  bag1: 'Bolsa 1',
  bag2: 'Bolsa 2',
  bag3: 'Bolsa 3',
  aura: 'Aura / Ki',
};

// =========================================================
// Pixel-art 32×32 icons for full RPG equipment & consumables
// =========================================================

function makePotionIcon(fill: string, light: string, dark: string): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 13, 4, 6, 3, '#a97745');
  fillRect(g, 14, 4, 4, 1, '#d6a972');
  fillRect(g, 12, 7, 8, 4, '#cbd5e1', 'crystal');
  fillRect(g, 13, 8, 6, 3, '#64748b', 'crystal');
  fillEllipse(g, 16, 19, 8.5, 8.2, '#e2e8f0', 'crystal');
  fillEllipse(g, 16, 19, 7.2, 6.8, '#1e293b', 'crystal');
  fillEllipse(g, 16, 20.5, 6.6, 5.4, fill, 'emissive');
  fillRect(g, 10, 17, 12, 3, fill, 'emissive');
  fillRect(g, 11, 16, 10, 2, light, 'emissive');
  fillEllipse(g, 16, 23.2, 5.2, 2.2, dark);
  fillRect(g, 11, 15, 2, 4, '#ffffff', 'emissive');
  px(g, 12, 19, '#e2e8f0', 'crystal');
  px(g, 18, 18, '#ffffff', 'emissive');
  addOutline(g, '#141720');
  return g;
}

function makeBreadIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 16, 18, 10.5, 6.5, '#b87635');
  fillEllipse(g, 16, 16, 9.8, 5.4, '#e0a255');
  fillEllipse(g, 15, 14.5, 7.5, 3.2, '#f2c47d');
  for (const sx of [11, 16, 21]) {
    px(g, sx, 13, '#8f5522');
    px(g, sx - 1, 14, '#8f5522');
    px(g, sx - 2, 15, '#c98840');
  }
  fillRect(g, 7, 21, 18, 2, '#7d471a');
  addOutline(g, '#1a120a');
  return g;
}

function makeBandageIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 16, 16, 8.5, 8.5, '#e8e0cf');
  fillEllipse(g, 16, 16, 6.2, 6.2, '#cfc4ae');
  fillEllipse(g, 16, 16, 3.6, 3.6, '#e8e0cf');
  fillRect(g, 16, 21, 10, 4, '#e8e0cf');
  fillRect(g, 16, 24, 10, 1, '#b8aa90');
  fillRect(g, 15, 12, 2, 8, '#c94a4a');
  fillRect(g, 12, 15, 8, 2, '#c94a4a');
  addOutline(g, '#1e1b18');
  return g;
}

function makeTorchIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let i = 0; i < 14; i++) {
    fillRect(g, 8 + i, 24 - i, 3, 3, i % 3 === 0 ? '#5c381a' : '#85552c');
    px(g, 8 + i, 24 - i, '#b07945');
  }
  fillRect(g, 18, 10, 7, 4, '#475569', 'metal');
  fillRect(g, 19, 10, 5, 1, '#94a3b8', 'metal');
  fillEllipse(g, 21, 7, 4.2, 4.8, '#f97316', 'emissive');
  fillEllipse(g, 21, 7.5, 2.8, 3.4, '#facc15', 'emissive');
  fillEllipse(g, 21, 8.5, 1.4, 1.8, '#fef9c3', 'emissive');
  addOutline(g, '#181412');
  return g;
}

function makeHelmetIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Plume crest
  fillEllipse(g, 16, 6, 3.2, 3, '#b91c1c');
  fillEllipse(g, 15, 5, 2, 1.6, '#ef4444');
  // Steel dome
  fillEllipse(g, 16, 15, 8.5, 8.5, '#64748b', 'metal');
  fillEllipse(g, 15, 14, 6.8, 6.8, '#94a3b8', 'metal');
  fillEllipse(g, 13.5, 11.5, 3, 2.4, '#e2e8f0', 'metal');
  // Cheek guards & visor
  fillRect(g, 8, 16, 16, 9, '#475569', 'metal');
  fillRect(g, 10, 17, 12, 3, '#0f172a', 'dark');
  fillRect(g, 15, 15, 2, 11, '#cbd5e1', 'metal'); // nasal bar
  fillRect(g, 10, 21, 12, 1, '#64748b', 'metal');
  // Rim highlight
  fillRect(g, 7, 15, 18, 2, '#cbd5e1', 'metal');
  addOutline(g, '#101319');
  return g;
}

function makeMaskIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Carved shadow/fox-like face disguise mask
  fillEllipse(g, 16, 17, 8.2, 9.2, '#d8d0c0');
  fillEllipse(g, 15, 16, 6.8, 7.6, '#f0e9da');
  // Pointed ear/crest tips
  fillRect(g, 8, 7, 4, 6, '#e8e0cf');
  fillRect(g, 9, 6, 2, 3, '#991b1b');
  fillRect(g, 20, 7, 4, 6, '#e8e0cf');
  fillRect(g, 21, 6, 2, 3, '#991b1b');
  // Crimson painted markings
  fillRect(g, 15, 10, 2, 5, '#b91c1c');
  fillRect(g, 10, 19, 3, 2, '#b91c1c');
  fillRect(g, 19, 19, 3, 2, '#b91c1c');
  // Narrow dark eye slits
  fillRect(g, 10, 14, 4, 2, '#111827', 'dark');
  fillRect(g, 18, 14, 4, 2, '#111827', 'dark');
  px(g, 12, 15, '#ef4444', 'emissive');
  px(g, 19, 15, '#ef4444', 'emissive');
  // Nose & mouth line
  px(g, 16, 20, '#334155');
  fillRect(g, 14, 22, 4, 1, '#334155');
  addOutline(g, '#141216');
  return g;
}

function makeNecklaceIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let i = 0; i < 8; i++) {
    px(g, 10 + Math.round(i * 0.6), 12 - i, '#cbd5e1', 'metal');
    px(g, 22 - Math.round(i * 0.6), 12 - i, '#94a3b8', 'metal');
  }
  fillRect(g, 14, 5, 4, 1, '#e2e8f0', 'metal');
  fillEllipse(g, 16, 19, 6.2, 7.2, '#e59a3a', 'gold');
  fillEllipse(g, 16, 19, 5, 6, '#b87624', 'gold');
  fillEllipse(g, 16, 19, 3.6, 4.4, '#38bdf8', 'crystal');
  fillEllipse(g, 15, 17.5, 1.8, 2.2, '#bae6fd', 'emissive');
  px(g, 15, 17, '#ffffff', 'emissive');
  addOutline(g, '#11151f');
  return g;
}

function makeChestplateIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Pauldrons
  fillEllipse(g, 7, 11, 4.5, 3.5, '#64748b', 'metal');
  fillEllipse(g, 25, 11, 4.5, 3.5, '#475569', 'metal');
  fillRect(g, 5, 9, 4, 1, '#cbd5e1', 'metal');
  fillRect(g, 23, 9, 4, 1, '#94a3b8', 'metal');
  // Steel cuirass
  fillRect(g, 9, 8, 14, 16, '#64748b', 'metal');
  fillRect(g, 9, 8, 7, 16, '#94a3b8', 'metal');
  fillRect(g, 10, 10, 5, 6, '#cbd5e1', 'metal');
  // Neck cutout
  fillRect(g, 13, 8, 6, 3, '#1e293b', 'dark');
  // Gold breast trim & center ridge
  fillRect(g, 15, 11, 2, 12, '#475569', 'metal');
  fillRect(g, 9, 21, 14, 2, '#e59a3a', 'gold');
  fillRect(g, 14, 20, 4, 4, '#f5c26b', 'gold');
  // Lower tasset skirt plates
  fillRect(g, 10, 23, 12, 3, '#475569', 'metal');
  fillRect(g, 15, 23, 2, 3, '#1e293b', 'dark');
  addOutline(g, '#0f131a');
  return g;
}

function makeBackCloakIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Draped noble backplate / cloak with brass shoulder clasps
  for (let y = 6; y <= 26; y++) {
    const t = (y - 6) / 20;
    const hw = Math.round(5 + t * 5.5);
    fillRect(g, 16 - hw, y, hw * 2 + 1, 1, y < 12 ? '#7f1d1d' : '#5c1414');
    fillRect(g, 16 - hw, y, Math.max(2, Math.floor(hw * 0.7)), 1, '#991b1b');
    // Vertical drapery folds
    if (y > 9) {
      px(g, 14, y, '#3f0d0d');
      px(g, 18, y, '#3f0d0d');
    }
  }
  // Ornate shoulder mantle & bronze clasps
  fillRect(g, 9, 6, 14, 3, '#b88332', 'gold');
  fillRect(g, 10, 6, 12, 1, '#f3c669', 'gold');
  fillRect(g, 10, 9, 3, 2, '#e59a3a', 'gold');
  fillRect(g, 19, 9, 3, 2, '#e59a3a', 'gold');
  // Bottom gold hem
  fillRect(g, 7, 25, 19, 2, '#b88332', 'gold');
  addOutline(g, '#140c0c');
  return g;
}

function makeIronSwordIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 6, 23, 3, 3, '#94a3b8', 'metal');
  for (let i = 0; i < 6; i++) {
    fillRect(g, 8 + i, 21 - i, 2, 2, i % 2 === 0 ? '#5c341d' : '#7f4a2a');
  }
  fillRect(g, 11, 13, 3, 3, '#64748b', 'metal');
  fillRect(g, 13, 15, 3, 3, '#94a3b8', 'metal');
  fillRect(g, 15, 17, 3, 3, '#64748b', 'metal');
  for (let i = 0; i < 12; i++) {
    const bx = 14 + i;
    const by = 15 - i;
    fillRect(g, bx, by, 3, 3, '#cbd5e1', 'metal');
    px(g, bx, by, '#f8fafc', 'metal');
    px(g, bx + 2, by + 2, '#64748b', 'metal');
  }
  px(g, 26, 3, '#ffffff', 'metal');
  addOutline(g, '#101319');
  return g;
}

function makeDaggerIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 7, 22, 3, 3, '#b88332', 'gold');
  for (let i = 0; i < 5; i++) fillRect(g, 9 + i, 20 - i, 2, 2, '#472c15');
  fillRect(g, 12, 14, 3, 3, '#e59a3a', 'gold');
  fillRect(g, 15, 17, 3, 3, '#b88332', 'gold');
  for (let i = 0; i < 8; i++) {
    fillRect(g, 15 + i, 15 - i, 3, 3, '#94a3b8', 'metal');
    px(g, 15 + i, 15 - i, '#f1f5f9', 'metal');
  }
  px(g, 23, 7, '#ffffff', 'metal');
  addOutline(g, '#101319');
  return g;
}

function makeOakShieldIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  for (let y = 6; y <= 25; y++) {
    const t = (y - 6) / 19;
    const hw = t < 0.55 ? 8 : Math.max(0, Math.round(8 * (1 - (t - 0.55) / 0.45)));
    fillRect(g, 16 - hw, y, hw * 2 + 1, 1, t < 0.5 ? '#7f552d' : '#634020');
    px(g, 16 - hw, y, '#94a3b8', 'metal');
    px(g, 16 + hw, y, '#475569', 'metal');
  }
  fillRect(g, 8, 6, 17, 2, '#94a3b8', 'metal');
  for (const lx of [12, 16, 20]) fillRect(g, lx, 8, 1, 14, '#472c15');
  fillEllipse(g, 16, 14, 3, 3, '#94a3b8', 'metal');
  fillEllipse(g, 15.5, 13.5, 1.5, 1.5, '#e2e8f0', 'metal');
  addOutline(g, '#121318');
  return g;
}

function makePantsIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Waist belt
  fillRect(g, 9, 6, 14, 3, '#472c15');
  fillRect(g, 14, 6, 4, 3, '#e59a3a', 'gold');
  // Legs
  fillRect(g, 9, 9, 14, 5, '#475569');
  fillRect(g, 9, 14, 6, 12, '#475569');
  fillRect(g, 9, 14, 3, 12, '#64748b');
  fillRect(g, 17, 14, 6, 12, '#334155');
  fillRect(g, 17, 14, 2, 12, '#475569');
  // Reinforced leather knee pads
  fillRect(g, 9, 18, 6, 3, '#7f552d');
  fillRect(g, 17, 18, 6, 3, '#634020');
  // Cuff trim
  fillRect(g, 9, 24, 6, 2, '#27303f');
  fillRect(g, 17, 24, 6, 2, '#1e2531');
  addOutline(g, '#0f131a');
  return g;
}

function makeBootsIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 17, 11, 5, 11, '#54351c');
  fillRect(g, 17, 19, 8, 4, '#472c15');
  fillRect(g, 17, 22, 8, 1, '#2a1c11');
  fillRect(g, 9, 10, 6, 12, '#7d512c');
  fillRect(g, 9, 19, 9, 4, '#6b4322');
  fillRect(g, 9, 10, 6, 2, '#a87446');
  fillRect(g, 9, 22, 9, 2, '#2a1c11');
  px(g, 14, 15, '#e59a3a', 'gold');
  addOutline(g, '#14100d');
  return g;
}

function makeRingIcon(band: string, bandLit: string, gem: string, gemLit: string): Grid {
  const g = createEmptyGrid(32, 32);
  // Ring band
  fillEllipse(g, 16, 18, 7.5, 6.8, band, 'metal');
  fillEllipse(g, 16, 17.5, 6.8, 6, bandLit, 'metal');
  // Inner hollow opening
  fillEllipse(g, 16, 18.5, 4.6, 3.8, '#000000', 'dark');
  for (let y = 14; y <= 23; y++) {
    for (let x = 11; x <= 21; x++) {
      if (g[y][x]?.color === '#000000') g[y][x] = null;
    }
  }
  // Crown gem setting
  fillEllipse(g, 16, 11, 3.6, 3.6, bandLit, 'gold');
  fillEllipse(g, 16, 10.5, 2.7, 2.7, gem, 'crystal');
  px(g, 15, 9.5, gemLit, 'emissive');
  px(g, 16, 9, '#ffffff', 'emissive');
  addOutline(g, '#101218');
  return g;
}

function makeAuraIcon(style: 'unstoppable' | 'weak'): Grid {
  const g = createEmptyGrid(32, 32);
  if (style === 'unstoppable') {
    // Blazing crimson-gold core representing overwhelming ki
    fillEllipse(g, 16, 16, 8.8, 8.8, '#991b1b', 'emissive');
    fillEllipse(g, 16, 16, 6.8, 6.8, '#ea580c', 'emissive');
    fillEllipse(g, 16, 16, 4.8, 4.8, '#facc15', 'emissive');
    fillEllipse(g, 16, 15.5, 2.6, 2.6, '#fef9c3', 'emissive');
    // Upward flaring flame wisps
    fillRect(g, 15, 5, 2, 4, '#f97316', 'emissive');
    px(g, 16, 4, '#fef08a', 'emissive');
    px(g, 10, 9, '#fb923c', 'emissive');
    px(g, 22, 9, '#fb923c', 'emissive');
    // Exact 8 bright static fallback particles around the rim (live orbit animates in UI!)
    const pts: [number, number, string][] = [
      [16, 3, '#fef08a'],
      [25, 7, '#fb923c'],
      [28, 16, '#fde047'],
      [25, 25, '#f97316'],
      [16, 28, '#fef08a'],
      [7, 25, '#fb923c'],
      [4, 16, '#fde047'],
      [7, 7, '#f97316'],
    ];
    for (const [x, y, c] of pts) px(g, x, y, c, 'emissive');
  } else {
    // Fragile pale fading core representing weak/exhausted ki
    fillEllipse(g, 16, 16, 6.2, 6.2, '#334155', 'crystal');
    fillEllipse(g, 16, 16, 4.2, 4.2, '#64748b', 'crystal');
    fillEllipse(g, 16, 15.5, 2.1, 2.1, '#cbd5e1', 'emissive');
    // Exact 8 dim static fallback particles
    const pts: [number, number][] = [
      [16, 5], [23, 8], [26, 16], [23, 24], [16, 27], [9, 24], [6, 16], [9, 8],
    ];
    for (const [x, y] of pts) px(g, x, y, '#94a3b8', 'crystal');
  }
  return g;
}

function makeBagIcon(
  body: string,
  light: string,
  dark: string,
  strap: string,
  clasp: string,
  magical = false
): Grid {
  const g = createEmptyGrid(32, 32);
  // Top handle / drawstring
  fillRect(g, 13, 5, 6, 3, strap);
  fillRect(g, 14, 6, 4, 2, '#0f131a');
  // Main rounded bag body
  fillEllipse(g, 16, 19, 9.2, 8.6, dark);
  fillEllipse(g, 16, 18.2, 8.5, 7.6, body);
  fillEllipse(g, 13.8, 16, 4.4, 4.4, light);
  // Top flap
  fillEllipse(g, 16, 12.2, 8.2, 4.2, strap);
  fillRect(g, 9, 11, 14, 3, body);
  fillRect(g, 10, 10, 12, 1, light);
  // Side pockets
  fillRect(g, 5, 16, 3, 7, dark);
  fillRect(g, 6, 17, 1, 5, light);
  fillRect(g, 24, 16, 3, 7, dark);
  // Straps & brass clasp
  fillRect(g, 11, 10, 2, 15, strap);
  fillRect(g, 19, 10, 2, 15, strap);
  fillRect(g, 14, 15, 4, 4, clasp, 'gold');
  px(g, 15, 16, '#fef9c3', 'emissive');
  // Magical glowing rune & floating sparkles
  if (magical) {
    fillEllipse(g, 16, 22, 3.2, 2.5, '#7c3aed', 'emissive');
    fillEllipse(g, 16, 22, 1.8, 1.4, '#e9d5ff', 'emissive');
    px(g, 6, 9, '#c084fc', 'emissive');
    px(g, 26, 8, '#f0abfc', 'emissive');
    px(g, 27, 13, '#a855f7', 'emissive');
    px(g, 5, 13, '#e9d5ff', 'emissive');
  }
  addOutline(g, '#100e0d');
  return g;
}

function getAssetPixels(id: string): Grid {
  const found = ALL_ASSETS.find((a) => a.id === id);
  if (found) return found.pixels as (SwordPixel | null)[][];
  return createEmptyGrid(32, 32);
}

export const INVENTORY_ITEMS: Record<string, InventoryItemDef> = {
  // === Equipo completo ===
  'gear-helmet': {
    id: 'gear-helmet',
    name: 'Casco de hierro',
    category: 'equipo',
    grade: 2,
    weight: 2.2,
    valueCopper: 55,
    maxStack: 1,
    description: 'Yelmo forjado con protector nasal y penacho carmesí.',
    origin: 'Herrería de Avalord',
    pixels: makeHelmetIcon(),
    equipSlot: 'helmet',
    statBonuses: { hp: 28, hpRegen: 0.4 },
  },
  'gear-mask': {
    id: 'gear-mask',
    name: 'Máscara sombría',
    category: 'equipo',
    grade: 3,
    weight: 0.4,
    valueCopper: 95,
    maxStack: 1,
    description: 'Disfraz tallado para la cara que oculta la identidad del portador.',
    origin: 'Gremio de ladrones o ruinas antiguas',
    pixels: makeMaskIcon(),
    equipSlot: 'mask',
    statBonuses: { agility: 4, critChance: 4 },
  },
  'gear-necklace': {
    id: 'gear-necklace',
    name: 'Collar de bruma',
    category: 'equipo',
    grade: 3,
    weight: 0.2,
    valueCopper: 120,
    maxStack: 1,
    description: 'Colgante frío con una gema celeste encontrada en la costa.',
    origin: 'Isla de Bruma',
    pixels: makeNecklaceIcon(),
    equipSlot: 'necklace',
    statBonuses: { mp: 35, mpRegen: 1.8, luck: 3 },
  },
  'gear-chest': {
    id: 'gear-chest',
    name: 'Pechera reforzada',
    category: 'equipo',
    grade: 2,
    weight: 6.5,
    valueCopper: 110,
    maxStack: 1,
    description: 'Coraza de acero y hombreras remachadas con hebilla de bronce.',
    origin: 'Herrería de Karzan',
    pixels: makeChestplateIcon(),
    equipSlot: 'chest',
    statBonuses: { hp: 62, stamina: 10 },
  },
  'gear-back': {
    id: 'gear-back',
    name: 'Espaldar carmesí',
    category: 'equipo',
    grade: 3,
    weight: 1.5,
    valueCopper: 85,
    maxStack: 1,
    description: 'Capa y espaldar pesado con broches dorados para proteger la espalda.',
    origin: 'Sastrería noble de Valdor',
    pixels: makeBackCloakIcon(),
    equipSlot: 'back',
    statBonuses: { hp: 20, agility: 3, critDamage: 10 },
  },
  'gear-iron-sword': {
    id: 'gear-iron-sword',
    name: 'Espada de hierro',
    category: 'equipo',
    grade: 1,
    weight: 2.4,
    valueCopper: 45,
    maxStack: 1,
    description: 'Arma principal equilibrada forjada en la Isla de Bruma.',
    origin: 'Herrería de inicio',
    pixels: makeIronSwordIcon(),
    equipSlot: 'weaponMain',
    statBonuses: { damageMin: 9, damageMax: 14, critChance: 3 },
  },
  'gear-oak-shield': {
    id: 'gear-oak-shield',
    name: 'Escudo de roble',
    category: 'equipo',
    grade: 2,
    weight: 3.1,
    valueCopper: 60,
    maxStack: 1,
    description: 'Arma secundaria defensiva de roble reforzado con hierro.',
    origin: 'Carpintería de Valdor',
    pixels: makeOakShieldIcon(),
    equipSlot: 'weaponOff',
    statBonuses: { hp: 30, hpRegen: 0.6 },
  },
  'gear-iron-dagger': {
    id: 'gear-iron-dagger',
    name: 'Daga de hierro',
    category: 'equipo',
    grade: 1,
    weight: 0.9,
    valueCopper: 30,
    maxStack: 1,
    description: 'Hoja ligera pensada como arma secundaria rápida.',
    origin: 'Mercaderes y contrabandistas',
    pixels: makeDaggerIcon(),
    equipSlot: 'weaponOff',
    statBonuses: { damageMin: 4, damageMax: 7, agility: 4, critChance: 6, critDamage: 12 },
  },
  'gear-pants': {
    id: 'gear-pants',
    name: 'Pantalones reforzados',
    category: 'equipo',
    grade: 1,
    weight: 1.8,
    valueCopper: 35,
    maxStack: 1,
    description: 'Pantalones de tela gruesa con rodilleras de cuero curtido.',
    origin: 'Curtiduría del pueblo',
    pixels: makePantsIcon(),
    equipSlot: 'pants',
    statBonuses: { hp: 20, stamina: 12 },
  },
  'gear-leather-boots': {
    id: 'gear-leather-boots',
    name: 'Botas de cuero',
    category: 'equipo',
    grade: 1,
    weight: 1.1,
    valueCopper: 25,
    maxStack: 1,
    description: 'Suela gruesa pensada para vados, caminos y montañas.',
    origin: 'Curtiduría del pueblo',
    pixels: makeBootsIcon(),
    equipSlot: 'boots',
    statBonuses: { agility: 5, stamina: 8 },
  },

  // === 4 Anillos equipables ===
  'gear-ring-ember': {
    id: 'gear-ring-ember',
    name: 'Anillo de brasa',
    category: 'equipo',
    grade: 3,
    weight: 0.1,
    valueCopper: 90,
    maxStack: 1,
    description: 'Sortija de oro con una brasa fundida en el engaste.',
    origin: 'Tierras Volcánicas',
    pixels: makeRingIcon('#b88332', '#f3c669', '#dc2626', '#fca5a5'),
    equipSlot: 'ring1',
    statBonuses: { damageMin: 3, damageMax: 5, critDamage: 12 },
  },
  'gear-ring-frost': {
    id: 'gear-ring-frost',
    name: 'Anillo de escarcha',
    category: 'equipo',
    grade: 3,
    weight: 0.1,
    valueCopper: 90,
    maxStack: 1,
    description: 'Aro de plata templada con cristal de la tundra.',
    origin: 'Tundra de Escarcha',
    pixels: makeRingIcon('#64748b', '#e2e8f0', '#0284c7', '#bae6fd'),
    equipSlot: 'ring2',
    statBonuses: { mp: 20, mpRegen: 1.1 },
  },
  'gear-ring-nature': {
    id: 'gear-ring-nature',
    name: 'Anillo de savia',
    category: 'equipo',
    grade: 4,
    weight: 0.1,
    valueCopper: 150,
    maxStack: 1,
    description: 'Anillo antiguo tallado con savia viva del Árbol Madre.',
    origin: 'Bosque antiguo',
    pixels: makeRingIcon('#6b5332', '#b89458', '#16a34a', '#bbf7d0'),
    equipSlot: 'ring3',
    statBonuses: { hpRegen: 1.5, luck: 4 },
  },
  'gear-ring-shadow': {
    id: 'gear-ring-shadow',
    name: 'Anillo de sombra',
    category: 'equipo',
    grade: 4,
    weight: 0.1,
    valueCopper: 165,
    maxStack: 1,
    description: 'Sortija oscura imbuida con esquirla de sombra.',
    origin: 'Ruinas antiguas',
    pixels: makeRingIcon('#334155', '#94a3b8', '#7c3aed', '#e9d5ff'),
    equipSlot: 'ring4',
    statBonuses: { agility: 3, critChance: 5, critDamage: 10 },
  },

  // === Bolsas mágicas y bolsillos exactos del documento (D / C / B / A / S) ===
  'bag-d-stitched': {
    id: 'bag-d-stitched',
    name: 'Bolsillo cosido',
    category: 'bolsa',
    grade: 1,
    bagRank: 'D',
    weight: 0.4,
    valueCopper: 50_000, // 5 Oro del Alba
    maxStack: 1,
    description:
      'Bolsillo básico (Rango D · Común). Añade 5 casillas separadas. Las tiendas lo recompran al 10% del precio.',
    origin: 'Tiendas de Valdor (5 Oro del Alba)',
    pixels: makeBagIcon('#7c4d2b', '#a87043', '#4d2f18', '#3c2411', '#d6a95c'),
    equipSlot: 'bag',
    bagBonusSlots: 5,
  },
  'bag-c-enchanted': {
    id: 'bag-c-enchanted',
    name: 'Bolsa encantada',
    category: 'bolsa',
    grade: 3,
    bagRank: 'C',
    weight: 0.6,
    valueCopper: 2_000_000, // 2 Cristales de Avalord
    maxStack: 1,
    description:
      'Bolsa mágica (Rango C · Rara). Añade 12 casillas separadas. En el Mercado Gris puede salir más barata, robada o maldita.',
    origin: 'Mercaderes arcanos (2 Cristales)',
    pixels: makeBagIcon('#2c5282', '#4c7fb8', '#1b3556', '#744210', '#f6c25b', true),
    equipSlot: 'bag',
    bagBonusSlots: 12,
    statBonuses: { mp: 10 },
  },
  'bag-b-dimensional': {
    id: 'bag-b-dimensional',
    name: 'Bolsa dimensional',
    category: 'bolsa',
    grade: 4,
    bagRank: 'B',
    weight: 0.4,
    valueCopper: 10_000_000, // 10 Cristales de Avalord
    maxStack: 1,
    description:
      'Bolsa de espacio plegado (Rango B · Épica). Añade 25 casillas separadas. Reventa en tienda: 10% del valor.',
    origin: 'Torre arcana o Mercado Gris (10 Cristales)',
    pixels: makeBagIcon('#5b21b6', '#8b5cf6', '#3b0764', '#b88332', '#fde047', true),
    equipSlot: 'bag',
    bagBonusSlots: 25,
    statBonuses: { mp: 15, luck: 2 },
  },
  'bag-a-eternal': {
    id: 'bag-a-eternal',
    name: 'Bolsa del Viajero Eterno',
    category: 'bolsa',
    grade: 5,
    bagRank: 'A',
    weight: 0.3,
    valueCopper: 100_000_000, // 1 Corona Antigua
    maxStack: 1,
    description:
      'Reliquia de carga masiva (Rango A · Legendaria). Añade 50 casillas separadas del inventario principal.',
    origin: 'Tesorería real o subasta (1 Corona Antigua)',
    pixels: makeBagIcon('#92400e', '#f59e0b', '#451a03', '#fde68a', '#fef08a', true),
    equipSlot: 'bag',
    bagBonusSlots: 50,
    statBonuses: { stamina: 10, luck: 4 },
  },
  'bag-s-bottomless': {
    id: 'bag-s-bottomless',
    name: 'Bolsa sin Fondo',
    category: 'bolsa',
    grade: 6,
    bagRank: 'S',
    weight: 0.1,
    valueCopper: 0,
    notForSale: true,
    maxStack: 1,
    description:
      'Artefacto único (Rango S · Única). Añade 100 casillas separadas. No se vende: solo cae de un jefe o misión oculta.',
    origin: 'Jefe final o misión oculta',
    pixels: makeBagIcon('#881337', '#e11d48', '#4c0519', '#f43f5e', '#fda4af', true),
    equipSlot: 'bag',
    bagBonusSlots: 100,
    statBonuses: { mp: 25, luck: 6, stamina: 12 },
  },

  // === Auras / Ki (8 partículas animadas: imparable o débil) ===
  'gear-aura-unstoppable': {
    id: 'gear-aura-unstoppable',
    name: 'Ki imparable',
    category: 'aura',
    grade: 5,
    weight: 0,
    valueCopper: 0,
    maxStack: 1,
    description: 'Aura ardiente de 8 partículas que envuelve al portador y lo hace ver imparable.',
    origin: 'Dominio interior y núcleos legendarios',
    pixels: makeAuraIcon('unstoppable'),
    equipSlot: 'aura',
    auraStyle: 'unstoppable',
    statBonuses: {
      damageMin: 8,
      damageMax: 12,
      hpRegen: 1.2,
      mpRegen: 1.4,
      critChance: 6,
      critDamage: 18,
      luck: 4,
    },
  },
  'gear-aura-weak': {
    id: 'gear-aura-weak',
    name: 'Ki débil',
    category: 'aura',
    grade: 1,
    weight: 0,
    valueCopper: 0,
    maxStack: 1,
    description: 'Aura tenue de 8 partículas apagadas cuando el portador luce frágil o agotado.',
    origin: 'Estado base sin entrenamiento',
    pixels: makeAuraIcon('weak'),
    equipSlot: 'aura',
    auraStyle: 'weak',
    statBonuses: {
      damageMin: -4,
      damageMax: -5,
      hpRegen: -0.5,
      mpRegen: -0.5,
      critChance: -3,
    },
  },

  // === Consumibles ===
  'cons-hp-potion': {
    id: 'cons-hp-potion',
    name: 'Poción de vida',
    category: 'consumibles',
    grade: 1,
    weight: 0.3,
    valueCopper: 50, // referencia oficial del doc: ~50 cobres
    maxStack: 10,
    description: 'Frasco rojo de hierbas frescas. Restaura salud rápidamente.',
    origin: 'Alquimista o cueva de bosque',
    pixels: makePotionIcon('#dc2626', '#f87171', '#7f1d1d'),
  },
  'cons-mp-potion': {
    id: 'cons-mp-potion',
    name: 'Elixir de maná',
    category: 'consumibles',
    grade: 2,
    weight: 0.3,
    valueCopper: 28,
    maxStack: 10,
    description: 'Esencia celeste destilada para recuperar energía mágica.',
    origin: 'Capillas de la Aurora y mercaderes',
    pixels: makePotionIcon('#2563eb', '#60a5fa', '#1e3a8a'),
  },
  'cons-bread': {
    id: 'cons-bread',
    name: 'Pan de camino',
    category: 'consumibles',
    grade: 1,
    weight: 0.2,
    valueCopper: 5,
    maxStack: 20,
    description: 'Hogaza rústica para recuperar fuerzas durante viajes largos.',
    origin: 'Posadas y aldeas de Valdor',
    pixels: makeBreadIcon(),
  },
  'cons-bandage': {
    id: 'cons-bandage',
    name: 'Vendas de lino',
    category: 'consumibles',
    grade: 1,
    weight: 0.1,
    valueCopper: 8,
    maxStack: 15,
    description: 'Rollo limpio de lino útil para detener hemorragias leves.',
    origin: 'Campamentos y curanderos',
    pixels: makeBandageIcon(),
  },
  'cons-torch': {
    id: 'cons-torch',
    name: 'Antorcha de resina',
    category: 'consumibles',
    grade: 1,
    weight: 0.5,
    valueCopper: 6,
    maxStack: 10,
    description: 'Indispensable para iluminar cuevas oscuras y ruinas antiguas.',
    origin: 'Fabricada con pino y carbón',
    pixels: makeTorchIcon(),
  },

  // === Minerales ===
  'mat-coal': {
    id: 'mat-coal',
    name: 'Carbón',
    category: 'minerales',
    grade: 1,
    weight: 0.4,
    valueCopper: 3,
    maxStack: 99,
    description: 'Combustible de las forjas y necesario para fundir metal.',
    origin: 'Casi todas las regiones',
    pixels: getAssetPixels('ore-coal'),
    sourceAssetId: 'ore-coal',
  },
  'mat-copper': {
    id: 'mat-copper',
    name: 'Cobre',
    category: 'minerales',
    grade: 1,
    weight: 0.5,
    valueCopper: 6,
    maxStack: 99,
    description: 'Sirve para acuñar moneda de cobre y objetos básicos.',
    origin: 'Colinas y costas',
    pixels: getAssetPixels('ore-copper'),
    sourceAssetId: 'ore-copper',
  },
  'mat-iron': {
    id: 'mat-iron',
    name: 'Hierro',
    category: 'minerales',
    grade: 1,
    weight: 0.6,
    valueCopper: 10,
    maxStack: 99,
    description: 'Mineral base para armas, armaduras y herrajes de inicio.',
    origin: 'Isla de Bruma y montañas',
    pixels: getAssetPixels('ore-iron'),
    sourceAssetId: 'ore-iron',
  },
  'mat-silver': {
    id: 'mat-silver',
    name: 'Plata',
    category: 'minerales',
    grade: 2,
    weight: 0.5,
    valueCopper: 25,
    maxStack: 99,
    description: 'Moneda de plata y armas eficaces contra demonios y no muertos.',
    origin: 'Montañas y ruinas',
    pixels: getAssetPixels('ore-silver'),
    sourceAssetId: 'ore-silver',
  },
  'mat-gold': {
    id: 'mat-gold',
    name: 'Oro',
    category: 'minerales',
    grade: 3,
    weight: 0.7,
    valueCopper: 60,
    maxStack: 99,
    description: 'Moneda de oro, joyas y accesorios de alto valor.',
    origin: 'Cuevas profundas y ríos',
    pixels: getAssetPixels('ore-gold'),
    sourceAssetId: 'ore-gold',
  },
  'mat-avalord-crystal': {
    id: 'mat-avalord-crystal',
    name: 'Cristal de Avalord',
    category: 'minerales',
    grade: 5,
    weight: 0.2,
    valueCopper: 1_000_000, // 1 Cristal de Avalord oficial
    maxStack: 20,
    description: 'La moneda más rara del mundo y base de núcleos de poder.',
    origin: 'Cuevas de cristal bajo las ciudades antiguas',
    pixels: getAssetPixels('ore-avalord-crystal'),
    sourceAssetId: 'ore-avalord-crystal',
  },

  // === Madera ===
  'wood-pine': {
    id: 'wood-pine',
    name: 'Pino',
    category: 'madera',
    grade: 1,
    weight: 0.2,
    valueCopper: 2,
    maxStack: 99,
    description: 'Madera común para tablones, flechas y estructuras simples.',
    origin: 'Casi todas las regiones',
    pixels: getAssetPixels('wood-pine'),
    sourceAssetId: 'wood-pine',
  },
  'wood-oak': {
    id: 'wood-oak',
    name: 'Roble',
    category: 'madera',
    grade: 2,
    weight: 0.3,
    valueCopper: 5,
    maxStack: 99,
    description: 'Madera firme usada en puentes, escudos y empuñaduras.',
    origin: 'Campos de Valdor',
    pixels: getAssetPixels('wood-oak'),
    sourceAssetId: 'wood-oak',
  },

  // === Núcleos mágicos ===
  'core-fire': {
    id: 'core-fire',
    name: 'Brasa fundida',
    category: 'nucleos',
    grade: 3,
    weight: 0.2,
    valueCopper: 140,
    maxStack: 10,
    description: 'Núcleo elemental de fuego listo para encantamientos.',
    origin: 'Tierras Volcánicas y jefes de fuego',
    pixels: getAssetPixels('core-fire'),
    sourceAssetId: 'core-fire',
  },
  'core-ice': {
    id: 'core-ice',
    name: 'Corazón de escarcha',
    category: 'nucleos',
    grade: 3,
    weight: 0.2,
    valueCopper: 140,
    maxStack: 10,
    description: 'Núcleo elemental de hielo que nunca se derrite.',
    origin: 'Tundra de Escarcha',
    pixels: getAssetPixels('core-ice'),
    sourceAssetId: 'core-ice',
  },
  'core-nature': {
    id: 'core-nature',
    name: 'Savia viva',
    category: 'nucleos',
    grade: 4,
    weight: 0.1,
    valueCopper: 210,
    maxStack: 10,
    description: 'Núcleo orgánico de raíces y curación natural.',
    origin: 'Bosque antiguo y Árbol Madre',
    pixels: getAssetPixels('core-nature'),
    sourceAssetId: 'core-nature',
  },
  'core-portal': {
    id: 'core-portal',
    name: 'Fragmento de portal',
    category: 'nucleos',
    grade: 4,
    weight: 0.1,
    valueCopper: 260,
    maxStack: 10,
    description: 'Esquirla dimensional que vibra cerca de arcos rotos.',
    origin: 'Ruinas con portales rotos',
    pixels: getAssetPixels('core-portal'),
    sourceAssetId: 'core-portal',
  },
};

export const BAG_SIZE = 30; // 6 × 5 grid

export function createInitialBag(): (InventorySlotEntry | null)[] {
  const slots: (InventorySlotEntry | null)[] = Array.from({ length: BAG_SIZE }, () => null);
  const starter: InventorySlotEntry[] = [
    { itemId: 'gear-iron-dagger', quantity: 1 },
    { itemId: 'gear-aura-weak', quantity: 1 },
    { itemId: 'bag-b-dimensional', quantity: 1 },
    { itemId: 'bag-a-eternal', quantity: 1 },
    { itemId: 'bag-s-bottomless', quantity: 1 },
    { itemId: 'cons-hp-potion', quantity: 4 },
    { itemId: 'cons-mp-potion', quantity: 2 },
    { itemId: 'cons-bread', quantity: 6 },
    { itemId: 'cons-bandage', quantity: 5 },
    { itemId: 'cons-torch', quantity: 3 },
    { itemId: 'mat-coal', quantity: 12 },
    { itemId: 'mat-copper', quantity: 8 },
    { itemId: 'mat-iron', quantity: 10 },
    { itemId: 'mat-silver', quantity: 4 },
    { itemId: 'mat-gold', quantity: 2 },
    { itemId: 'mat-avalord-crystal', quantity: 1 },
    { itemId: 'wood-pine', quantity: 24 },
    { itemId: 'wood-oak', quantity: 10 },
    { itemId: 'core-fire', quantity: 1 },
    { itemId: 'core-ice', quantity: 1 },
    { itemId: 'core-nature', quantity: 2 },
    { itemId: 'core-portal', quantity: 1 },
  ];
  starter.forEach((entry, idx) => {
    slots[idx] = entry;
  });
  return slots;
}

export function createInitialPouches(
  equipped: Record<EquipSlot, string | null>
): Record<BagEquipSlot, (InventorySlotEntry | null)[]> {
  const make = (slot: BagEquipSlot, seeds: InventorySlotEntry[]) => {
    const id = equipped[slot];
    const size = id ? INVENTORY_ITEMS[id]?.bagBonusSlots ?? 0 : 0;
    const arr: (InventorySlotEntry | null)[] = Array.from({ length: size }, () => null);
    seeds.forEach((entry, idx) => {
      if (idx < size) arr[idx] = entry;
    });
    return arr;
  };
  return {
    bag1: make('bag1', [
      { itemId: 'cons-hp-potion', quantity: 2 },
      { itemId: 'cons-torch', quantity: 1 },
    ]),
    bag2: make('bag2', [
      { itemId: 'mat-iron', quantity: 6 },
      { itemId: 'mat-gold', quantity: 1 },
      { itemId: 'core-fire', quantity: 1 },
    ]),
    bag3: make('bag3', []),
  };
}

export function createInitialEquipped(): Record<EquipSlot, string | null> {
  return {
    helmet: 'gear-helmet',
    mask: 'gear-mask',
    necklace: 'gear-necklace',
    chest: 'gear-chest',
    back: 'gear-back',
    weaponMain: 'gear-iron-sword',
    weaponOff: 'gear-oak-shield',
    pants: 'gear-pants',
    boots: 'gear-leather-boots',
    ring1: 'gear-ring-ember',
    ring2: 'gear-ring-frost',
    ring3: 'gear-ring-nature',
    ring4: 'gear-ring-shadow',
    bag1: 'bag-d-stitched',
    bag2: 'bag-c-enchanted',
    bag3: null,
    aura: 'gear-aura-unstoppable',
  };
}

export interface PlayerStatusSummary {
  level: number;
  xpCurrent: number;
  xpMax: number;
  hpCurrent: number;
  hpMax: number;
  mpCurrent: number;
  mpMax: number;
  staminaCurrent: number;
  staminaMax: number;
  damageMin: number;
  damageMax: number;
  hpRegen: number;
  mpRegen: number;
  luck: number;
  agility: number;
  critDamage: number;
  critChance: number;
}

export interface ActiveBuff {
  id: string;
  label: string;
  detail: string;
  duration: string;
  tone: 'buff' | 'debuff' | 'neutral';
  iconKey: 'flame' | 'droplet' | 'wind' | 'shield' | 'sparkles' | 'weak';
}

export function computePlayerStatus(equipped: Record<EquipSlot, string | null>): {
  status: PlayerStatusSummary;
  buffs: ActiveBuff[];
} {
  let hpMax = 120;
  let mpMax = 90;
  let staminaMax = 75;
  let damageMin = 8;
  let damageMax = 12;
  let hpRegen = 1.2;
  let mpRegen = 2.0;
  let luck = 6;
  let agility = 8;
  let critDamage = 140;
  let critChance = 8;

  for (const itemId of Object.values(equipped)) {
    if (!itemId) continue;
    const def = INVENTORY_ITEMS[itemId];
    const b = def?.statBonuses;
    if (!b) continue;
    hpMax += b.hp ?? 0;
    mpMax += b.mp ?? 0;
    staminaMax += b.stamina ?? 0;
    damageMin += b.damageMin ?? 0;
    damageMax += b.damageMax ?? 0;
    hpRegen += b.hpRegen ?? 0;
    mpRegen += b.mpRegen ?? 0;
    luck += b.luck ?? 0;
    agility += b.agility ?? 0;
    critDamage += b.critDamage ?? 0;
    critChance += b.critChance ?? 0;
  }

  hpMax = Math.max(40, Math.round(hpMax));
  mpMax = Math.max(20, Math.round(mpMax));
  staminaMax = Math.max(40, Math.round(staminaMax));
  damageMin = Math.max(1, Math.round(damageMin));
  damageMax = Math.max(damageMin + 1, Math.round(damageMax));
  hpRegen = Math.max(0.2, Math.round(hpRegen * 10) / 10);
  mpRegen = Math.max(0.2, Math.round(mpRegen * 10) / 10);
  luck = Math.max(1, Math.round(luck));
  agility = Math.max(1, Math.round(agility));
  critDamage = Math.max(110, Math.round(critDamage));
  critChance = Math.max(1, Math.min(95, Math.round(critChance)));

  const buffs: ActiveBuff[] = [
    {
      id: 'buff-vigor',
      label: 'Vigor del camino',
      detail: '+1.2 regen. vida',
      duration: '12m',
      tone: 'buff',
      iconKey: 'droplet',
    },
    {
      id: 'buff-haste',
      label: 'Paso ágil',
      detail: '+4 agilidad',
      duration: '4m 30s',
      tone: 'buff',
      iconKey: 'wind',
    },
  ];

  const auraDef = equipped.aura ? INVENTORY_ITEMS[equipped.aura] : null;
  if (auraDef?.auraStyle === 'unstoppable') {
    buffs.unshift({
      id: 'buff-ki-strong',
      label: 'Ki imparable',
      detail: '+Daño y crítico',
      duration: 'Activo',
      tone: 'buff',
      iconKey: 'flame',
    });
  } else if (auraDef?.auraStyle === 'weak') {
    buffs.unshift({
      id: 'debuff-ki-weak',
      label: 'Ki debilitado',
      detail: '-Daño y regen.',
      duration: 'Activo',
      tone: 'debuff',
      iconKey: 'weak',
    });
  }

  if (equipped.ring3) {
    buffs.push({
      id: 'buff-sap',
      label: 'Savia viva',
      detail: 'Regen. pasiva',
      duration: 'Permanente',
      tone: 'neutral',
      iconKey: 'sparkles',
    });
  }

  return {
    status: {
      level: 25,
      xpCurrent: 1240,
      xpMax: 2500,
      hpCurrent: Math.round(hpMax * 0.88),
      hpMax,
      mpCurrent: Math.round(mpMax * 0.75),
      mpMax,
      staminaCurrent: Math.round(staminaMax * 0.9),
      staminaMax,
      damageMin,
      damageMax,
      hpRegen,
      mpRegen,
      luck,
      agility,
      critDamage,
      critChance,
    },
    buffs,
  };
}
