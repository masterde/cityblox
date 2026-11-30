import React, { useRef, useState } from 'react';
import { PowerupType } from '../game/types';
import { PowerupIcon } from './PowerupIcons';

interface RobloxTouchControlsProps {
  onAnalogMove: (x: number, y: number) => void;
  onAction: (action: 'light' | 'heavy' | 'dash' | 'nova') => void;
  activePowerup: PowerupType | null;
  novaReady: boolean;
  dashCooldownRatio: number;
  heavyCooldownRatio: number;
}

const MAX_RADIUS = 46;

export const RobloxTouchControls: React.FC<RobloxTouchControlsProps> = ({
  onAnalogMove,
  onAction,
  activePowerup,
  novaReady,
  dashCooldownRatio,
  heavyCooldownRatio,
}) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 76, y: 112 });

  const [origin, setOrigin] = useState<{ x: number; y: number }>({ x: 76, y: 112 });
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const zone = zoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    let dx = localX - originRef.current.x;
    let dy = localY - originRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onAnalogMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setDragging(false);
    setKnob({ x: 0, y: 0 });
    originRef.current = { x: 76, y: 112 };
    setOrigin({ x: 76, y: 112 });
    onAnalogMove(0, 0);
  };

  const primaryLabel =
    activePowerup === 'lightsaber'
      ? 'SABER'
      : activePowerup === 'eyelaser'
        ? 'LASER'
        : activePowerup === 'exoskeleton'
          ? 'MECH'
          : activePowerup === 'muscles'
            ? 'PUNCH'
            : 'STRIKE';

  const primaryAccent =
    activePowerup === 'lightsaber'
      ? '#38bdf8'
      : activePowerup === 'eyelaser'
        ? '#ff4d6d'
        : activePowerup === 'exoskeleton'
          ? '#ffc857'
          : activePowerup === 'muscles'
            ? '#ff9e44'
            : '#4ee2c0';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between px-4 pb-4 sm:px-7 sm:pb-6"
      style={{ touchAction: 'none' }}
    >
      {/* Left Thumb: Generous Roblox-Style Dynamic Touch Thumbstick Zone */}
      <div
        ref={zoneRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (activePointerId.current !== null) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ox = Math.max(66, Math.min(rect.width - 66, e.clientX - rect.left));
          const oy = Math.max(66, Math.min(rect.height - 66, e.clientY - rect.top));
          originRef.current = { x: ox, y: oy };
          setOrigin({ x: ox, y: oy });
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== activePointerId.current) return;
          e.preventDefault();
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.pointerId !== activePointerId.current) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (e.pointerId !== activePointerId.current) return;
          resetStick();
        }}
        aria-label="Move thumbstick"
        className="pointer-events-auto relative h-[182px] w-[42vw] max-w-[240px] select-none"
        style={{ touchAction: 'none' }}
      >
        {/* Dynamic Thumbstick Ring anchored wherever the left thumb touches */}
        <div
          className="pointer-events-none absolute flex h-[128px] w-[128px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/24 bg-[#10131f]/70"
          style={{
            left: `${origin.x}px`,
            top: `${origin.y}px`,
          }}
        >
          <div className="pointer-events-none absolute top-2.5 h-1.5 w-1.5 rounded-full bg-white/30" />
          <div className="pointer-events-none absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-white/30" />
          <div className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-white/30" />
          <div className="pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-white/30" />

          <div
            className="pointer-events-none h-14 w-14 rounded-full border-2 border-white/80 shadow-lg transition-transform duration-75"
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0) scale(${dragging ? 1.06 : 1})`,
              backgroundColor: dragging ? 'rgba(78, 226, 192, 0.88)' : 'rgba(226, 232, 240, 0.34)',
            }}
          />
        </div>
      </div>

      {/* Right Thumb: Roblox-Style Ergonomic Action Buttons Arc */}
      <div
        className="pointer-events-auto relative h-[156px] w-[190px] select-none"
        style={{ touchAction: 'none' }}
      >
        <button
          type="button"
          disabled={!novaReady}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (novaReady) onAction('nova');
          }}
          className={`absolute left-2 top-0 flex h-[56px] w-[56px] flex-col items-center justify-center rounded-full border-2 font-display text-[11px] font-extrabold transition-transform active:scale-90 ${
            novaReady
              ? 'border-[#fff1b8] bg-[#ffc857] text-[#141024] shadow-lg cursor-pointer'
              : 'border-white/15 bg-[#121420]/80 text-[#747a96]'
          }`}
          style={{ touchAction: 'none' }}
        >
          <span>NOVA</span>
          <span className="font-mono-num text-[9px] opacity-80">Q</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAction('dash');
          }}
          className="absolute right-0 top-1 flex h-[60px] w-[60px] flex-col items-center justify-center overflow-hidden rounded-full border-2 border-[#a78bfa]/75 bg-[#16182c]/86 font-display text-[11px] font-extrabold text-white transition-transform active:scale-90 cursor-pointer"
          style={{ touchAction: 'none' }}
        >
          {dashCooldownRatio > 0 && (
            <span
              className="pointer-events-none absolute inset-0 bg-[#0b0d17]/75 origin-bottom"
              style={{ transform: `scaleY(${dashCooldownRatio})` }}
            />
          )}
          <span className="relative">DASH</span>
          <span className="relative font-mono-num text-[9px] text-[#c4b5fd]">SPC</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAction('heavy');
          }}
          className="absolute bottom-2 left-0 flex h-[64px] w-[64px] flex-col items-center justify-center overflow-hidden rounded-full border-2 border-[#ff4d6d]/85 bg-[#26111c]/88 font-display text-xs font-extrabold text-white transition-transform active:scale-90 cursor-pointer"
          style={{ touchAction: 'none' }}
        >
          {heavyCooldownRatio > 0 && (
            <span
              className="pointer-events-none absolute inset-0 bg-[#0b0d17]/75 origin-bottom"
              style={{ transform: `scaleY(${heavyCooldownRatio})` }}
            />
          )}
          <span className="relative">SMASH</span>
          <span className="relative font-mono-num text-[10px] text-[#ff8fa3]">K</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAction('light');
          }}
          className="absolute bottom-0 right-1 flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full border-2 border-white/85 font-display text-sm font-extrabold text-[#10121e] shadow-xl transition-transform active:scale-90 cursor-pointer"
          style={{
            backgroundColor: primaryAccent,
            touchAction: 'none',
          }}
        >
          {activePowerup && <PowerupIcon type={activePowerup} size={28} className="mb-0.5" />}
          <span className="leading-none">{primaryLabel}</span>
          {!activePowerup && <span className="font-mono-num text-[10px] opacity-75">J</span>}
        </button>
      </div>
    </div>
  );
};
