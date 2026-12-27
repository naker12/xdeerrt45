export type VoxelMaterialType =
  | 'metal'
  | 'gold'
  | 'leather'
  | 'wood'
  | 'emissive'
  | 'crystal'
  | 'dark';

export type SwordPart = 'blade' | 'guard' | 'grip' | 'pommel' | 'rune';

export type AssetCategory =
  | 'texturas'
  | 'estructuras'
  | 'arboles'
  | 'rocas'
  | 'arbustos'
  | 'flores'
  | 'nucleos'
  | 'globos'
  | 'minerales'
  | 'cuevas'
  | 'madera';

export type DayTimeMode = 'day' | 'dusk' | 'night';

export interface WindowLightRect {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
}

export interface SwordPixel {
  color: string;
  material: VoxelMaterialType;
  depth: number;
  part: SwordPart;
}

export interface SwordPreset {
  id: string;
  name: string;
  category: string;
  categoryId: AssetCategory;
  description: string;
  width: number;
  height: number;
  isTileable?: boolean;
  isAnimated?: 'water' | 'lava' | 'shimmer' | 'portal' | 'aura';
  nightLights?: WindowLightRect[];
  pixels: (SwordPixel | null)[][]; // [y][x]
  suggestedPalette: string[];
  accentColor: string;
}

export type EditorTool = 'brush' | 'eraser' | 'fill' | 'picker';

export interface SwordStats {
  width: number;
  height: number;
  pixelCount: number;
  uniqueColors: number;
}
