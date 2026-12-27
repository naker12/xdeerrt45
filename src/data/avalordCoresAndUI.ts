import type { SwordPreset } from '../types/sword';
import {
  type Grid,
  addOutline,
  buildAsset,
  createEmptyGrid,
  fillEllipse,
  fillRect,
  px,
} from './avalordStructures';

// =========================================================
// 1. GLOBOS DE DIÁLOGO RPG (4 sprites 32×32 px)
// =========================================================

function drawBubbleBase(bg: string, shade: string, outline: string): Grid {
  const g = createEmptyGrid(32, 32);
  fillRect(g, 5, 7, 22, 16, bg);
  fillRect(g, 4, 9, 24, 12, bg);
  // Soft inner bevel shadow
  fillRect(g, 5, 21, 22, 2, shade);
  fillRect(g, 4, 20, 24, 1, shade);
  // Crisp speech tail bottom-left
  fillRect(g, 9, 22, 5, 3, bg);
  fillRect(g, 8, 25, 4, 2, bg);
  fillRect(g, 7, 27, 2, 1, shade);
  addOutline(g, outline);
  return g;
}

function makeDialogNormal(): Grid {
  const g = drawBubbleBase('#faf4e4', '#dfd2b4', '#261e18');
  // Animated-look 3 ellipsis dots in warm dark ink
  for (const dx of [10, 15, 20]) {
    fillRect(g, dx, 14, 3, 3, '#3b2e24');
    px(g, dx, 14, '#594637');
  }
  return g;
}

function makeDialogAlert(): Grid {
  const g = drawBubbleBase('#fef2f2', '#f5c2c2', '#471515');
  // Vivid crimson exclamation mark (!)
  fillRect(g, 15, 10, 3, 7, '#dc2626');
  px(g, 15, 10, '#f87171');
  fillRect(g, 15, 18, 3, 3, '#dc2626');
  px(g, 15, 18, '#f87171');
  return g;
}

function makeDialogQuest(): Grid {
  const g = drawBubbleBase('#fffbeb', '#f5df98', '#4a310a');
  // Golden quest mark (?)
  fillRect(g, 13, 10, 6, 2, '#d97706');
  fillRect(g, 17, 11, 2, 3, '#d97706');
  fillRect(g, 15, 14, 3, 2, '#f59e0b');
  fillRect(g, 15, 18, 3, 2, '#d97706');
  px(g, 14, 10, '#fde047');
  return g;
}

function makeDialogThought(): Grid {
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 11, 14, 6, 5, '#f1f5f9');
  fillEllipse(g, 21, 14, 6, 5, '#f1f5f9');
  fillEllipse(g, 16, 12, 7.5, 6, '#ffffff');
  fillEllipse(g, 16, 17, 9, 4.5, '#dce5f0');
  fillEllipse(g, 16, 15, 8.5, 4.5, '#f8fafc');
  // Floating thought trail dots
  fillEllipse(g, 11, 24, 2, 1.8, '#e2e8f0');
  px(g, 8, 28, '#cbd5e1');
  addOutline(g, '#283242');
  return g;
}

// =========================================================
// 2. LOS 12 NÚCLEOS MÁGICOS POR EFECTO (32×32, animación 'aura')
// =========================================================

function makeCoreFire(): Grid {
  // Brasa fundida — Fuego
  const g = createEmptyGrid(32, 32);
  fillEllipse(g, 16, 19, 8, 8, '#991b1b', 'emissive');
  // Flickering flame tongues
  for (let y = 6; y <= 20; y++) {
    const hw = y < 12 ? Math.round((y - 5) * 0.8) : 6;
    for (let x = 16 - hw; x <= 16 + hw; x++) {
      if (Math.abs(x - 16) + Math.abs(y - 16) < 11) {
        px(g, x, y, y < 11 ? '#f97316' : '#dc2626', 'emissive');
      }
    }
  }
  fillEllipse(g, 16, 19, 5.5, 6, '#f97316', 'emissive');
  fillEllipse(g, 16, 20, 3.6, 4.2, '#fde047', 'emissive');
  fillEllipse(g, 16, 21, 1.8, 2.2, '#fef9c3', 'emissive');
  // Volcanic crust chunks hugging bottom
  fillRect(g, 9, 22, 3, 4, '#291c1e', 'dark');
  fillRect(g, 20, 23, 3, 3, '#291c1e', 'dark');
  px(g, 12, 9, '#fb923c', 'emissive');
  px(g, 21, 10, '#fde047', 'emissive');
  addOutline(g, '#210e10');
  return g;
}

