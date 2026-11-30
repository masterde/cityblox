import React, { useState } from 'react';
import { Check, Moon, Play, Sun, Volume2, VolumeX } from 'lucide-react';
import { HeroCustomization, KID_PORTRAIT_URL, LEVEL_CATALOG } from '../game/types';
import { HeroCustomizerDock } from './HeroCustomizerDock';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  hero: HeroCustomization;
  onHeroChange: (next: HeroCustomization) => void;
  selectedLevel: number;
  completedLevels: number[];
  onSelectLevel: (levelId: number) => void;
  highScore: number;
  muted: boolean;
  onToggleMute: () => void;
  customizerOpen: boolean;
  onToggleCustomizer: () => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hero,
  onHeroChange,
  selectedLevel,
  completedLevels,
  onSelectLevel,
  highScore,
  muted,
  onToggleMute,
  customizerOpen,
  onToggleCustomizer,
  onStart,
}) => {
  const [imgError, setImgError] = useState(false);
  const currentLvl = LEVEL_CATALOG.find((l) => l.id === selectedLevel) ?? LEVEL_CATALOG[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-[68vw] max-w-[780px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,14,28,0.94) 0%, rgba(10,14,28,0.78) 64%, rgba(10,14,28,0) 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#d4def2]">
          <span>Stylized City Streets</span>
          <span aria-hidden="true">·</span>
          <span>Poppy Playtime & FNaF Monsters</span>
          {highScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#ffc857]">
                Best {highScore.toLocaleString()}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/14 bg-[#121626]/92 text-[#e2e8f0] transition-colors hover:border-[#4ee2c0]/60 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#4ee2c0]" />}
          </button>
        </div>
      </div>

      {/* Main Title Lockup + 6-Level Daylight / Horror Campaign Selector */}
      {!customizerOpen && (
        <div className="relative z-10 my-auto max-w-xl px-6 sm:px-12 pb-10">
          <div className="mb-3.5 flex items-center gap-3.5">
            <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-[#ffc857] bg-[#1e2438] shrink-0">
              {!imgError ? (
                <img
                  src={KID_PORTRAIT_URL}
                  alt={`${hero.name.trim() || 'Ahmed'} superhero portrait`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-lg font-extrabold text-[#ffc857]">
                  {(hero.name.trim() || 'A').charAt(0)}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                  <path
                    d="M24.5 6L11 23.5H21.5L19 38L33 20.5H22.5L24.5 6Z"
                    fill="#ffc857"
                    stroke="#ff4d6d"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-display text-sm font-bold text-[#4ee2c0]">
                  Super {hero.name.trim() || 'Ahmed'}
                </span>
              </div>
              <div className="text-xs text-[#b5c4de]">
                Muscles · Flight · Lightsaber · Eye Lasers · Rare Mech Exoskeleton
              </div>
            </div>
          </div>

          <h1
            className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl"
            style={{ textWrap: 'balance', lineHeight: 1.03 }}
          >
            Cityblox <span className="text-[#ff4d6d]">Battleground</span>
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#dbe4f3]">
            Explore sunny city blocks and spooky twilight streets! Battle Mommy Long Legs, CatNap,
            Huggy Wuggy, Kissy Missy, Boxy Boo, Yarnaby, and Freddy&apos;s animatronics offline.
          </p>

          {/* 6-Level Selector Grid (Daylight vs. Spooky Twilight) */}
          <div className="pointer-events-auto mt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#b2c2db]">
              <span>SELECT LEVEL ({completedLevels.length}/{LEVEL_CATALOG.length} CLEARED)</span>
              <span style={{ color: currentLvl.accentColor }}>Boss: {currentLvl.bossLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {LEVEL_CATALOG.map((lvl) => {
                const active = lvl.id === selectedLevel;
                const cleared = completedLevels.includes(lvl.id);
                const isDay = lvl.lightingPreset === 'daylight';
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`relative rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-white bg-[#1a2238]/96 text-white'
                        : 'border-white/14 bg-[#0f1320]/90 text-[#b4c2d8] hover:border-white/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-mono-num text-xs font-extrabold"
                        style={{ color: active ? lvl.accentColor : undefined }}
                      >
                        LV {lvl.id}
                      </span>
                      <span className="flex items-center gap-1">
                        {isDay ? (
                          <Sun className="h-3.5 w-3.5 text-[#facc15]" aria-label="Daylight level" />
                        ) : (
                          <Moon className="h-3.5 w-3.5 text-[#a78bfa]" aria-label="Horror twilight level" />
                        )}
                        {cleared && <Check className="h-3.5 w-3.5 text-[#4ee2c0]" />}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-semibold leading-tight">
                      {lvl.name}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
              <span
                className={`font-bold ${
                  currentLvl.lightingPreset === 'daylight' ? 'text-[#facc15]' : 'text-[#c084fc]'
                }`}
              >
                {currentLvl.lightingPreset === 'daylight' ? 'DAYLIGHT:' : 'TWILIGHT HORROR:'}
              </span>
              <span className="truncate">{currentLvl.subtitle}</span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg bg-[#ff4d6d] px-7 py-3 font-display text-base font-bold text-white shadow-lg transition-transform hover:bg-[#ff6581] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Level {selectedLevel}</span>
            </button>

            <button
              type="button"
              onClick={onToggleCustomizer}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-white/18 bg-[#121626]/92 px-5 py-3 text-sm font-semibold text-[#f1f5f9] transition-colors hover:border-[#4ee2c0]/70 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Customize Suit</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-[#94a3b8]">
            iPad Roblox Thumbstick + Buttons · Or WASD Move · J Strike · K Smash · Space Dash · Q Nova
          </p>
        </div>
      )}

      <HeroCustomizerDock
        hero={hero}
        onChange={onHeroChange}
        open={customizerOpen}
        onToggleOpen={onToggleCustomizer}
      />
    </div>
  );
};

