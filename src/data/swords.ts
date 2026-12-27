import type { SwordPixel, SwordPreset, SwordStats } from '../types/sword';
import { AVALORD_CAVES } from './avalordCaves';
import { AVALORD_DIALOG_BUBBLES, AVALORD_MAGIC_CORES } from './avalordCoresAndUI';
import {
  AVALORD_EXPANSION_STRUCTURES,
  AVALORD_EXPANSION_TEXTURES,
  AVALORD_EXPANSION_TREES,
} from './avalordExpansion';
import { AVALORD_EXPLORATION_STRUCTURES, AVALORD_EXPLORATION_TEXTURES } from './avalordExploration';
import { AVALORD_MINERALS } from './avalordMinerals';
import { AVALORD_NATURE_ASSETS, AVALORD_TEXTURE_ASSETS } from './avalordNature';
import { AVALORD_STRUCTURES } from './avalordStructures';
import { AVALORD_WOOD } from './avalordWood';

export const ALL_ASSETS: SwordPreset[] = [
  ...AVALORD_TEXTURE_ASSETS,
  ...AVALORD_EXPANSION_TEXTURES,
  ...AVALORD_EXPLORATION_TEXTURES,
  ...AVALORD_STRUCTURES,
  ...AVALORD_EXPANSION_STRUCTURES,
  ...AVALORD_EXPLORATION_STRUCTURES,
  ...AVALORD_CAVES,
  ...AVALORD_EXPANSION_TREES,
  ...AVALORD_NATURE_ASSETS.filter((a) => a.categoryId !== 'texturas'),
  ...AVALORD_MINERALS,
  ...AVALORD_WOOD,
  ...AVALORD_MAGIC_CORES,
  ...AVALORD_DIALOG_BUBBLES,
];

export function clonePixels(pixels: (SwordPixel | null)[][]): (SwordPixel | null)[][] {
  return pixels.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function computeSwordStats(pixels: (SwordPixel | null)[][]): SwordStats {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 0;
  let pixelCount = 0;
  const colorSet = new Set<string>();

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = pixels[y][x];
      if (!cell) continue;
      pixelCount++;
      colorSet.add(cell.color.toLowerCase());
    }
  }

  return {
    width,
    height,
    pixelCount,
    uniqueColors: colorSet.size,
  };
}

export const UNIVERSAL_SWATCHES = [
  '#2f78b8', '#54b9dd', '#ebd78f', '#f6ebb8', '#63b043', '#3e8a34',
  '#8e929e', '#5d616e', '#bd8f56', '#a97745', '#6b4226', '#2a2118',
  '#c0432b', '#dc6a4c', '#3b73b9', '#63a0e0', '#d08a2e', '#efb25a',
  '#f1e4c3', '#7fc8f0', '#f4d03f', '#ff6f91', '#b58cff', '#ffe08a',
];
