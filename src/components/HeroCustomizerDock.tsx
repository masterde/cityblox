import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  BackStyle,
  EmblemStyle,
  ENERGY_SWATCHES,
  HERO_PRESETS,
  HeroCustomization,
  MaskStyle,
  SUIT_SWATCHES,
} from '../game/types';
import { synthAudio } from '../game/audio';

interface HeroCustomizerDockProps {
  hero: HeroCustomization;
  onChange: (next: HeroCustomization) => void;
  open: boolean;
  onToggleOpen: () => void;
}

type DockTab = 'presets' | 'gear' | 'colors';

const MASK_OPTIONS: { id: MaskStyle; label: string }[] = [
  { id: 'none', label: 'Kid Face' },
  { id: 'visor', label: 'Cyber Visor' },
  { id: 'domino', label: 'Domino Mask' },
  { id: 'cowl', label: 'Winged Band' },
  { id: 'halo', label: 'Star Halo' },
];

const BACK_OPTIONS: { id: BackStyle; label: string }[] = [
  { id: 'cape', label: 'Hero Cape' },
  { id: 'wings', label: 'Jet Wings' },
  { id: 'scarf', label: 'Neon Scarf' },
  { id: 'rings', label: 'Energy Ring' },
];

const EMBLEM_OPTIONS: { id: EmblemStyle; label: string }[] = [
  { id: 'bolt', label: 'Bolt' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'shield', label: 'Shield' },
];

export const HeroCustomizerDock: React.FC<HeroCustomizerDockProps> = ({
  hero,
  onChange,
  open,
  onToggleOpen,
}) => {
  const [tab, setTab] = useState<DockTab>('presets');

  const update = (patch: Partial<HeroCustomization>) => {
    synthAudio.playUiTick();
    onChange({ ...hero, ...patch });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex flex-col items-center px-4">
      <button
        type="button"
        onClick={() => {
          synthAudio.playUiTick();
          onToggleOpen();
        }}
        className="pointer-events-auto mb-2 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#191833]/95 px-4 py-1.5 text-xs font-semibold text-[#e6e4ff] transition-colors hover:border-[#4ee2c0]/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ee2c0] whitespace-nowrap shrink-0 cursor-pointer"
      >
        {open ? (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-[#4ee2c0]" />
            <span>Hide Hero Customizer</span>
          </>
        ) : (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-[#4ee2c0]" />
            <span>Customize Hero</span>
          </>
        )}
      </button>

      {open && (
        <div
          className="pointer-events-auto w-full max-w-[840px] rounded-xl border border-white/14 bg-[#16152c]/95 p-4 text-[#f4f3ff] shadow-2xl"
          role="region"
          aria-label="Hero Customizer"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#0f0e20] p-1">
              {(
                [
                  { id: 'presets', label: 'Style Presets' },
                  { id: 'gear', label: 'Face & Cape' },
                  { id: 'colors', label: 'Suit Colors' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    synthAudio.playUiTick();
                    setTab(item.id);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#2a2854] text-white'
                      : 'text-[#a5a3c9] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-[#b5b3d6]">
              <span className="whitespace-nowrap">Hero Name</span>
              <input
                type="text"
                maxLength={14}
                value={hero.name}
                onChange={(e) => onChange({ ...hero, name: e.target.value })}
                className="w-32 rounded-md border border-white/15 bg-[#0f0e20] px-2.5 py-1 text-xs font-semibold text-white focus:border-[#4ee2c0] focus:outline-none"
                placeholder="Ahmed"
              />
            </label>
          </div>

          {tab === 'presets' && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {HERO_PRESETS.map((preset) => {
                const active =
                  hero.suitColor === preset.config.suitColor &&
                  hero.maskStyle === preset.config.maskStyle &&
                  hero.backStyle === preset.config.backStyle;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => update(preset.config)}
                    className={`flex flex-col items-start gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#4ee2c0] bg-[#24234a]'
                        : 'border-white/10 bg-[#1d1c38] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/20"
                        style={{ backgroundColor: preset.config.suitColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/20"
                        style={{ backgroundColor: preset.config.accentColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/20"
                        style={{ backgroundColor: preset.config.energyColor }}
                      />
                    </div>
                    <span className="font-display text-sm font-bold text-white whitespace-nowrap">
                      {preset.label}
                    </span>
                    <span className="text-[11px] text-[#a6a4c7]">
                      {preset.config.maskStyle === 'none' ? 'kid face' : preset.config.maskStyle} · {preset.config.backStyle}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'gear' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Headgear</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MASK_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update({ maskStyle: m.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        hero.maskStyle === m.id
                          ? 'border-[#4ee2c0] bg-[#24234a] text-white'
                          : 'border-white/10 bg-[#1d1c38] text-[#b8b6d9] hover:border-white/25'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Back Gear</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACK_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => update({ backStyle: b.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        hero.backStyle === b.id
                          ? 'border-[#ff7597] bg-[#24234a] text-white'
                          : 'border-white/10 bg-[#1d1c38] text-[#b8b6d9] hover:border-white/25'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Chest Emblem</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {EMBLEM_OPTIONS.map((em) => (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => update({ emblemStyle: em.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        hero.emblemStyle === em.id
                          ? 'border-[#ffc857] bg-[#24234a] text-white'
                          : 'border-white/10 bg-[#1d1c38] text-[#b8b6d9] hover:border-white/25'
                      }`}
                    >
                      {em.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'colors' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Suit Primary</div>
                <div className="flex flex-wrap gap-2">
                  {SUIT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Suit color ${hex}`}
                      onClick={() => update({ suitColor: hex })}
                      className={`h-7 w-7 rounded-md border-2 transition-transform hover:scale-105 cursor-pointer ${
                        hero.suitColor === hex ? 'border-white scale-105' : 'border-white/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Cape & Hoodie Trim</div>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Accent color ${hex}`}
                      onClick={() => update({ accentColor: hex })}
                      className={`h-7 w-7 rounded-md border-2 transition-transform hover:scale-105 cursor-pointer ${
                        hero.accentColor === hex ? 'border-white scale-105' : 'border-white/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-medium text-[#a6a4c7]">Energy Glow</div>
                <div className="flex flex-wrap gap-2">
                  {ENERGY_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Energy color ${hex}`}
                      onClick={() => update({ energyColor: hex })}
                      className={`h-7 w-7 rounded-md border-2 transition-transform hover:scale-105 cursor-pointer ${
                        hero.energyColor === hex ? 'border-white scale-105' : 'border-white/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
