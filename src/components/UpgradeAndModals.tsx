import React, { useState } from 'react';
import { ArrowRight, Play, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import {
  CAMPAIGN_CATALOG,
  CAMPAIGN_CHAPTER_ORDER,
  HeroCustomization,
  HudSnapshot,
  UPGRADE_CATALOG,
  UpgradeId,
} from '../game/types';
import { HeroCustomizerDock } from './HeroCustomizerDock';
import { UpgradeIcon } from './PowerupIcons';

interface UpgradeModalProps {
  hud: HudSnapshot;
  hero: HeroCustomization;
  onHeroChange: (next: HeroCustomization) => void;
  getCost: (id: UpgradeId) => number;
  onBuyUpgrade: (id: UpgradeId) => void;
  onReroll: () => void;
  onCloseWorkshop: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  hud,
  hero,
  onHeroChange,
  getCost,
  onBuyUpgrade,
  onReroll,
  onCloseWorkshop,
}) => {
  const [customizerOpen, setCustomizerOpen] = useState(false);

  return (
    <div data-menu className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#070912]/78 p-4">
      {!customizerOpen && (
        <div className="w-full max-w-3xl rounded-2xl border border-white/14 bg-[#111524]/98 p-6 sm:p-7 text-[#f1f5f9] shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-semibold text-[#4ee2c0]">
                {hud.venueName} · Hero Workshop
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold text-white">
                Power Up {hero.name.trim() || 'Ahmed'}
              </h2>
            </div>

            <div className="flex items-center gap-4 text-sm">
              <div className="text-right">
                <div className="text-[11px] text-[#94a3b8]">Spark Coins</div>
                <div className="font-mono-num text-xl font-bold text-[#ffc857]">
                  {hud.coins}
                </div>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-right">
                <div className="text-[11px] text-[#94a3b8]">Health</div>
                <div className="font-mono-num text-base font-bold text-[#4ee2c0]">
                  {hud.hp} / {hud.maxHp}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {hud.shopOffers.map((id) => {
              const def = UPGRADE_CATALOG.find((u) => u.id === id);
              if (!def) return null;
              const lvl = hud.upgradeLevels[id];
              const cost = getCost(id);
              const canAfford = hud.coins >= cost;
              return (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#171c30] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <UpgradeIcon id={id} size={44} className="shrink-0" />
                      <div className="min-w-0 flex-1 text-right">
                        <div className="text-[11px] font-semibold" style={{ color: def.accent }}>
                          {def.statTag}
                        </div>
                        <div className="font-mono-num text-[11px] text-[#94a3b8]">
                          Lv {lvl}/{def.maxLevel}
                        </div>
                      </div>
                    </div>

                    <h3 className="font-display mt-2.5 text-base font-bold text-white">
                      {def.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#cbd5e1]">
                      {def.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(id)}
                    className={`mt-4 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      canAfford
                        ? 'bg-[#4ee2c0] text-[#0e1320] hover:bg-[#6ef0d2] cursor-pointer'
                        : 'bg-[#222842] text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span className="font-mono-num">Upgrade · {cost} Sparks</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={hud.coins < hud.rerollCost}
              onClick={onReroll}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                hud.coins >= hud.rerollCost
                  ? 'border-white/18 bg-[#1a2038] text-white hover:border-[#ffc857]/60 cursor-pointer'
                  : 'border-white/8 bg-[#121626] text-[#64748b] cursor-not-allowed'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="font-mono-num">Reroll · {hud.rerollCost} Sparks</span>
            </button>

            <button
              type="button"
              data-menu-default
              onClick={onCloseWorkshop}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff4d6d] px-6 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#ff6581] whitespace-nowrap cursor-pointer"
            >
              <span>Back to Exploration</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <HeroCustomizerDock
        hero={hero}
        onChange={onHeroChange}
        open={customizerOpen}
        onToggleOpen={() => setCustomizerOpen((v) => !v)}
      />
    </div>
  );
};

interface StateModalProps {
  hud: HudSnapshot;
  heroName: string;
  onResume: () => void;
  onNextChapter: () => void;
  onRetryFight: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const StateModals: React.FC<StateModalProps> = ({
  hud,
  heroName,
  onResume,
  onNextChapter,
  onRetryFight,
  onRestart,
  onTitle,
}) => {
  if (
    hud.phase !== 'paused' &&
    hud.phase !== 'chapterclear' &&
    hud.phase !== 'victory' &&
    hud.phase !== 'gameover'
  ) {
    return null;
  }

  const isPaused = hud.phase === 'paused';
  const isChapterClear = hud.phase === 'chapterclear';
  const isVictory = hud.phase === 'victory';
  const isDefeat = hud.phase === 'gameover';
  const currentCamp = CAMPAIGN_CATALOG[hud.campaignId];
  const nextChapterId =
    CAMPAIGN_CHAPTER_ORDER[CAMPAIGN_CHAPTER_ORDER.indexOf(hud.campaignId) + 1] ?? CAMPAIGN_CHAPTER_ORDER[0];
  const nextCamp = CAMPAIGN_CATALOG[nextChapterId];

  return (
    <div data-menu className="fixed inset-0 z-40 flex items-center justify-center bg-[#070912]/80 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#111524]/98 p-6 text-center text-[#f1f5f9] shadow-2xl">
        <div className="text-xs font-semibold text-[#4ee2c0]">
          {isPaused
            ? `Act ${hud.chapterNumber} Paused`
            : isChapterClear
              ? `Act ${hud.chapterNumber} Cleared!`
              : isVictory
                ? `All ${hud.totalChapters} Acts Complete!`
                : `Act ${hud.chapterNumber} · ${currentCamp.venueName}`}
        </div>

        <h2 className="font-display mt-1.5 text-3xl font-extrabold text-white">
          {isPaused
            ? 'Catch Your Breath'
            : isChapterClear
              ? `${currentCamp.venueName} Cleared!`
              : isVictory
                ? `${heroName.trim() || 'Ahmed'} Wins!`
                : 'Defeated!'}
        </h2>

        <p className="mt-2 text-sm text-[#cbd5e1]">
          {isPaused
            ? `Inside ${currentCamp.venueName}. Jump right back into the action whenever you're ready.`
            : isChapterClear
              ? `Next up: Act ${nextCamp.chapterNumber} — ${nextCamp.venueName}. All your Spark Coins, score & Workshop upgrades carry over!`
              : isVictory
                ? `From the toy factory to the carnival to your own streets, you beat every villain and turned the city's lights back on!`
                : hud.campaignId === 'tunnel'
                  ? `The Lab 1006 overload wave caught up! Hit the glowing cyan speed pads and slam both bulkhead switches to escape into Freddy's Diner.`
                  : `When the ground lights up, dash clear, then hit back. Your upgrades, coins and bag come with you.`}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#0b0e18] py-3.5 px-2">
          <div>
            <div className="text-[11px] text-[#94a3b8]">Score</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-white">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="border-x border-white/10">
            <div className="text-[11px] text-[#94a3b8]">Peak Combo</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#ffc857]">
              {hud.maxCombo}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#94a3b8]">Act</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#4ee2c0]">
              Act {hud.chapterNumber}/{hud.totalChapters}
            </div>
          </div>
        </div>

        {hud.highScore > 0 && (
          <div className="mt-3 text-xs text-[#94a3b8]">
            Best Score ·{' '}
            <span className="font-mono-num font-semibold text-[#ffc857]">
              {hud.highScore.toLocaleString()}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {isPaused && (
            <button
              type="button"
              data-menu-default
              onClick={onResume}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4ee2c0] px-5 py-2.5 font-display text-sm font-bold text-[#0e1320] transition-colors hover:bg-[#6ef0d2] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume Campaign</span>
            </button>
          )}

          {isChapterClear && (
            <button
              type="button"
              data-menu-default
              onClick={onNextChapter}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4ee2c0] px-5 py-2.5 font-display text-sm font-bold text-[#0e1320] transition-colors hover:bg-[#6ef0d2] cursor-pointer"
            >
              <span>Continue to Act {nextCamp.chapterNumber}: {nextCamp.venueName}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {isDefeat && (
            <button
              type="button"
              data-menu-default
              onClick={onRetryFight}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#4ee2c0] px-5 py-2.5 font-display text-sm font-bold text-[#0e1320] transition-colors hover:bg-[#6ef0d2] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{hud.campaignId === 'tunnel' ? 'Try Again' : 'Retry This Fight'}</span>
            </button>
          )}

          {!isChapterClear && (
            <button
              type="button"
              data-menu-default={isVictory ? true : undefined}
              onClick={onRestart}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1a2038] px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:border-white/30 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isVictory ? 'Play Full Campaign Again' : `Restart Act ${hud.chapterNumber} from Zero`}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTitle}
            className="inline-flex w-full items-center justify-center rounded-lg px-5 py-2 text-xs font-semibold text-[#94a3b8] transition-colors hover:text-white cursor-pointer"
          >
            <span>Return to Title</span>
          </button>
        </div>
      </div>
    </div>
  );
};
