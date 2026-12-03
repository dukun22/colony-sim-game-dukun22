// Koloni Nusantara — game data: terrain, buildings, missions, events.
// All numbers are the design; state.js runs them, render.js draws them.

export const TILE = 52;
export const COLS = 16;
export const ROWS = 10;
export const MAP_W = COLS * TILE; // 832
export const MAP_H = ROWS * TILE; // 520
export const MAP_X = 188;
export const MAP_Y = 76;

export const BEST_KEY = 'koloni-nusantara-best';
export const STEP = 1 / 60;
export const DAY_LENGTH = 75; // seconds of real time per game day at speed 1

// Terrain ids
export const T_SEA = 0;
export const T_BEACH = 1;
export const T_GRASS = 2;
export const T_FOREST = 3;
export const T_ROCK = 4;
export const T_FERTILE = 5;

// Resource ids
export const R_WOOD = 'kayu';
export const R_STONE = 'batu';
export const R_FOOD = 'makanan';
export const R_GOLD = 'emas';

// Building ids — 12 buildings
export const B_HOUSE = 'pondok';
export const B_FARM = 'ladang';
export const B_LUMBER = 'penebang';
export const B_MINE = 'tambang';
export const B_MARKET = 'pasar';
export const B_WELL = 'sumur';
export const B_HALL = 'balai';
export const B_TEMPLE = 'kuil';
export const B_STORE = 'gudang';
export const B_HARBOR = 'pelabuhan';
export const B_TOWER = 'menara';
export const B_SPICE = 'rempah';

export const BUILDINGS = [
  {
    id: B_HALL, name: 'Balai Desa', key: '1', cost: { kayu: 0, batu: 0, emas: 0 },
    desc: 'Pusat koloni. Wajib ada; menaikkan batas penduduk +6.',
    buildOn: [T_GRASS, T_BEACH], workers: 0, popCap: 6, happy: 4, color: '#b45309',
  },
  {
    id: B_HOUSE, name: 'Pondok', key: '2', cost: { kayu: 15, batu: 0, emas: 0 },
    desc: 'Rumah penduduk. Batas penduduk +4, kebahagiaan +1.',
    buildOn: [T_GRASS, T_BEACH, T_FERTILE], workers: 0, popCap: 4, happy: 1, color: '#a16207',
  },
  {
    id: B_FARM, name: 'Ladang', key: '3', cost: { kayu: 10, batu: 0, emas: 0 },
    desc: 'Menanam padi & sayur. +6 makanan/hari (x2 di tanah subur).',
    buildOn: [T_GRASS, T_FERTILE], workers: 2, food: 6, color: '#65a30d',
  },
  {
    id: B_LUMBER, name: 'Penebang Kayu', key: '4', cost: { kayu: 10, batu: 5, emas: 0 },
    desc: 'Menebang hutan. +5 kayu/hari (+3 lagi bila di samping hutan).',
    buildOn: [T_GRASS, T_FOREST], workers: 2, wood: 5, color: '#78350f',
  },
  {
    id: B_MINE, name: 'Tambang', key: '5', cost: { kayu: 15, batu: 10, emas: 0 },
    desc: 'Menggali batu & emas. +4 batu, +2 emas/hari (x2 di tanah batu).',
    buildOn: [T_GRASS, T_ROCK], workers: 2, stone: 4, gold: 2, color: '#57534e',
  },
  {
    id: B_MARKET, name: 'Pasar', key: '6', cost: { kayu: 20, batu: 10, emas: 5 },
    desc: 'Pedagang menjual hasil bumi. +6 emas/hari, kebahagiaan +2.',
    buildOn: [T_GRASS, T_BEACH], workers: 2, gold: 6, happy: 2, color: '#be185d',
  },
  {
    id: B_WELL, name: 'Sumur', key: '7', cost: { kayu: 5, batu: 10, emas: 0 },
    desc: 'Air bersih untuk semua. Kebahagiaan +3.',
    buildOn: [T_GRASS, T_BEACH, T_FERTILE], workers: 0, happy: 3, color: '#0369a1',
  },
  {
    id: B_TEMPLE, name: 'Kuil', key: '8', cost: { kayu: 25, batu: 25, emas: 10 },
    desc: 'Tempat berdoa & berkumpul. Kebahagiaan +8, melindungi dari wabah.',
    buildOn: [T_GRASS, T_FERTILE], workers: 0, happy: 8, color: '#7c3aed',
  },
  {
    id: B_STORE, name: 'Gudang', key: '9', cost: { kayu: 20, batu: 5, emas: 0 },
    desc: 'Penyimpanan besar. Batas simpan kayu/batu/makanan +200.',
    buildOn: [T_GRASS, T_BEACH], workers: 0, storage: 200, color: '#92400e',
  },
  {
    id: B_HARBOR, name: 'Pelabuhan', key: '0', cost: { kayu: 30, batu: 15, emas: 10 },
    desc: 'Dermaga kapal dagang. +10 emas/hari, kapal datang tiap 3 hari.',
    buildOn: [T_BEACH], workers: 2, gold: 10, color: '#0e7490',
  },
  {
    id: B_TOWER, name: 'Menara Jaga', key: 'Q', cost: { kayu: 15, batu: 20, emas: 0 },
    desc: 'Penjaga mengawasi laut. Menangkal perompak, kebahagiaan +1.',
    buildOn: [T_GRASS, T_BEACH, T_ROCK], workers: 1, happy: 1, defense: 1, color: '#44403c',
  },
  {
    id: B_SPICE, name: 'Kebun Rempah', key: 'W', cost: { kayu: 15, batu: 0, emas: 5 },
    desc: 'Cengkih & pala untuk dijual. +8 emas/hari di tanah subur.',
    buildOn: [T_FERTILE], workers: 2, gold: 8, color: '#15803d',
  },
];

