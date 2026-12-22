import React, { useState } from 'react';
import { Compass, Flame, Gamepad2, Pause, Skull, Volume2, VolumeX, Wrench, Zap } from 'lucide-react';
import {
  HeroCustomization,
  HudSnapshot,
  KID_PORTRAIT_URL,
  POWERUP_CATALOG,
  PowerupType,
} from '../game/types';
import { PadLabels } from '../game/gamepad';
import { HeroBag } from './HeroBag';
import { PowerupIcon } from './PowerupIcons';
import { RobloxTouchControls } from './RobloxTouchControls';

interface GameHudProps {
  hud: HudSnapshot;
  hero: HeroCustomization;
  muted: boolean;
  showTouchControls: boolean;
  /** Button names of the controller in use, or null. */
  pad: PadLabels | null;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenWorkshop: () => void;
  onAnalogMove: (x: number, y: number) => void;
  onTouchAction: (action: 'light' | 'heavy' | 'dash' | 'nova') => void;
  onUsePowerup: (type: PowerupType) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  hero,
  muted,
  showTouchControls: touchControlsOn,
  pad,
  onToggleTouchControls,
  onToggleMute,
  onPause,
  onOpenWorkshop,
  onAnalogMove,
  onTouchAction,
  onUsePowerup,
}) => {
  // Thumb buttons only get in the way of someone holding a controller
  const showTouchControls = touchControlsOn && !pad;
  const [imgError, setImgError] = useState(false);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const novaReady = hud.overdrive >= 100;
  const activeDef = hud.activePowerup ? POWERUP_CATALOG[hud.activePowerup] : null;
  const isFinalBossActive = hud.encounterStage === 'boss';
  const isChaseActive = hud.encounterStage === 'chase' || Boolean(hud.activeChase);
  const showVignette = hpPct < 30 || isFinalBossActive || isChaseActive;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle Tension Vignette (Low HP or Final Boss Fight) */}
      {showVignette && (
        <div
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
          style={{
            background:
              hpPct < 30
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(185,28,28,0.42) 100%)'
                : 'radial-gradient(circle at center, rgba(0,0,0,0) 62%, rgba(28,10,36,0.45) 100%)',
          }}
        />
      )}

      {/* World-projected Character Reactive Speech Bubbles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {hud.speechBubbles.map((b) => (
          <div
            key={b.id}
            style={{
              position: 'absolute',
              left: `${Math.max(14, Math.min(86, b.x * 100))}%`,
              top: `${Math.max(12, Math.min(78, b.y * 100))}%`,
              transform: 'translate(-50%, -100%)',
              borderColor: b.color,
            }}
            className="max-w-[250px] rounded-xl border-2 bg-[#0f1322]/96 px-3 py-2 shadow-xl"
          >
            <div className="font-display text-[10px] font-extrabold leading-none" style={{ color: b.color }}>
              {b.speaker}
            </div>
            <div className="mt-1 text-xs font-bold leading-snug text-white">
              “{b.text}”
            </div>
            <div
              className="mx-auto -mb-3 mt-1 h-2.5 w-2.5 rotate-45 border-b-2 border-r-2 bg-[#0f1322]"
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
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5 sm:flex-nowrap">
        {/* Top-Left Column: Semi-Transparent Hero Portrait + Health + Active Powerup Card */}
        <div className="flex flex-col gap-2 w-40 sm:w-68">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/22 bg-[#0b0f1c]/52 px-3 py-2">
            <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-[#ffc857]/85 bg-[#1e2438]/75 shrink-0">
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

            <div className="min-w-0 flex-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="font-display text-sm font-bold text-white truncate">
                  {hero.name.trim() || 'Ahmed'}
                </span>
                <span className="font-mono-num text-xs font-bold text-white">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-sm bg-black/40 border border-white/10">
                <div
                  className="h-full origin-left opacity-85 transition-[transform] duration-150"
                  style={{
                    width: '100%',
                    transform: `scaleX(${hpPct / 100})`,
                    backgroundColor: hpPct > 35 ? '#4ee2c0' : '#ff4d6d',
                  }}
                />
              </div>

              {hud.exoShield > 0 && (
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-black/40">
                    <div
                      className="h-full origin-left opacity-85"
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
                <span className={novaReady ? 'font-bold text-[#ffc857]' : 'text-[#e2e8f0]'}>
                  {novaReady ? `Nova Ready (${pad ? pad.east : 'Q'})` : 'Nova'}
                </span>
                <span className="font-mono-num text-white">{hud.overdrive}%</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-black/40">
                <div
                  className="h-full origin-left opacity-85 transition-[transform] duration-150"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.min(1, hud.overdrive / 100)})`,
                    backgroundColor: novaReady ? '#ffc857' : '#a78bfa',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Active Super Powerup Card with Bold Instant-Recognition Icon */}
          {activeDef && hud.activePowerup && (
            <div
              className="flex items-center gap-2.5 rounded-xl border bg-[#0b0f1c]/54 px-2.5 py-1.5"
              style={{ borderColor: activeDef.color }}
            >
              <PowerupIcon type={hud.activePowerup} size={32} className="shrink-0" />
              <div className="min-w-0 flex-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span className="font-display truncate" style={{ color: activeDef.color }}>
                    {activeDef.label}
                  </span>
                  <span className="font-mono-num text-white">{hud.powerupRemaining}s</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-black/40">
                  <div
                    className="h-full origin-left opacity-85"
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

          {/* Sprint Surge Feedback Strip (Spark Coin Sprint / Tunnel Speed Pad) */}
          {hud.speedBoostActive && (
            <div className="flex items-center gap-2 rounded-xl border border-[#38bdf8]/70 bg-[#0b1828]/58 px-3 py-1.5 text-xs font-bold text-[#7dd3fc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              <Zap className="h-3.5 w-3.5 text-[#38bdf8] shrink-0 fill-current" aria-hidden="true" />
              <span className="font-display tracking-wide">SPRINT SURGE ACTIVE</span>
            </div>
          )}

          {/* Between-Fight Workshop Button (available during Exploration!) */}
          {hud.canOpenWorkshop && (
            <button
              type="button"
              onClick={onOpenWorkshop}
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-[#ffc857]/60 bg-[#18162a]/95 px-3 py-2 text-left transition-colors hover:border-[#ffc857] hover:bg-[#221e38] cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#ffc857] shrink-0" />
                <div>
                  <div className="font-display text-xs font-bold text-white leading-tight">
                    Hero Workshop
                  </div>
                  <div className="text-[10px] text-[#cbd5e1]">Spend Spark Coins ({pad ? pad.back : 'U'})</div>
                </div>
              </div>
              <span className="font-mono-num text-xs font-extrabold text-[#ffc857]">
                {hud.coins}
              </span>
            </button>
          )}
        </div>

        {/* Top-Center: Semi-Transparent Campaign Venue, Live Chase Progress & Non-Blocking Story Beat */}
        <div className="flex flex-col items-center gap-1.5 max-sm:order-last max-sm:w-full sm:max-w-[400px]">
          <div
            className={`rounded-xl border px-3.5 py-1.5 text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
              isFinalBossActive
                ? 'border-[#ff4d6d]/65 bg-[#200d1c]/56'
                : isChaseActive
                  ? 'border-[#f59e0b]/70 bg-[#22140c]/58'
                  : 'border-white/20 bg-[#0b0f1c]/54'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#e2e8f0] whitespace-nowrap">
              {isFinalBossActive ? (
                <Skull className="h-3.5 w-3.5 text-[#ff4d6d] shrink-0" aria-hidden="true" />
              ) : isChaseActive ? (
                <Zap className="h-3.5 w-3.5 text-[#f59e0b] shrink-0" aria-hidden="true" />
              ) : (
                <Compass className="h-3.5 w-3.5 text-[#4ee2c0] shrink-0" aria-hidden="true" />
              )}
              <span className="font-display text-xs sm:text-sm font-bold text-white truncate">
                Act {hud.chapterNumber}/{hud.totalChapters} · {hud.venueName}
              </span>
              <span aria-hidden="true" className="text-[#94a3b8]">
                ·
              </span>
              <span className="font-mono-num text-[#4ee2c0]">
                {hud.encounterIndex}/{hud.totalEncounters}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] font-bold leading-tight text-[#fde68a]">
              {hud.objectiveText}
            </div>
          </div>

          {/* Live Chase / Escape Progress Bar (Semi-Transparent) */}
          {hud.activeChase && (
            <div
              className="w-full max-w-[360px] rounded-xl border bg-[#120d19]/56 px-3 py-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              style={{ borderColor: hud.activeChase.accentColor }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold leading-tight">
                <span className="font-display truncate" style={{ color: hud.activeChase.accentColor }}>
                  {hud.activeChase.title}
                </span>
                <span className="font-mono-num text-white shrink-0">
                  {Math.round(hud.activeChase.progress * 100)}%
                </span>
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-[#f1f5f9] truncate">
                {hud.activeChase.subtitle}
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-black/40 border border-white/10">
                <div
                  className="h-full origin-left opacity-85 transition-[transform] duration-100"
                  style={{
                    width: '100%',
                    transform: `scaleX(${Math.max(0.02, Math.min(1, hud.activeChase.progress))})`,
                    backgroundColor: hud.activeChase.accentColor,
                  }}
                />
              </div>
            </div>
          )}

          {/* Non-Blocking Live Comic Story Beat Card (Semi-Transparent) */}
          {hud.storyBeat && (
            <div
              className="flex w-full max-w-[400px] items-center gap-2.5 rounded-xl border bg-[#0b0f1c]/62 px-3 py-2 text-left drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              style={{ borderColor: hud.storyBeat.color }}
            >
              <div
                className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 bg-[#090b12]/80"
                style={{ borderColor: hud.storyBeat.color }}
              >
                <img
                  src={hud.storyBeat.portraitUrl}
                  alt={hud.storyBeat.speaker}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="font-display text-[11px] font-extrabold leading-none"
                  style={{ color: hud.storyBeat.color }}
                >
                  {hud.storyBeat.speaker}
                </div>
                <div className="mt-1 text-xs font-semibold leading-snug text-white">
                  “{hud.storyBeat.text}”
                </div>
              </div>
            </div>
          )}

          {hud.bannerText && (
            <div className="rounded-lg border border-white/22 bg-[#0e1222]/64 px-3.5 py-1 text-center font-display text-xs font-bold text-[#ffc857] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {hud.bannerText}
            </div>
          )}
        </div>

        {/* Top-Right: Score, Spark Coins, Map Radar, Controls Toggle, Mute & Pause */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-start gap-1.5">
            <div className="rounded-xl border border-white/14 bg-[#101321]/94 px-3 py-1.5 text-right">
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
              className={`pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer max-sm:hidden ${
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

          {/* Floorplan Radar with Wayfinder Objective Marker */}
          <div
            className="relative h-[86px] w-[86px] overflow-hidden rounded-xl border border-white/16 bg-[#0b0e18]/94"
            aria-label="Map radar"
          >
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/12" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-white/12" />

            {hud.blips.map((b, idx) =>
              b.kind === 'objective' ? (
                <span
                  key={idx}
                  className="absolute h-3 w-3 rotate-45 border-2 border-white"
                  style={{
                    left: `${(b.x * 0.44 + 0.5) * 100}%`,
                    top: `${(b.z * 0.44 + 0.5) * 100}%`,
                    transform: 'translate(-50%, -50%) rotate(45deg)',
                    backgroundColor: b.color,
                  }}
                />
              ) : (
                <span
                  key={idx}
                  className="absolute rounded-full"
                  style={{
                    left: `${(b.x * 0.44 + 0.5) * 100}%`,
                    top: `${(b.z * 0.44 + 0.5) * 100}%`,
                    width: b.kind === 'boss' || b.kind === 'rare' ? '8px' : '5px',
                    height: b.kind === 'boss' || b.kind === 'rare' ? '8px' : '5px',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: b.color,
                    border: b.kind === 'rare' || b.kind === 'boss' ? '1px solid #ffffff' : 'none',
                  }}
                />
              ),
            )}

            <span
              className="absolute h-2.5 w-2.5 rounded-full border border-white bg-[#4ee2c0]"
              style={{
                left: `${(hud.playerNormX * 0.44 + 0.5) * 100}%`,
                top: `${(hud.playerNormZ * 0.44 + 0.5) * 100}%`,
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

      {/* Bottom-Center Semi-Transparent Opponent / Final Boss Health Dock (See Right Behind It!) */}
      <div
        className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3 ${
          showTouchControls ? 'bottom-[212px] lg:bottom-5' : 'bottom-12'
        }`}
      >
        {hud.bosses.length > 0 && (
          <div className="flex max-w-[min(460px,90vw)] flex-wrap items-center justify-center gap-2">
          {hud.bosses.map((boss) => (
            <div
              key={boss.id}
              className={`flex items-center gap-2.5 rounded-xl border bg-[#0c0a16]/50 px-2.5 py-1.5 ${
                boss.isFinalBoss ? 'w-72 sm:w-84' : 'w-60 sm:w-68'
              }`}
              style={{ borderColor: boss.color }}
            >
              <div
                className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border bg-[#090a12]/70 opacity-90"
                style={{ borderColor: boss.color }}
              >
                <img
                  src={boss.portraitUrl}
                  alt={boss.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                <div className="mb-1 flex items-center justify-between gap-1.5 text-xs font-bold leading-none">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display truncate" style={{ color: boss.color }}>
                      {boss.isFinalBoss ? `FINAL BOSS · ${boss.name}` : boss.name}
                    </span>
                    {boss.enraged && (
                      <Flame className="h-3.5 w-3.5 text-[#ff4d6d] shrink-0" aria-label="Phase 2 Enrage" />
                    )}
                  </div>
                  <span className="font-mono-num text-[#ffc857] shrink-0">
                    {Math.ceil(boss.hpRatio * 100)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm bg-black/40 border border-white/12">
                  <div
                    className="h-full origin-left opacity-80 transition-[transform] duration-100"
                    style={{
                      width: '100%',
                      transform: `scaleX(${boss.hpRatio})`,
                      backgroundColor: boss.enraged ? '#ff4d6d' : boss.color,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
          </div>
        )}
        <HeroBag bag={hud.bag} activePowerup={hud.activePowerup} cursor={pad ? hud.bagCursor : null} onUse={onUsePowerup} />
      </div>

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
          <div className="rounded-lg border border-white/12 bg-[#101321]/90 px-4 py-1 text-[11px] text-[#cbd5e1]">
            {pad
              ? `Stick Move · ${pad.west} Strike · ${pad.north} Smash · ${pad.south} Dash · ${pad.east} Nova · ${pad.shoulders} Pick Power · ${pad.trigger} Use · ${pad.back} Workshop · ${pad.start} Pause`
              : 'WASD Move · Step on Switches to Open Blast Doors · J Strike · K Smash · Space Dash · Q Nova · 1–5 Bag · U Workshop'}
          </div>
        </div>
      )}
    </div>
  );
};
