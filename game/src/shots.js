// Staged screenshots for the dossier: ?shot=start|play|night|win (&seed=N).
// Each stages a full colony state, paints it twice, sets window.__shotReady.
import { createWorld } from './state.js';
import { BUILDINGS } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

function fillColony(world, rand, level) {
  // level 1: a young colony; level 2: a busy mature colony; level 3: complete.
  const grass = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 16; x++) {
      const t = world.tiles[y][x];
      if (t === 2 || t === 5) grass.push([x, y, t]);
    }
  }
  const beach = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 16; x++) if (world.tiles[y][x] === 1) beach.push([x, y]);
  }
  const forest = [];
  const rock = [];
  const fertile = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 16; x++) {
      if (world.tiles[y][x] === 3) forest.push([x, y]);
      if (world.tiles[y][x] === 4) rock.push([x, y]);
      if (world.tiles[y][x] === 5) fertile.push([x, y]);
    }
  }
  function place(id, spots) {
    if (spots.length === 0) return;
    const i = Math.floor(rand.next() * spots.length);
    const [x, y] = spots[i];
    spots.splice(i, 1);
    world.buildings.set(`${x},${y}`, { id, x, y, hp: 3 });
    world.builtCount++;
  }
  const plan1 = ['pondok', 'pondok', 'ladang', 'penebang', 'sumur'];
  const plan2 = ['pondok', 'pondok', 'pondok', 'ladang', 'ladang', 'penebang', 'tambang', 'pasar', 'sumur', 'gudang', 'menara', 'kuil'];
  const plan3 = ['pondok', 'pondok', 'pondok', 'pondok', 'ladang', 'ladang', 'penebang', 'penebang', 'tambang', 'pasar', 'sumur', 'gudang', 'menara', 'kuil', 'rempah', 'rempah'];
  const plan = level === 1 ? plan1 : level === 2 ? plan2 : plan3;
  for (const id of plan) {
    const def = BUILDINGS.find((d) => d.id === id);
    let spots = grass;
    if (id === 'rempah') spots = fertile.length ? fertile : grass;
    if (id === 'tambang') spots = rock.length ? rock : grass;
    if (id === 'penebang') spots = forest.length ? forest : grass;
    place(id, spots);
  }
  if (level >= 2 && beach.length > 0) place('pelabuhan', beach);
  if (level === 3) {
    // A couple more houses near the hall for a lived-in look.
    place('pondok', grass);
    place('pondok', grass);
  }
  world.res = level === 1
    ? { kayu: 45, batu: 22, makanan: 60, emas: 35 }
    : level === 2
      ? { kayu: 120, batu: 80, makanan: 140, emas: 160 }
      : { kayu: 260, batu: 190, makanan: 240, emas: 320 };
  world.pop = level === 1 ? 9 : level === 2 ? 22 : 34;
  world.day = level === 1 ? 3 : level === 2 ? 12 : 24;
  world.goldEarned = level === 1 ? 40 : level === 2 ? 320 : 890;
  world.builtCount = world.buildings.size;
  // Colonists at building doors.
  world.colonists = [];
  for (let i = 0; i < Math.min(world.pop, 14); i++) {
    const list = [...world.buildings.values()];
    const b = list[i % list.length];
    world.colonists.push({
      x: 188 + b.x * 52 + 10 + rand.next() * 30,
      y: 76 + b.y * 52 + 30 + rand.next() * 12,
      tx: 0, ty: 0, speed: 0, color: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#ec4899', '#8b5cf6'][i % 6], wait: 99,
    });
  }
  if (level === 2) {
    world.missionsDone = new Set(['m1', 'm2', 'm3', 'm4']);
    world.happiness = 74;
    world.timeOfDay = 0.72; // golden dusk
  } else if (level === 3) {
    world.missionsDone = new Set(['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8']);
    world.happiness = 96;
    world.timeOfDay = 0.35;
    world.won = true;
    world.over = true;
  } else {
    world.missionsDone = new Set(['m1']);
    world.happiness = 62;
    world.timeOfDay = 0.3;
  }
  world.log = level === 1
    ? ['Hari 3: Pondok dibangun.', 'Hari 2: Ladang mulai berbuah.']
    : level === 2
      ? ['Hari 12: Kapal dagang membeli rempah: +35 emas.', 'Hari 11: Panen raya! +34 makanan.', 'Hari 10: Badai merusak Tambang (rusak 1/3).']
      : ['Hari 24: Misi selesai: Koloni Makmur.', 'Hari 23: Kapal dagang membeli rempah: +50 emas.'];
}

export function stageShot(name, world, rand) {
  if (name === 'start') {
    return { screen: SCREEN_TITLE, best: 5 };
  }
  if (name === 'play') {
    const w = createWorld(rand);
    fillColony(w, rand, 2);
    Object.assign(world, w);
    return { screen: SCREEN_PLAY, best: 5 };
  }
  if (name === 'night') {
    const w = createWorld(rand);
    fillColony(w, rand, 2);
    w.timeOfDay = 0.95; // deep night, lanterns on
    w.log = ['Hari 12: Kapal dagang membeli rempah: +35 emas.', 'Hari 12: Malam tiba — lentera menyala.'];
    Object.assign(world, w);
    return { screen: SCREEN_PLAY, best: 5 };
  }
  if (name === 'win') {
    const w = createWorld(rand);
    fillColony(w, rand, 3);
    Object.assign(world, w);
    return { screen: SCREEN_OVER, best: 8 };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
