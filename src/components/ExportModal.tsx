import React, { useEffect, useMemo, useState } from 'react';
import { Check, Code2, Download, Film, Grid, Image as ImageIcon } from 'lucide-react';
import { ALL_ASSETS, computeSwordStats } from '../data/swords';
import type { DayTimeMode, SwordPixel, SwordPreset } from '../types/sword';
import {
  getAnimatedFrame,
  renderAtlasCanvas,
  renderPixelsToCanvas,
  renderSpriteSheetCanvas,
  renderTiledCanvas,
  slugifyName,
  triggerBlobDownload,
} from '../utils/pixelRender';
import { PixelPreview } from './PixelPreview';

interface ExportPanelProps {
  activePreset: SwordPreset;
  pixels: (SwordPixel | null)[][];
  dayMode: DayTimeMode;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({ activePreset, pixels, dayMode }) => {
  const [scale, setScale] = useState<number>(4);
  const [outline, setOutline] = useState<boolean>(false);
  const [exportTiled, setExportTiled] = useState<boolean>(Boolean(activePreset.isTileable));
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [animFrame, setAnimFrame] = useState<number>(0);

  useEffect(() => {
    if (!activePreset.isAnimated) {
      setAnimFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setAnimFrame((f) => (f + 1) % 4);
    }, 320);
    return () => window.clearInterval(id);
  }, [activePreset.isAnimated]);

  const previewPixels = useMemo(
    () =>
      activePreset.isAnimated
        ? getAnimatedFrame(pixels, activePreset.isAnimated, animFrame, 4)
        : pixels,
    [pixels, activePreset.isAnimated, animFrame]
  );

  const stats = computeSwordStats(pixels);
  const baseName = slugifyName(activePreset.name);
  const outW = stats.width * scale * (exportTiled ? 3 : 1);
  const outH = stats.height * scale * (exportTiled ? 3 : 1);
  const outLabel = outW === outH ? `${outW}px` : `${outW}x${outH}px`;

  const notify = (msg: string) => {
    setLastFeedback(msg);
    setTimeout(() => setLastFeedback((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleDownloadPNG = () => {
    const canvas = exportTiled
      ? renderTiledCanvas(pixels, 3, scale)
      : renderPixelsToCanvas(pixels, { scale, outline });
    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerBlobDownload(blob, `${baseName}-${outLabel}.png`);
      notify(`PNG descargado (${outW} × ${outH} px)`);
    }, 'image/png');
  };

  const handleDownloadSpriteSheet = () => {
    const mode = activePreset.isAnimated ?? 'water';
    const sheetScale = Math.max(1, Math.min(scale, 8));
    const canvas = renderSpriteSheetCanvas(pixels, sheetScale, false, mode);
    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerBlobDownload(blob, `${baseName}-anim-4f.png`);
      notify('Hoja animada de 4 fotogramas descargada');
    }, 'image/png');
  };

  const handleDownloadFullAtlas = () => {
    const atlasScale = Math.max(1, Math.min(scale, 4));
    const canvas = renderAtlasCanvas(ALL_ASSETS, 6, atlasScale, 1);
    canvas.toBlob((blob) => {
      if (!blob) return;
      triggerBlobDownload(blob, `avalord-biomas-estructuras-atlas.png`);
      notify(`Atlas completo (${ALL_ASSETS.length} sprites) descargado`);
    }, 'image/png');
  };

