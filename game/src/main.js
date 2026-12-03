// Koloni Nusantara — boot and the one loop.
// Screens: title, play, paused, over. ?seed=N fixes the map; ?shot=start|play|night|win
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP, TILE, COLS, ROWS, MAP_X, MAP_Y, BUILDINGS, DAY_LENGTH } from './config.js';
import { createRandom } from './random.js';
import { createWorld, tick, placeBuilding, demolish, buildingAt, canPlace, canAfford } from './state.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_MUTE, ACTION_SPEED, ACTION_CANCEL, ACTION_DEMOLISH } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rand = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(rand);
world.seed = seed;
const renderer = createRenderer(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = readBest();
let speed = 1;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function tileFromMouse(mx, my) {
  const x = Math.floor((mx - MAP_X) / TILE);
  const y = Math.floor((my - MAP_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

function paletteHit(mx, my) {
  // 2 columns x 6 rows of 80x88 buttons starting at (8, 100).
  if (mx < 8 || mx > 8 + 86 * 2 - 6 || my < 100 || my > 100 + 6 * 96) return null;
  const col = Math.floor((mx - 8) / 86);
  const row = Math.floor((my - 100) / 96);
  const idx = row * 2 + col;
  if (idx < 0 || idx >= BUILDINGS.length) return null;
  return BUILDINGS[idx];
}

function hudButtonHit(mx, my) {
  if (my < 14 || my > 50) return null;
  const bx = 1280 - 210;
  if (mx >= bx && mx < bx + 62) return 'pause';
  if (mx >= bx + 68 && mx < bx + 130) return 'speed';
  if (mx >= bx + 136 && mx < bx + 198) return 'mute';
  return null;
}

function startGame() {
  const fresh = createWorld(createRandom(seed));
  fresh.seed = seed;
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, fresh);
  world.selected = null;
  screen = SCREEN_PLAY;
  announce('Koloni dimulai. Bangun Pondok pertamamu!');
}

function endGame() {
  screen = SCREEN_OVER;
  if (world.missionsDone.size > best) {
    best = world.missionsDone.size;
    saveBest(best);
  }
  audio.win();
  announce(world.won ? 'Koloni makmur! Semua misi selesai.' : 'Koloni bubar.');
}

function runShot(name) {
  const scene = stageShot(name, world, rand);
  screen = scene.screen;
  best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world, screen, best, performance.now() / 1000, null, 1, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let prevMissions = 0;
  let prevPop = world.pop;

  function handleActions(actions) {
    for (const a of actions) {
      if (a === ACTION_CONFIRM) {
        audio.unlock();
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_PAUSED) {
          screen = SCREEN_PLAY;
          world.paused = false;
        }
      } else if (a === ACTION_PAUSE) {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          world.paused = true;
        } else if (screen === SCREEN_PAUSED) {
          screen = SCREEN_PLAY;
          world.paused = false;
        }
      } else if (a === ACTION_RESTART) {
        if (screen !== SCREEN_TITLE) startGame();
      } else if (a === ACTION_MUTE) {
        audio.setMuted(!audio.isMuted());
      } else if (a === ACTION_SPEED) {
        speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
        world.speed = speed;
      } else if (a === ACTION_CANCEL) {
        world.selected = null;
        world.inspect = null;
      } else if (a === ACTION_DEMOLISH) {
        const t = tileFromMouse(input.mouse.x, input.mouse.y);
        if (t && screen === SCREEN_PLAY) {
          if (demolish(world, t.x, t.y)) audio.click();
        }
      } else if (a.startsWith('build:')) {
        const k = a.slice(6);
        const def = BUILDINGS.find((d) => d.key === k);
        if (def) {
          world.selected = world.selected === def.id ? null : def.id;
          audio.click();
        }
      }
    }
  }

  function handleClick() {
    const { x: mx, y: my } = input.mouse;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      world.paused = false;
      return;
    }
    const hb = hudButtonHit(mx, my);
    if (hb === 'pause') {
      screen = SCREEN_PAUSED;
      world.paused = true;
      return;
    }
    if (hb === 'speed') {
      speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
      world.speed = speed;
      return;
    }
    if (hb === 'mute') {
      audio.setMuted(!audio.isMuted());
      return;
    }
    const pal = paletteHit(mx, my);
    if (pal) {
      world.selected = world.selected === pal.id ? null : pal.id;
      audio.click();
      return;
    }
    const t = tileFromMouse(mx, my);
    if (!t) return;
    if (world.selected) {
      const def = BUILDINGS.find((d) => d.id === world.selected);
      const res = placeBuilding(world, def, t.x, t.y);
      if (res.ok) {
        audio.build();
        if (!canAfford(world, def)) world.selected = null;
      } else {
        announce(res.why);
        audio.bad();
      }
    } else {
      const b = buildingAt(world, t.x, t.y);
      world.inspect = b ? { x: t.x, y: t.y } : null;
      if (b) audio.click();
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(input.takeActions());
    if (input.takeClick()) handleClick();
    if (input.takeRightClick()) {
      const t = tileFromMouse(input.mouse.x, input.mouse.y);
      if (t && screen === SCREEN_PLAY) demolish(world, t.x, t.y);
    }
    world.hover = tileFromMouse(input.mouse.x, input.mouse.y);
    // Missions / population sounds.
    if (world.missionsDone.size > prevMissions) {
      prevMissions = world.missionsDone.size;
      audio.mission();
      if (world.missionsDone.size > best) {
        best = world.missionsDone.size;
        saveBest(best);
      }
    }
    if (world.pop > prevPop) {
      prevPop = world.pop;
      audio.coin();
    } else if (world.pop < prevPop) {
      prevPop = world.pop;
      audio.bad();
    }
    accumulator += dt;
    while (accumulator >= STEP) {
      tick(world, STEP, rand);
      accumulator -= STEP;
    }
    if (world.over && screen === SCREEN_PLAY) endGame();
    renderer.draw(world, screen, best, now / 1000, world.hover, speed, audio.isMuted());
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
