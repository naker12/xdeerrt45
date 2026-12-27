import React, { useMemo, useState } from 'react';
import { Backpack, X } from 'lucide-react';
import {
  AVALORD_CURRENCIES,
  INITIAL_WALLET,
  formatAvalordPrice,
  type GrimoireItem,
  type SpecialItem,
} from '../data/avalordSections';
import {
  BAG_SIZE,
  EQUIP_SLOT_LABELS,
  GRADE_META,
  INVENTORY_ITEMS,
  computePlayerStatus,
  createInitialBag,
  createInitialEquipped,
  createInitialPouches,
  type BagEquipSlot,
  type EquipSlot,
  type InventoryItemDef,
  type InventorySlotEntry,
} from '../data/inventoryItems';
import { CompanerosTab, DomaViajeTab, GrimoriosTab } from './InventorySectionTabs';
import { PixelPreview } from './PixelPreview';
import { PlayerStatusPanel } from './PlayerStatusPanel';

const BODY_ROWS: EquipSlot[][] = [
  ['mask', 'helmet', 'necklace'],
  ['weaponMain', 'chest', 'weaponOff'],
  ['back', 'pants', 'boots'],
];

const RING_SLOTS: EquipSlot[] = ['ring1', 'ring2', 'ring3', 'ring4'];
const BAG_EQUIP_SLOTS: BagEquipSlot[] = ['bag1', 'bag2', 'bag3'];

const SLOT_BORDER_UNIFORM = '#68553b';

type SectionTab = 'inventario' | 'grimorios' | 'doma' | 'companeros';

const SECTION_TABS: { id: SectionTab; label: string }[] = [
  { id: 'inventario', label: 'Equipo y bolsa' },
  { id: 'grimorios', label: 'Grimorios' },
  { id: 'doma', label: 'Doma y viaje' },
  { id: 'companeros', label: 'Compañeros' },
];

type Selection =
  | { kind: 'equip'; slot: EquipSlot }
  | { kind: 'main'; index: number }
  | { kind: 'pouch'; bagSlot: BagEquipSlot; index: number }
  | { kind: 'grimoire'; item: GrimoireItem }
  | { kind: 'special'; item: SpecialItem }
  | null;

function isBagSlot(slot: EquipSlot): slot is BagEquipSlot {
  return slot === 'bag1' || slot === 'bag2' || slot === 'bag3';
}

function FrameCorners() {
  return (
    <>
      <span aria-hidden="true" className="inv-frame-crest" />
      <span aria-hidden="true" className="inv-corner inv-corner-tl" />
      <span aria-hidden="true" className="inv-corner inv-corner-tr" />
      <span aria-hidden="true" className="inv-corner inv-corner-bl" />
      <span aria-hidden="true" className="inv-corner inv-corner-br" />
    </>
  );
}

/** Exact 8 animated orbiting ki particles around an Aura/Ki item */
const AuraVisual: React.FC<{
  def: InventoryItemDef;
  size: number;
  ringRadius: number;
}> = ({ def, size, ringRadius }) => {
  const strong = def.auraStyle === 'unstoppable';
  const colors = strong
    ? ['#fef08a', '#fb923c', '#fde047', '#f97316', '#fef08a', '#fb923c', '#fde047', '#ef4444']
    : ['#94a3b8', '#64748b', '#cbd5e1', '#64748b', '#94a3b8', '#475569', '#94a3b8', '#64748b'];

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size + ringRadius * 2, height: size + ringRadius * 2 }}
    >
      <div
        className={`pointer-events-none absolute inset-0 ${
          strong ? 'inv-ki-ring-strong' : 'inv-ki-ring-weak'
        }`}
      >
        {colors.map((col, i) => {
          const angle = (i * Math.PI * 2) / 8;
          const ox = Math.cos(angle) * ringRadius;
          const oy = Math.sin(angle) * ringRadius;
          const pSize = strong ? (i % 2 === 0 ? 5 : 4) : 3;
          return (
            <span
              key={i}
              aria-hidden="true"
              className={`absolute left-1/2 top-1/2 ${
                strong ? 'inv-ki-dot-strong' : 'inv-ki-dot-weak'
              }`}
              style={{
                width: pSize,
                height: pSize,
                marginLeft: ox - pSize / 2,
                marginTop: oy - pSize / 2,
                backgroundColor: col,
                animationDelay: `${i * 0.16}s`,
              }}
            />
          );
        })}
      </div>
      <PixelPreview
        pixels={def.pixels}
        size={size}
        ariaLabel={def.name}
        className="relative z-10"
      />
    </div>
  );
};