  const handleDownloadJSON = () => {
    const payload = {
      nombre: activePreset.name,
      categoria: activePreset.category,
      ancho: stats.width,
      alto: stats.height,
      repetible: Boolean(activePreset.isTileable),
      pixeles: pixels.map((row) =>
        row.map((cell) => (cell ? cell.color : null))
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    triggerBlobDownload(blob, `${baseName}.json`);
    notify('Matriz de colores JSON descargada');
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-[1060px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#272d3d] pb-5">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#e8ecf2]">
              Exportar sprites de Avalord
            </h1>
            <p className="mt-1.5 text-sm text-[#8f99ad] tabular-nums">
              {activePreset.name} · {stats.width} × {stats.height} px · {stats.uniqueColors} colores
            </p>
          </div>
          {lastFeedback && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#e59a3a]">
              <Check className="h-4 w-4" />
              <span>{lastFeedback}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          {/* Preview & settings */}
          <div className="rounded-xl border border-[#272d3d] bg-[#141821] p-5">
            <div
              className={`flex aspect-square items-center justify-center rounded-lg border border-[#272d3d] p-4 ${
                exportTiled ? 'bg-[#0b0d12]' : 'checker-bg'
              }`}
            >
              <PixelPreview
                pixels={previewPixels}
                size={220}
                tiled={exportTiled}
                outline={!exportTiled && outline}
                dayMode={dayMode}
                nightLights={activePreset.nightLights}
                ariaLabel={`Vista previa de exportación de ${activePreset.name}`}
              />
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-[#8f99ad]">Escala del píxel</span>
                  <span className="font-mono text-[#e8ecf2] tabular-nums">
                    {outW} × {outH} px ({scale}×)
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 4, 8].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScale(s)}
                      className={`rounded-lg border py-1.5 font-mono text-xs font-medium transition-colors tabular-nums ${
                        scale === s
                          ? 'border-[#e59a3a] bg-[#e59a3a]/15 text-[#f7d9aa]'
                          : 'border-[#272d3d] bg-[#1a1f2b] text-[#b4bccb] hover:text-[#e8ecf2]'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {activePreset.isTileable ? (
                  <button
                    type="button"
                    onClick={() => setExportTiled((t) => !t)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      exportTiled
                        ? 'border-[#e59a3a]/60 bg-[#e59a3a]/10 text-[#f7d9aa]'
                        : 'border-[#272d3d] bg-[#1a1f2b] text-[#b4bccb]'
                    }`}
                  >
                    <span>Modo mosaico</span>
                    <span>{exportTiled ? 'Bloque 3×3' : 'Tile 1×1'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOutline((o) => !o)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      outline
                        ? 'border-[#e59a3a]/60 bg-[#e59a3a]/10 text-[#f7d9aa]'
                        : 'border-[#272d3d] bg-[#1a1f2b] text-[#b4bccb]'
                    }`}
                  >
                    <span>Contorno extra (1 px)</span>
                    <span>{outline ? 'Sí' : 'No'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Export rows */}
          <div className="divide-y divide-[#272d3d] rounded-xl border border-[#272d3d] bg-[#141821]">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3.5 max-w-md">
                <ImageIcon className="mt-0.5 h-5 w-5 text-[#e59a3a] shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#e8ecf2]">
                    Sprite individual PNG
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#8f99ad]">
                    Fondo transparente y escalado sin desenfoque, listo para tu motor 2D.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadPNG}
                className="inline-flex items-center gap-2 rounded-lg bg-[#e59a3a] px-4 py-2 text-xs font-semibold text-[#0c0e13] transition-colors hover:bg-[#f0ad52] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar PNG
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3.5 max-w-md">
                <Grid className="mt-0.5 h-5 w-5 text-[#cbd5e1] shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#e8ecf2]">
                    Atlas completo de Avalord ({ALL_ASSETS.length} sprites)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#8f99ad]">
                    Empaqueta texturas, estructuras, cuevas, árboles gigantes, rocas, flores, minerales, madera, núcleos mágicos y globos de diálogo en un solo PNG.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadFullAtlas}
                className="inline-flex items-center gap-2 rounded-lg border border-[#272d3d] bg-[#1a1f2b] px-4 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#252c3c] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar atlas
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3.5 max-w-md">
                <Film className="mt-0.5 h-5 w-5 text-[#cbd5e1] shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#e8ecf2]">
                    Hoja animada (4 fotogramas)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#8f99ad]">
                    Ideal para agua de río, orillas con espuma, lava y partículas del portal en tu mapa.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadSpriteSheet}
                className="inline-flex items-center gap-2 rounded-lg border border-[#272d3d] bg-[#1a1f2b] px-4 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#252c3c] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar sheet
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3.5 max-w-md">
                <Code2 className="mt-0.5 h-5 w-5 text-[#cbd5e1] shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#e8ecf2]">
                    Matriz de colores JSON
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#8f99ad]">
                    Cuadrícula {stats.width} × {stats.height} en JSON lista para generar o cargar sprites por código.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadJSON}
                className="inline-flex items-center gap-2 rounded-lg border border-[#272d3d] bg-[#1a1f2b] px-4 py-2 text-xs font-medium text-[#e8ecf2] transition-colors hover:bg-[#252c3c] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
