import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Grid, Pencil } from 'lucide-react';
import { CATEGORY_TABS } from '../data/avalordNature';
import { ALL_ASSETS, computeSwordStats } from '../data/swords';
import type { AssetCategory, DayTimeMode, SwordPreset, SwordStats } from '../types/sword';
import {
  getAnimatedFrame,
  renderAtlasCanvas,
  renderPixelsToCanvas,
  slugifyName,
  triggerBlobDownload,
} from '../utils/pixelRender';
import { PixelPreview } from './PixelPreview';

interface SwordGalleryProps {
  activePresetId: string;
  activeCategory: 'todos' | AssetCategory;
  dayMode: DayTimeMode;
  onSelectDayMode: (mode: DayTimeMode) => void;
  onSelectCategory: (cat: 'todos' | AssetCategory) => void;
  onSelectEdit: (preset: SwordPreset) => void;
}

const STATS_CACHE = new Map<string, SwordStats>();
function getCachedStats(asset: SwordPreset): SwordStats {
  const existing = STATS_CACHE.get(asset.id);
  if (existing) return existing;
  const computed = computeSwordStats(asset.pixels);
  STATS_CACHE.set(asset.id, computed);
  return computed;
}

interface GalleryCardProps {
  asset: SwordPreset;
  isActive: boolean;
  dayMode: DayTimeMode;
  animFrame: number;
  onSelectEdit: (preset: SwordPreset) => void;
  onQuickPng: (preset: SwordPreset) => void;
}

