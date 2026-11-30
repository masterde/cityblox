import React from 'react';
import { PowerupType, UpgradeId } from '../game/types';

interface PowerupIconProps {
  type: PowerupType;
  size?: number;
  className?: string;
}

/**
 * Bold, high-contrast illustrated icons for every in-game Super Powerup
 * so players instantly recognize Muscles, Flight, Lightsaber, Eye Lasers,
 * and Robot Exoskeleton without needing to read any text.
 */
export const PowerupIcon: React.FC<PowerupIconProps> = ({ type, size = 32, className = '' }) => {
  switch (type) {
    case 'muscles':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#2b1708" stroke="#ff9e44" strokeWidth="3.5" />
          {/* Speed spark rays */}
          <path d="M18 14L21 20M46 14L43 20M32 9V16" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
          {/* Flexed Superhero Bicep */}
          <path
            d="M15 44C15 35 19 25 26 23C29 22 32 25 32 29C35 24 44 23 48 29C52 35 49 46 39 48H21C17 48 15 46.5 15 44Z"
            fill="#fb923c"
            stroke="#fff7ed"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Fist curl */}
          <circle cx="24" cy="24" r="6.5" fill="#fdba74" stroke="#fff7ed" strokeWidth="2.4" />
          {/* Bicep peak shine */}
          <path d="M35 31C38 29 42 30 44 33" stroke="#fff7ed" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'flight':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#092624" stroke="#4ee2c0" strokeWidth="3.5" />
          {/* Left & Right Soaring Hero Wings */}
          <path
            d="M30 35L11 19C9 25 11 31 16 34L12 37C15 41 20 42 25 40L29 43Z"
            fill="#5eead4"
            stroke="#f0fdfa"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M34 35L53 19C55 25 53 31 48 34L52 37C49 41 44 42 39 40L35 43Z"
            fill="#5eead4"
            stroke="#f0fdfa"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Center Upward Jetpack Arrow / Star */}
          <path
            d="M32 13L38 27H34.5V43H29.5V27H26L32 13Z"
            fill="#fde047"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M27 49L32 54L37 49" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'lightsaber':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#081d33" stroke="#38bdf8" strokeWidth="3.5" />
          {/* Outer Plasma Glow */}
          <line x1="25" y1="39" x2="49" y2="15" stroke="#38bdf8" strokeWidth="12" strokeLinecap="round" opacity="0.45" />
          {/* Bright Energy Blade */}
          <line x1="25" y1="39" x2="49" y2="15" stroke="#7dd3fc" strokeWidth="7" strokeLinecap="round" />
          <line x1="25" y1="39" x2="49" y2="15" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          {/* Metallic Hilt */}
          <line x1="15" y1="49" x2="25" y2="39" stroke="#cbd5e1" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="17" y1="47" x2="22" y2="42" stroke="#334155" strokeWidth="6.5" strokeDasharray="2 3" />
          {/* Emitter Guard */}
          <path d="M21 35L29 43" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'eyelaser':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#2c0b16" stroke="#ff4d6d" strokeWidth="3.5" />
          {/* Hero Mask / Brow */}
          <path
            d="M11 26C16 20 24 20 29 24H35C40 20 48 20 53 26L50 35C44 38 38 37 35 33H29C26 37 20 38 14 35L11 26Z"
            fill="#1e293b"
            stroke="#f8fafc"
            strokeWidth="2"
          />
          {/* Glowing Eyes */}
          <ellipse cx="22" cy="28" rx="5.5" ry="3.8" fill="#ffffff" />
          <ellipse cx="42" cy="28" rx="5.5" ry="3.8" fill="#ffffff" />
          {/* Twin Searing Heat-Vision Beams */}
          <path d="M22 29L13 52" stroke="#ff4d6d" strokeWidth="7.5" strokeLinecap="round" opacity="0.65" />
          <path d="M42 29L51 52" stroke="#ff4d6d" strokeWidth="7.5" strokeLinecap="round" opacity="0.65" />
          <path d="M22 29L13 52" stroke="#ffe4e6" strokeWidth="3" strokeLinecap="round" />
          <path d="M42 29L51 52" stroke="#ffe4e6" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'exoskeleton':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#241b07" stroke="#ffc857" strokeWidth="3.5" />
          {/* Shoulder Cannons */}
          <rect x="9" y="29" width="9" height="17" rx="3" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.8" />
          <rect x="46" y="29" width="9" height="17" rx="3" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.8" />
          {/* Armored Robot Mech Helmet */}
          <path
            d="M21 18L26 13H38L43 18V39L37 48H27L21 39V18Z"
            fill="#f59e0b"
            stroke="#fef3c7"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Glowing Cyan Mech Visor */}
          <path
            d="M23 26H41L39 33H25L23 26Z"
            fill="#38bdf8"
            stroke="#e0f2fe"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Reactor Core */}
          <circle cx="32" cy="41" r="3.5" fill="#7dd3fc" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      );
  }
};

