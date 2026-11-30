import React, { useState } from 'react';
import { Gamepad2, Moon, Pause, Sun, Volume2, VolumeX } from 'lucide-react';
import {
  HeroCustomization,
  HudSnapshot,
  KID_PORTRAIT_URL,
  POWERUP_CATALOG,
} from '../game/types';
import { PowerupIcon } from './PowerupIcons';
import { RobloxTouchControls } from './RobloxTouchControls';

interface GameHudProps {
  hud: HudSnapshot;
  hero: HeroCustomization;
  muted: boolean;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onAnalogMove: (x: number, y: number) => void;
  onTouchAction: (action: 'light' | 'heavy' | 'dash' | 'nova') => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  hero,
  muted,
  showTouchControls,
  onToggleTouchControls,
  onToggleMute,
  onPause,
  onAnalogMove,
  onTouchAction,
}) => {
  const [imgError, setImgError] = useState(false);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const novaReady = hud.overdrive >= 100;
  const activeDef = hud.activePowerup ? POWERUP_CATALOG[hud.activePowerup] : null;
  const isHorrorLevel = hud.lightingPreset === 'horror';
  const showHorrorVignette = hpPct < 30 || (isHorrorLevel && (hud.inHorrorZone || hud.bosses.length > 0));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle Twilight Vignette (Horror levels or low HP only — keeps Daylight bright & clear!) */}
      {showHorrorVignette && (
        <div
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
          style={{
            background:
              hpPct < 30
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(185,28,28,0.4) 100%)'
                : 'radial-gradient(circle at center, rgba(0,0,0,0) 64%, rgba(20,12,42,0.42) 100%)',
          }}
        />
      )}

      {/* World-projected Monster Speech Bubbles (Talking Monsters!) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {hud.speechBubbles.map((b) => (
          <div
            key={b.id}
            style={{
              position: 'absolute',
              left: `${Math.max(12, Math.min(88, b.x * 100))}%`,
              top: `${Math.max(11, Math.min(80, b.y * 100))}%`,
              transform: 'translate(-50%, -100%)',
              borderColor: b.color,
            }}
            className="max-w-[215px] rounded-xl border-2 bg-[#0f1322]/94 px-2.5 py-1.5 shadow-xl"
          >
            <div className="font-display text-[10px] font-extrabold leading-none" style={{ color: b.color }}>
              {b.speaker}
            </div>
            <div className="mt-0.5 text-xs font-bold leading-snug text-white">
              “{b.text}”
            </div>
            <div
              className="mx-auto -mb-2.5 mt-0.5 h-2 w-2 rotate-45 border-b-2 border-r-2 bg-[#0f1322]"
              style={{ borderColor: b.color }}
            />
          </div>
        ))}
      </div>

      {/* World-projected floating damage / Powerup / Perfect Dodge callouts */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {hud.callouts.map((c) => (
          <div
            key={c.id}
            className="font-display font-extrabold tracking-tight drop-shadow-[0_2px_4px_rgba(6,8,16,0.95)]"
            style={{
              position: 'absolute',
              left: `${Math.max(4, Math.min(96, c.x * 100))}%`,
              top: `${Math.max(6, Math.min(92, c.y * 100))}%`,
              transform: `translate(-50%, -50%) scale(${c.scale.toFixed(2)})`,
              color: c.color,
              fontSize: '18px',
            }}
          >
            {c.text}
          </div>
        ))}
      </div>

      {/* Top Perimeter HUD Row — Zero Center Screen Occlusion! */}
      <div className="relative z-10 flex items-start justify-between gap-2.5">
        {/* Top-Left Column: Kid Portrait + Health + Active Powerup Icon Badge tucked underneath */}
        <div className="flex flex-col gap-2 w-56 sm:w-68">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/14 bg-[#101321]/92 px-3 py-2">
            <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-[#ffc857] bg-[#1e2438] shrink-0">
              {!imgError ? (
                <img
                  src={KID_PORTRAIT_URL}
                  alt={hero.name.trim() || 'Ahmed'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-[#ffc857]">
                  {(hero.name.trim() || 'A').charAt(0)}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="font-display text-sm font-bold text-white truncate">
                  {hero.name.trim() || 'Ahmed'}
                </span>
                <span className="font-mono-num text-xs font-semibold text-[#e2e8f0]">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-sm bg-[#090b12]">
                <div
                  className="h-full origin-left transition-[transform] duration-150"
                  style={{
                    width: '100%',
                    transform: `scaleX(${hpPct / 100})`,
                    backgroundColor: hpPct > 35 ? '#4ee2c0' : '#ff4d6d',
                  }}
                />
              </div>

              {hud.exoShield > 0 && (
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#090b12]">
                    <div
                      className="h-full origin-left"
                      style={{
                        width: '100%',
                        transform: `scaleX(${Math.min(1, hud.exoShield / 120)})`,
                        backgroundColor: '#38bdf8',
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold text-[#38bdf8]">
                    EXO {hud.exoShield}
                  </span>
                </div>
              )}

              <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                <span className={novaReady ? 'font-bold text-[#ffc857]' : 'text-[#94a3b8]'}>
                  {novaReady ? 'Nova Ready (Q)' : 'Nova'}
                </span>
                <span className="font-mono-num text-[#cbd5e1]">{hud.overdrive}%</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#090b12]">
                <div
                  className="h-full origin-left transition-[transform] duration-150"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.min(1, hud.overdrive / 100)})`,
                    backgroundColor: novaReady ? '#ffc857' : '#a78bfa',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Active Super Powerup Card with Bold Instant-Recognition Icon (tucked neatly top-left!) */}
          {activeDef && hud.activePowerup && (
            <div
              className="flex items-center gap-2.5 rounded-xl border bg-[#111424]/95 px-2.5 py-1.5"
              style={{ borderColor: activeDef.color }}
            >
              <PowerupIcon type={hud.activePowerup} size={32} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span className="font-display truncate" style={{ color: activeDef.color }}>
                    {activeDef.label}
                  </span>
                  <span className="font-mono-num text-white">{hud.powerupRemaining}s</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#090b12]">
                  <div
                    className="h-full origin-left"
                    style={{
                      width: '100%',
                      transform: `scaleX(${hud.powerupRatio})`,
                      backgroundColor: activeDef.color,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: ONLY ONE Ultra-Slim Single Pill (keeps center battlefield 100% open!) */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            className={`rounded-xl border px-3.5 py-1.5 text-center ${
              hud.inHorrorZone
                ? 'border-[#c084fc]/60 bg-[#1a102e]/94'
                : 'border-white/14 bg-[#101321]/92'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#cbd5e1] whitespace-nowrap">
              {isHorrorLevel ? (
                <Moon className="h-3.5 w-3.5 text-[#c084fc]" aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#facc15]" aria-hidden="true" />
              )}
              <span className="font-display text-xs sm:text-sm font-bold text-white">
                {hud.endless
                  ? `Block ${hud.cityBlock} · Wave ${hud.wave}`
                  : `Lv ${hud.level} · Block ${hud.cityBlock} · W${hud.wave}/${hud.wavesInLevel}`}
              </span>
              <span aria-hidden="true" className="text-[#64748b]">
                ·
              </span>
              <span className="font-mono-num text-[#4ee2c0]">{hud.enemiesRemaining} Left</span>
            </div>
            <div className="text-[10px] font-semibold whitespace-nowrap">
              <span className={hud.inHorrorZone ? 'text-[#d8b4fe]' : 'text-[#94a3b8]'}>
                {hud.cityBlockName}
              </span>
              {hud.inHorrorZone && <span className="text-[#ffc857]"> · +35% Score</span>}
            </div>
          </div>

          {hud.bannerText && (
            <div className="rounded-lg border border-white/18 bg-[#121626]/95 px-3.5 py-1 font-display text-xs font-bold text-[#ffc857]">
              {hud.bannerText}
            </div>
          )}
        </div>

        {/* Top-Right: Score, Spark Coins, Radar Minimap, Controls Toggle, Mute & Pause */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-start gap-1.5">
            <div className="rounded-xl border border-white/14 bg-[#101321]/92 px-3 py-1.5 text-right">
              <div className="font-mono-num text-sm sm:text-base font-bold text-white leading-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-[#ffc857]">
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M6 1L10.5 6L6 11L1.5 6L6 1Z" fill="#ffc857" />
                </svg>
                <span className="font-mono-num">{hud.coins}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTouchControls}
              title={showTouchControls ? 'Hide iPad Touch Controls' : 'Show iPad Touch Controls'}
              aria-label="Toggle touch controls"
              className={`pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                showTouchControls
                  ? 'border-[#4ee2c0]/60 bg-[#14232d]/95 text-[#4ee2c0]'
                  : 'border-white/14 bg-[#101321]/92 text-[#94a3b8]'
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/14 bg-[#101321]/92 text-[#e2e8f0] transition-colors hover:border-[#4ee2c0]/60 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#4ee2c0]" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/14 bg-[#101321]/92 text-[#e2e8f0] transition-colors hover:border-[#ff4d6d]/60 cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* City Streets Radar */}
          <div
            className="relative h-[82px] w-[82px] overflow-hidden rounded-xl border border-white/16 bg-[#0b0e18]/92"
            aria-label="City radar"
          >
            <div className="absolute right-0 top-0 h-1/2 w-1/2 bg-[#2dd4bf]/14" />
            <div className="absolute bottom-0 left-0 h-1/2 w-1/2 bg-[#e11d48]/16" />
            <div className="absolute bottom-0 right-0 h-1/2 w-1/2 bg-[#9333ea]/16" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />

            {hud.blips.map((b, idx) => (
              <span
                key={idx}
                className="absolute rounded-full"
                style={{
                  left: `${(b.x * 0.45 + 0.5) * 100}%`,
                  top: `${(b.z * 0.45 + 0.5) * 100}%`,
                  width: b.kind === 'boss' || b.kind === 'rare' ? '8px' : '5px',
                  height: b.kind === 'boss' || b.kind === 'rare' ? '8px' : '5px',
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: b.color,
                  border: b.kind === 'rare' || b.kind === 'boss' ? '1px solid #ffffff' : 'none',
                }}
              />
            ))}

            <span
              className="absolute h-2.5 w-2.5 rounded-full border border-white bg-[#4ee2c0]"
              style={{
                left: `${(hud.playerNormX * 0.45 + 0.5) * 100}%`,
                top: `${(hud.playerNormZ * 0.45 + 0.5) * 100}%`,
                transform: 'translate(-50%, -50%)',
              }}
            />
          </div>

          {hud.combo > 0 && (
            <div
              key={hud.combo}
              className="animate-combo-pop rounded-xl border border-white/14 bg-[#101321]/95 px-3 py-1.5 text-right min-w-[132px]"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="font-mono-num text-xl font-extrabold leading-none"
                  style={{ color: hud.comboTier.color }}
                >
                  {hud.combo}
                </span>
                <span className="font-display text-[10px] font-bold text-[#cbd5e1]">COMBO</span>
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10px] font-semibold">
                <span style={{ color: hud.comboTier.color }}>{hud.comboTier.label}</span>
                <span aria-hidden="true" className="text-[#64748b]">
                  ·
                </span>
                <span className="font-mono-num text-white">
                  {hud.comboTier.multiplier.toFixed(1)}×
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#090b12]">
                <div
                  className="h-full origin-left"
                  style={{
                    width: '100%',
                    transform: `scaleX(${hud.comboTimerRatio})`,
                    backgroundColor: hud.comboTier.color,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Center Ultra-Slim Boss Health Dock (NEVER blocks center combat or touch controls!) */}
      {hud.bosses.length > 0 && (
        <div
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 ${
            showTouchControls
              ? 'bottom-3 max-w-[min(500px,calc(100vw-370px))]'
              : 'bottom-11 max-w-[min(760px,92vw)]'
          }`}
        >
          {hud.bosses.map((boss) => (
            <div
              key={boss.id}
              className="flex w-52 sm:w-60 items-center gap-2 rounded-lg border bg-[#12101d]/94 px-2 py-1.5 shadow-lg"
              style={{ borderColor: boss.color }}
            >
              <div
                className="h-7 w-7 shrink-0 overflow-hidden rounded-md border bg-[#090a12]"
                style={{ borderColor: boss.color }}
              >
                <img
                  src={boss.portraitUrl}
                  alt={boss.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex items-center justify-between gap-1.5 text-[11px] font-bold leading-none">
                  <span className="font-display truncate" style={{ color: boss.color }}>
                    {boss.name}
                  </span>
                  <span className="font-mono-num text-[#ffc857]">
                    {Math.ceil(boss.hpRatio * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#090b12]">
                  <div
                    className="h-full origin-left transition-[transform] duration-100"
                    style={{
                      width: '100%',
                      transform: `scaleX(${boss.hpRatio})`,
                      backgroundColor: boss.color,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Roblox-Style iPad Controls OR Compact Desktop Bar */}
      {showTouchControls ? (
        <RobloxTouchControls
          onAnalogMove={onAnalogMove}
          onAction={onTouchAction}
          activePowerup={hud.activePowerup}
          novaReady={novaReady}
          dashCooldownRatio={hud.dashCooldownRatio}
          heavyCooldownRatio={hud.heavyCooldownRatio}
        />
      ) : (
        <div className="relative z-10 flex justify-center">
          <div className="rounded-lg border border-white/12 bg-[#101321]/90 px-4 py-1 text-[11px] text-[#94a3b8]">
            WASD Move · Run through green Avenue Gates for Next Block · J Strike · K Smash · Space Dash · Q Nova
          </div>
        </div>
      )}
    </div>
  );
};