function makeCoreIce(): Grid {
  // Corazón de escarcha — Hielo
  const g = createEmptyGrid(32, 32);
  // Diamond crystal heart silhouette
  for (let y = 6; y <= 26; y++) {
    const hw = y <= 16 ? Math.round((y - 5) * 0.78) : Math.round((27 - y) * 0.78);
    for (let x = 16 - hw; x <= 16 + hw; x++) {
      const c = x < 15 ? '#bae6fd' : x === 15 ? '#7dd3fc' : x < 19 ? '#38bdf8' : '#0284c7';
      px(g, x, y, c, 'crystal');
    }
  }
  // Radiant inner frost core
  fillEllipse(g, 16, 16, 3.2, 4, '#e0f2fe', 'emissive');
  fillRect(g, 15, 13, 2, 6, '#ffffff', 'emissive');
  // Tiny ice spikes on cardinal sides
  fillRect(g, 5, 15, 3, 2, '#bae6fd', 'crystal');
  fillRect(g, 24, 15, 3, 2, '#7dd3fc', 'crystal');
  px(g, 16, 4, '#ffffff', 'emissive');
  px(g, 16, 28, '#38bdf8', 'crystal');
  addOutline(g, '#0c2740');
  return g;
}

function makeCoreLightning(): Grid {
  // Cristal de tormenta — Rayo
  const g = createEmptyGrid(32, 32);
  // Tall jagged storm crystal
  const drawShard = (cx: number, top: number, bot: number, w: number, col: string) => {
    for (let y = top; y <= bot; y++) {
      const t = (y - top) / (bot - top);
      const hw = Math.round(w * (t < 0.35 ? t / 0.35 : 1 - (t - 0.35) * 0.6));
      for (let x = cx - hw; x <= cx + hw; x++) px(g, x, y, col, 'crystal');
    }
  };
  drawShard(11, 13, 24, 3, '#1d4ed8');
  drawShard(21, 12, 24, 3, '#2563eb');
  drawShard(16, 5, 27, 5, '#3b82f6');
  drawShard(15, 7, 24, 3, '#60a5fa');
  // Crackling golden-white lightning bolt slashing across core
  const bolt: [number, number][] = [
    [18, 7], [17, 9], [16, 11], [15, 13], [14, 15], [15, 15], [16, 15],
    [17, 15], [16, 17], [15, 19], [14, 21], [13, 23],
  ];
  for (const [bx, by] of bolt) {
    px(g, bx, by, '#fef08a', 'emissive');
    px(g, bx + 1, by, '#facc15', 'emissive');
  }
  addOutline(g, '#0d1b38');
  return g;
}

function makeCoreLight(): Grid {
  // Lágrima de aurora — Luz
  const g = createEmptyGrid(32, 32);
  // Golden halo rays
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    for (let s = 7; s <= 10; s++) {
      if (dx !== 0 && dy !== 0 && s > 8) continue;
      px(g, 16 + dx * s, 17 + dy * s, '#fde68a', 'emissive');
    }
  }
  // Teardrop silhouette
  for (let y = 7; y <= 26; y++) {
    const t = (y - 7) / 19;
    const hw = Math.round(Math.pow(t, 0.7) * Math.sin(t * Math.PI * 0.96) * 8.5);
    for (let x = 16 - hw; x <= 16 + hw; x++) {
      const col = Math.abs(x - 16) < 2 && y > 13 && y < 22 ? '#ffffff' : y < 14 ? '#fef08a' : '#f59e0b';
      px(g, x, y, col, 'emissive');
    }
  }
  fillEllipse(g, 15, 19, 2.2, 3.2, '#ffffff', 'emissive');
  addOutline(g, '#4a3108');
  return g;
}

