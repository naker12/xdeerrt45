import { addOutline, createEmptyGrid, fillEllipse, fillRect, px, type Grid } from './avalordStructures';
import type { RarityGrade } from './inventoryItems';

// =========================================================
// 5 Monedas oficiales de Avalord (cada una ×100 la anterior)
// =========================================================

export type CurrencyId = 'copper' | 'silver' | 'gold' | 'crystal' | 'crown';

export interface CurrencyDef {
  id: CurrencyId;
  name: string;
  short: string;
  copperValue: number;
  color: string;
  ring: string;
}

export const AVALORD_CURRENCIES: CurrencyDef[] = [
  {
    id: 'copper',
    name: 'Cobre de Bruma',
    short: 'Cobre',
    copperValue: 1,
    color: '#c97b42',
    ring: '#7c431f',
  },
  {
    id: 'silver',
    name: 'Plata de Valdor',
    short: 'Plata',
    copperValue: 100,
    color: '#cbd5e1',
    ring: '#64748b',
  },
  {
    id: 'gold',
    name: 'Oro del Alba',
    short: 'Oro',
    copperValue: 10_000,
    color: '#facc15',
    ring: '#a16207',
  },
  {
    id: 'crystal',
    name: 'Cristal de Avalord',
    short: 'Cristal',
    copperValue: 1_000_000,
    color: '#38bdf8',
    ring: '#0369a1',
  },
  {
    id: 'crown',
    name: 'Corona Antigua',
    short: 'Corona',
    copperValue: 100_000_000,
    color: '#fda4af',
    ring: '#9f1239',
  },
];

export const INITIAL_WALLET: Record<CurrencyId, number> = {
  copper: 48,
  silver: 16,
  gold: 7,
  crystal: 2,
  crown: 1,
};

export function formatAvalordPrice(copper: number, notForSale?: boolean): string {
  if (notForSale) return 'No se vende';
  if (copper <= 0) return 'Sin valor';
  const ordered = [...AVALORD_CURRENCIES].reverse();
  let remaining = Math.floor(copper);
  const parts: string[] = [];
  for (const c of ordered) {
    if (remaining >= c.copperValue) {
      const qty = Math.floor(remaining / c.copperValue);
      remaining -= qty * c.copperValue;
      parts.push(`${qty} ${c.short}`);
    }
    if (parts.length === 2) break;
  }
  return parts.join(' · ') || `${copper} Cobre`;
}

// =========================================================
// Pixel-art icons for Grimorios, Doma, Contratos & Cartas
// =========================================================

function makeGrimoireIcon(cover: string, light: string, dark: string, sigil: string): Grid {
  const g = createEmptyGrid(32, 32);
  // Book spine & pages
  fillRect(g, 7, 5, 18, 22, dark);
  fillRect(g, 8, 5, 16, 20, cover);
  fillRect(g, 8, 5, 3, 20, light); // spine highlight
  fillRect(g, 9, 24, 15, 2, '#e8dcc5'); // page edge bottom
  fillRect(g, 24, 7, 2, 18, '#d6c8ad'); // page edge side
  // Brass corner clasps
  fillRect(g, 21, 5, 3, 3, '#e59a3a', 'gold');
  fillRect(g, 21, 22, 3, 3, '#e59a3a', 'gold');
  // Glowing sigil emblem on cover
  fillEllipse(g, 16.5, 14.5, 4.2, 4.8, sigil, 'emissive');
  fillEllipse(g, 16.5, 14.5, 2.2, 2.6, '#fef9c3', 'emissive');
  fillRect(g, 16, 9, 1, 11, '#fef08a', 'emissive');
  addOutline(g, '#100c14');
  return g;
}

function makeBaitIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 9, 10, 14, 14, '#7f4f2b');
  fillEllipse(g, 16, 17, 7, 6, '#b86446');
  fillEllipse(g, 15, 15.5, 5, 4, '#d97a57');
  fillRect(g, 12, 16, 8, 2, '#f5d0a9');
  fillRect(g, 15, 6, 2, 6, '#94a3b8', 'metal');
  px(g, 16, 5, '#e2e8f0', 'metal');
  addOutline(g, '#140f0c');
  return g;
}

function makeRopeIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 16, 16, 9.5, 8.5, '#8f6938');
  fillEllipse(g, 16, 16, 7.2, 6.2, '#b88b50');
  fillEllipse(g, 16, 16, 4.4, 3.6, '#141821');
  for (let y = 12; y <= 20; y++) {
    for (let x = 11; x <= 21; x++) {
      if (g[y][x]?.color === '#141821') g[y][x] = null;
    }
  }
  // Diagonal rope knots
  fillRect(g, 9, 12, 3, 2, '#d8b47c');
  fillRect(g, 19, 11, 3, 2, '#d8b47c');
  fillRect(g, 10, 19, 3, 2, '#d8b47c');
  fillRect(g, 19, 19, 3, 2, '#6b4d27');
  fillRect(g, 15, 22, 10, 3, '#b88b50');
  addOutline(g, '#17110a');
  return g;
}

function makeSaltIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Cloth sack of purifying salt
  fillEllipse(g, 16, 19, 8.5, 7.5, '#cbd5e1');
  fillEllipse(g, 15, 18, 6.5, 5.5, '#f1f5f9');
  fillRect(g, 12, 9, 8, 4, '#cbd5e1');
  fillRect(g, 11, 11, 10, 2, '#b88332', 'gold');
  fillRect(g, 13, 14, 6, 3, '#38bdf8', 'crystal');
  px(g, 16, 15, '#ffffff', 'emissive');
  addOutline(g, '#101620');
  return g;
}

function makeContractIcon(): Grid {
  const g = createEmptyGrid(32, 32);
  // Rolled glowing parchment scroll
  fillRect(g, 9, 6, 14, 20, '#e5d3b3');
  fillRect(g, 9, 6, 3, 20, '#f3e7d0');
  fillRect(g, 7, 6, 18, 3, '#b88332', 'gold');
  fillRect(g, 7, 23, 18, 3, '#b88332', 'gold');
  // Rune lines
  fillRect(g, 12, 11, 8, 1, '#5b21b6');
  fillRect(g, 12, 14, 7, 1, '#5b21b6');
  // Wax seal
  fillEllipse(g, 18, 19, 3.2, 3.2, '#b91c1c');
  px(g, 17, 18, '#fca5a5', 'emissive');
  addOutline(g, '#140f0c');
  return g;
}

function makeChartFragmentIcon(tint: string, lit: string): Grid {
  const g = createEmptyGrid(32, 32);
  // Torn nautical map fragment
  fillRect(g, 8, 7, 16, 18, '#d4bd91');
  fillRect(g, 10, 6, 11, 2, '#e6d3ae');
  fillRect(g, 10, 24, 12, 2, '#b89f72');
  // Tear notches
  g[7][23] = null;
  g[8][23] = null;
  g[24][8] = null;
  g[16][23] = null;
  // Sea ink & glowing marker
  fillRect(g, 10, 10, 8, 5, '#3b6a8a');
  fillRect(g, 11, 17, 9, 4, '#2f5875');
  px(g, 18, 12, tint, 'emissive');
  px(g, 17, 12, lit, 'emissive');
  fillEllipse(g, 15, 19, 2.2, 2.2, tint, 'emissive');
  px(g, 15, 19, '#fef9c3', 'emissive');
  addOutline(g, '#17120c');
  return g;
}

// =========================================================
// Grimorios (Ataque, Refuerzo, Apoyo, Defensa)
// =========================================================

export interface GrimoireItem {
  id: string;
  name: string;
  type: 'Ataque' | 'Refuerzo' | 'Apoyo' | 'Defensa';
  grade: RarityGrade;
  activeExample: string;
  passiveExample: string;
  scope: string;
  compatible: string;
  valueCopper: number;
  origin: string;
  description: string;
  pixels: Grid;
}