const GalleryCard = memo<GalleryCardProps>(function GalleryCard({
  asset,
  isActive,
  dayMode,
  animFrame,
  onSelectEdit,
  onQuickPng,
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsVisible(entries[0].isIntersecting);
      },
      { rootMargin: '280px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const stats = getCachedStats(asset);
  const displayPixels = useMemo(() => {
    if (!asset.isAnimated || !isVisible) return asset.pixels;
    return getAnimatedFrame(asset.pixels, asset.isAnimated, animFrame, 4);
  }, [asset.pixels, asset.isAnimated, animFrame, isVisible]);

  const maxDim = Math.max(asset.width, asset.height);
  const previewSize =
    maxDim >= 224 ? 196 : maxDim >= 160 ? 152 : asset.width >= 128 ? 148 : asset.width >= 96 ? 140 : asset.width >= 64 ? 128 : 96;

  return (
    <article
      ref={cardRef}
      className={`flex flex-col rounded-xl border bg-[#141821] p-4 transition-colors ${
        isActive ? 'border-[#e59a3a]/70' : 'border-[#272d3d] hover:border-[#394257]'
      }`}
    >
      <div
        className={`mb-4 flex h-40 items-center justify-center rounded-lg border border-[#222838] ${
          asset.isTileable
            ? 'bg-[#0b0d12] overflow-hidden'
            : dayMode === 'night'
              ? 'bg-[#12172a]'
              : dayMode === 'dusk'
                ? 'bg-[#2b2324]'
                : 'checker-bg'
        }`}
      >
        {isVisible ? (
          asset.isTileable ? (
            <PixelPreview
              pixels={displayPixels}
              size={asset.width >= 64 ? 144 : 128}
              tiled
              dayMode={dayMode}
              ariaLabel={`Mosaico ${asset.name}`}
            />
          ) : (
            <PixelPreview
              pixels={displayPixels}
              size={previewSize}
              dayMode={dayMode}
              nightLights={asset.nightLights}
              ariaLabel={asset.name}
            />
          )
        ) : (
          <div className="h-24 w-24 rounded bg-[#1a1f2b]/40" aria-hidden="true" />
        )}
      </div>

      <h2 className="font-display text-base font-semibold text-[#e8ecf2] truncate">
        {asset.name}
      </h2>

      <p className="mt-0.5 text-[11px] text-[#8f99ad] tabular-nums">
        {asset.category} · {stats.width} × {stats.height} px · {stats.uniqueColors} col.
      </p>

      <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[#b4bccb]">
        {asset.description}
      </p>

      <div className="mt-4 flex items-center gap-2 border-t border-[#272d3d] pt-3">
        <button
          type="button"
          onClick={() => onSelectEdit(asset)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#e59a3a] px-3 py-1.5 text-xs font-semibold text-[#0c0e13] transition-colors hover:bg-[#f0ad52] whitespace-nowrap"
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </button>
        <button
          type="button"
          onClick={() => onQuickPng(asset)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#272d3d] bg-[#1a1f2b] px-3 py-1.5 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#232a3a] whitespace-nowrap shrink-0"
          title="Descargar PNG"
        >
          <Download className="h-3.5 w-3.5" />
          PNG
        </button>
      </div>
    </article>
  );
});

export const SwordGallery: React.FC<SwordGalleryProps> = ({
  activePresetId,
  activeCategory,
  dayMode,
  onSelectDayMode,
  onSelectCategory,
  onSelectEdit,
}) => {
  const [animFrame, setAnimFrame] = useState<number>(0);

  const visibleAssets = useMemo(() => {
    if (activeCategory === 'todos') return ALL_ASSETS;
    return ALL_ASSETS.filter((a) => a.categoryId === activeCategory);
  }, [activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('todos', ALL_ASSETS.length);
    for (const a of ALL_ASSETS) {
      counts.set(a.categoryId, (counts.get(a.categoryId) ?? 0) + 1);
    }
    return counts;
  }, []);

  const hasAnimated = useMemo(
    () => visibleAssets.some((a) => Boolean(a.isAnimated)),
    [visibleAssets]
  );

  useEffect(() => {
    if (!hasAnimated) return;
    const id = window.setInterval(() => {
      setAnimFrame((f) => (f + 1) % 4);
    }, 450);
    return () => window.clearInterval(id);
  }, [hasAnimated]);

  const handleQuickPng = useCallback((preset: SwordPreset) => {
    const maxDim = Math.max(preset.width, preset.height);
    const scale = maxDim >= 96 ? 2 : maxDim >= 64 ? 2 : 4;
    const outW = preset.width * scale;
    const outH = preset.height * scale;
    const sizeLabel = outW === outH ? `${outW}px` : `${outW}x${outH}px`;
    const canvas = renderPixelsToCanvas(preset.pixels, { scale });
    canvas.toBlob((blob) => {
      if (blob) triggerBlobDownload(blob, `${slugifyName(preset.name)}-${sizeLabel}.png`);
    }, 'image/png');
  }, []);

  const handleDownloadAtlas = () => {
    const list = visibleAssets;
    const cols = list.length <= 4 ? list.length : 6;
    const canvas = renderAtlasCanvas(list, Math.max(1, cols), 2, 1);
    const label = activeCategory === 'todos' ? 'avalord-biomas-y-estructuras' : `avalord-${activeCategory}`;
    canvas.toBlob((blob) => {
      if (blob) triggerBlobDownload(blob, `${label}-atlas.png`);
    }, 'image/png');
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-7">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#272d3d] pb-5">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#e8ecf2] [text-wrap:balance]">
              Texturas de bioma y estructuras de Avalord
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#8f99ad]">
              {ALL_ASSETS.length} sprites 2D a escala real de casilla (32 px): biomas, minerales, madera, núcleos e ítems de 32 × 32, y ruinas, portales, cuevas y exploración de 64 × 64.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#141821] p-1 border border-[#272d3d]">
              {(
                [
                  { id: 'day', label: 'Día' },
                  { id: 'dusk', label: 'Tarde' },
                  { id: 'night', label: 'Noche' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectDayMode(m.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    dayMode === m.id
                      ? 'bg-[#252c3c] text-[#e8ecf2]'
                      : 'text-[#8f99ad] hover:text-[#e8ecf2]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDownloadAtlas}
              className="inline-flex items-center gap-2 rounded-lg bg-[#e59a3a] px-4 py-2 text-xs font-semibold text-[#0c0e13] transition-colors hover:bg-[#f0ad52] whitespace-nowrap shrink-0"
            >
              <Grid className="h-3.5 w-3.5" />
              Descargar atlas PNG
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => {
            const count = categoryCounts.get(tab.id) ?? 0;
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectCategory(tab.id)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#e59a3a] bg-[#e59a3a]/15 text-[#f7d9aa]'
                    : 'border-[#272d3d] bg-[#141821] text-[#b4bccb] hover:border-[#394257] hover:text-[#e8ecf2]'
                }`}
              >
                {tab.label} · {count}
              </button>
            );
          })}
        </div>

        {/* Asset Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAssets.map((asset) => (
            <GalleryCard
              key={asset.id}
              asset={asset}
              isActive={asset.id === activePresetId}
              dayMode={dayMode}
              animFrame={asset.isAnimated ? animFrame : 0}
              onSelectEdit={onSelectEdit}
              onQuickPng={handleQuickPng}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