function makeCoreShadow(): Grid {
  // Esquirla de sombra — Sombra
  const g = createEmptyGrid(32, 32);
  // Razor-sharp curved dark shard
  for (let y = 5; y <= 27; y++) {
    const t = (y - 5) / 22;
    const cx = 16 + Math.round(Math.sin(t * Math.PI) * 2.5);
    const hw = Math.round((t < 0.5 ? t * 2 : (1 - t) * 2) * 6.5);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const col = x < cx ? '#581c87' : x === cx ? '#1e1b4b' : '#312e81';
      px(g, x, y, col, 'dark');
    }
  }
  // Glowing violet edge & dark eclipse center
  for (let y = 9; y <= 23; y++) {
    const cx = 16 + Math.round(Math.sin(((y - 5) / 22) * Math.PI) * 2.5);
    px(g, cx - 2, y, '#c084fc', 'emissive');
  }
  fillEllipse(g, 17, 16, 2.5, 4, '#09070d', 'dark');
  px(g, 16, 15, '#e879f9', 'emissive');
  addOutline(g, '#090512');
  return g;
}

function makeCorePoison(): Grid {
  // Glándula venenosa — Veneno
  const g = createEmptyGrid(32, 32);
  // Organic bulbous venom sac
  fillEllipse(g, 16, 18, 8, 7.5, '#15803d', 'crystal');
  fillEllipse(g, 15, 16, 6, 5.5, '#22c55e', 'emissive');
  fillEllipse(g, 14, 15, 3, 2.6, '#bbf7d0', 'emissive');
  // Top stem duct
  fillRect(g, 14, 7, 4, 5, '#4d7c0f');
  fillRect(g, 13, 6, 6, 2, '#65a30d');
  // Glowing toxic bubbles floating off
  fillEllipse(g, 9, 11, 1.8, 1.8, '#a3e635', 'emissive');
  fillEllipse(g, 23, 12, 1.5, 1.5, '#4ade80', 'emissive');
  px(g, 22, 23, '#bef264', 'emissive');
  // Dripping venom drop at bottom
  fillRect(g, 15, 25, 2, 3, '#84cc16', 'emissive');
  px(g, 15, 28, '#d9f99d', 'emissive');
  addOutline(g, '#0b2412');
  return g;
}

function makeCoreWind(): Grid {
  // Pluma de tormenta — Viento
  const g = createEmptyGrid(32, 32);
  // Diagonal sweeping glowing wind feather
  for (let i = 0; i <= 20; i++) {
    const cx = 8 + i;
    const cy = 24 - Math.round(i * 0.9);
    const w = Math.round(Math.sin((i / 20) * Math.PI) * 5.2);
    for (let d = -w; d <= w; d++) {
      const col = d === 0 ? '#ffffff' : d < 0 ? '#cffafe' : '#22d3ee';
      px(g, cx + d * 0.55, cy + d * 0.55, col, d === 0 ? 'emissive' : 'crystal');
    }
  }
  // Swirling gale arcs around feather
  for (const [ax, ay, c] of [
    [9, 12, '#a5f3fc'], [10, 11, '#67e8f9'], [12, 10, '#cffafe'],
    [22, 22, '#67e8f9'], [21, 23, '#22d3ee'], [19, 24, '#a5f3fc'],
  ] as [number, number, string][]) {
    px(g, ax, ay, c, 'emissive');
  }
  addOutline(g, '#0d2b38');
  return g;
}

function makeCoreNature(): Grid {
  // Savia viva — Raíces y naturaleza
  const g = createEmptyGrid(32, 32);
  // Amber-emerald crystal droplet embraced by coiled living roots
  fillEllipse(g, 16, 17, 7, 8, '#15803d', 'crystal');
  fillEllipse(g, 16, 17, 5, 6, '#4ade80', 'emissive');
  fillEllipse(g, 15, 15, 2.5, 3, '#dcfce7', 'emissive');
  // Coiled warm oak root wrapping bottom
  for (let x = 9; x <= 23; x++) {
    const ry = 21 + Math.round(Math.sin(((x - 9) / 14) * Math.PI) * 3);
    fillRect(g, x, ry, 1, 2, x < 16 ? '#8a5b30' : '#5e3c22');
  }
  // Twin sprouting leaves at top
  fillEllipse(g, 13, 8, 3, 1.8, '#84cc16');
  fillEllipse(g, 19, 8, 3, 1.8, '#4ade80');
  px(g, 16, 10, '#fde047', 'emissive');
  addOutline(g, '#122616');
  return g;
}

