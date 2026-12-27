import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  FlipHorizontal2,
  Grid3x3,
  PaintBucket,
  Pause,
  Pencil,
  Pipette,
  Play,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { CATEGORY_TABS } from '../data/avalordNature';
import {
  ALL_ASSETS,
  UNIVERSAL_SWATCHES,
  clonePixels,
  computeSwordStats,
} from '../data/swords';
import type {
  AssetCategory,
  DayTimeMode,
  EditorTool,
  SwordPixel,
  SwordPreset,
} from '../types/sword';
import {
  getAnimatedFrame,
  renderPixelsToCanvas,
  slugifyName,
  triggerBlobDownload,
} from '../utils/pixelRender';
import { PixelPreview } from './PixelPreview';

interface PixelEditor2DProps {
  activePreset: SwordPreset;
  pixels: (SwordPixel | null)[][];
  activeCategory: 'todos' | AssetCategory;
  dayMode: DayTimeMode;
  onSelectDayMode: (mode: DayTimeMode) => void;
  onSelectCategory: (cat: 'todos' | AssetCategory) => void;
  onSelectPreset: (preset: SwordPreset) => void;
  onChangePixels: (next: (SwordPixel | null)[][]) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onResetPreset: () => void;
}

type PreviewBg = 'checker' | 'dark';