// 8 named missions — the win checklist
export const MISSIONS = [
  { id: 'm1', name: 'Pondok Pertama', desc: 'Bangun 1 Pondok untuk penduduk.', goal: 'Bangun 1 Pondok' },
  { id: 'm2', name: 'Lumbung Penuh', desc: 'Simpan 100 Makanan di gudang.', goal: 'Makanan ≥ 100' },
  { id: 'm3', name: 'Dua Puluh Jiwa', desc: 'Koloni dihuni 20 penduduk.', goal: 'Penduduk ≥ 20' },
  { id: 'm4', name: 'Emas Pertama', desc: 'Kumpulkan 200 Emas dari dagang & tambang.', goal: 'Emas ≥ 200' },
  { id: 'm5', name: 'Pelabuhan Dagang', desc: 'Bangun Pelabuhan di pantai.', goal: 'Bangun 1 Pelabuhan' },
  { id: 'm6', name: 'Badai Berlalu', desc: 'Bertahan dari 2 badai tanpa kehilangan penduduk.', goal: 'Selamat dari 2 badai' },
  { id: 'm7', name: 'Seratus Bahagia', desc: 'Kebahagiaan koloni mencapai 90 atau lebih.', goal: 'Kebahagiaan ≥ 90' },
  { id: 'm8', name: 'Koloni Makmur', desc: 'Bangun ke-12 jenis gedung di pulau.', goal: '12 jenis gedung' },
];

// 5 random events — disasters and boons
export const EVENTS = [
  { id: 'storm', name: 'BADAI BESAR', kind: 'bad', weight: 3, desc: 'Angin kencang merusak 1 gedung acak.' },
  { id: 'pirates', name: 'PEROMPAK!', kind: 'bad', weight: 2, desc: 'Perompak merampas emas — Menara Jaga menangkalnya.' },
  { id: 'plague', name: 'WABAH', kind: 'bad', weight: 2, desc: 'Penyakit menyerang — Kuil mengurangi korbannya.' },
  { id: 'ship', name: 'KAPAL DAGANG', kind: 'good', weight: 3, desc: 'Kapal dagang membeli hasil bumi dengan harga bagus.' },
  { id: 'harvest', name: 'PANEN RAYA', kind: 'good', weight: 3, desc: 'Panen melimpah! Semua ladang berbuah dua kali lipat.' },
];

export const START_RES = { kayu: 60, batu: 30, makanan: 40, emas: 20 };
export const BASE_STORAGE = 200;
export const FOOD_PER_POP = 0.6; // food eaten per colonist per day
export const POP_GROWTH_FOOD = 12; // surplus food per day needed to gain a colonist
export const HAPPY_BASE = 50;