function makeCoreBlood(): Grid {
  // Gota carmesí — Sangre y vida
  const g = createEmptyGrid(32, 32);
  for (let y = 6; y <= 26; y++) {
    const t = (y - 6) / 20;
    const hw = Math.round(Math.pow(t, 0.75) * Math.sin(t * Math.PI * 0.96) * 8.8);
    for (let x = 16 - hw; x <= 16 + hw; x++) {
      const col = x < 14 && y > 13 ? '#f43f5e' : x > 18 ? '#7f1d1d' : '#dc2626';
      px(g, x, y, col, 'emissive');
    }
  }
  // Glossy heartbeat shine
  fillEllipse(g, 13, 17, 1.8, 3, '#fda4af', 'emissive');
  px(g, 13, 15, '#ffffff', 'emissive');
  // Glowing golden-red vital core
  fillEllipse(g, 16, 20, 2.2, 2.2, '#fb7185', 'emissive');
  addOutline(g, '#290a0d');
  return g;
}

function makeCorePortal(): Grid {
  // Fragmento de portal — Tiempo y portales
  const g = createEmptyGrid(32, 32);
  // Broken glowing ring encircling miniature vortex
  fillEllipse(g, 16, 16, 9, 9, '#4c1d95', 'dark');
  fillEllipse(g, 16, 16, 7, 7, '#a855f7', 'emissive');
  fillEllipse(g, 16, 16, 5, 5, '#e879f9', 'emissive');
  fillEllipse(g, 16, 16, 2.5, 2.5, '#ffffff', 'emissive');
  // Orbiting rune shards
  fillRect(g, 5, 11, 2, 3, '#c084fc', 'emissive');
  fillRect(g, 25, 17, 2, 3, '#f0abfc', 'emissive');
  px(g, 16, 4, '#ffffff', 'emissive');
  px(g, 16, 28, '#c084fc', 'emissive');
  addOutline(g, '#160b29');
  return g;
}

function makeCoreEarth(): Grid {
  // Corazón de roca — Tierra y temblores
  const g = createEmptyGrid(32, 32);
  // Angular faceted boulder core
  for (let y = 7; y <= 25; y++) {
    for (let x = 7; x <= 25; x++) {
      const dx = Math.abs(x - 16);
      const dy = Math.abs(y - 16);
      if (dx + dy * 0.9 <= 10.5) {
        const sun = -(x - 16) - (y - 16);
        px(g, x, y, sun > 5 ? '#a8a29e' : sun > -2 ? '#78716c' : '#44403c', 'metal');
      }
    }
  }
  // Glowing golden seismic fissures inside rock heart
  const veins: [number, number][] = [
    [16, 9], [16, 10], [15, 11], [15, 12], [16, 13], [17, 14], [17, 15],
    [16, 16], [15, 17], [14, 18], [18, 16], [19, 17], [20, 18], [16, 20], [16, 21],
  ];
  for (const [vx, vy] of veins) {
    px(g, vx, vy, '#fbbf24', 'emissive');
    px(g, vx + 1, vy, '#f59e0b', 'emissive');
  }
  fillEllipse(g, 16, 15, 2, 2, '#fef08a', 'emissive');
  addOutline(g, '#1f1b18');
  return g;
}

function makeCoreAbyss(): Grid {
  // Perla abisal — Abismo
  const g = createEmptyGrid(32, 32);
  // Deep oceanic pearl nestled inside dark coral prongs
  fillEllipse(g, 16, 16, 7.5, 7.5, '#0f3d4c', 'crystal');
  fillEllipse(g, 16, 16, 6.2, 6.2, '#0d9488', 'crystal');
  fillEllipse(g, 15, 15, 4.6, 4.6, '#2dd4bf', 'emissive');
  fillEllipse(g, 14, 14, 2.8, 2.8, '#99f6e4', 'emissive');
  px(g, 13, 13, '#ffffff', 'emissive');
  px(g, 14, 13, '#ccfbf1', 'emissive');
  // Subtle dark shell cradle at bottom
  for (let x = 9; x <= 23; x++) {
    const cy = 22 + Math.round(Math.sin(((x - 9) / 14) * Math.PI) * 2.5);
    fillRect(g, x, cy, 1, 2, '#1e293b', 'metal');
  }
  px(g, 8, 18, '#38bdf8', 'emissive');
  px(g, 24, 12, '#5eead4', 'emissive');
  addOutline(g, '#061a21');
  return g;
}

