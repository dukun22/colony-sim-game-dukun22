// Koloni Nusantara — world generation + simulation.
// A tile grid island, a daily economy, colonists, random events, 8 missions.
import {
  T_SEA, T_BEACH, T_GRASS, T_FOREST, T_ROCK, T_FERTILE,
  COLS, ROWS, BUILDINGS, B_HALL, MISSIONS, EVENTS,
  START_RES, BASE_STORAGE, FOOD_PER_POP, POP_GROWTH_FOOD, HAPPY_BASE,
  DAY_LENGTH,
} from './config.js';

export const EVENT_NONE = 'none';

function key(x, y) {
  return `${x},${y}`;
}

export function createWorld(rand) {
  const tiles = [];
  // Island: ellipse falloff + jitter, so every seed gives a different shore.
  const cx = COLS / 2;
  const cy = ROWS / 2;
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
      const dx = (x - cx + 0.5) / (COLS / 2);
      const dy = (y - cy + 0.5) / (ROWS / 2);
      const d = Math.sqrt(dx * dx + dy * dy) + (rand.next() - 0.5) * 0.35;
      let t = T_SEA;
      if (d < 0.62) t = T_GRASS;
      else if (d < 0.78) t = T_BEACH;
      row.push(t);
    }
    tiles.push(row);
  }
  // Scatter forest, rock and fertile patches on land.
  const land = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (tiles[y][x] === T_GRASS) land.push([x, y]);
    }
  }
  function scatter(type, count) {
    for (let i = 0; i < count && land.length > 0; i++) {
      const idx = Math.floor(rand.next() * land.length);
      const [x, y] = land[idx];
      tiles[y][x] = type;
      land.splice(idx, 1);
    }
  }
  scatter(T_FOREST, 14);
  scatter(T_ROCK, 8);
  scatter(T_FERTILE, 10);

  const state = {
    seed: 0,
    tiles,
    buildings: new Map(),
    colonists: [],
    res: { ...START_RES },
    pop: 6,
    day: 1,
    timeOfDay: 0.25, // morning
    speed: 1,
    paused: false,
    happiness: HAPPY_BASE,
    missionsDone: new Set(),
    log: [],
    toasts: [],
    stormsSurvived: 0,
    eventsSeen: 0,
    selected: null, // building id being placed
    hover: null, // {x,y}
    inspect: null, // {x,y} building inspected
    goldEarned: 0,
    builtCount: 0,
    won: false,
    lost: false,
    over: false,
    eventFlash: null,
    dayFrac: 0,
  };

  // Balai Desa starts at the most central grass tile.
  let best = null;
  let bestD = 1e9;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (tiles[y][x] !== T_GRASS) continue;
      const d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d < bestD) {
        bestD = d;
        best = [x, y];
      }
    }
  }
  if (best) {
    state.buildings.set(key(best[0], best[1]), { id: B_HALL, x: best[0], y: best[1], hp: 3 });
    state.builtCount = 1;
  }
  spawnColonists(state, 6);
  return state;
}

function spawnColonists(state, n) {
  for (let i = 0; i < n; i++) {
    state.colonists.push({
      x: 100 + Math.random() * 700,
      y: 150 + Math.random() * 380,
      tx: 0, ty: 0,
      speed: 14 + Math.random() * 18,
      color: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#ec4899', '#8b5cf6'][i % 6],
      wait: Math.random() * 2,
    });
  }
}

export function buildingAt(state, x, y) {
  return state.buildings.get(key(x, y)) ?? null;
}

export function popCap(state) {
  let cap = 0;
  for (const b of state.buildings.values()) {
    const def = BUILDINGS.find((d) => d.id === b.id);
    cap += def?.popCap ?? 0;
  }
  return cap;
}

export function storageCap(state) {
  let cap = BASE_STORAGE;
  for (const b of state.buildings.values()) {
    const def = BUILDINGS.find((d) => d.id === b.id);
    cap += def?.storage ?? 0;
  }
  return cap;
}

export function workersUsed(state) {
  let w = 0;
  for (const b of state.buildings.values()) {
    const def = BUILDINGS.find((d) => d.id === b.id);
    w += def?.workers ?? 0;
  }
  return w;
}

export function countType(state, id) {
  let n = 0;
  for (const b of state.buildings.values()) if (b.id === id) n++;
  return n;
}

function neighbors(state, x, y, type) {
  let n = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
    if (state.tiles[ny][nx] === type) n++;
  }
  return n;
}

export function canAfford(state, def) {
  return Object.entries(def.cost).every(([r, c]) => (state.res[r] ?? 0) >= c);
}

export function canPlace(state, def, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return { ok: false, why: 'Di luar pulau' };
  if (buildingAt(state, x, y)) return { ok: false, why: 'Sudah ada gedung' };
  if (!def.buildOn.includes(state.tiles[y][x])) {
    return { ok: false, why: 'Tanah tidak cocok' };
  }
  if (!canAfford(state, def)) return { ok: false, why: 'Sumber daya kurang' };
  return { ok: true };
}

