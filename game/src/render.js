// Koloni Nusantara — canvas renderer: HUD, island, buildings, day/night, screens.
// One 1280x720 canvas; everything is drawn in code, no image assets.
import {
  TILE, COLS, ROWS, MAP_X, MAP_Y,
  T_SEA, T_BEACH, T_GRASS, T_FOREST, T_ROCK, T_FERTILE,
  BUILDINGS, MISSIONS,
} from './config.js';
import { popCap, storageCap, workersUsed, buildingAt, canAfford } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const W = 1280;
const H = 720;
const HUD_H = 64;
const PAL_W = 180;
const PANEL_X = 1028;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = true) {
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,12,4,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function skyColor(t) {
  // t: 0 dawn, 0.25 morning, 0.5 noon, 0.75 dusk, 1 night
  if (t < 0.15) return ['#f7c873', '#f9e3b0'];
  if (t < 0.45) return ['#7ec8e3', '#cfeef7'];
  if (t < 0.6) return ['#5fb4dd', '#bfe6f2'];
  if (t < 0.8) return ['#f59e6c', '#fcd9a8'];
  if (t < 0.92) return ['#3b4a7a', '#7a6a9a'];
  return ['#0d1530', '#1c2a52'];
}

function isNight(t) {
  return t >= 0.8 || t < 0.08;
}

function terrainColor(t, x, y, time) {
  const wob = Math.sin((x * 7 + y * 13 + time * 0.6) * 0.7) * 6;
  switch (t) {
    case T_SEA: return `rgb(${23 + wob},${126 + wob},${158 + wob})`;
    case T_BEACH: return '#e7d29a';
    case T_GRASS: return ((x + y) % 2 === 0) ? '#69a84f' : '#5f9c46';
    case T_FOREST: return '#3f7d32';
    case T_ROCK: return '#8d8578';
    case T_FERTILE: return '#4c8a2f';
    default: return '#69a84f';
  }
}

function drawBuildingIcon(ctx, id, x, y, s) {
  // Small pictogram used in the palette and on tiles.
  ctx.save();
  ctx.translate(x, y);
  const u = s / 52;
  ctx.scale(u, u);
  drawBuildingShape(ctx, id, 0, 0, '#fff');
  ctx.restore();
}

function drawBuildingShape(ctx, id, px, py, outline) {
  // Draws a building centred at (px,py) on a 52px tile, ~44px tall.
  ctx.save();
  ctx.translate(px, py);
  ctx.lineWidth = 2;
  ctx.strokeStyle = outline || 'rgba(30,18,6,0.9)';
  const body = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = outline || 'rgba(30,18,6,0.9)';
    ctx.beginPath();
    ctx.rect(-w / 2, -h, w, h);
    ctx.fill();
    ctx.stroke();
  };
  const roof = (w, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 3, -26);
    ctx.lineTo(0, -40);
    ctx.lineTo(w / 2 + 3, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  switch (id) {
    case 'balai':
      body(40, 26, '#d9a441');
      roof(40, '#8b4513');
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-4, -14, 8, 14);
      ctx.strokeStyle = '#3f2d20';
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(12, -48); ctx.lineTo(0, -44); ctx.closePath(); ctx.fill();
      break;
    case 'pondok':
      body(30, 20, '#e8c07a');
      roof(30, '#b45309');
      ctx.fillStyle = '#5b3a1a'; ctx.fillRect(-3, -10, 6, 10);
      break;
    case 'ladang':
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(-20, -8, 40, 8);
      ctx.strokeStyle = '#3f6212';
      for (let i = -15; i <= 15; i += 10) {
        ctx.beginPath(); ctx.moveTo(i, -8); ctx.lineTo(i, 0); ctx.stroke();
      }
      ctx.fillStyle = '#facc15';
      for (const ox of [-12, 0, 12]) {
        ctx.beginPath(); ctx.arc(ox, -12, 3, 0, 7); ctx.fill();
      }
      break;
    case 'penebang':
      body(26, 18, '#8a5a2b');
      roof(26, '#5b3a1a');
      ctx.fillStyle = '#a16207';
      ctx.beginPath(); ctx.arc(-14, -4, 6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -4, 6, 0, 7); ctx.fill();
      break;
    case 'tambang':
      ctx.fillStyle = '#78716c';
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, -26); ctx.lineTo(20, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(0, -14); ctx.lineTo(7, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(10, -16, 3, 0, 7); ctx.fill();
      break;
    case 'pasar':
      body(34, 16, '#f9a8d4');
      ctx.fillStyle = '#be185d';
      ctx.beginPath(); ctx.moveTo(-20, -16); ctx.lineTo(20, -16); ctx.lineTo(16, -26); ctx.lineTo(-16, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#166534';
      ctx.fillRect(-12, -8, 8, 8);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(4, -8, 8, 8);
      break;
    case 'sumur':
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(0, -6, 11, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath(); ctx.arc(0, -6, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.beginPath(); ctx.moveTo(-11, -6); ctx.lineTo(-11, -24); ctx.moveTo(11, -6); ctx.lineTo(11, -24); ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(14, -24); ctx.lineTo(0, -32); ctx.closePath(); ctx.fill();
      break;
    case 'kuil':
      body(30, 20, '#e9d5ff');
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath(); ctx.arc(0, -20, 12, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(0, -34, 3, 0, 7); ctx.fill();
      break;
    case 'gudang':
      body(36, 22, '#c08a4a');
      roof(36, '#7c4a12');
      ctx.fillStyle = '#3f2d20';
      ctx.fillRect(-12, -12, 24, 12);
      break;
    case 'pelabuhan':
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-22, -4, 44, 8);
      for (let i = -18; i <= 18; i += 9) { ctx.fillRect(i, -4, 3, 12); }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(8, -4); ctx.lineTo(4, -18); ctx.lineTo(-4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'menara':
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(-7, -34, 14, 34);
      ctx.fillStyle = '#44403c';
      ctx.fillRect(-11, -40, 22, 8);
      ctx.strokeStyle = '#3f2d20';
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -50); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(11, -46); ctx.lineTo(0, -42); ctx.closePath(); ctx.fill();
      break;
    case 'rempah':
      ctx.fillStyle = '#15803d';
      for (const [ox, oy] of [[-12, -4], [0, -10], [12, -4], [-6, 2], [6, 2]]) {
        ctx.beginPath(); ctx.arc(ox, oy, 5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(0, -10, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -4, 2.5, 0, 7); ctx.fill();
      break;
    default:
      body(28, 18, '#999');
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawTile(x, y, state, time) {
    const t = state.tiles[y][x];
    const px = MAP_X + x * TILE;
    const py = MAP_Y + y * TILE;
    ctx.fillStyle = terrainColor(t, x, y, time);
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    if (t === T_SEA) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      const wob = Math.sin(time * 1.2 + x * 1.3 + y * 2.1) * 3;
      ctx.moveTo(px + 8, py + 26 + wob);
      ctx.quadraticCurveTo(px + 26, py + 20 + wob, px + 44, py + 26 + wob);
      ctx.stroke();
    }
    if (t === T_FOREST) {
      ctx.fillStyle = '#2d5a27';
      for (const [ox, oy] of [[12, 16], [30, 30], [38, 12]]) {
        ctx.beginPath();
        ctx.moveTo(px + ox, py + oy - 12);
        ctx.lineTo(px + ox - 8, py + oy + 6);
        ctx.lineTo(px + ox + 8, py + oy + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (t === T_ROCK) {
      ctx.fillStyle = '#6b6459';
      ctx.beginPath(); ctx.arc(px + 16, py + 30, 8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 36, py + 22, 6, 0, 7); ctx.fill();
    }
    if (t === T_FERTILE) {
      ctx.strokeStyle = 'rgba(20,60,10,0.5)';
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(px + 6, py + i * 12); ctx.lineTo(px + 46, py + i * 12); ctx.stroke();
      }
    }
    if (t === T_BEACH) {
      ctx.fillStyle = 'rgba(180,140,60,0.5)';
      ctx.beginPath(); ctx.arc(px + 14, py + 36, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 34, py + 14, 2, 0, 7); ctx.fill();
    }
  }

  function drawHUD(state, screen, speed, muted) {
    ctx.fillStyle = '#2a1a0c';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, HUD_H - 3, W, 3);
    text(ctx, 'KOLONI NUSANTARA', 14, 22, 22, '#fde68a');
    text(ctx, 'Pulau Tropis • Koloni Sim', 14, 46, 11, '#d6a756', 'left', false);

    // Chips use a plain coloured dot (no emoji) so the HUD renders the
    // same in every canvas, including headless screenshot renders.
    const chips = [
      [`Kayu ${state.res.kayu}`, '#a16207'],
      [`Batu ${state.res.batu}`, '#a8a29e'],
      [`Makanan ${state.res.makanan}`, '#65a30d'],
      [`Emas ${state.res.emas}`, '#facc15'],
      [`${state.pop}/${popCap(state)}`, '#38bdf8'],
      [`${state.happiness}%`, '#f472b6'],
    ];
    let cx = 280;
    for (const [label, color] of chips) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      rr(ctx, cx, 12, 112, 40, 8);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx + 14, 32, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx + 27, 33);
      cx += 118;
    }
    // Day + time of day
    const dayX = cx + 6;
    text(ctx, `Hari ${state.day}`, dayX, 24, 16, '#fde68a');
    const tod = state.timeOfDay;
    const todLabel = tod < 0.15 ? 'Fajar' : tod < 0.45 ? 'Pagi' : tod < 0.6 ? 'Siang' : tod < 0.8 ? 'Sore' : 'Malam';
    text(ctx, todLabel, dayX, 46, 12, '#e7d29a', 'left', false);
    // Speed / pause / mute
    const bx = W - 210;
    const btns = [
      [state.paused ? 'Lanjut' : 'Jeda', state.paused],
      [`x${speed}`, false],
      [muted ? 'Hening' : 'Suara', false],
    ];
    let bxx = bx;
    for (const [label] of btns) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rr(ctx, bxx, 14, 62, 36, 8);
      ctx.fill();
      text(ctx, label, bxx + 31, 33, 12, '#fff', 'center');
      bxx += 68;
    }
  }

  function drawPalette(state) {
    ctx.fillStyle = '#241608';
    ctx.fillRect(0, HUD_H, PAL_W, H - HUD_H);
    text(ctx, 'BANGUN  [1-0,Q,W]', 12, HUD_H + 18, 13, '#fde68a');
    let y = HUD_H + 36;
    BUILDINGS.forEach((def, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 8 + col * 86;
      const by = y + row * 96;
      const afford = canAfford(state, def);
      const sel = state.selected === def.id;
      ctx.fillStyle = sel ? '#b45309' : afford ? '#3a2a12' : '#241a10';
      rr(ctx, bx, by, 80, 88, 8);
      ctx.fill();
      ctx.strokeStyle = sel ? '#fbbf24' : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = sel ? 3 : 1;
      rr(ctx, bx, by, 80, 88, 8);
      ctx.stroke();
      drawBuildingIcon(ctx, def.id, bx + 40, by + 34, 52);
      text(ctx, def.name, bx + 40, by + 62, 10, afford ? '#fff' : '#8a7a5a', 'center');
      const cost = Object.entries(def.cost)
        .filter(([, c]) => c > 0)
        .map(([r, c]) => `${c}${r === 'kayu' ? 'K' : r === 'batu' ? 'B' : 'E'}`)
        .join(' ') || 'Gratis';
      text(ctx, cost, bx + 40, by + 78, 9, '#d6a756', 'center', false);
    });
    const infoY = y + 6 * 96 + 8;
    text(ctx, 'Klik peta untuk bangun.', 12, infoY, 11, '#c9b183', 'left', false);
    text(ctx, 'Klik kanan / X: bongkar.', 12, infoY + 16, 11, '#c9b183', 'left', false);
    text(ctx, 'Spasi: jeda • F: cepat', 12, infoY + 32, 11, '#c9b183', 'left', false);
    text(ctx, 'R: ulang • M: bisu', 12, infoY + 48, 11, '#c9b183', 'left', false);
    if (state.selected) {
      const def = BUILDINGS.find((d) => d.id === state.selected);
      text(ctx, def.name, 12, infoY + 74, 12, '#fde68a');
      const words = def.desc.match(/.{1,24}(\s|$)/g) || [def.desc];
      words.forEach((w, i) => text(ctx, w.trim(), 12, infoY + 92 + i * 14, 10, '#e7d29a', 'left', false));
    }
  }

  function drawPanel(state, best) {
    ctx.fillStyle = '#241608';
    ctx.fillRect(PANEL_X, HUD_H, W - PANEL_X, H - HUD_H);
    text(ctx, 'MISI — 8 TARGET', PANEL_X + 12, HUD_H + 18, 13, '#fde68a');
    let y = HUD_H + 40;
    const doneCount = state.missionsDone.size;
    MISSIONS.forEach((m, i) => {
      const done = state.missionsDone.has(m.id);
      ctx.fillStyle = done ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.05)';
      rr(ctx, PANEL_X + 8, y, W - PANEL_X - 16, 34, 6);
      ctx.fill();
      text(ctx, done ? '✓' : `${i + 1}`, PANEL_X + 24, y + 17, 14, done ? '#4ade80' : '#fde68a', 'center');
      text(ctx, m.name, PANEL_X + 42, y + 10, 11, done ? '#86efac' : '#fff');
      text(ctx, m.goal, PANEL_X + 42, y + 25, 9, '#c9b183', 'left', false);
      y += 38;
    });
    text(ctx, `Selesai ${doneCount}/8 misi`, PANEL_X + 12, y + 8, 11, '#fde68a');
    y += 30;
    // Minimap
    text(ctx, 'PETA PULAU', PANEL_X + 12, y + 8, 12, '#fde68a');
    const mw = W - PANEL_X - 24;
    const mh = 96;
    const mx = PANEL_X + 12;
    const my = y + 18;
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(mx, my, mw, mh);
    const tw = mw / COLS;
    const th = mh / ROWS;
    for (let ty = 0; ty < ROWS; ty++) {
      for (let tx = 0; tx < COLS; tx++) {
        const t = state.tiles[ty][tx];
        ctx.fillStyle =
          t === T_SEA ? '#155e75' : t === T_BEACH ? '#e7d29a' : t === T_FOREST ? '#2d5a27' : t === T_ROCK ? '#78716c' : t === T_FERTILE ? '#4c8a2f' : '#69a84f';
        ctx.fillRect(mx + tx * tw, my + ty * th, tw - 0.5, th - 0.5);
        if (buildingAt(state, tx, ty)) {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(mx + tx * tw, my + ty * th, tw - 0.5, th - 0.5);
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.strokeRect(mx, my, mw, mh);
    y = my + mh + 14;
    // Event log
    text(ctx, 'KABAR KOLONI', PANEL_X + 12, y + 8, 12, '#fde68a');
    y += 26;
    const logs = state.log.slice(0, 5);
    if (logs.length === 0) {
      text(ctx, 'Belum ada kabar. Bangun', PANEL_X + 12, y + 8, 10, '#c9b183', 'left', false);
      text(ctx, 'gedung pertamamu!', PANEL_X + 12, y + 22, 10, '#c9b183', 'left', false);
    } else {
      logs.forEach((line, i) => {
        const words = line.match(/.{1,32}(\s|$)/g) || [line];
        words.slice(0, 2).forEach((w, j) => {
          text(ctx, w.trim(), PANEL_X + 12, y + 8 + i * 26 + j * 12, 10, '#e7d29a', 'left', false);
        });
      });
    }
    const statY = H - 46;
    text(ctx, `Emas terkumpul: ${state.goldEarned}`, PANEL_X + 12, statY, 10, '#c9b183', 'left', false);
    text(ctx, `Gedung: ${state.builtCount} • Rekor: ${best}`, PANEL_X + 12, statY + 16, 10, '#c9b183', 'left', false);
  }

  function drawMap(state, time, hoverTile, screen) {
    // Sea backdrop around the island
    ctx.fillStyle = '#155e75';
    ctx.fillRect(MAP_X - 8, MAP_Y - 8, 832 + 16, 520 + 16);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) drawTile(x, y, state, time);
    }
    // Buildings
    for (const b of state.buildings.values()) {
      const px = MAP_X + b.x * TILE + TILE / 2;
      const py = MAP_Y + b.y * TILE + TILE - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 20, 6, 0, 0, 7);
      ctx.fill();
      drawBuildingShape(ctx, b.id, px, py, undefined);
      if (b.hp < 3) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(px - 14, py - 46, 28 * (b.hp / 3), 4);
      }
    }
    // Colonists
    for (const c of state.colonists) {
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(c.x, c.y - 7, 3.5, 0, 7);
      ctx.fill();
    }
    // Boats on the sea
    const boatT = (time * 0.05) % 1;
    const bx = MAP_X - 40 + boatT * 900;
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(bx, MAP_Y + 8, 26, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(bx + 8, MAP_Y + 8);
    ctx.lineTo(bx + 18, MAP_Y + 8);
    ctx.lineTo(bx + 13, MAP_Y - 8);
    ctx.closePath();
    ctx.fill();
    // Hover / placement preview
    if (hoverTile && screen === SCREEN_PLAY) {
      const { x, y } = hoverTile;
      const px = MAP_X + x * TILE;
      const py = MAP_Y + y * TILE;
      if (state.selected) {
        const def = BUILDINGS.find((d) => d.id === state.selected);
        const ok = def.buildOn.includes(state.tiles[y][x]) && !buildingAt(state, x, y);
        ctx.fillStyle = ok ? 'rgba(34,197,94,0.35)' : 'rgba(220,38,38,0.35)';
        ctx.fillRect(px, py, TILE, TILE);
        if (ok) drawBuildingIcon(ctx, def.id, px + TILE / 2, py + TILE / 2 + 8, 52);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
      }
    }
    // Night overlay + lanterns
    if (isNight(state.timeOfDay)) {
      const alpha = state.timeOfDay >= 0.92 || state.timeOfDay < 0.08 ? 0.42 : 0.22;
      ctx.fillStyle = `rgba(8,10,48,${alpha})`;
      ctx.fillRect(MAP_X - 8, MAP_Y - 8, 832 + 16, 520 + 16);
      for (const b of state.buildings.values()) {
        const px = MAP_X + b.x * TILE + TILE / 2;
        const py = MAP_Y + b.y * TILE + TILE / 2;
        const g = ctx.createRadialGradient(px, py - 10, 2, px, py - 10, 42);
        g.addColorStop(0, 'rgba(251,191,36,0.55)');
        g.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py - 10, 42, 0, 7);
        ctx.fill();
      }
    }
    // Event flash banner
    if (state.eventFlash) {
      const f = state.eventFlash;
      const a = f.t < 0.3 ? f.t / 0.3 : f.t > 3.4 ? Math.max(0, (4 - f.t) / 0.6) : 1;
      ctx.globalAlpha = a;
      ctx.fillStyle = f.kind === 'bad' ? 'rgba(153,27,27,0.92)' : 'rgba(21,101,52,0.92)';
      rr(ctx, MAP_X + 180, MAP_Y + 8, 472, 44, 10);
      ctx.fill();
      text(ctx, f.name, MAP_X + 416, MAP_Y + 30, 22, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
    // Toasts
    state.toasts.forEach((t, i) => {
      const a = t.t > 3 ? Math.max(0, 4 - t.t) : 1;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(20,60,20,0.92)';
      rr(ctx, MAP_X + 220, MAP_Y + 60 + i * 36, 392, 30, 8);
      ctx.fill();
      text(ctx, t.text, MAP_X + 416, MAP_Y + 76 + i * 36, 13, '#bbf7d0', 'center');
      ctx.globalAlpha = 1;
    });
  }

  function drawTitle(state, best) {
    const [c1, c2] = skyColor(0.35);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Sea + island silhouette
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(0, 430, W, 290);
    ctx.fillStyle = '#e7d29a';
    ctx.beginPath();
    ctx.ellipse(640, 520, 420, 90, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#5f9c46';
    ctx.beginPath();
    ctx.ellipse(640, 500, 330, 70, 0, 0, 7);
    ctx.fill();
    // Little buildings on the silhouette island
    for (const [ox, id] of [[-220, 'pondok'], [-140, 'ladang'], [-60, 'balai'], [30, 'kuil'], [120, 'pasar'], [200, 'menara']]) {
      drawBuildingShape(ctx, id, 640 + ox, 500, undefined);
    }
    ctx.fillStyle = 'rgba(20,12,4,0.55)';
    ctx.fillRect(0, 0, W, 430);
    text(ctx, 'KOLONI NUSANTARA', 640, 150, 64, '#fde68a', 'center');
    text(ctx, 'Bangun desamu di pulau tropis — 12 gedung, 8 misi, 5 bencana', 640, 205, 20, '#fff', 'center');
    text(ctx, 'Kayu • Batu • Makanan • Emas • Penduduk • Kebahagiaan', 640, 240, 16, '#fcd34d', 'center', false);
    text(ctx, 'Klik atau tekan Enter untuk mulai', 640, 320, 22, '#fff', 'center');
    text(ctx, 'Mouse: pilih & bangun  •  1-0/Q/W: pilih gedung  •  Spasi: jeda  •  F: cepat  •  R: ulang', 640, 360, 14, '#e7d29a', 'center', false);
    if (best > 0) text(ctx, `Misi terbaikmu: ${best}/8`, 640, 396, 14, '#fde68a', 'center', false);
    text(ctx, 'Sebuah koloni sim orisinal — tanpa jaringan, main offline', 640, 690, 12, 'rgba(255,255,255,0.7)', 'center', false);
  }

  function drawOver(state, best, won) {
    ctx.fillStyle = 'rgba(10,8,4,0.72)';
    ctx.fillRect(0, 0, W, H);
    if (won) {
      text(ctx, '🏝️ KOLONI MAKMUR! 🏝️', 640, 260, 52, '#fde68a', 'center');
      text(ctx, 'Semua 8 misi selesai — desamu makmur dan bahagia.', 640, 320, 20, '#fff', 'center');
    } else {
      text(ctx, 'KOLONI BUBAR', 640, 260, 52, '#fca5a5', 'center');
      text(ctx, 'Semua penduduk pergi. Pulau kembali sepi.', 640, 320, 20, '#fff', 'center');
    }
    text(ctx, `Hari ${state.day}  •  Penduduk ${state.pop}  •  Emas ${state.res.emas}  •  Gedung ${state.builtCount}  •  Misi ${state.missionsDone.size}/8`, 640, 370, 16, '#e7d29a', 'center', false);
    if (best > 0) text(ctx, `Misi terbaik: ${best}/8`, 640, 405, 14, '#fde68a', 'center', false);
    text(ctx, 'Tekan R untuk membangun koloni baru', 640, 460, 18, '#fff', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,8,4,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'JEDA — tekan P atau Spasi untuk lanjut', 640, 360, 28, '#fff', 'center');
  }

  return {
    draw(state, screen, best, time, hoverTile, speed, muted) {
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      // Sky strip behind HUD is the HUD itself; map area sky:
      const [c1, c2] = skyColor(state.timeOfDay);
      const g = ctx.createLinearGradient(0, HUD_H, 0, H);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, HUD_H, W, H - HUD_H);
      drawMap(state, time, hoverTile, screen);
      drawPalette(state);
      drawPanel(state, best);
      drawHUD(state, screen, speed, muted);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(state, best, state.won);
    },
  };
}
