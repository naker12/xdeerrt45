import React, { useCallback, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ExportPanel } from './components/ExportModal';
import { InventoryView } from './components/InventoryView';
import { PixelEditor2D } from './components/PixelEditor2D';
import { SwordGallery } from './components/SwordGallery';
import { ALL_ASSETS, clonePixels } from './data/swords';
import type {
  AssetCategory,
  DayTimeMode,
  SwordPixel,
  SwordPreset,
} from './types/sword';

type AppView = 'inventory' | 'gallery' | 'editor2d' | 'export';

const INITIAL_ASSET = ALL_ASSETS[0]; // Mar Profundo

export default function App() {
  const [view, setView] = useState<AppView>('inventory');
  const [activeCategory, setActiveCategory] = useState<'todos' | AssetCategory>('todos');
  const [dayMode, setDayMode] = useState<DayTimeMode>('day');
  const [activePresetId, setActivePresetId] = useState<string>(INITIAL_ASSET.id);
  const [basePixels, setBasePixels] = useState<(SwordPixel | null)[][]>(() =>
    clonePixels(INITIAL_ASSET.pixels)
  );
  const [history, setHistory] = useState<(SwordPixel | null)[][][]>([]);
  const [future, setFuture] = useState<(SwordPixel | null)[][][]>([]);

  const activePreset = useMemo(
    () => ALL_ASSETS.find((p) => p.id === activePresetId) ?? ALL_ASSETS[0],
    [activePresetId]
  );

  const selectPreset = useCallback((preset: SwordPreset, nextView?: AppView) => {
    setActivePresetId(preset.id);
    setBasePixels(clonePixels(preset.pixels));
    setHistory([]);
    setFuture([]);
    if (nextView) setView(nextView);
  }, []);

  const handlePixelsChange = useCallback(
    (next: (SwordPixel | null)[][]) => {
      setHistory((prev) => [...prev.slice(-24), clonePixels(basePixels)]);
      setFuture([]);
      setBasePixels(next);
    },
    [basePixels]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFuture((f) => [clonePixels(basePixels), ...f.slice(0, 24)]);
      setBasePixels(previous);
      return prev.slice(0, -1);
    });
  }, [basePixels]);

  const handleRedo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setHistory((h) => [...h.slice(-24), clonePixels(basePixels)]);
      setBasePixels(next);
      return prev.slice(1);
    });
  }, [basePixels]);

  const handleResetPreset = useCallback(() => {
    setHistory((prev) => [...prev.slice(-24), clonePixels(basePixels)]);
    setFuture([]);
    setBasePixels(clonePixels(activePreset.pixels));
  }, [activePreset, basePixels]);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'inventory', label: 'Inventario' },
    { id: 'gallery', label: 'Catálogo' },
    { id: 'editor2d', label: 'Editor 2D' },
    { id: 'export', label: 'Exportar' },
  ];

  return (
    <div
      className={`flex h-screen flex-col overflow-hidden text-[#e8ecf2] ${
        view === 'inventory' ? 'bg-transparent' : 'bg-[#0c0e13]'
      }`}
    >
      {/* Strict 3-zone Top Bar Contract */}
      <header className="z-30 flex h-16 shrink-0 items-center justify-between gap-8 border-b border-[#222735] bg-[#0c0e13] px-6">
        <button
          type="button"
          onClick={() => setView('gallery')}
          className="font-display text-lg font-bold tracking-tight text-[#e8ecf2] whitespace-nowrap shrink-0 hover:text-[#f7d9aa] transition-colors"
        >
          Forja Pixelada
        </button>

        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#e8ecf2]'
                    : 'text-[#8f99ad] hover:text-[#e8ecf2]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#e59a3a]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setView('export')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#e59a3a] px-4 py-2 text-xs font-semibold text-[#0c0e13] transition-colors hover:bg-[#f0ad52] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar
          </button>
        </div>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden">
        {view === 'inventory' && <InventoryView />}

        {view === 'gallery' && (
          <SwordGallery
            activePresetId={activePresetId}
            activeCategory={activeCategory}
            dayMode={dayMode}
            onSelectDayMode={setDayMode}
            onSelectCategory={setActiveCategory}
            onSelectEdit={(preset) => selectPreset(preset, 'editor2d')}
          />
        )}

        {view === 'editor2d' && (
          <PixelEditor2D
            activePreset={activePreset}
            pixels={basePixels}
            activeCategory={activeCategory}
            dayMode={dayMode}
            onSelectDayMode={setDayMode}
            onSelectCategory={setActiveCategory}
            onSelectPreset={(preset) => selectPreset(preset)}
            onChangePixels={handlePixelsChange}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={history.length > 0}
            canRedo={future.length > 0}
            onResetPreset={handleResetPreset}
          />
        )}

        {view === 'export' && (
          <ExportPanel
            activePreset={activePreset}
            pixels={basePixels}
            dayMode={dayMode}
          />
        )}
      </main>
    </div>
  );
}