export const GRIMOIRE_ITEMS: GrimoireItem[] = [
  {
    id: 'grim-attack',
    name: 'Grimorio de Ataque',
    type: 'Ataque',
    grade: 3,
    activeExample: 'Tajo de fuego',
    passiveExample: 'Golpes críticos más frecuentes',
    scope: 'Individual o en área',
    compatible: 'Soldado, Cazadora, Bestias ofensivas',
    valueCopper: 20_000,
    origin: 'Forja de Karzan o cofres de ruina',
    description: 'Enseña una habilidad ofensiva a un compañero o mascota y se gasta al usarlo.',
    pixels: makeGrimoireIcon('#991b1b', '#dc2626', '#450a0a', '#fb923c'),
  },
  {
    id: 'grim-boost',
    name: 'Grimorio de Refuerzo',
    type: 'Refuerzo',
    grade: 3,
    activeExample: 'Grito de guerra',
    passiveExample: 'Aura de valor (+ataque siempre)',
    scope: 'Individual o en área',
    compatible: 'Soldado veterano, Líderes',
    valueCopper: 20_000,
    origin: 'Fortalezas de Nerhim y Valdor',
    description: 'Potencia el ataque del equipo. Se consume al aprender la habilidad.',
    pixels: makeGrimoireIcon('#b45309', '#f59e0b', '#451a03', '#fde047'),
  },
  {
    id: 'grim-support',
    name: 'Grimorio de Apoyo',
    type: 'Apoyo',
    grade: 4,
    activeExample: 'Luz sanadora',
    passiveExample: 'Rezo constante (regen. de vida)',
    scope: 'Individual o en área',
    compatible: 'Sacerdotisa, Espíritus, Joven elfo',
    valueCopper: 35_000,
    origin: 'Iglesia de la Aurora o Árbol Madre',
    description: 'Enseña curación y sustento. Un soldado no puede aprender rezos de curación.',
    pixels: makeGrimoireIcon('#166534', '#22c55e', '#052e16', '#86efac'),
  },
  {
    id: 'grim-defense',
    name: 'Grimorio de Defensa',
    type: 'Defensa',
    grade: 3,
    activeExample: 'Escudo de piedra',
    passiveExample: 'Piel de hierro (-daño recibido)',
    scope: 'Individual o en área',
    compatible: 'Soldado veterano, Bestias resistentes',
    valueCopper: 20_000,
    origin: 'Mercaderes de la capital',
    description: 'Refuerza la resistencia física del aliado elegido. Se gasta al leerlo.',
    pixels: makeGrimoireIcon('#1e40af', '#3b82f6', '#172554', '#93c5fd'),
  },
];

// =========================================================
// Doma, contratos y fragmentos de carta náutica (Ciudad Hundida)
// =========================================================

export interface SpecialItem {
  id: string;
  name: string;
  kind: 'Doma' | 'Contrato' | 'Carta náutica';
  grade: RarityGrade;
  quantity?: number;
  collected?: boolean;
  valueCopper: number;
  origin: string;
  description: string;
  pixels: Grid;
}

export const TAMING_AND_VOYAGE_ITEMS: SpecialItem[] = [
  {
    id: 'tame-bait',
    name: 'Cebo de bestia',
    kind: 'Doma',
    grade: 1,
    quantity: 6,
    valueCopper: 150,
    origin: 'Aldeas campesinas de Valdor',
    description: 'Se usa tras debilitar a animales o bestias para intentar domarlos (rango D–C).',
    pixels: makeBaitIcon(),
  },
  {
    id: 'tame-rope',
    name: 'Cuerda reforzada',
    kind: 'Doma',
    grade: 2,
    quantity: 3,
    valueCopper: 600,
    origin: 'Puertos y mercaderes',
    description: 'Sirve para asegurar bestias fuertes y criaturas de peligro bajo o medio.',
    pixels: makeRopeIcon(),
  },
  {
    id: 'tame-salt',
    name: 'Sal purificadora',
    kind: 'Doma',
    grade: 3,
    quantity: 2,
    valueCopper: 2_500,
    origin: 'Capillas de la Aurora',
    description: 'Necesaria para calmar espíritus o monstruos hostiles antes de un vínculo.',
    pixels: makeSaltIcon(),
  },
  {
    id: 'tame-contract',
    name: 'Contrato de espíritu',
    kind: 'Contrato',
    grade: 4,
    quantity: 1,
    valueCopper: 150_000,
    origin: 'Altares antiguos y pruebas',
    description: 'Permite pactar con espíritus y monstruos poderosos (peligro A) tras superar su prueba.',
    pixels: makeContractIcon(),
  },
  {
    id: 'chart-1',
    name: 'Carta náutica I · Ceniza',
    kind: 'Carta náutica',
    grade: 5,
    collected: true,
    valueCopper: 0,
    origin: 'Faraón de las Dunas',
    description: 'Primer fragmento de la carta náutica. Reúne los cinco para abrir la Ciudad Hundida.',
    pixels: makeChartFragmentIcon('#f97316', '#fde047'),
  },
  {
    id: 'chart-2',
    name: 'Carta náutica II · Escarcha',
    kind: 'Carta náutica',
    grade: 5,
    collected: true,
    valueCopper: 0,
    origin: 'Reina de la Ventisca',
    description: 'Segundo fragmento de la carta náutica. Se une a los demás para revelar la ruta.',
    pixels: makeChartFragmentIcon('#38bdf8', '#bae6fd'),
  },
  {
    id: 'chart-3',
    name: 'Carta náutica III · Volcán',
    kind: 'Carta náutica',
    grade: 5,
    collected: false,
    valueCopper: 0,
    origin: 'Dragón Ceniciento',
    description: 'Fragmento aún sin obtener. Lo guarda el jefe regional de las Tierras Volcánicas.',
    pixels: makeChartFragmentIcon('#64748b', '#94a3b8'),
  },
  {
    id: 'chart-4',
    name: 'Carta náutica IV · Cristal',
    kind: 'Carta náutica',
    grade: 5,
    collected: false,
    valueCopper: 0,
    origin: 'Guardián de la Selva',
    description: 'Fragmento aún sin obtener. Lo protege la Selva de Cristal.',
    pixels: makeChartFragmentIcon('#64748b', '#94a3b8'),
  },
  {
    id: 'chart-5',
    name: 'Carta náutica V · Abismo',
    kind: 'Carta náutica',
    grade: 6,
    collected: false,
    valueCopper: 0,
    origin: 'Kraken de Avalord',
    description: 'Último fragmento necesario para completar la carta de la Ciudad Hundida.',
    pixels: makeChartFragmentIcon('#64748b', '#94a3b8'),
  },
];

