import { useEffect, useRef, useState } from 'react';
import { PadButton, padLabels, PadLabels, PadReader } from '../game/gamepad';

type Direction = 'up' | 'down' | 'left' | 'right';
const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];
const FIRST_REPEAT = 380;
const NEXT_REPEAT = 130;

/** The menu on top: any element marked `data-menu`, the last one in the page winning. */
function topMenu(): HTMLElement | null {
  const menus = document.querySelectorAll<HTMLElement>('[data-menu]');
  return menus[menus.length - 1] ?? null;
}

function controls(menu: HTMLElement): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter((el) => el.offsetParent !== null);
}

/** Moves to the nearest control in a direction, preferring ones straight ahead. */
function moveFocus(menu: HTMLElement, direction: Direction): void {
  const all = controls(menu);
  const from = document.activeElement as HTMLElement | null;
  if (!from || !all.includes(from)) {
    (menu.querySelector<HTMLElement>('[data-menu-default]:not(:disabled)') ?? all[0])?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  const vertical = direction === 'up' || direction === 'down';
  const sign = direction === 'down' || direction === 'right' ? 1 : -1;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of all) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const dx = b.x + b.width / 2 - (a.x + a.width / 2);
    const dy = b.y + b.height / 2 - (a.y + a.height / 2);
    const ahead = (vertical ? dy : dx) * sign;
    if (ahead < 6) continue;
    // Distance sideways counts only where the two do not overlap
    const gap = vertical
      ? Math.max(0, b.left - a.right, a.left - b.right)
      : Math.max(0, b.top - a.bottom, a.top - b.bottom);
    const score = ahead + gap * 3 + Math.abs(vertical ? dx : dy) * 0.2;
    if (score < bestScore) {
      best = el;
      bestScore = score;
    }
  }
  best?.focus();
  best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/**
 * Drives the menus from a controller and reports which button names to show.
 * Returns null while the player is using touch, mouse or keyboard.
 */
export function useGamepad(onBack: () => void): PadLabels | null {
  const [labels, setLabels] = useState<PadLabels | null>(null);
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });

  useEffect(() => {
    const reader = new PadReader();
    let frame = 0;
    let shownId: string | null = null;
    let lastMenu: HTMLElement | null = null;
    let repeatAt = 0;
    let heading: Direction | null = null;

    const show = (id: string | null) => {
      if (id === shownId) return;
      shownId = id;
      setLabels(id === null ? null : padLabels(id));
      document.documentElement.classList.toggle('using-pad', id !== null);
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const pad = reader.poll();
      if (!pad) {
        show(null);
        return;
      }
      if (pad.touched) show(pad.id);

      const menu = topMenu();
      if (menu !== lastMenu) {
        lastMenu = menu;
        if (menu && shownId !== null) menu.querySelector<HTMLElement>('[data-menu-default]:not(:disabled)')?.focus();
        return;
      }
      if (!menu) return;

      const wanted =
        DIRECTIONS.find((d) => pad.held(d as PadButton)) ??
        (Math.hypot(pad.x, pad.y) < 0.5
          ? null
          : Math.abs(pad.x) > Math.abs(pad.y)
            ? pad.x > 0 ? 'right' : 'left'
            : pad.y > 0 ? 'up' : 'down');
      const now = performance.now();
      if (wanted && (wanted !== heading || now >= repeatAt)) {
        repeatAt = now + (wanted === heading ? NEXT_REPEAT : FIRST_REPEAT);
        moveFocus(menu, wanted);
      }
      heading = wanted;

      if (pad.pressed('south')) {
        const target = document.activeElement as HTMLElement | null;
        const chosen = target && controls(menu).includes(target) ? target : menu.querySelector<HTMLElement>('[data-menu-default]:not(:disabled)');
        chosen?.click();
      }
      if (pad.pressed('east')) back.current();
    };
    frame = requestAnimationFrame(tick);

    const other = () => show(null);
    window.addEventListener('pointerdown', other);
    window.addEventListener('keydown', other);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointerdown', other);
      window.removeEventListener('keydown', other);
      document.documentElement.classList.remove('using-pad');
    };
  }, []);

  return labels;
}
