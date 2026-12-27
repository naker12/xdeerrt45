import React from 'react';
import { Droplet, Flame, Shield, Sparkles, TrendingDown, Wind } from 'lucide-react';
import type { ActiveBuff, PlayerStatusSummary } from '../data/inventoryItems';

interface PlayerStatusPanelProps {
  status: PlayerStatusSummary;
  buffs: ActiveBuff[];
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

const BUFF_ICON_MAP: Record<ActiveBuff['iconKey'], React.ReactNode> = {
  flame: <Flame className="h-3.5 w-3.5 text-[#fbbf24]" />,
  droplet: <Droplet className="h-3.5 w-3.5 text-[#4ade80]" />,
  wind: <Wind className="h-3.5 w-3.5 text-[#60a5fa]" />,
  shield: <Shield className="h-3.5 w-3.5 text-[#cbd5e1]" />,
  sparkles: <Sparkles className="h-3.5 w-3.5 text-[#c084fc]" />,
  weak: <TrendingDown className="h-3.5 w-3.5 text-[#f87171]" />,
};

interface MeterRowProps {
  label: string;
  current: number;
  max: number;
  fillGradient: string;
  valueText: string;
  tall?: boolean;
}

const MeterRow: React.FC<MeterRowProps> = ({
  label,
  current,
  max,
  fillGradient,
  valueText,
  tall = true,
}) => {
  const pct = Math.max(0, Math.min(100, (current / Math.max(1, max)) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-[11px]">
        <span className="font-medium tracking-wide text-[#d4d9e2]">{label}</span>
        <span className="font-mono text-[11px] text-[#f0e6d2] tabular-nums">{valueText}</span>
      </div>
      <div
        className={`inv-meter-track relative w-full overflow-hidden rounded-[4px] ${
          tall ? 'h-3.5' : 'h-2.5'
        }`}
        role="progressbar"
        aria-label={label}
        aria-valuenow={current}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className="h-full transition-[width] duration-300"
          style={{
            width: `${pct}%`,
            backgroundImage: fillGradient,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(0,0,0,0.35)',
          }}
        />
      </div>
    </div>
  );
};

export const PlayerStatusPanel: React.FC<PlayerStatusPanelProps> = ({ status, buffs }) => {
  const xpPct = Math.round((status.xpCurrent / Math.max(1, status.xpMax)) * 100);

  return (
    <aside
      aria-label="Estado del jugador"
      className="inv-panel-texture relative w-full shrink-0 rounded-lg p-5 xl:w-[272px]"
    >
      <FrameCorners />

      {/* Header */}
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold tracking-wide text-[#f0e6d2]">Estado</h2>
        <span className="font-mono text-xs font-semibold text-[#e5c282] tabular-nums">
          Nv. {status.level}
        </span>
      </div>
      <div className="inv-divider my-3.5" aria-hidden="true" />

      {/* Vital bars: Vida, Maná, Estamina, XP */}
      <div className="space-y-2.5">
        <MeterRow
          label="Vida"
          current={status.hpCurrent}
          max={status.hpMax}
          valueText={`${status.hpCurrent} / ${status.hpMax}`}
          fillGradient="linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)"
        />
        <MeterRow
          label="Maná"
          current={status.mpCurrent}
          max={status.mpMax}
          valueText={`${status.mpCurrent} / ${status.mpMax}`}
          fillGradient="linear-gradient(180deg, #38bdf8 0%, #1d4ed8 100%)"
        />
        <MeterRow
          label="Estamina"
          current={status.staminaCurrent}
          max={status.staminaMax}
          valueText={`${status.staminaCurrent} / ${status.staminaMax}`}
          fillGradient="linear-gradient(180deg, #4ade80 0%, #15803d 100%)"
        />
        <div className="pt-0.5">
          <MeterRow
            label="XP"
            current={status.xpCurrent}
            max={status.xpMax}
            valueText={`${status.xpCurrent} / ${status.xpMax} (${xpPct}%)`}
            fillGradient="linear-gradient(180deg, #fbbf24 0%, #b45309 100%)"
            tall={false}
          />
        </div>
      </div>

      <div className="inv-divider my-4" aria-hidden="true" />

      {/* Efectos y bufos */}
      <div>
        <h3 className="mb-2 font-display text-xs font-semibold tracking-wider text-[#c8a265] uppercase">
          Efectos y bufos
        </h3>
        <ul className="space-y-1.5">
          {buffs.map((buff) => (
            <li
              key={buff.id}
              className="flex items-center gap-2.5 rounded-[5px] border border-[#4c3e2d] bg-[#140f0b]/90 px-2 py-1.5 shadow-[inset_0_1px_5px_rgba(0,0,0,0.72),0_1px_0_rgba(252,222,160,0.06)]"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#68553b]"
                style={{
                  backgroundImage:
                    buff.tone === 'buff'
                      ? 'radial-gradient(circle, #1e3b2e 0%, #0f1b17 100%)'
                      : buff.tone === 'debuff'
                        ? 'radial-gradient(circle, #4c1d24 0%, #1e0c10 100%)'
                        : 'radial-gradient(circle, #352354 0%, #171026 100%)',
                }}
              >
                {BUFF_ICON_MAP[buff.iconKey]}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-[11px] font-medium leading-tight ${
                    buff.tone === 'debuff' ? 'text-[#fca5a5]' : 'text-[#e8ecf2]'
                  }`}
                >
                  {buff.label}
                </p>
                <p className="truncate text-[10px] leading-tight text-[#8f99ad]">{buff.detail}</p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[#9ca6b8] tabular-nums">
                {buff.duration}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="inv-divider my-4" aria-hidden="true" />

      {/* Atributos */}
      <div>
        <h3 className="mb-2 font-display text-xs font-semibold tracking-wider text-[#c8a265] uppercase">
          Atributos
        </h3>
        <dl className="divide-y divide-[#3b3024] text-xs tabular-nums">
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Daño base (aprox.)</dt>
            <dd className="font-mono font-semibold text-[#f0e6d2]">
              {status.damageMin} – {status.damageMax}
            </dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Regen. de vida</dt>
            <dd className="font-mono font-medium text-[#86efac]">
              +{status.hpRegen.toFixed(1)} / s
            </dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Regen. de maná</dt>
            <dd className="font-mono font-medium text-[#93c5fd]">
              +{status.mpRegen.toFixed(1)} / s
            </dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Suerte</dt>
            <dd className="font-mono font-medium text-[#fcd34d]">{status.luck}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Agilidad</dt>
            <dd className="font-mono font-medium text-[#f0e6d2]">{status.agility}</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Daño crítico</dt>
            <dd className="font-mono font-medium text-[#fb923c]">{status.critDamage}%</dd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <dt className="text-[#9ca6b8]">Prob. crítico</dt>
            <dd className="font-mono font-medium text-[#f0e6d2]">{status.critChance}%</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
};