// =========================================================
// Compañeros temporales (hasta 2) y Mascota / Espíritu (1)
// =========================================================

export interface CompanionProfile {
  id: string;
  name: string;
  role: string;
  kind: 'Compañero' | 'Mascota / Espíritu';
  rarityLabel: string;
  dangerRank?: string;
  level: number;
  hp: string;
  mp: string;
  attack: number;
  defense: number;
  affinity: number;
  bagSlots: number;
  bagUsed: number;
  gear: { slot: string; name: string }[];
  actives: string[];
  passives: string[];
  note: string;
}

export const COMPANION_PROFILES: CompanionProfile[] = [
  {
    id: 'comp-soldier',
    name: 'Soldado veterano',
    role: 'Reino de Valdor',
    kind: 'Compañero',
    rarityLabel: 'Temporal',
    level: 24,
    hp: '290 / 310',
    mp: '60 / 80',
    attack: 28,
    defense: 34,
    affinity: 72,
    bagSlots: 12,
    bagUsed: 4,
    gear: [
      { slot: 'Arma', name: 'Alabarda de hierro' },
      { slot: 'Armadura', name: 'Malla de guardia' },
      { slot: 'Accesorio', name: 'Bolsillo cosido' },
    ],
    actives: ['Grito de guerra', 'Escudo de piedra'],
    passives: ['Piel de hierro', 'Ranura libre'],
    note: 'Sube tu defensa temporalmente tras sus consejos. No aprende rezos de curación.',
  },
  {
    id: 'comp-priestess',
    name: 'Sacerdotisa de la Aurora',
    role: 'Iglesia de la Aurora',
    kind: 'Compañero',
    rarityLabel: 'Temporal',
    level: 23,
    hp: '195 / 210',
    mp: '180 / 220',
    attack: 14,
    defense: 18,
    affinity: 58,
    bagSlots: 12,
    bagUsed: 3,
    gear: [
      { slot: 'Arma', name: 'Báculo de aurora' },
      { slot: 'Armadura', name: 'Túnica de lino' },
      { slot: 'Accesorio', name: 'Medallón solar' },
    ],
    actives: ['Luz sanadora', 'Ranura libre'],
    passives: ['Rezo constante', 'Ranura libre'],
    note: 'Cura en combate; su afinidad baja si ayudas a un demonio.',
  },
  {
    id: 'pet-wolf',
    name: 'Lobo de escarcha',
    role: 'Bestia · Montura ligera',
    kind: 'Mascota / Espíritu',
    rarityLabel: 'Rara (+30%)',
    dangerRank: 'C · Riesgo bajo',
    level: 22,
    hp: '240 / 240',
    mp: '55 / 70',
    attack: 31,
    defense: 20,
    affinity: 84,
    bagSlots: 5,
    bagUsed: 2,
    gear: [
      { slot: 'Montura', name: 'Silla de tundra' },
      { slot: 'Ligero', name: 'Collar rúnico' },
      { slot: 'Bolsillo', name: 'Bolsillo cosido' },
    ],
    actives: ['Mordida helada', 'Ranura libre'],
    passives: ['Paso sobre hielo', 'Ranura libre'],
    note: 'Conseguido por doma. Puede llevar un bolsillo pequeño y ayudarte a cruzar la nieve.',
  },
];
