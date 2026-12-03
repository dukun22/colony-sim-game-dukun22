// Keyboard + mouse input. The game reads it every frame; clicks are edges.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';
export const ACTION_SPEED = 'speed';
export const ACTION_CANCEL = 'cancel';
export const ACTION_DEMOLISH = 'demolish';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  r: ACTION_RESTART,
  R: ACTION_RESTART,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
  f: ACTION_SPEED,
  F: ACTION_SPEED,
  Escape: ACTION_CANCEL,
  x: ACTION_DEMOLISH,
  X: ACTION_DEMOLISH,
};

export function createInput(canvas) {
  const pressed = new Set();
  const queue = [];
  const mouse = { x: 0, y: 0, clicked: false, rightClicked: false, inside: false };

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const action = KEY_ACTIONS[e.key];
    if (action) {
      queue.push(action);
      e.preventDefault();
    } else if (/^[0-9qQwW]$/.test(e.key)) {
      queue.push(`build:${e.key.toUpperCase()}`);
      e.preventDefault();
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x;
    mouse.y = p.y;
    if (e.button === 0) mouse.clicked = true;
    if (e.button === 2) mouse.rightClicked = true;
    e.preventDefault();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    mouse,
    takeActions() {
      const out = queue.splice(0, queue.length);
      return out;
    },
    takeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    takeRightClick() {
      const c = mouse.rightClicked;
      mouse.rightClicked = false;
      return c;
    },
    isDown(key) {
      return pressed.has(key);
    },
  };
}
