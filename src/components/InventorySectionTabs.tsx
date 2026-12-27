import React, { useState } from 'react';
import {
  COMPANION_PROFILES,
  GRIMOIRE_ITEMS,
  TAMING_AND_VOYAGE_ITEMS,
  type GrimoireItem,
  type SpecialItem,
} from '../data/avalordSections';
import { GRADE_META } from '../data/inventoryItems';
import { PixelPreview } from './PixelPreview';

const SLOT_BORDER_UNIFORM = '#68553b';

interface GrimoriosTabProps {
  selectedId: string | null;
  onSelect: (item: GrimoireItem) => void;
}

export const GrimoriosTab: React.FC<GrimoriosTabProps> = ({ selectedId, onSelect }) => (
  <div className="space-y-3" aria-label="Grimorios">
    <p className="text-xs text-[#9ca6b8]">
      Enseñan habilidades activas o pasivas a tus compañeros y mascotas. Se gastan al usarlos.
    </p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {GRIMOIRE_ITEMS.map((g) => {
        const active = selectedId === g.id;
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onSelect(g)}
            className={`inv-well flex items-center gap-3.5 rounded-md p-3 text-left transition-transform duration-150 hover:scale-[1.01] ${
              active ? 'scale-[1.01]' : ''
            }`}
            style={{
              borderColor: active ? '#e59a3a' : SLOT_BORDER_UNIFORM,
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.65), 0 0 0 1px #080a0e',
            }}
          >
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border-2"
              style={{
                borderColor: SLOT_BORDER_UNIFORM,
                backgroundImage: GRADE_META[g.grade].bg,
                boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55)',
              }}
            >
              <PixelPreview pixels={g.pixels} size={38} ariaLabel={g.name} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-bold text-[#f0e6d2]">{g.name}</p>
              <p
                className="text-[11px] font-medium"
                style={{ color: GRADE_META[g.grade].text }}
              >
                {g.type}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#9ca6b8]">
                {g.activeExample}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

interface DomaViajeTabProps {
  selectedId: string | null;
  onSelect: (item: SpecialItem) => void;
}

export const DomaViajeTab: React.FC<DomaViajeTabProps> = ({ selectedId, onSelect }) => {
  const taming = TAMING_AND_VOYAGE_ITEMS.filter((i) => i.kind !== 'Carta náutica');
  const charts = TAMING_AND_VOYAGE_ITEMS.filter((i) => i.kind === 'Carta náutica');
  const collectedCount = charts.filter((c) => c.collected).length;

  return (
    <div className="space-y-4" aria-label="Doma y viaje">
      {/* Taming & contracts */}
      <div className="inv-well rounded-md p-3.5">
        <div className="mb-2.5 flex items-center justify-between text-[11px]">
          <span className="font-display font-semibold tracking-wider text-[#c8a265] uppercase">
            Doma y contratos
          </span>
          <span className="text-[#8f99ad]">Para mascotas y espíritus</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {taming.map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className={`flex flex-col items-center gap-1.5 rounded-md border-2 p-2.5 transition-transform duration-150 hover:scale-[1.03] ${
                  active ? 'scale-[1.03]' : ''
                }`}
                style={{
                  borderColor: active ? '#e59a3a' : SLOT_BORDER_UNIFORM,
                  backgroundImage: GRADE_META[item.grade].bg,
                  boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55), 0 0 0 1px #080a0e',
                }}
              >
                <div className="relative">
                  <PixelPreview pixels={item.pixels} size={40} ariaLabel={item.name} />
                  {item.quantity !== undefined && (
                    <span className="absolute -bottom-1 -right-2 font-mono text-[10px] font-semibold text-[#f0e6d2] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {item.quantity}
                    </span>
                  )}
                </div>
                <span className="w-full truncate text-center text-[10px] font-medium text-[#e8ecf2]">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Nautical chart fragments to unlock Ciudad Hundida */}
      <div className="inv-well rounded-md p-3.5">
        <div className="mb-2.5 flex items-center justify-between text-[11px]">
          <span className="font-display font-semibold tracking-wider text-[#c8a265] uppercase">
            Carta náutica · Ciudad Hundida
          </span>
          <span className="font-mono font-semibold text-[#fcd34d] tabular-nums">
            {collectedCount} / {charts.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {charts.map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className={`flex flex-col items-center gap-1.5 rounded-md border-2 p-2.5 transition-transform duration-150 hover:scale-[1.03] ${
                  item.collected ? '' : 'opacity-50 grayscale'
                } ${active ? 'scale-[1.03]' : ''}`}
                style={{
                  borderColor: active ? '#e59a3a' : SLOT_BORDER_UNIFORM,
                  backgroundImage: item.collected ? GRADE_META[item.grade].bg : undefined,
                  backgroundColor: item.collected ? undefined : '#0b0e14',
                  boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.55), 0 0 0 1px #080a0e',
                }}
              >
                <PixelPreview pixels={item.pixels} size={36} ariaLabel={item.name} />
                <span className="w-full truncate text-center text-[10px] font-medium text-[#d4d9e2]">
                  {item.name.replace('Carta náutica ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CompanerosTab: React.FC = () => {
  const [activeId, setActiveId] = useState(COMPANION_PROFILES[0].id);
  const comp = COMPANION_PROFILES.find((c) => c.id === activeId) ?? COMPANION_PROFILES[0];

  return (
    <div className="space-y-3.5" aria-label="Compañeros y mascota">
      {/* Compact selector buttons (2 companions + 1 pet) */}
      <div className="flex flex-wrap gap-2">
        {COMPANION_PROFILES.map((c) => {
          const active = c.id === comp.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveId(c.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#e59a3a] bg-[#3a2812]/90 text-[#fde68a]'
                  : 'border-[#3f382f] bg-[#0e121a] text-[#9ca6b8] hover:border-[#8c7651] hover:text-[#e8ecf2]'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Single focused companion / pet card */}
      <div className="inv-well rounded-md p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#f0e6d2]">{comp.name}</h3>
            <p className="text-[11px] text-[#9ca6b8]">
              {comp.kind} · {comp.role}
              {comp.dangerRank ? ` · ${comp.dangerRank}` : ` · ${comp.rarityLabel}`}
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#e5c282] tabular-nums">
            Nv. {comp.level}
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#b8c0ce]">{comp.note}</p>

        {/* Core stats */}
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-y border-[#2d2720] py-2.5 text-xs tabular-nums sm:grid-cols-5">
          <div>
            <dt className="text-[10px] text-[#8f99ad]">Vida</dt>
            <dd className="font-mono text-[#fca5a5]">{comp.hp}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-[#8f99ad]">Maná</dt>
            <dd className="font-mono text-[#93c5fd]">{comp.mp}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-[#8f99ad]">Ataque</dt>
            <dd className="font-mono text-[#f0e6d2]">{comp.attack}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-[#8f99ad]">Defensa</dt>
            <dd className="font-mono text-[#f0e6d2]">{comp.defense}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-[#8f99ad]">Afinidad</dt>
            <dd className="font-mono text-[#86efac]">{comp.affinity}%</dd>
          </div>
        </dl>

        {/* 3 gear slots + skills */}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#c8a265] uppercase">
              Equipo
            </p>
            <ul className="space-y-1 text-xs">
              {comp.gear.map((g) => (
                <li
                  key={g.slot}
                  className="flex items-center justify-between rounded border border-[#3c362e] bg-[#111620] px-2.5 py-1"
                >
                  <span className="text-[#8f99ad]">{g.slot}</span>
                  <span className="text-[#e8ecf2]">{g.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#c8a265] uppercase">
              Habilidades (2 activas · 2 pasivas)
            </p>
            <ul className="space-y-1 text-xs">
              {comp.actives.map((sk, i) => (
                <li
                  key={`a-${i}`}
                  className="flex items-center justify-between rounded border border-[#3c362e] bg-[#111620] px-2.5 py-1"
                >
                  <span className="text-[#fbbf24]">Activa {i + 1}</span>
                  <span className={sk === 'Ranura libre' ? 'text-[#64748b]' : 'text-[#e8ecf2]'}>
                    {sk}
                  </span>
                </li>
              ))}
              {comp.passives.map((sk, i) => (
                <li
                  key={`p-${i}`}
                  className="flex items-center justify-between rounded border border-[#3c362e] bg-[#111620] px-2.5 py-1"
                >
                  <span className="text-[#93c5fd]">Pasiva {i + 1}</span>
                  <span className={sk === 'Ranura libre' ? 'text-[#64748b]' : 'text-[#e8ecf2]'}>
                    {sk}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Own compact bag preview */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px]">
            <span className="font-semibold tracking-wider text-[#c8a265] uppercase">
              Equipaje propio
            </span>
            <span className="font-mono text-[#9ca6b8] tabular-nums">
              {comp.bagUsed} / {comp.bagSlots}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {Array.from({ length: comp.bagSlots }, (_, idx) => (
              <div
                key={idx}
                className={`aspect-square rounded border-2 ${
                  idx < comp.bagUsed ? 'bg-[#1a2232]' : 'inv-slot-empty'
                }`}
                style={{ borderColor: SLOT_BORDER_UNIFORM }}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