export const PixelEditor2D: React.FC<PixelEditor2DProps> = ({
  activePreset,
  pixels,
  activeCategory,
  dayMode,
  onSelectDayMode,
  onSelectCategory,
  onSelectPreset,
  onChangePixels,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onResetPreset,
}) => {
  const height = pixels.length;
  const width = pixels[0]?.length ?? 32;

  const [tool, setTool] = useState<EditorTool>('brush');
  const [brushColor, setBrushColor] = useState<string>(
    activePreset.suggestedPalette[0] ?? '#63b043'
  );
  const [symmetry, setSymmetry] = useState<boolean>(
    activePreset.categoryId === 'estructuras' && !activePreset.isTileable
  );
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [previewBg, setPreviewBg] = useState<PreviewBg>(
    activePreset.isTileable ? 'dark' : 'checker'
  );
  const [previewOutline, setPreviewOutline] = useState<boolean>(false);
  const [animatePreview, setAnimatePreview] = useState<boolean>(
    Boolean(activePreset.isAnimated)
  );
  const [animFrame, setAnimFrame] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const draftGridRef = useRef<(SwordPixel | null)[][] | null>(null);
  const stats = useMemo(() => computeSwordStats(pixels), [pixels]);

  const filteredAssets = useMemo(() => {
    if (activeCategory === 'todos') return ALL_ASSETS;
    return ALL_ASSETS.filter((a) => a.categoryId === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    if (activePreset.suggestedPalette.length > 0) {
      setBrushColor(
        activePreset.suggestedPalette[1] ?? activePreset.suggestedPalette[0]
      );
    }
    setSymmetry(false);
    setAnimatePreview(Boolean(activePreset.isAnimated));
    setPreviewBg(activePreset.isTileable ? 'dark' : 'checker');
  }, [activePreset]);

  useEffect(() => {
    if (!animatePreview || !activePreset.isAnimated) {
      setAnimFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setAnimFrame((f) => (f + 1) % 4);
    }, 320);
    return () => window.clearInterval(id);
  }, [animatePreview, activePreset.isAnimated]);

  const previewPixels = useMemo(() => {
    if (!animatePreview || !activePreset.isAnimated) return pixels;
    return getAnimatedFrame(pixels, activePreset.isAnimated, animFrame, 4);
  }, [pixels, animatePreview, activePreset.isAnimated, animFrame]);

  const drawEditorCanvas = useCallback(
    (grid: (SwordPixel | null)[][]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxDim = Math.max(width, height);
      const cellPx = maxDim >= 224 ? 2 : maxDim >= 160 ? 3 : maxDim >= 128 ? 4 : maxDim >= 96 ? 6 : maxDim >= 64 ? 8 : 16;
      canvas.width = width * cellPx;
      canvas.height = height * cellPx;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#141821' : '#191e29';
          ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
          const cell = grid[y][x];
          if (cell) {
            ctx.fillStyle = cell.color;
            ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
          }
        }
      }

      if (showGrid) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= width; x++) {
          ctx.beginPath();
          ctx.moveTo(x * cellPx + 0.5, 0);
          ctx.lineTo(x * cellPx + 0.5, height * cellPx);
          ctx.stroke();
        }
        for (let y = 0; y <= height; y++) {
          ctx.beginPath();
          ctx.moveTo(0, y * cellPx + 0.5);
          ctx.lineTo(width * cellPx, y * cellPx + 0.5);
          ctx.stroke();
        }
      }

      if (symmetry) {
        ctx.strokeStyle = 'rgba(229, 154, 58, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo((width / 2) * cellPx, 0);
        ctx.lineTo((width / 2) * cellPx, height * cellPx);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (hoverCell) {
        const drawCursor = (cx: number, cy: number) => {
          ctx.strokeStyle = '#e59a3a';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx * cellPx + 1, cy * cellPx + 1, cellPx - 2, cellPx - 2);
        };
        drawCursor(hoverCell.x, hoverCell.y);
        if (symmetry) {
          const mx = width - 1 - hoverCell.x;
          if (mx !== hoverCell.x) drawCursor(mx, hoverCell.y);
        }
      }
    },
    [height, width, showGrid, symmetry, hoverCell]
  );

  useEffect(() => {
    drawEditorCanvas(pixels);
  }, [pixels, drawEditorCanvas]);

  const getCellFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * height);
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    return { x, y };
  };

  const applyFloodFill = (
    grid: (SwordPixel | null)[][],
    startX: number,
    startY: number,
    replacement: SwordPixel
  ) => {
    const targetColor = grid[startY][startX]?.color ?? null;
    if (targetColor === replacement.color) return;
    const queue: [number, number][] = [[startX, startY]];
    const visited = new Set<string>();
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      const key = `${cx},${cy}`;
      if (visited.has(key)) continue;
      if (cx < 0 || cx >= width || cy < 0 || cy >= height) continue;
      const current = grid[cy][cx]?.color ?? null;
      if (current !== targetColor) continue;
      visited.add(key);
      grid[cy][cx] = { ...replacement };
      queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  };

  const applyCellAction = (
    grid: (SwordPixel | null)[][],
    x: number,
    y: number
  ) => {
    const targetCoords: [number, number][] = [[x, y]];
    if (symmetry) {
      const mx = width - 1 - x;
      if (mx !== x) targetCoords.push([mx, y]);
    }

    if (tool === 'picker') {
      const picked = grid[y][x];
      if (picked) {
        setBrushColor(picked.color);
        setTool('brush');
      }
      return;
    }

    if (tool === 'fill') {
      const rep: SwordPixel = {
        color: brushColor,
        material: grid[y][x]?.material ?? 'wood',
        depth: 2,
        part: 'blade',
      };
      targetCoords.forEach(([tx, ty]) => applyFloodFill(grid, tx, ty, rep));
      return;
    }

    targetCoords.forEach(([tx, ty]) => {
      if (tool === 'eraser') {
        grid[ty][tx] = null;
      } else {
        grid[ty][tx] = {
          color: brushColor,
          material: grid[ty][tx]?.material ?? 'wood',
          depth: 2,
          part: 'blade',
        };
      }
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e);
    if (!cell) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const next = clonePixels(pixels);
    applyCellAction(next, cell.x, cell.y);
    if (tool === 'picker' || tool === 'fill') {
      if (tool === 'fill') onChangePixels(next);
      return;
    }
    isDrawingRef.current = true;
    draftGridRef.current = next;
    drawEditorCanvas(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e);
    setHoverCell(cell);
    if (!isDrawingRef.current || !cell || !draftGridRef.current) return;
    applyCellAction(draftGridRef.current, cell.x, cell.y);
    drawEditorCanvas(draftGridRef.current);
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !draftGridRef.current) return;
    isDrawingRef.current = false;
    onChangePixels(draftGridRef.current);
    draftGridRef.current = null;
  };

  const handleClear = () => {
    const empty = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => null)
    );
    onChangePixels(empty);
  };

  const handleQuickDownload = () => {
    const maxDim = Math.max(width, height);
    const scale = maxDim >= 96 ? 2 : maxDim >= 64 ? 4 : 8;
    const outW = width * scale;
    const outH = height * scale;
    const sizeLabel = outW === outH ? `${outW}px` : `${outW}x${outH}px`;
    const canvas = renderPixelsToCanvas(pixels, {
      scale,
      outline: previewOutline,
    });
    canvas.toBlob((blob) => {
      if (blob) triggerBlobDownload(blob, `${slugifyName(activePreset.name)}-${sizeLabel}.png`);
    }, 'image/png');
  };

  const bgClass = previewBg === 'dark' ? 'bg-[#0b0d12]' : 'checker-bg';

  return (
    <div className="h-full overflow-y-auto px-6 py-5">
      <div className="mx-auto max-w-[1320px]">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#272d3d] pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#e8ecf2]">
              {activePreset.name}
            </h1>
            <p className="mt-0.5 text-xs text-[#8f99ad] tabular-nums">
              {activePreset.category} · {stats.width} × {stats.height} px · {stats.pixelCount} píxeles · {stats.uniqueColors} colores
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#272d3d] bg-[#141821] px-3 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#1e2432] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#272d3d] bg-[#141821] px-3 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#1e2432] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Redo2 className="h-3.5 w-3.5" />
              Rehacer
            </button>
            <button
              type="button"
              onClick={onResetPreset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#272d3d] bg-[#141821] px-3 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#1e2432] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar
            </button>
            <button
              type="button"
              onClick={handleQuickDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e59a3a] px-4 py-2 text-xs font-semibold text-[#0c0e13] transition-colors hover:bg-[#f0ad52] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar PNG
            </button>
          </div>
        </div>

        {/* Category tabs + sprite strip */}
        <div className="mb-3 flex items-center gap-1 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-[#22293a] text-[#e8ecf2]'
                  : 'text-[#8f99ad] hover:text-[#e8ecf2]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
          {filteredAssets.map((asset) => {
            const selected = asset.id === activePreset.id;
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectPreset(asset)}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors shrink-0 ${
                  selected
                    ? 'border-[#e59a3a] bg-[#e59a3a]/12 text-[#f7e3c3]'
                    : 'border-[#272d3d] bg-[#141821] text-[#b4bccb] hover:border-[#394257] hover:text-[#e8ecf2]'
                }`}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded bg-[#0c0f15] shrink-0">
                  <PixelPreview pixels={asset.pixels} size={28} />
                </div>
                <span className="pr-1 text-xs font-medium whitespace-nowrap">
                  {asset.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main 3-column 2D Studio grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[236px_minmax(0,1fr)_304px] lg:items-start">
          {/* Left column: Tools & Day/Dusk/Night */}
          <div className="flex flex-col gap-5 rounded-xl border border-[#272d3d] bg-[#141821] p-4">
            <div>
              <h2 className="mb-3 text-xs font-semibold text-[#e8ecf2]">
                Herramientas
              </h2>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'brush', label: 'Pincel', icon: Pencil },
                    { id: 'eraser', label: 'Borrador', icon: Eraser },
                    { id: 'fill', label: 'Rellenar', icon: PaintBucket },
                    { id: 'picker', label: 'Gotero', icon: Pipette },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTool(id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      tool === id
                        ? 'border-[#e59a3a] bg-[#e59a3a]/15 text-[#f7d9aa]'
                        : 'border-[#272d3d] bg-[#1a1f2b] text-[#b4bccb] hover:text-[#e8ecf2]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setSymmetry((s) => !s)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    symmetry
                      ? 'border-[#e59a3a]/60 bg-[#e59a3a]/10 text-[#f7d9aa]'
                      : 'border-[#272d3d] bg-[#1a1f2b] text-[#8f99ad]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    Simetría vertical
                  </span>
                  <span>{symmetry ? 'Sí' : 'No'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    showGrid
                      ? 'border-[#3a4358] bg-[#1d2433] text-[#e8ecf2]'
                      : 'border-[#272d3d] bg-[#1a1f2b] text-[#8f99ad]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Grid3x3 className="h-3.5 w-3.5" />
                    Cuadrícula
                  </span>
                  <span>{showGrid ? 'Sí' : 'No'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#272d3d] bg-[#1a1f2b] px-3 py-2 text-xs font-medium text-[#b4bccb] transition-colors hover:border-red-500/40 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Vaciar lienzo
                </button>
              </div>
            </div>

            <div className="border-t border-[#272d3d] pt-4">
              <h2 className="mb-2.5 text-xs font-semibold text-[#e8ecf2]">
                Hora del día (vista)
              </h2>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0c0e13] p-1">
                {(
                  [
                    { id: 'day', label: 'Día' },
                    { id: 'dusk', label: 'Tarde' },
                    { id: 'night', label: 'Noche' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectDayMode(item.id)}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      dayMode === item.id
                        ? 'bg-[#252c3c] text-[#e8ecf2]'
                        : 'text-[#8f99ad] hover:text-[#e8ecf2]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#272d3d] pt-4 text-xs leading-relaxed text-[#8f99ad]">
              {activePreset.description}
            </div>
          </div>

          {/* Center column: Crisp 32x32 Canvas */}
          <div className="flex flex-col items-center rounded-xl border border-[#272d3d] bg-[#101319] p-5">
            <div
              className="w-full max-w-[540px] overflow-hidden rounded-lg border border-[#272d3d]"
              style={{
                aspectRatio: `${width} / ${height}`,
                maxHeight: '620px',
                width: width < height ? `calc(620px * ${width / height})` : '100%',
              }}
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                onPointerLeave={() => {
                  setHoverCell(null);
                  finishStroke();
                }}
                className="pixelated h-full w-full touch-none cursor-crosshair"
                aria-label={`Lienzo de edición de píxeles ${width} por ${height}`}
              />
            </div>

            <div className="mt-4 flex w-full max-w-[540px] items-center justify-between text-xs text-[#8f99ad]">
              <span className="font-mono tabular-nums">
                {hoverCell
                  ? `X: ${hoverCell.x + 1}, Y: ${hoverCell.y + 1}`
                  : 'Haz clic o arrastra para pintar'}
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 rounded-sm border border-white/20"
                  style={{ backgroundColor: brushColor }}
                />
                <span className="font-mono uppercase text-[#cbd5e1]">{brushColor}</span>
              </span>
            </div>
          </div>

          {/* Right column: Previews & Palette */}
          <div className="flex flex-col gap-5 rounded-xl border border-[#272d3d] bg-[#141821] p-4">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#e8ecf2]">
                  {activePreset.isTileable ? 'Mosaico 3×3' : 'Vista previa en mapa'}
                </h2>
                <div className="flex items-center gap-2">
                  {activePreset.isAnimated && (
                    <button
                      type="button"
                      onClick={() => setAnimatePreview((a) => !a)}
                      className="inline-flex items-center gap-1 text-xs text-[#8f99ad] hover:text-[#e8ecf2]"
                    >
                      {animatePreview ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>Animar</span>
                    </button>
                  )}
                  {!activePreset.isTileable && (
                    <button
                      type="button"
                      onClick={() => setPreviewOutline((o) => !o)}
                      className="text-xs text-[#8f99ad] hover:text-[#e8ecf2]"
                    >
                      {previewOutline ? 'Con borde' : 'Sin borde'}
                    </button>
                  )}
                </div>
              </div>

              {activePreset.isTileable ? (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-[#272d3d] bg-[#0b0d12] p-3">
                  <PixelPreview
                    pixels={previewPixels}
                    size={216}
                    tiled
                    dayMode={dayMode}
                    ariaLabel={`Mosaico 3 por 3 de ${activePreset.name}`}
                  />
                  <span className="text-[11px] text-[#8f99ad]">
                    Repetición continua para tu mapa 2D
                  </span>
                </div>
              ) : (
                <div className={`grid grid-cols-2 gap-3 rounded-lg border border-[#272d3d] p-4 ${bgClass}`}>
                  <div className="flex flex-col items-center gap-2">
                    <PixelPreview
                      pixels={previewPixels}
                      size={width >= 64 ? 128 : 96}
                      outline={previewOutline}
                      dayMode={dayMode}
                      nightLights={activePreset.nightLights}
                      ariaLabel={`Vista normal de ${activePreset.name}`}
                    />
                    <span className="text-[11px] font-medium text-[#8f99ad]">
                      {width !== height
                        ? `Escala 1× (${width}×${height})`
                        : width >= 192
                          ? 'Escala 1× (192 px)'
                          : width >= 160
                            ? 'Escala 1× (160 px)'
                            : width >= 128
                              ? 'Escala 1× (128 px)'
                              : width >= 96
                                ? 'Escala 1× (96 px)'
                                : width >= 64
                                  ? 'Escala 2×'
                                  : 'Escala 3×'}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <PixelPreview
                      pixels={previewPixels}
                      size={64}
                      outline={previewOutline}
                      dayMode={dayMode}
                      nightLights={activePreset.nightLights}
                      ariaLabel={`Vista compacta de ${activePreset.name}`}
                    />
                    <span className="text-[11px] font-medium text-[#8f99ad]">
                      {width >= 96 ? 'Compacta' : width >= 64 ? 'Escala 1×' : 'Escala 2×'}
                    </span>
                  </div>
                </div>
              )}

              {!activePreset.isTileable && (
                <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0c0e13] p-1">
                  {(
                    [
                      { id: 'checker', label: 'Transparente' },
                      { id: 'dark', label: 'Oscuro' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreviewBg(item.id)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        previewBg === item.id
                          ? 'bg-[#252c3c] text-[#e8ecf2]'
                          : 'text-[#8f99ad] hover:text-[#e8ecf2]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#272d3d] pt-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#e8ecf2]">
                  Paleta de color
                </h2>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#8f99ad] hover:text-[#e8ecf2]">
                  <span>Personalizar</span>
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="h-5 w-6 cursor-pointer rounded border border-[#272d3d] bg-transparent p-0"
                    aria-label="Elegir color personalizado"
                  />
                </label>
              </div>

              <div className="mb-3">
                <p className="mb-1.5 text-[11px] text-[#8f99ad]">De este sprite</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {activePreset.suggestedPalette.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setBrushColor(hex);
                        if (tool === 'eraser') setTool('brush');
                      }}
                      className={`h-7 w-full rounded border transition-transform hover:scale-105 ${
                        brushColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#e59a3a] ring-1 ring-[#e59a3a]'
                          : 'border-white/10'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      aria-label={`Color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] text-[#8f99ad]">Paleta isla base</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {UNIVERSAL_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setBrushColor(hex);
                        if (tool === 'eraser') setTool('brush');
                      }}
                      className={`h-6 w-full rounded border transition-transform hover:scale-105 ${
                        brushColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#e59a3a] ring-1 ring-[#e59a3a]'
                          : 'border-white/10'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      aria-label={`Color ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
