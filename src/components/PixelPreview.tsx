import React, { useEffect, useRef } from 'react';
import type { DayTimeMode, SwordPixel, WindowLightRect } from '../types/sword';
import { renderPixelsToCanvas, renderTiledCanvas } from '../utils/pixelRender';

interface PixelPreviewProps {
  pixels: (SwordPixel | null)[][];
  size: number;
  diagonal?: boolean;
  outline?: boolean;
  outlineColor?: string;
  tiled?: boolean;
  dayMode?: DayTimeMode;
  nightLights?: WindowLightRect[];
  className?: string;
  ariaLabel?: string;
}

export const PixelPreview: React.FC<PixelPreviewProps> = ({
  pixels,
  size,
  diagonal = false,
  outline = false,
  outlineColor = '#2a2118',
  tiled = false,
  dayMode = 'day',
  nightLights,
  className = '',
  ariaLabel = 'Vista previa de sprite pixelado',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const rawHeight = pixels.length || 32;
  const rawWidth = pixels[0]?.length ?? 32;
  const maxDim = Math.max(rawWidth, rawHeight);
  const displayW = tiled ? size : Math.round((rawWidth / maxDim) * size);
  const displayH = tiled ? size : Math.round((rawHeight / maxDim) * size);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = pixels[0]?.length ?? 32;
    const height = pixels.length || 32;
    const domMax = Math.max(width, height);
    const scale = tiled
      ? Math.max(1, Math.round(size / (width * 3)))
      : Math.max(1, Math.round(size / domMax));

    const rendered = tiled
      ? renderTiledCanvas(pixels, 3, scale)
      : renderPixelsToCanvas(pixels, {
          scale,
          diagonal,
          outline,
          outlineColor,
        });

    canvas.width = rendered.width;
    canvas.height = rendered.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(rendered, 0, 0);

    // Exact Día / Tarde / Noche multiply tint from isla-pixelada_f9303c17.html
    if (dayMode !== 'day') {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      const overlay = document.createElement('canvas');
      overlay.width = canvas.width;
      overlay.height = canvas.height;
      const ox = overlay.getContext('2d')!;
      ox.drawImage(rendered, 0, 0);
      ox.globalCompositeOperation = 'multiply';
      ox.fillStyle = dayMode === 'dusk' ? '#f0b080' : '#5662b0';
      ox.fillRect(0, 0, overlay.width, overlay.height);
      ox.globalCompositeOperation = 'source-atop';
      ox.fillStyle =
        dayMode === 'dusk' ? 'rgba(255,120,60,0.10)' : 'rgba(10,20,60,0.14)';
      ox.fillRect(0, 0, overlay.width, overlay.height);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(overlay, 0, 0);
      ctx.restore();

      // Warm glowing windows / forge hearth / portal runes at night
      if (dayMode === 'night' && nightLights && !tiled && !diagonal) {
        for (const l of nightLights) {
          const lx = l.x * scale;
          const ly = l.y * scale;
          const lw = l.w * scale;
          const lh = l.h * scale;
          ctx.fillStyle = l.color === '#c084fc' ? 'rgba(192,132,252,0.32)' : 'rgba(255,224,138,0.28)';
          ctx.fillRect(lx - scale, ly - scale, lw + scale * 2, lh + scale * 2);
          ctx.fillStyle = l.color ?? '#ffe08a';
          ctx.fillRect(lx, ly, lw, lh);
        }
      }
    }
  }, [pixels, size, diagonal, outline, outlineColor, tiled, dayMode, nightLights]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: displayW, height: displayH }}
      className={`pixelated block select-none ${className}`}
      aria-label={ariaLabel}
    />
  );
};
