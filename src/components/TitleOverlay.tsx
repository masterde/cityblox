import React, { useState } from 'react';
import { Building2, Check, Factory, FerrisWheel, LucideIcon, Play, Store, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  CAMPAIGN_CATALOG,
  CAMPAIGN_CHAPTER_ORDER,
  CampaignId,
  HeroCustomization,
  KID_PORTRAIT_URL,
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

const ACT_ICONS: Record<CampaignId, LucideIcon> = {
  poppy: Factory,
  tunnel: Zap,
  fnaf: Store,
  carnival: FerrisWheel,
  downtown: Building2,
};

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
    <div data-menu className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-[72vw] max-w-[820px] max-sm:w-[150vw]"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,13,26,0.95) 0%, rgba(10,13,26,0.82) 64%, rgba(10,13,26,0) 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#d4def2]">
          <span className="max-sm:hidden">{CAMPAIGN_CHAPTER_ORDER.length}-Act Campaign</span>
          <span aria-hidden="true" className="max-sm:hidden">·</span>
          <span className="max-sm:hidden">Live Chases &amp; 1-on-1 Duels</span>
          {highScore > 0 && (
            <>
              <span aria-hidden="true" className="max-sm:hidden">·</span>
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

      {/* Title and act picker */}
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
            Something is stealing the city&apos;s power. Follow the cable through a toy factory, a
            diner and a midnight carnival, all the way back to your own streets.
          </p>

          {/* Act picker */}
          <div className="pointer-events-auto mt-4">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#b2c2db]">
              <span>Choose where to start</span>
              <span>
                {completedCampaigns.length} of {CAMPAIGN_CHAPTER_ORDER.length} acts cleared
              </span>
            </div>

            <div role="group" aria-label="Acts" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CAMPAIGN_CHAPTER_ORDER.map((id) => {
                const camp = CAMPAIGN_CATALOG[id];
                const active = id === selectedCampaign;
                const Icon = ACT_ICONS[id];
                const isEscape = id === 'tunnel';
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCampaign(id)}
                    className={`flex min-h-14 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#171e35]/96' : 'border-white/14 bg-[#0f1322]/90 hover:border-white/38'
                    }`}
                    style={active ? { borderColor: camp.accentColor } : undefined}
                  >
                    <Icon className="h-5 w-5 shrink-0" style={{ color: camp.accentColor }} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-extrabold text-white">
                        Act {camp.chapterNumber} · {camp.title}
                      </span>
                      <span className="block truncate text-xs text-[#cbd5e1]">
                        {isEscape ? 'Escape run' : `${camp.encounters.length} fights`} · {camp.finalBossName}
                      </span>
                    </span>
                    {completedCampaigns.includes(id) && (
                      <Check className="h-4 w-4 shrink-0 text-[#4ee2c0]" aria-label="Cleared" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-menu-default
              onClick={onStart}
              className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg bg-[#ff4d6d] px-7 py-3 font-display text-base font-bold text-white shadow-lg transition-transform hover:bg-[#ff6581] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {currentCampaign.chapterNumber === 1 ? 'Start the Story' : `Start from Act ${currentCampaign.chapterNumber}`}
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
            Play with touch, a game controller, or the keyboard: WASD Move · J Strike · K Smash · Space Dash · Q Nova · 1–5 Bag
          </p>
        </div>
      )}

      {customizerOpen && (
        <HeroCustomizerDock hero={hero} onChange={onHeroChange} open onToggleOpen={onToggleCustomizer} />
      )}
    </div>
  );
};