export const AVALORD_DIALOG_BUBBLES: SwordPreset[] = [
  buildAsset(
    'ui-dialog-normal',
    'Globo de Diálogo',
    'Globos de diálogo',
    'globos',
    'Globo clásico estilo RPG para conversaciones de NPCs y eventos de historia.',
    makeDialogNormal(),
    '#faf4e4'
  ),
  buildAsset(
    'ui-dialog-alert',
    'Globo de Alerta',
    'Globos de diálogo',
    'globos',
    'Indicador de exclamación rojo para peligros, emboscadas o descubrimientos.',
    makeDialogAlert(),
    '#dc2626'
  ),
  buildAsset(
    'ui-dialog-quest',
    'Globo de Misión',
    'Globos de diálogo',
    'globos',
    'Globo dorado para señalar NPCs que ofrecen o completan misiones.',
    makeDialogQuest(),
    '#f59e0b'
  ),
  buildAsset(
    'ui-dialog-thought',
    'Globo de Pensamiento',
    'Globos de diálogo',
    'globos',
    'Nube de pensamiento suave para reflexiones del héroe o pistas visuales.',
    makeDialogThought(),
    '#e2e8f0'
  ),
];

export const AVALORD_MAGIC_CORES: SwordPreset[] = [
  buildAsset(
    'core-fire',
    'Brasa fundida',
    'Núcleos mágicos',
    'nucleos',
    'Fuego · Sale de Tierras Volcánicas y jefes de fuego.',
    makeCoreFire(),
    '#f97316',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-ice',
    'Corazón de escarcha',
    'Núcleos mágicos',
    'nucleos',
    'Hielo · Sale de la Tundra de Escarcha.',
    makeCoreIce(),
    '#38bdf8',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-lightning',
    'Cristal de tormenta',
    'Núcleos mágicos',
    'nucleos',
    'Rayo · Sale de monstruos de rayo y zonas con tormenta.',
    makeCoreLightning(),
    '#facc15',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-light',
    'Lágrima de aurora',
    'Núcleos mágicos',
    'nucleos',
    'Luz · Sale de capillas de la Iglesia y ruinas sagradas.',
    makeCoreLight(),
    '#fde047',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-shadow',
    'Esquirla de sombra',
    'Núcleos mágicos',
    'nucleos',
    'Sombra · Sale de ruinas y demonios.',
    makeCoreShadow(),
    '#a855f7',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-poison',
    'Glándula venenosa',
    'Núcleos mágicos',
    'nucleos',
    'Veneno · Sale de pantanos y escorpiones del desierto.',
    makeCorePoison(),
    '#4ade80',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-wind',
    'Pluma de tormenta',
    'Núcleos mágicos',
    'nucleos',
    'Viento · Sale de aves gigantes y montañas.',
    makeCoreWind(),
    '#22d3ee',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-nature',
    'Savia viva',
    'Núcleos mágicos',
    'nucleos',
    'Raíces y naturaleza · Sale del Bosque antiguo y el Árbol Madre.',
    makeCoreNature(),
    '#4ade80',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-blood',
    'Gota carmesí',
    'Núcleos mágicos',
    'nucleos',
    'Sangre y vida · Sale de bestias grandes y jefes.',
    makeCoreBlood(),
    '#f43f5e',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-portal',
    'Fragmento de portal',
    'Núcleos mágicos',
    'nucleos',
    'Tiempo y portales · Sale de ruinas con portales rotos.',
    makeCorePortal(),
    '#e879f9',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-earth',
    'Corazón de roca',
    'Núcleos mágicos',
    'nucleos',
    'Tierra y temblores · Sale de montañas y golems.',
    makeCoreEarth(),
    '#fbbf24',
    { isAnimated: 'aura' }
  ),
  buildAsset(
    'core-abyss',
    'Perla abisal',
    'Núcleos mágicos',
    'nucleos',
    'Abismo · Sale de la Ciudad Hundida y el Kraken.',
    makeCoreAbyss(),
    '#2dd4bf',
    { isAnimated: 'aura' }
  ),
];