export function placeBuilding(state, def, x, y) {
  const check = canPlace(state, def, x, y);
  if (!check.ok) return check;
  for (const [r, c] of Object.entries(def.cost)) state.res[r] -= c;
  state.buildings.set(key(x, y), { id: def.id, x, y, hp: 3 });
  state.builtCount++;
  state.log.unshift(`Hari ${state.day}: ${def.name} dibangun.`);
  state.log = state.log.slice(0, 6);
  return { ok: true };
}

export function demolish(state, x, y) {
  const b = buildingAt(state, x, y);
  if (!b || b.id === B_HALL) return false;
  const def = BUILDINGS.find((d) => d.id === b.id);
  for (const [r, c] of Object.entries(def.cost)) {
    state.res[r] = Math.min(storageCap(state), state.res[r] + Math.floor(c / 2));
  }
  state.buildings.delete(key(x, y));
  state.log.unshift(`Hari ${state.day}: ${def.name} dibongkar.`);
  return true;
}

function recomputeHappiness(state) {
  let h = HAPPY_BASE;
  for (const b of state.buildings.values()) {
    const def = BUILDINGS.find((d) => d.id === b.id);
    h += def?.happy ?? 0;
  }
  const cap = popCap(state);
  if (state.pop > cap) h -= (state.pop - cap) * 4;
  if (state.res.makanan <= 0) h -= 15;
  if (state.res.makanan < state.pop * FOOD_PER_POP * 2) h -= 8;
  state.happiness = Math.max(0, Math.min(100, Math.round(h)));
}

function dailyEconomy(state, rand) {
  const cap = storageCap(state);
  let wood = 0;
  let stone = 0;
  let food = 0;
  let gold = 0;
  for (const b of state.buildings.values()) {
    const def = BUILDINGS.find((d) => d.id === b.id);
    if (!def) continue;
    let w = def.wood ?? 0;
    let s = def.stone ?? 0;
    let f = def.food ?? 0;
    let g = def.gold ?? 0;
    if (b.id === 'penebang') w += neighbors(state, b.x, b.y, T_FOREST) * 3;
    if (b.id === 'ladang' && state.tiles[b.y][b.x] === T_FERTILE) f *= 2;
    if (b.id === 'tambang' && state.tiles[b.y][b.x] === T_ROCK) {
      s *= 2;
      g *= 2;
    }
    if (b.id === 'rempah' && state.tiles[b.y][b.x] === T_FERTILE) g = 8;
    wood += w;
    stone += s;
    food += f;
    gold += g;
  }
  // Night work is slower: production already counts a full day; the day/night
  // cycle is the clock, and a day is one production round.
  state.res.kayu = Math.min(cap, state.res.kayu + wood);
  state.res.batu = Math.min(cap, state.res.batu + stone);
  state.res.makanan = Math.min(cap, state.res.makanan + food);
  state.res.emas += gold;
  state.goldEarned += gold;

  // Eat.
  const need = Math.ceil(state.pop * FOOD_PER_POP);
  state.res.makanan -= need;
  if (state.res.makanan < 0) {
    // Starving: a colonist leaves every 2 days of hunger.
    state.res.makanan = 0;
    if (state.day % 2 === 0 && state.pop > 0) {
      state.pop -= 1;
      state.log.unshift(`Hari ${state.day}: Seorang penduduk pergi karena lapar.`);
    }
  } else if (state.res.makanan > POP_GROWTH_FOOD && state.pop < popCap(state)) {
    state.pop += 1;
    spawnColonists(state, 1);
    state.log.unshift(`Hari ${state.day}: Keluarga baru bergabung! Penduduk ${state.pop}.`);
  }
  state.log = state.log.slice(0, 6);
  recomputeHappiness(state);
}