export const InventoryView: React.FC = () => {
  const [section, setSection] = useState<SectionTab>('inventario');
  const [equipped, setEquipped] = useState<Record<EquipSlot, string | null>>(() =>
    createInitialEquipped()
  );
  const [bag, setBag] = useState<(InventorySlotEntry | null)[]>(() => createInitialBag());
  const [pouches, setPouches] = useState<Record<BagEquipSlot, (InventorySlotEntry | null)[]>>(() =>
    createInitialPouches(createInitialEquipped())
  );
  const [activeBagSlot, setActiveBagSlot] = useState<BagEquipSlot>('bag1');
  const [selection, setSelection] = useState<Selection>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const equippedBagSlots = BAG_EQUIP_SLOTS.filter((slot) => Boolean(equipped[slot]));
  const visibleBagSlot: BagEquipSlot | null = equippedBagSlots.includes(activeBagSlot)
    ? activeBagSlot
    : equippedBagSlots[0] ?? null;
  const visibleBagDef =
    visibleBagSlot && equipped[visibleBagSlot]
      ? INVENTORY_ITEMS[equipped[visibleBagSlot]!] ?? null
      : null;
  const visiblePouch = visibleBagSlot ? pouches[visibleBagSlot] : [];

  const mainUsedCount = bag.reduce((acc, s) => acc + (s ? 1 : 0), 0);
  const pouchUsedCount = (slot: BagEquipSlot) =>
    pouches[slot].reduce((acc, s) => acc + (s ? 1 : 0), 0);

  const { status, buffs } = useMemo(() => computePlayerStatus(equipped), [equipped]);

  const selectedEntry: InventorySlotEntry | null = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === 'main') return bag[selection.index] ?? null;
    if (selection.kind === 'pouch') return pouches[selection.bagSlot][selection.index] ?? null;
    return null;
  }, [bag, pouches, selection]);

  const selectedItemDef: InventoryItemDef | null = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === 'equip') {
      const id = equipped[selection.slot];
      return id ? INVENTORY_ITEMS[id] ?? null : null;
    }
    if (selection.kind === 'main' || selection.kind === 'pouch') {
      return selectedEntry ? INVENTORY_ITEMS[selectedEntry.itemId] ?? null : null;
    }
    return null;
  }, [equipped, selectedEntry, selection]);

  const clearSelection = () => setSelection(null);

  const switchSection = (next: SectionTab) => {
    setSection(next);
    setSelection(null);
    setNotice(null);
  };

  const handleUnequipBag = (slot: BagEquipSlot) => {
    const currentBagId = equipped[slot];
    if (!currentBagId) return;
    const lostCount = pouchUsedCount(slot);
    const emptyIdx = bag.findIndex((s) => s === null);

    setEquipped((prev) => ({ ...prev, [slot]: null }));
    setPouches((prev) => ({ ...prev, [slot]: [] }));
    if (emptyIdx !== -1) {
      setBag((prev) => {
        const next = [...prev];
        next[emptyIdx] = { itemId: currentBagId, quantity: 1 };
        return next;
      });
    }
    setSelection(null);
    setNotice(
      lostCount > 0
        ? `${EQUIP_SLOT_LABELS[slot]} desequipada: desaparecieron sus casillas y ${lostCount} objeto(s) guardados.`
        : `${EQUIP_SLOT_LABELS[slot]} desequipada: sus casillas adicionales desaparecieron.`
    );
  };

  const handleEquipFromMain = (mainIndex: number) => {
    const entry = bag[mainIndex];
    if (!entry) return;
    const def = INVENTORY_ITEMS[entry.itemId];
    if (!def || !def.equipSlot) return;

    if (def.equipSlot === 'bag') {
      // Pick the first empty bag slot, otherwise swap active bag slot
      const targetSlot: BagEquipSlot =
        BAG_EQUIP_SLOTS.find((s) => !equipped[s]) ?? visibleBagSlot ?? 'bag1';
      const previousId = equipped[targetSlot];
      const lostCount = previousId ? pouchUsedCount(targetSlot) : 0;
      const newSize = def.bagBonusSlots ?? 0;

      setEquipped((prev) => ({ ...prev, [targetSlot]: def.id }));
      setBag((prev) => {
        const next = [...prev];
        next[mainIndex] = previousId ? { itemId: previousId, quantity: 1 } : null;
        return next;
      });
      setPouches((prev) => ({
        ...prev,
        [targetSlot]: Array.from({ length: newSize }, () => null),
      }));
      setActiveBagSlot(targetSlot);
      setSelection({ kind: 'equip', slot: targetSlot });
      setNotice(
        lostCount > 0
          ? `${def.name} en ${EQUIP_SLOT_LABELS[targetSlot]}: se perdieron ${lostCount} objeto(s) de la bolsa anterior.`
          : `${def.name} equipada en ${EQUIP_SLOT_LABELS[targetSlot]} (+${newSize} casillas).`
      );
      return;
    }

    const targetSlot = def.equipSlot;
    const previousId = equipped[targetSlot];
    setEquipped((prev) => ({ ...prev, [targetSlot]: def.id }));
    setBag((prev) => {
      const next = [...prev];
      next[mainIndex] = previousId ? { itemId: previousId, quantity: 1 } : null;
      return next;
    });
    setSelection({ kind: 'equip', slot: targetSlot });
    setNotice(null);
  };

  const handleUnequipStandard = (slot: EquipSlot) => {
    if (isBagSlot(slot)) {
      handleUnequipBag(slot);
      return;
    }
    const id = equipped[slot];
    if (!id) return;
    const emptyIdx = bag.findIndex((s) => s === null);
    if (emptyIdx === -1) {
      setNotice('No hay casillas libres en el inventario principal.');
      return;
    }
    setEquipped((prev) => ({ ...prev, [slot]: null }));
    setBag((prev) => {
      const next = [...prev];
      next[emptyIdx] = { itemId: id, quantity: 1 };
      return next;
    });
    setSelection(null);
    setNotice(null);
  };

  const handleMoveMainToPouch = (mainIndex: number, targetBag: BagEquipSlot) => {
    const entry = bag[mainIndex];
    if (!entry) return;
    const freeIdx = pouches[targetBag].findIndex((s) => s === null);
    if (freeIdx === -1) {
      setNotice(`${EQUIP_SLOT_LABELS[targetBag]} está llena.`);
      return;
    }
    setBag((prev) => {
      const next = [...prev];
      next[mainIndex] = null;
      return next;
    });
    setPouches((prev) => {
      const arr = [...prev[targetBag]];
      arr[freeIdx] = entry;
      return { ...prev, [targetBag]: arr };
    });
    setActiveBagSlot(targetBag);
    setSelection({ kind: 'pouch', bagSlot: targetBag, index: freeIdx });
    setNotice(null);
  };

  const handleMovePouchToMain = (targetBag: BagEquipSlot, pouchIndex: number) => {
    const entry = pouches[targetBag][pouchIndex];
    if (!entry) return;
    const freeIdx = bag.findIndex((s) => s === null);
    if (freeIdx === -1) {
      setNotice('El inventario principal está lleno.');
      return;
    }
    setPouches((prev) => {
      const arr = [...prev[targetBag]];
      arr[pouchIndex] = null;
      return { ...prev, [targetBag]: arr };
    });
    setBag((prev) => {
      const next = [...prev];
      next[freeIdx] = entry;
      return next;
    });
    setSelection({ kind: 'main', index: freeIdx });
    setNotice(null);
  };

  const renderEquipSlot = (slot: EquipSlot, isAura = false) => {
    const id = equipped[slot];
    const def = id ? INVENTORY_ITEMS[id] : null;
    const active = selection?.kind === 'equip' && selection.slot === slot;
    const gradeStyle = def ? GRADE_META[def.grade] : null;
    const isBag = isBagSlot(slot);

    return (
      <div key={slot} className="flex min-w-0 flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => {
            if (!def) {
              clearSelection();
              return;
            }
            if (isBag) setActiveBagSlot(slot);
            if (active) {
              clearSelection();
            } else {
              setSelection({ kind: 'equip', slot });
            }
          }}
          aria-label={def ? `${EQUIP_SLOT_LABELS[slot]}: ${def.name}` : EQUIP_SLOT_LABELS[slot]}
          className={`relative flex items-center justify-center rounded-md border-2 transition-transform duration-150 ${
            isAura ? 'h-[64px] w-full' : 'aspect-square w-full'
          } ${def ? 'hover:scale-[1.04]' : 'inv-slot-empty'} ${active ? 'scale-[1.05]' : ''}`}
          style={{
            borderColor: active ? '#e59a3a' : SLOT_BORDER_UNIFORM,
            backgroundImage: gradeStyle ? gradeStyle.bg : undefined,
            boxShadow:
              'inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 0 rgba(255,255,255,0.06), 0 0 0 1px #080a0e',
          }}
        >
          {def ? (
            def.auraStyle ? (
              <AuraVisual def={def} size={isAura ? 36 : 30} ringRadius={isAura ? 22 : 14} />
            ) : (
              <>
                <PixelPreview
                  pixels={def.pixels}
                  size={slot.startsWith('ring') || isBag ? 30 : 36}
                  ariaLabel={def.name}
                />
                {def.bagRank && (
                  <span className="pointer-events-none absolute left-1 top-0.5 font-mono text-[9px] font-bold text-[#f0e6d2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {def.bagRank}
                  </span>
                )}
              </>
            )
          ) : isBag ? (
            <Backpack className="h-4 w-4 text-[#475061]" aria-hidden="true" />
          ) : null}
        </button>
        <span className="max-w-full truncate whitespace-nowrap text-[10px] font-medium leading-tight text-[#9ca6b8]">
          {EQUIP_SLOT_LABELS[slot]}
        </span>
      </div>
    );
  };

  const renderItemSlot = (
    kind: 'main' | 'pouch',
    idx: number,
    entry: InventorySlotEntry | null,
    bagSlot?: BagEquipSlot
  ) => {
    const def = entry ? INVENTORY_ITEMS[entry.itemId] : null;
    const active =
      kind === 'main'
        ? selection?.kind === 'main' && selection.index === idx
        : selection?.kind === 'pouch' && selection.bagSlot === bagSlot && selection.index === idx;
    const gradeStyle = def ? GRADE_META[def.grade] : null;

    return (
      <button
        key={`${kind}-${bagSlot ?? 'main'}-${idx}`}
        type="button"
        onClick={() => {
          if (!def) {
            clearSelection();
            return;
          }
          if (active) {
            clearSelection();
          } else if (kind === 'main') {
            setSelection({ kind: 'main', index: idx });
          } else if (bagSlot) {
            setSelection({ kind: 'pouch', bagSlot, index: idx });
          }
        }}
        aria-label={def ? def.name : 'Ranura vacía'}
        className={`relative flex aspect-square min-h-[50px] items-center justify-center rounded-md border-2 transition-transform duration-150 ${
          def ? 'hover:scale-[1.04]' : 'inv-slot-empty'
        } ${active ? 'scale-[1.05]' : ''}`}
        style={{
          borderColor: active ? '#e59a3a' : SLOT_BORDER_UNIFORM,
          backgroundImage: gradeStyle ? gradeStyle.bg : undefined,
          boxShadow:
            'inset 0 2px 6px rgba(0,0,0,0.55), inset 0 -1px 0 rgba(255,255,255,0.06), 0 0 0 1px #080a0e',
        }}
      >
        {def && (
          <>
            {def.auraStyle ? (
              <AuraVisual def={def} size={26} ringRadius={13} />
            ) : (
              <PixelPreview pixels={def.pixels} size={34} ariaLabel={def.name} />
            )}
            {def.bagBonusSlots && (
              <span className="pointer-events-none absolute left-1 top-0.5 font-mono text-[9px] font-bold text-[#e5c282] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                +{def.bagBonusSlots}
              </span>
            )}
            {entry!.quantity > 1 && (
              <span className="pointer-events-none absolute bottom-0.5 right-1 font-mono text-[10px] font-semibold text-[#f0e6d2] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {entry!.quantity}
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  const freeBagTargets = BAG_EQUIP_SLOTS.filter(
    (s) => Boolean(equipped[s]) && pouches[s].some((slot) => slot === null)
  );

  // Unified info panel details for items, grimoires, or special items
  const hasSelectionPanel = selection !== null;

  return (
    <div
      className="flex h-full items-start justify-center overflow-y-auto bg-transparent px-4 py-8 sm:px-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) clearSelection();
      }}
    >
      <div className="flex w-full max-w-[1440px] flex-col items-center justify-center gap-5 xl:flex-row xl:items-start">
        {/* Left: Player Status Panel (Nv. 25 per Avalord doc) */}
        <PlayerStatusPanel status={status} buffs={buffs} />

        {/* Center: Clean Tabbed Inventory Panel */}
        <section
          aria-label="Modelo de inventario"
          className="inv-panel-texture relative w-full max-w-[820px] min-w-0 flex-1 rounded-lg p-5 sm:p-6"
        >
          <FrameCorners />

          {/* Header + Section Switch Buttons (keeps each view clean & uncluttered!) */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="font-display text-2xl font-bold tracking-wide text-[#f0e6d2]">
              Inventario
            </h1>
            <nav
              aria-label="Secciones del inventario"
              className="flex flex-wrap items-center gap-1.5"
            >
              {SECTION_TABS.map((t) => {
                const active = section === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => switchSection(t.id)}
                    aria-pressed={active}
                    className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold tracking-wide transition-colors ${
                      active
                        ? 'border-[#e59a3a] bg-[#3a2812]/90 text-[#fde68a]'
                        : 'border-[#3f382f] bg-[#0e121a] text-[#9ca6b8] hover:border-[#8c7651] hover:text-[#f0e6d2]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="inv-divider my-3.5" aria-hidden="true" />

          {notice && section === 'inventario' && (
            <p className="mb-3 text-[11px] font-medium text-[#fbbf24]" role="status">
              {notice}
            </p>
          )}

          {/* TAB 1: Equipo y bolsa (clean core screen) */}
          {section === 'inventario' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[264px_minmax(0,1fr)] md:items-start">
              {/* Equipment Grid: 9 body + 4 rings + 3 bag slots + Aura/Ki */}
              <div
                className="inv-well rounded-md p-3"
                aria-label="Equipo"
              >
                <div className="space-y-2.5">
                  {BODY_ROWS.map((row, rIdx) => (
                    <div key={rIdx} className="grid grid-cols-3 gap-2.5">
                      {row.map((slot) => renderEquipSlot(slot))}
                    </div>
                  ))}

                  <div className="inv-divider my-1.5" aria-hidden="true" />

                  <div className="grid grid-cols-4 gap-2">
                    {RING_SLOTS.map((slot) => renderEquipSlot(slot))}
                  </div>

                  {/* 3 Bag Slots (per doc: hasta 3 bolsas a la vez!) */}
                  <div className="grid grid-cols-3 gap-2.5 pt-0.5">
                    {BAG_EQUIP_SLOTS.map((slot) => renderEquipSlot(slot))}
                  </div>

                  {/* Aura / Ki Slot (8 animated particles) */}
                  <div className="pt-0.5">{renderEquipSlot('aura', true)}</div>
                </div>
              </div>

              {/* Right Column: 5 currencies + Main 30-slot bag + 1 active equipped bag well */}
              <div className="space-y-3.5">
                {/* Main Inventory */}
                <div className="inv-well rounded-md p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-display font-semibold tracking-wider text-[#dfb468] uppercase">
                      Inventario principal
                    </span>
                    <span className="font-mono text-[#b5a790] tabular-nums">
                      {mainUsedCount} / {BAG_SIZE}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-5 gap-2 sm:grid-cols-6"
                    aria-label="Inventario principal"
                  >
                    {Array.from({ length: BAG_SIZE }, (_, idx) =>
                      renderItemSlot('main', idx, bag[idx] ?? null)
                    )}
                  </div>
                </div>

                {/* Compact 5-currency strip (auto-converting Avalord economy) */}
                <div
                  className="inv-well flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-md px-3 py-2 text-[11px] tabular-nums"
                  aria-label="Monedas de Avalord"
                >
                  {AVALORD_CURRENCIES.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-1.5"
                      title={`${c.name} (${c.copperValue.toLocaleString('es-ES')} cobre)`}
                    >
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full border"
                        style={{ backgroundColor: c.color, borderColor: c.ring }}
                        aria-hidden="true"
                      />
                      <span className="text-[#8f99ad]">{c.short}</span>
                      <span className="font-mono font-semibold text-[#f0e6d2]">
                        {INITIAL_WALLET[c.id]}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Separate Equipped Bags Compartment (shows 1 active bag at a time to avoid clutter!) */}
                {equippedBagSlots.length > 0 && visibleBagSlot && visibleBagDef ? (
                  <div
                    className="inv-pouch-well rounded-md p-3"
                    aria-label={`Compartimento de ${visibleBagDef.name}`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {equippedBagSlots.map((slot) => {
                          const d = INVENTORY_ITEMS[equipped[slot]!];
                          const active = slot === visibleBagSlot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setActiveBagSlot(slot)}
                              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold transition-colors ${
                                active
                                  ? 'border-[#e59a3a] bg-[#3a2812]/80 text-[#fde68a]'
                                  : 'border-[#3f382f] bg-[#111620] text-[#9ca6b8] hover:text-[#f0e6d2]'
                              }`}
                            >
                              <Backpack className="h-3 w-3" />
                              <span>{d?.name ?? EQUIP_SLOT_LABELS[slot]}</span>
                            </button>
                          );
                        })}
                      </div>
                      <span className="font-mono text-[11px] text-[#9ca6b8] tabular-nums">
                        {pouchUsedCount(visibleBagSlot)} / {visiblePouch.length}
                      </span>
                    </div>

                    <div className="max-h-[210px] overflow-y-auto pr-0.5">
                      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                        {visiblePouch.map((entry, idx) =>
                          renderItemSlot('pouch', idx, entry, visibleBagSlot)
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-[#3c362e] bg-[#0a0d12]/40 px-3 py-2.5 text-center text-[11px] text-[#7c8599]">
                    Sin bolsas equipadas — puedes llevar hasta 3 bolsas mágicas a la vez.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Grimorios */}
          {section === 'grimorios' && (
            <GrimoriosTab
              selectedId={selection?.kind === 'grimoire' ? selection.item.id : null}
              onSelect={(item) => setSelection({ kind: 'grimoire', item })}
            />
          )}

          {/* TAB 3: Doma y viaje (doma, contratos y 5 fragmentos de carta náutica) */}
          {section === 'doma' && (
            <DomaViajeTab
              selectedId={selection?.kind === 'special' ? selection.item.id : null}
              onSelect={(item) => setSelection({ kind: 'special', item })}
            />
          )}

          {/* TAB 4: Compañeros y mascota */}
          {section === 'companeros' && <CompanerosTab />}
        </section>

        {/* Right: Contextual Info Panel (ONLY visible when something is selected) */}
        {hasSelectionPanel && (
          <aside
            aria-label="Información del objeto seleccionado"
            className="inv-panel-texture relative w-full shrink-0 rounded-lg p-5 xl:w-[276px]"
          >
            <FrameCorners />

            {/* Case A: Item / Equipment / Bag / Aura */}
            {selectedItemDef &&
              (selection.kind === 'equip' ||
                selection.kind === 'main' ||
                selection.kind === 'pouch') && (
                <>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold tracking-wide text-[#f0e6d2]">
                        {selectedItemDef.name}
                      </h2>
                      <p
                        className="mt-0.5 text-xs font-medium"
                        style={{ color: GRADE_META[selectedItemDef.grade].text }}
                      >
                        {GRADE_META[selectedItemDef.grade].label}
                        {selectedItemDef.bagRank ? ` · Rango ${selectedItemDef.bagRank}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Cerrar información"
                      className="rounded-md border border-[#3f382f] p-1.5 text-[#9ca6b8] transition-colors hover:border-[#8c7651] hover:text-[#f0e6d2]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="inv-divider mb-3.5" aria-hidden="true" />

                  <div
                    className="mb-3.5 flex h-32 items-center justify-center rounded-md border-2"
                    style={{
                      borderColor: SLOT_BORDER_UNIFORM,
                      backgroundImage: GRADE_META[selectedItemDef.grade].bg,
                      boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.6), 0 0 0 1px #080a0e',
                    }}
                  >
                    {selectedItemDef.auraStyle ? (
                      <AuraVisual def={selectedItemDef} size={58} ringRadius={36} />
                    ) : (
                      <PixelPreview
                        pixels={selectedItemDef.pixels}
                        size={80}
                        ariaLabel={selectedItemDef.name}
                      />
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[#c6ccd6]">
                    {selectedItemDef.description}
                  </p>

                  <dl className="mt-3.5 space-y-1.5 border-t border-[#3f382f] pt-3 text-xs tabular-nums">
                    {selection.kind === 'equip' && (
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8f99ad]">Ranura</dt>
                        <dd className="text-[#f0e6d2]">{EQUIP_SLOT_LABELS[selection.slot]}</dd>
                      </div>
                    )}
                    {selectedItemDef.bagBonusSlots && (
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8f99ad]">Espacios extra</dt>
                        <dd className="font-mono text-[#e5c282]">
                          +{selectedItemDef.bagBonusSlots}
                        </dd>
                      </div>
                    )}
                    {selectedEntry && (
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8f99ad]">Cantidad</dt>
                        <dd className="font-mono text-[#f0e6d2]">{selectedEntry.quantity}</dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <dt className="shrink-0 text-[#8f99ad]">Valor</dt>
                      <dd className="text-right font-mono text-[#fcd34d]">
                        {formatAvalordPrice(selectedItemDef.valueCopper, selectedItemDef.notForSale)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="shrink-0 text-[#8f99ad]">Origen</dt>
                      <dd className="text-right text-[#d4d9e2]">{selectedItemDef.origin}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 space-y-2">
                    {selection.kind === 'equip' &&
                      isBagSlot(selection.slot) &&
                      pouchUsedCount(selection.slot) > 0 && (
                        <p className="rounded border border-[#6b2d2d] bg-[#2a1215]/80 px-2.5 py-2 text-[11px] leading-snug text-[#fca5a5]">
                          Al desequiparla desaparecerán sus casillas y los{' '}
                          {pouchUsedCount(selection.slot)} objeto(s) guardados dentro.
                        </p>
                      )}

                    {selection.kind === 'equip' && (
                      <button
                        type="button"
                        onClick={() => handleUnequipStandard(selection.slot)}
                        className={`w-full rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                          isBagSlot(selection.slot) && pouchUsedCount(selection.slot) > 0
                            ? 'border-[#b91c1c] bg-[#7f1d1d]/70 text-[#fee2e2] hover:bg-[#991b1b]'
                            : 'border-[#5a5043] bg-[#1e2330] text-[#f0e6d2] hover:border-[#e59a3a]'
                        }`}
                      >
                        {isBagSlot(selection.slot) ? 'Desequipar bolsa' : 'Desequipar'}
                      </button>
                    )}

                    {selection.kind === 'main' && selectedItemDef.equipSlot && (
                      <button
                        type="button"
                        onClick={() => handleEquipFromMain(selection.index)}
                        className="w-full rounded-md border border-[#b88332] bg-[#4a3214]/80 px-3 py-2 text-xs font-semibold text-[#fde68a] transition-colors hover:bg-[#664419]"
                      >
                        {selectedItemDef.category === 'bolsa' ? 'Equipar bolsa' : 'Equipar'}
                      </button>
                    )}

                    {selection.kind === 'main' &&
                      selectedItemDef.category !== 'bolsa' &&
                      freeBagTargets.map((targetBag) => (
                        <button
                          key={targetBag}
                          type="button"
                          onClick={() => handleMoveMainToPouch(selection.index, targetBag)}
                          className="w-full rounded-md border border-[#4f483d] bg-[#181e29] px-3 py-1.5 text-xs font-medium text-[#d4d9e2] transition-colors hover:border-[#8c7651] hover:text-[#f0e6d2]"
                        >
                          Mover a {EQUIP_SLOT_LABELS[targetBag]}
                        </button>
                      ))}

                    {selection.kind === 'pouch' && bag.some((s) => s === null) && (
                      <button
                        type="button"
                        onClick={() => handleMovePouchToMain(selection.bagSlot, selection.index)}
                        className="w-full rounded-md border border-[#4f483d] bg-[#181e29] px-3 py-2 text-xs font-medium text-[#d4d9e2] transition-colors hover:border-[#8c7651] hover:text-[#f0e6d2]"
                      >
                        Mover al inventario principal
                      </button>
                    )}
                  </div>
                </>
              )}

            {/* Case B: Grimoire */}
            {selection.kind === 'grimoire' && (
              <>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-wide text-[#f0e6d2]">
                      {selection.item.name}
                    </h2>
                    <p
                      className="mt-0.5 text-xs font-medium"
                      style={{ color: GRADE_META[selection.item.grade].text }}
                    >
                      {selection.item.type} · Grimorio
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelection}
                    aria-label="Cerrar información"
                    className="rounded-md border border-[#3f382f] p-1.5 text-[#9ca6b8] hover:border-[#8c7651] hover:text-[#f0e6d2]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="inv-divider mb-3.5" aria-hidden="true" />
                <div
                  className="mb-3.5 flex h-28 items-center justify-center rounded-md border-2"
                  style={{
                    borderColor: SLOT_BORDER_UNIFORM,
                    backgroundImage: GRADE_META[selection.item.grade].bg,
                  }}
                >
                  <PixelPreview
                    pixels={selection.item.pixels}
                    size={72}
                    ariaLabel={selection.item.name}
                  />
                </div>
                <p className="text-xs leading-relaxed text-[#c6ccd6]">
                  {selection.item.description}
                </p>
                <dl className="mt-3.5 space-y-1.5 border-t border-[#3f382f] pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8f99ad]">Activa</dt>
                    <dd className="text-right text-[#fde68a]">{selection.item.activeExample}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8f99ad]">Pasiva</dt>
                    <dd className="text-right text-[#93c5fd]">{selection.item.passiveExample}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8f99ad]">Alcance</dt>
                    <dd className="text-right text-[#e8ecf2]">{selection.item.scope}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8f99ad]">Compatible</dt>
                    <dd className="text-right text-[#d4d9e2]">{selection.item.compatible}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8f99ad]">Valor</dt>
                    <dd className="font-mono text-[#fcd34d]">
                      {formatAvalordPrice(selection.item.valueCopper)}
                    </dd>
                  </div>
                </dl>
              </>
            )}

            {/* Case C: Taming / Contract / Nautical Chart Fragment */}
            {selection.kind === 'special' && (
              <>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-wide text-[#f0e6d2]">
                      {selection.item.name}
                    </h2>
                    <p
                      className="mt-0.5 text-xs font-medium"
                      style={{ color: GRADE_META[selection.item.grade].text }}
                    >
                      {selection.item.kind}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelection}
                    aria-label="Cerrar información"
                    className="rounded-md border border-[#3f382f] p-1.5 text-[#9ca6b8] hover:border-[#8c7651] hover:text-[#f0e6d2]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="inv-divider mb-3.5" aria-hidden="true" />
                <div
                  className="mb-3.5 flex h-28 items-center justify-center rounded-md border-2"
                  style={{
                    borderColor: SLOT_BORDER_UNIFORM,
                    backgroundImage: GRADE_META[selection.item.grade].bg,
                  }}
                >
                  <PixelPreview
                    pixels={selection.item.pixels}
                    size={72}
                    ariaLabel={selection.item.name}
                  />
                </div>
                <p className="text-xs leading-relaxed text-[#c6ccd6]">
                  {selection.item.description}
                </p>
                <dl className="mt-3.5 space-y-1.5 border-t border-[#3f382f] pt-3 text-xs tabular-nums">
                  {selection.item.quantity !== undefined && (
                    <div className="flex justify-between">
                      <dt className="text-[#8f99ad]">Cantidad</dt>
                      <dd className="font-mono text-[#f0e6d2]">{selection.item.quantity}</dd>
                    </div>
                  )}
                  {selection.item.collected !== undefined && (
                    <div className="flex justify-between">
                      <dt className="text-[#8f99ad]">Estado</dt>
                      <dd
                        className={
                          selection.item.collected ? 'text-[#86efac]' : 'text-[#94a3b8]'
                        }
                      >
                        {selection.item.collected ? 'Obtenido' : 'Pendiente'}
                      </dd>
                    </div>
                  )}
                  {selection.item.valueCopper > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#8f99ad]">Valor</dt>
                      <dd className="font-mono text-[#fcd34d]">
                        {formatAvalordPrice(selection.item.valueCopper)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="shrink-0 text-[#8f99ad]">Origen</dt>
                    <dd className="text-right text-[#d4d9e2]">{selection.item.origin}</dd>
                  </div>
                </dl>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