interface UpgradeIconProps {
  id: UpgradeId;
  size?: number;
  className?: string;
}

/**
 * Bold recognizable visual icons for Workshop Upgrade Cards so players
 * can pick upgrades instantly by sight.
 */
export const UpgradeIcon: React.FC<UpgradeIconProps> = ({ id, size = 40, className = '' }) => {
  switch (id) {
    case 'kinetic_gauntlets':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#2c1320" stroke="#ff7597" strokeWidth="2.5" />
          <path d="M15 29V20C15 18 17 17 19 18V22M19 22V16C19 14 22 14 23 16V21M23 21V15C23 13 26 13 27 15V21M27 21V17C27 15 30 15 31 17V26C31 32 28 35 23 35C18 35 15 32 15 29Z" fill="#ff7597" stroke="#fff1f2" strokeWidth="2" strokeLinejoin="round" />
          <path d="M35 12L38 9M37 19H41M10 13L13 16" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'starlight_boots':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#0d2624" stroke="#4ee2c0" strokeWidth="2.5" />
          <path d="M13 33H36C37 33 38 31 37 29L30 26L25 18H16L13 27V33Z" fill="#4ee2c0" stroke="#f0fdfa" strokeWidth="2" strokeLinejoin="round" />
          <path d="M10 22L17 20M9 27L15 26" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23 18L32 11L29 19" fill="#fef08a" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'power_battery':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#29200b" stroke="#ffc857" strokeWidth="2.5" />
          <rect x="20" y="9" width="8" height="4" rx="1.5" fill="#fde047" />
          <rect x="15" y="13" width="18" height="26" rx="4" fill="#1e293b" stroke="#ffc857" strokeWidth="2.4" />
          <path d="M26 17L19 27H24L22 35L29 25H24L26 17Z" fill="#facc15" stroke="#ffffff" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'combo_magnet':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#1e1433" stroke="#a78bfa" strokeWidth="2.5" />
          <path d="M15 15V26C15 31 19 35 24 35C29 35 33 31 33 26V15" stroke="#c084fc" strokeWidth="6" strokeLinecap="round" />
          <rect x="12" y="12" width="6" height="5" rx="1" fill="#f8fafc" />
          <rect x="30" y="12" width="6" height="5" rx="1" fill="#f8fafc" />
          <path d="M24 10L25.5 14L29.5 15.5L25.5 17L24 21L22.5 17L18.5 15.5L22.5 14L24 10Z" fill="#fde047" />
        </svg>
      );
    case 'shockwave_knuckles':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#0d2236" stroke="#38bdf8" strokeWidth="2.5" />
          <ellipse cx="24" cy="31" rx="16" ry="7" stroke="#38bdf8" strokeWidth="2.6" />
          <ellipse cx="24" cy="31" rx="9" ry="4" stroke="#bae6fd" strokeWidth="2.2" />
          <path d="M24 11V27M18 21L24 27L30 21" stroke="#facc15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'neon_shielding':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#0e2924" stroke="#67f3d5" strokeWidth="2.5" />
          <path d="M24 10L36 15V25C36 32 30 37 24 39C18 37 12 32 12 25V15L24 10Z" fill="#14b8a6" stroke="#ccfbf1" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 18V30M18 24H30" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'lightning_chain':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#0f2136" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M27 9L14 25H23L20 39L35 21H26L27 9Z" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'overdrive_core':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="12" fill="#2d1712" stroke="#ff9e7d" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="8" fill="#fb923c" stroke="#fff7ed" strokeWidth="2.4" />
          <path d="M24 8V13M24 35V40M8 24H13M35 24H40M13 13L16.5 16.5M31.5 31.5L35 35M35 13L31.5 16.5M16.5 31.5L13 35" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
  }
};