function rollEvent(state, rand) {
  if (rand.next() > 0.38) return;
  const total = EVENTS.reduce((s, e) => s + e.weight, 0);
  let roll = rand.next() * total;
  let ev = EVENTS[0];
  for (const e of EVENTS) {
    roll -= e.weight;
    if (roll <= 0) {
      ev = e;
      break;
    }
  }
  state.eventsSeen++;
  state.eventFlash = { name: ev.name, kind: ev.kind, t: 0 };
  if (ev.id === 'storm') {
    const list = [...state.buildings.values()].filter((b) => b.id !== B_HALL);
    if (list.length > 0) {
      const victim = list[Math.floor(rand.next() * list.length)];
      victim.hp -= 1;
      const def = BUILDINGS.find((d) => d.id === victim.id);
      if (victim.hp <= 0) {
        state.buildings.delete(key(victim.x, victim.y));
        state.log.unshift(`Hari ${state.day}: Badai menghancurkan ${def.name}!`);
      } else {
        state.log.unshift(`Hari ${state.day}: Badai merusak ${def.name} (rusak ${3 - victim.hp}/3).`);
      }
    }
    state.stormsSurvived++;
  } else if (ev.id === 'pirates') {
    const towers = countType(state, 'menara');
    if (towers > 0) {
      state.log.unshift(`Hari ${state.day}: Perompak datang — Menara Jaga mengusir mereka!`);
    } else {
      const stolen = Math.min(state.res.emas, 15 + Math.floor(rand.next() * 20));
      state.res.emas -= stolen;
      state.log.unshift(`Hari ${state.day}: Perompak merampas ${stolen} emas! Bangun Menara Jaga.`);
    }
  } else if (ev.id === 'plague') {
    const temples = countType(state, 'kuil');
    const lost = temples > 0 ? 0 : 2;
    state.pop = Math.max(0, state.pop - lost);
    state.log.unshift(
      lost > 0
        ? `Hari ${state.day}: Wabah! ${lost} penduduk jatuh sakit.`
        : `Hari ${state.day}: Wabah datang — Kuil melindungi penduduk.`,
    );
  } else if (ev.id === 'ship') {
    const bonus = 20 + countType(state, 'pelabuhan') * 15 + countType(state, 'pasar') * 5;
    state.res.emas += bonus;
    state.goldEarned += bonus;
    state.log.unshift(`Hari ${state.day}: Kapal dagang membeli rempah: +${bonus} emas.`);
  } else if (ev.id === 'harvest') {
    const gain = countType(state, 'ladang') * 12 + 10;
    state.res.makanan = Math.min(storageCap(state), state.res.makanan + gain);
    state.log.unshift(`Hari ${state.day}: Panen raya! +${gain} makanan.`);
  }
  state.log = state.log.slice(0, 6);
}

function checkMissions(state) {
  const done = state.missionsDone;
  const mark = (id, name) => {
    if (!done.has(id)) {
      done.add(id);
      state.toasts.push({ text: `Misi selesai: ${name}!`, t: 0 });
      state.log.unshift(`Misi selesai: ${name}.`);
    }
  };
  if (countType(state, 'pondok') >= 1) mark('m1', 'Pondok Pertama');
  if (state.res.makanan >= 100) mark('m2', 'Lumbung Penuh');
  if (state.pop >= 20) mark('m3', 'Dua Puluh Jiwa');
  if (state.res.emas >= 200) mark('m4', 'Emas Pertama');
  if (countType(state, 'pelabuhan') >= 1) mark('m5', 'Pelabuhan Dagang');
  if (state.stormsSurvived >= 2) mark('m6', 'Badai Berlalu');
  if (state.happiness >= 90) mark('m7', 'Seratus Bahagia');
  const types = new Set([...state.buildings.values()].map((b) => b.id));
  if (types.size >= 12) mark('m8', 'Koloni Makmur');
  if (done.size >= MISSIONS.length && !state.won) {
    state.won = true;
    state.over = true;
  }
  if (state.pop <= 0 && !state.won) {
    state.lost = true;
    state.over = true;
  }
}

export function tick(state, dt, rand) {
  if (state.over || state.paused || state.speed === 0) return;
  const prevDay = state.day;
  state.dayFrac += (dt * state.speed) / DAY_LENGTH;
  state.timeOfDay = (state.dayFrac * 1) % 1;
  if (state.dayFrac >= 1) {
    state.dayFrac -= 1;
    state.day += 1;
    dailyEconomy(state, rand);
    rollEvent(state, rand);
  }
  if (state.day !== prevDay) checkMissions(state);

  // Colonists wander between buildings.
  for (const c of state.colonists) {
    if (c.wait > 0) {
      c.wait -= dt;
      continue;
    }
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const d = Math.hypot(dx, dy);
    if (d < 4 || (c.tx === 0 && c.ty === 0)) {
      // Pick a random building to walk to.
      const list = [...state.buildings.values()];
      if (list.length > 0) {
        const b = list[Math.floor(rand.next() * list.length)];
        c.tx = 188 + b.x * 52 + 26 + (rand.next() - 0.5) * 30;
        c.ty = 76 + b.y * 52 + 30 + (rand.next() - 0.5) * 20;
      }
      c.wait = 0.5 + rand.next() * 2;
    } else {
      c.x += (dx / d) * c.speed * dt;
      c.y += (dy / d) * c.speed * dt;
    }
  }
  // Toasts and event flash fade.
  for (const t of state.toasts) t.t += dt;
  state.toasts = state.toasts.filter((t) => t.t < 4);
  if (state.eventFlash) {
    state.eventFlash.t += dt;
    if (state.eventFlash.t > 4) state.eventFlash = null;
  }
}

export function resetWorld(rand, seed) {
  const w = createWorld(rand);
  w.seed = seed;
  return w;
}
