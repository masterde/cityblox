import React, { useState } from 'react';
import { ArrowRight, Play, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import {
  HeroCustomization,
  HudSnapshot,
  LEVEL_CATALOG,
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
  onNextWave: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  hud,
  hero,
  onHeroChange,
  getCost,
  onBuyUpgrade,
  onReroll,
  onNextWave,
}) => {
  const [customizerOpen, setCustomizerOpen] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#070912]/74 p-4">
      {!customizerOpen && (
        <div className="w-full max-w-3xl rounded-2xl border border-white/14 bg-[#111524]/98 p-6 sm:p-7 text-[#f1f5f9] shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-semibold text-[#4ee2c0]">
                Lv {hud.level} · Wave {hud.wave} Cleared · Cityblox Street Workshop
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
              onClick={onNextWave}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff4d6d] px-6 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-[#ff6581] whitespace-nowrap cursor-pointer"
            >
              <span>Start Wave {hud.wave + 1}</span>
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
  onNextLevel: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onTitle: () => void;
}

export const StateModals: React.FC<StateModalProps> = ({
  hud,
  heroName,
  onResume,
  onNextLevel,
  onRestart,
  onContinueEndless,
  onTitle,
}) => {
  if (
    hud.phase !== 'paused' &&
    hud.phase !== 'levelclear' &&
    hud.phase !== 'victory' &&
    hud.phase !== 'gameover'
  ) {
    return null;
  }

  const isPaused = hud.phase === 'paused';
  const isLevelClear = hud.phase === 'levelclear';
  const isVictory = hud.phase === 'victory';
  const nextLevelDef = LEVEL_CATALOG.find((l) => l.id === hud.level + 1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070912]/78 p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#111524]/98 p-6 text-center text-[#f1f5f9] shadow-2xl">
        <div className="text-xs font-semibold text-[#4ee2c0]">
          {isPaused
            ? 'Game Paused'
            : isLevelClear
              ? `Level ${hud.level} Cleared!`
              : isVictory
                ? 'Cityblox Battleground Saved!'
                : 'Night Shift Over'}
        </div>

        <h2 className="font-display mt-1.5 text-3xl font-extrabold text-white">
          {isPaused
            ? 'Catch Your Breath'
            : isLevelClear
              ? `${hud.levelName} Cleared!`
              : isVictory
                ? `${heroName.trim() || 'Ahmed'} Wins!`
                : 'Good Fight!'}
        </h2>

        <p className="mt-2 text-sm text-[#cbd5e1]">
          {isPaused
            ? 'Take a breather on the city streets, or jump right back into the superhero action.'
            : isLevelClear && nextLevelDef
              ? `Up next: Level ${nextLevelDef.id} · ${nextLevelDef.name} (${
                  nextLevelDef.lightingPreset === 'daylight' ? 'Sunny Daylight' : 'Twilight Horror'
                } · Boss: ${nextLevelDef.bossLabel}). Your upgrades & Spark Coins carry over!`
              : isVictory
                ? 'You defeated Mommy Long Legs, CatNap, Huggy Wuggy, Kissy Missy, Boxy Boo, Yarnaby & Freddy Fazbear across all 6 levels! Ready for Endless Brawl?'
                : 'The toy monsters and animatronics teamed up on you! Grab super powerups and strike back!'}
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
            <div className="text-[11px] text-[#94a3b8]">Level</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-[#4ee2c0]">
              Lv {hud.level}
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
              onClick={onResume}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4ee2c0] px-5 py-2.5 font-display text-sm font-bold text-[#0e1320] transition-colors hover:bg-[#6ef0d2] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume</span>
            </button>
          )}

          {isLevelClear && nextLevelDef && (
            <button
              type="button"
              onClick={onNextLevel}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4ee2c0] px-5 py-2.5 font-display text-sm font-bold text-[#0e1320] transition-colors hover:bg-[#6ef0d2] cursor-pointer"
            >
              <span>Start Level {nextLevelDef.id}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ffc857] px-5 py-2.5 font-display text-sm font-bold text-[#141024] transition-colors hover:bg-[#ffd678] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
              <span>Keep Brawling (Endless Night)</span>
            </button>
          )}

          {!isLevelClear && (
            <button
              type="button"
              onClick={onRestart}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-display text-sm font-bold transition-colors cursor-pointer ${
                isPaused || isVictory
                  ? 'border border-white/15 bg-[#1a2038] text-white hover:border-white/30'
                  : 'bg-[#ff4d6d] text-white hover:bg-[#ff6581]'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Level {hud.level}</span>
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
