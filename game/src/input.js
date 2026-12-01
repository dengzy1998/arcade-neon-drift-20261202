// input.js — one job: turn keyboard and mouse into a same-frame steering vector.
//
// The ship answers in the same frame the key is pressed: every animation frame
// readSteering() returns a fresh {x, y} unit vector plus edge-triggered actions
// (start, restart, pause, mute). Mouse steering takes over only while the
// pointer is actually moving; any arrow/WASD key instantly overrides it.

export const KEY_UP = ['ArrowUp', 'KeyW'];
export const KEY_DOWN = ['ArrowDown', 'KeyS'];
export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered keys, consumed once per frame
  const pointer = { x: 0, y: 0, active: false, lastMoveAt: 0 };
  let clicked = false;

  function isGameKey(code) {
    return KEY_UP.includes(code) || KEY_DOWN.includes(code)
      || KEY_LEFT.includes(code) || KEY_RIGHT.includes(code);
  }

  window.addEventListener('keydown', (event) => {
    if (isGameKey(event.code) || event.code === 'Space') event.preventDefault();
    if (!event.repeat) {
      keys.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    pointer.active = true;
    pointer.lastMoveAt = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    pointer.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    pointer.active = true;
    pointer.lastMoveAt = performance.now();
    clicked = true;
  });

  function axis(neg, pos) {
    return (keys.has(pos[0]) || keys.has(pos[1]) ? 1 : 0)
      - (keys.has(neg[0]) || keys.has(neg[1]) ? 1 : 0);
  }

  return {
    // Fresh steering vector for this frame. Keyboard wins; otherwise the
    // pointer steers if it moved in the last 2.5 seconds.
    readSteering(now) {
      const kx = axis(KEY_LEFT, KEY_RIGHT);
      const ky = axis(KEY_UP, KEY_DOWN);
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        return { x: kx / len, y: ky / len, source: 'keys' };
      }
      if (pointer.active && now - pointer.lastMoveAt < 2500) {
        return { x: pointer.x, y: pointer.y, source: 'pointer' };
      }
      return { x: 0, y: 0, source: 'none' };
    },

    // Edge-triggered actions; each is true at most once until pressed again.
    consumeAction() {
      const start = pressed.has('Enter') || pressed.has('Space') || clicked;
      const restart = pressed.has('KeyR');
      const pause = pressed.has('KeyP') || pressed.has('Escape');
      const mute = pressed.has('KeyM');
      pressed.clear();
      clicked = false;
      return { start, restart, pause, mute };
    },

    pointerPosition() {
      return { x: pointer.x, y: pointer.y, active: pointer.active };
    },
  };
}
