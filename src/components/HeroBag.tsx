import React from 'react';
import { POWERUP_CATALOG, POWERUP_ORDER, PowerupType } from '../game/types';
import { PowerupIcon } from './PowerupIcons';

interface HeroBagProps {
  bag: Record<PowerupType, number>;
  activePowerup: PowerupType | null;
  /** Slot picked with a controller, or null when none is in use. */
  cursor: number | null;
  onUse: (type: PowerupType) => void;
}

/** Collected power-ups wait here until the player uses one (tap, or keys 1–5). */
export const HeroBag: React.FC<HeroBagProps> = ({ bag, activePowerup, cursor, onUse }) => (
  <div role="group" aria-label="Hero's bag" className="pointer-events-auto flex items-center gap-3">
    {POWERUP_ORDER.map((type, i) => {
      const def = POWERUP_CATALOG[type];
      const count = bag[type];
      const isActive = activePowerup === type;
      return (
        <button
          key={type}
          type="button"
          disabled={count === 0}
          title={`${def.label} (${i + 1})`}
          aria-label={
            count === 0
              ? `${def.label}: none in bag`
              : `Use ${def.label}, ${count} in bag${isActive ? ', active now' : ''}`
          }
          // Acts on press like the other game buttons, and never takes focus from the movement keys
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onUse(type);
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            if (e.detail === 0) onUse(type); // keyboard or assistive technology
          }}
          className={`relative flex h-12 w-12 items-center justify-center rounded-xl border-2 bg-[#0b0f1c]/85 transition-transform motion-reduce:transition-none ${
            count > 0 ? 'cursor-pointer active:scale-90' : 'border-dashed'
          } ${cursor === i ? 'scale-115 outline-3 outline-offset-2 outline-white' : ''}`}
          style={{
            borderColor: count > 0 ? def.color : 'rgba(255,255,255,0.22)',
            boxShadow: isActive ? `0 0 0 2px #0b0f1c, 0 0 0 4px ${def.color}` : undefined,
            touchAction: 'none',
          }}
        >
          <PowerupIcon type={type} size={32} className={count > 0 ? '' : 'opacity-30 grayscale'} />
          <span className="absolute -left-1.5 -top-1.5 rounded bg-[#0b0f1c] px-1 font-mono-num text-[11px] font-bold leading-4 text-[#cbd5e1]">
            {i + 1}
          </span>
          {count > 0 && (
            <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-white px-1.5 font-mono-num text-[11px] font-extrabold leading-4 text-[#10121e]">
              ×{count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
