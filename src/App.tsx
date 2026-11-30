import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleOverlay } from './components/TitleOverlay';
import { StateModals, UpgradeModal } from './components/UpgradeAndModals';
import { synthAudio } from './game/audio';
import { SkylineSparkEngine } from './game/engine';
import {
  getComboTier,
  HERO_PRESETS,
  HeroCustomization,
  HudSnapshot,
  INITIAL_UPGRADE_LEVELS,
  LEVEL_CATALOG,
  UpgradeId,
} from './game/types';

const HERO_STORAGE_KEY = 'cityblox_hero_v1';

function loadSavedHero(): HeroCustomization {
  try {
    const raw = localStorage.getItem(HERO_STORAGE_KEY) || localStorage.getItem('skyline_spark_hero_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HeroCustomization>;
      return {
        ...HERO_PRESETS[0].config,
        ...parsed,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...HERO_PRESETS[0].config };
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  level: 1,
  levelName: LEVEL_CATALOG[0].name,
  cityBlock: 1,
  cityBlockName: 'Downtown Retail Plaza',
  lightingPreset: LEVEL_CATALOG[0].lightingPreset,
  completedLevels: [],
  hp: 100,
  maxHp: 100,
  exoShield: 0,
  overdrive: 0,
  dashCooldownRatio: 0,
  heavyCooldownRatio: 0,
  wave: 1,
  wavesInLevel: LEVEL_CATALOG[0].wavesCount,
  endless: false,
  zoneName: 'Downtown Crossroads',
  inHorrorZone: false,
  enemiesRemaining: 0,
  bosses: [],
  activePowerup: null,
  powerupRemaining: 0,
  powerupRatio: 0,
  score: 0,
  highScore: 0,
  coins: 0,
  combo: 0,
  maxCombo: 0,
  comboTimerRatio: 0,
  comboTier: getComboTier(0, 0),
  upgradeLevels: { ...INITIAL_UPGRADE_LEVELS },
  shopOffers: [],
  rerollCost: 15,
  bannerText: null,
  callouts: [],
  speechBubbles: [],
  playerNormX: 0,
  playerNormZ: 0,
  blips: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkylineSparkEngine | null>(null);

  const [hero, setHero] = useState<HeroCustomization>(() => loadSavedHero());
  const heroInitRef = useRef<HeroCustomization>(hero);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [muted, setMuted] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    try {
      const engine = new SkylineSparkEngine(container, heroInitRef.current, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL viewport.');
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleHeroChange = useCallback((next: HeroCustomization) => {
    setHero(next);
    engineRef.current?.updateHeroCustomization(next);
    try {
      localStorage.setItem(HERO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleCustomizer = useCallback(() => {
    setCustomizerOpen((prev) => {
      const next = !prev;
      engineRef.current?.setCustomizingFocus(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    synthAudio.unlock();
    const isMuted = synthAudio.toggleMute();
    setMuted(isMuted);
  }, []);

  const handleSelectLevel = useCallback((lvl: number) => {
    setSelectedLevel(lvl);
    engineRef.current?.previewLevel(lvl);
  }, []);

  const handleStart = useCallback(() => {
    setCustomizerOpen(false);
    engineRef.current?.setCustomizingFocus(false);
    engineRef.current?.startLevel(selectedLevel, false);
  }, [selectedLevel]);

  const handleRetryCurrentLevel = useCallback(() => {
    engineRef.current?.startLevel(hud.level, false);
  }, [hud.level]);

  const handleNextLevel = useCallback(() => {
    const nextLvl = Math.min(LEVEL_CATALOG.length, hud.level + 1);
    setSelectedLevel(nextLvl);
    engineRef.current?.advanceToNextLevel();
  }, [hud.level]);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleContinueEndless = useCallback(() => {
    engineRef.current?.continueEndless();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setCustomizerOpen(false);
    engineRef.current?.setCustomizingFocus(false);
    engineRef.current?.returnToTitle();
  }, []);

  const handleBuyUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.buyUpgrade(id);
  }, []);

  const handleReroll = useCallback(() => {
    engineRef.current?.rerollShop();
  }, []);

  const handleNextWave = useCallback(() => {
    engineRef.current?.startNextWave();
  }, []);

  const handleTouchAction = useCallback((action: 'light' | 'heavy' | 'dash' | 'nova') => {
    engineRef.current?.triggerTouchAction(action);
  }, []);

  const handleAnalogMove = useCallback((x: number, y: number) => {
    engineRef.current?.setAnalogMove(x, y);
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    setShowTouchControls((prev) => !prev);
  }, []);

  const getCost = useCallback((id: UpgradeId) => {
    return engineRef.current?.getUpgradeCost(id) ?? 40;
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b0e18]">
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e18] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-[#121626] p-6 text-[#f1f5f9]">
            <h1 className="font-display text-2xl font-bold text-white">3D Viewport Unavailable</h1>
            <p className="mt-2 text-sm text-[#cbd5e1]">
              Cityblox Battleground requires WebGL to render the 3D city streets. {webglError}
            </p>
          </div>
        </div>
      )}

      {hud.phase === 'title' && (
        <TitleOverlay
          hero={hero}
          onHeroChange={handleHeroChange}
          selectedLevel={selectedLevel}
          completedLevels={hud.completedLevels}
          onSelectLevel={handleSelectLevel}
          highScore={hud.highScore}
          muted={muted}
          onToggleMute={handleToggleMute}
          customizerOpen={customizerOpen}
          onToggleCustomizer={handleToggleCustomizer}
          onStart={handleStart}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          hero={hero}
          muted={muted}
          showTouchControls={showTouchControls}
          onToggleTouchControls={handleToggleTouchControls}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onTouchAction={handleTouchAction}
          onAnalogMove={handleAnalogMove}
        />
      )}

      {hud.phase === 'upgrade' && (
        <UpgradeModal
          hud={hud}
          hero={hero}
          onHeroChange={handleHeroChange}
          getCost={getCost}
          onBuyUpgrade={handleBuyUpgrade}
          onReroll={handleReroll}
          onNextWave={handleNextWave}
        />
      )}

      <StateModals
        hud={hud}
        heroName={hero.name}
        onResume={handlePause}
        onNextLevel={handleNextLevel}
        onRestart={handleRetryCurrentLevel}
        onContinueEndless={handleContinueEndless}
        onTitle={handleReturnTitle}
      />

      <OfflineIndicator />
    </main>
  );
}
