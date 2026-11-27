// Keyboard and mouse input, read as actions: jump, slide, dash, confirm,
// pause, mute. Keys are held in a set; takeActions() returns what was
// pressed since the last call, so a held key never double-fires.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyD']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let pressed = 0;
  let clickQueued = false;

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code)) pressed |= ACTION_JUMP;
    if (SLIDE_KEYS.has(event.code)) pressed |= ACTION_SLIDE;
    if (DASH_KEYS.has(event.code)) pressed |= ACTION_DASH;
    if (CONFIRM_KEYS.has(event.code)) pressed |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) pressed |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.code)) pressed |= ACTION_MUTE;
    held.add(codeOf(event));
    if (JUMP_KEYS.has(event.code) || SLIDE_KEYS.has(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(codeOf(event));
  }

  function onPointerDown(event) {
    event.preventDefault();
    clickQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    // -1, 0 or 1 from the held keys: left/right are not used, the turkey
    // runs on its own; this only reports whether slide is held.
    sliding() {
      for (const code of SLIDE_KEYS) if (held.has(code)) return true;
      return false;
    },
    takeActions() {
      let actions = pressed;
      pressed = 0;
      if (clickQueued) {
        actions |= ACTION_JUMP | ACTION_CONFIRM;
        clickQueued = false;
      }
      return actions;
    },
  };
}
