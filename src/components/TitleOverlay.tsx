import React, { useState } from 'react';
import { Check, Factory, Play, Skull, Store, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  CAMPAIGN_CATALOG,
  CampaignId,
  HeroCustomization,
  KID_PORTRAIT_URL,
  PROTOTYPE_PORTRAIT_URL,
  SPRINGTRAP_PORTRAIT_URL,
} from '../game/types';
import { HeroCustomizerDock } from './HeroCustomizerDock';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  hero: HeroCustomization;
  onHeroChange: (next: HeroCustomization) => void;
  selectedCampaign: CampaignId;
  completedCampaigns: CampaignId[];
  onSelectCampaign: (id: CampaignId) => void;
  highScore: number;
  muted: boolean;
  onToggleMute: () => void;
  customizerOpen: boolean;
  onToggleCustomizer: () => void;
  onStart: () => void;
}

const CAMPAIGN_ORDER: CampaignId[] = ['poppy', 'fnaf'];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hero,
  onHeroChange,
  selectedCampaign,
  completedCampaigns,
  onSelectCampaign,
  highScore,
  muted,
  onToggleMute,
  customizerOpen,
  onToggleCustomizer,
  onStart,
}) => {
  const [imgError, setImgError] = useState(false);
  const currentCampaign = CAMPAIGN_CATALOG[selectedCampaign];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-[72vw] max-w-[820px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,13,26,0.95) 0%, rgba(10,13,26,0.82) 64%, rgba(10,13,26,0) 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#d4def2]">
          <span>Continuous 3-Act Campaign</span>
          <span aria-hidden="true">·</span>
          <span>Live Chases &amp; 1-on-1 Duels</span>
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

      {/* Main Title Lockup + 2 Separate Themed Campaign Selector */}
      {!customizerOpen && (
        <div className="relative z-10 my-auto max-w-2xl px-6 sm:px-12 pb-8">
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
            className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl"
            style={{ textWrap: 'balance', lineHeight: 1.04 }}
          >
            Cityblox <span className="text-[#ff4d6d]">Battleground</span>
          </h1>

          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#dbe4f3]">
            Follow a hijacked high-voltage cable in one nonstop 3-Act adventure! Fight through
            Playtime Co. Toy Factory to stop The Prototype, sprint the collapsing Secret
            Underground Power Tunnel, and burst into Freddy Fazbear&apos;s Diner to defeat Springtrap.
          </p>

          {/* Unified 3-Act Story Campaign Roadmap */}
          <div className="pointer-events-auto mt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#b2c2db]">
              <span>
                3-ACT STORY CAMPAIGN (
                {completedCampaigns.filter((c) => c === 'poppy' || c === 'fnaf').length}/2 VENUES
                CLEARED)
              </span>
              <span style={{ color: currentCampaign.accentColor }}>
                Act {currentCampaign.chapterNumber} · {currentCampaign.encounters.length} 1-on-1 Fights
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CAMPAIGN_ORDER.map((id) => {
                const camp = CAMPAIGN_CATALOG[id];
                const active = id === selectedCampaign;
                const cleared = completedCampaigns.includes(id);
                const bossPortrait = id === 'poppy' ? PROTOTYPE_PORTRAIT_URL : SPRINGTRAP_PORTRAIT_URL;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectCampaign(id)}
                    className={`group relative flex flex-col justify-between rounded-xl border-2 p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#171e35]/96 text-white'
                        : 'border-white/14 bg-[#0f1322]/90 text-[#b4c2d8] hover:border-white/38 hover:text-white'
                    }`}
                    style={active ? { borderColor: camp.accentColor } : undefined}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {id === 'poppy' ? (
                            <Factory className="h-4 w-4 shrink-0" style={{ color: camp.accentColor }} />
                          ) : (
                            <Store className="h-4 w-4 shrink-0" style={{ color: camp.accentColor }} />
                          )}
                          <span
                            className="font-display text-sm font-extrabold"
                            style={{ color: active ? camp.accentColor : '#f1f5f9' }}
                          >
                            Act {camp.chapterNumber} · {camp.title}
                          </span>
                        </div>
                        {cleared && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4ee2c0]">
                            <Check className="h-3.5 w-3.5" />
                            <span>Cleared</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-1 text-xs font-bold text-white">{camp.venueName}</div>
                      <p className="mt-1 text-[11px] leading-snug text-[#cbd5e1] line-clamp-2">
                        {camp.subtitle}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={bossPortrait}
                          alt={camp.finalBossName}
                          className="h-7 w-7 shrink-0 rounded-md border border-white/20 bg-[#090b12] object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[10px] font-bold text-[#94a3b8]">
                            <Skull className="h-3 w-3 text-[#ff4d6d]" />
                            <span>FINAL BOSS</span>
                          </div>
                          <div className="truncate text-xs font-extrabold text-white">
                            {camp.finalBossName}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 text-[11px] font-bold text-[#ffc857]">
                        {camp.encounters.length} Fights
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Act 2 Underground Tunnel Bridge Strip */}
            <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-[#f59e0b]/40 bg-[#1a1524]/92 px-3 py-1.5 text-[11px] text-[#fde68a]">
              <Zap className="h-3.5 w-3.5 text-[#f59e0b] shrink-0 fill-current" aria-hidden="true" />
              <span>
                <strong className="font-display text-white">Act 2 Bridge:</strong> Secret Underground
                Power Tunnel connects Lab 1006 directly into Freddy&apos;s Basement with zero loading stops.
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg bg-[#ff4d6d] px-7 py-3 font-display text-base font-bold text-white shadow-lg transition-transform hover:bg-[#ff6581] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {currentCampaign.chapterNumber === 1
                  ? 'Start Full Story Campaign (Acts 1 → 3)'
                  : `Start from Act ${currentCampaign.chapterNumber}: Freddy's Diner`}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleCustomizer}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-white/18 bg-[#121626]/92 px-5 py-3 text-sm font-semibold text-[#f1f5f9] transition-colors hover:border-[#4ee2c0]/70 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Customize Suit</span>
            </button>
          </div>

          <p className="mt-3.5 text-xs text-[#94a3b8]">
            iPad Thumbstick + Buttons · Or WASD Move · J Strike · K Smash · Space Dash · Q Nova · U Workshop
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
