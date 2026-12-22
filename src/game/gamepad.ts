/** Reads any controller the browser reports with the standard layout (Xbox, PlayStation, Switch Pro, most others). */

export const PAD = {
  south: 0,
  east: 1,
  west: 2,
  north: 3,
  leftShoulder: 4,
  rightShoulder: 5,
  rightTrigger: 7,
  back: 8,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
} as const;

export type PadButton = keyof typeof PAD;

export interface PadFrame {
  /** Left stick, -1 to 1, with up positive. Zero inside the dead zone. */
  x: number;
  y: number;
  pressed: (button: PadButton) => boolean;
  held: (button: PadButton) => boolean;
  /** Whether anything at all is being used, for choosing which hints to show. */
  touched: boolean;
  id: string;
}

const DEAD_ZONE = 0.2;

function activePad(): Gamepad | null {
  const pads = navigator.getGamepads?.() ?? [];
  return pads.find((p) => p?.connected && p.mapping === 'standard') ?? pads.find((p) => p?.connected) ?? null;
}

/** Each reader keeps its own memory of the last frame, so the game and the menus never steal presses from each other. */
export class PadReader {
  private before: boolean[] = [];

  poll(): PadFrame | null {
    const pad = activePad();
    if (!pad) {
      this.before = [];
      return null;
    }
    const now = pad.buttons.map((b) => b.pressed || b.value > 0.5);
    const { before } = this;
    // A button already down when the controller first appears is not a new press
    const known = before.length > 0;
    this.before = now;

    const rawX = pad.axes[0] ?? 0;
    const rawY = -(pad.axes[1] ?? 0);
    const reach = Math.hypot(rawX, rawY);
    const scale = reach < DEAD_ZONE ? 0 : Math.min(1, (reach - DEAD_ZONE) / (0.95 - DEAD_ZONE)) / reach;
    return {
      x: rawX * scale,
      y: rawY * scale,
      pressed: (button) => known && !!now[PAD[button]] && !before[PAD[button]],
      held: (button) => !!now[PAD[button]],
      touched: scale > 0 || now.some(Boolean),
      id: pad.id,
    };
  }
}

export function rumble(strength: number, ms: number): void {
  // Not every browser has this, and it runs inside the frame loop, so it must never throw
  const actuator = activePad()?.vibrationActuator;
  if (typeof actuator?.playEffect !== 'function') return;
  void actuator
    .playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 })
    .catch(() => undefined);
}

export type PadLabels = Record<'south' | 'east' | 'west' | 'north' | 'shoulders' | 'trigger' | 'start' | 'back', string>;

/** What is printed on the buttons of this make of controller. */
export function padLabels(id: string): PadLabels {
  // Sony pads call themselves just "Wireless Controller", but so do some Xbox ones with a prefix
  if (/054c|dualshock|dualsense|playstation|^wireless controller/i.test(id)) {
    return { south: '✕', east: '○', west: '□', north: '△', shoulders: 'L1/R1', trigger: 'R2', start: 'Options', back: 'Create' };
  }
  if (/057e|nintendo|pro controller|joy-con/i.test(id)) {
    return { south: 'B', east: 'A', west: 'Y', north: 'X', shoulders: 'L/R', trigger: 'ZR', start: '+', back: '−' };
  }
  return { south: 'A', east: 'B', west: 'X', north: 'Y', shoulders: 'LB/RB', trigger: 'RT', start: 'Menu', back: 'View' };
}
