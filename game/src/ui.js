// Brinewick Ledger — every panel the player reads: the harbour HUD (clock,
// weather, coins, bait tin, the chandler's orders), the cast power meter,
// the fight's tension gauge, the catch card, the species journal, the
// chandler's shop, and the day-end ledger with its stars.

import { SPOTS, SPECIES, BAITS, RODS, LINES, RARITY_NAMES, RARITY_COLORS, phaseAt, speciesById } from './data.js';
import { drawFish, drawRaritySparkles } from './fishart.js';
import { roundRect } from './scene.js';
import { clockText, orderProgress, shopRows, dayTotals, baitOf } from './game.js';

const INK = '#21323e';
const PAPER = 'rgba(248,241,222,0.96)';
const PAPER_EDGE = '#8a6a42';
const GOLD = '#b8860b';

function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,24,36,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PAPER_EDGE;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function button(ctx, g, id, x, y, w, h, label, opts = {}) {
  const { primary = false, small = false } = opts;
  g.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = primary ? '#2e7d6b' : '#f4ead2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = primary ? '#1d5749' : PAPER_EDGE;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = primary ? '#ffffff' : INK;
  ctx.font = `bold ${small ? 16 : 20}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function coinIcon(ctx, x, y, r = 10) {
  ctx.fillStyle = '#f0c94a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a6508';
  ctx.font = `bold ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.42);
}

// --------------------------------------------------------------------- HUD

export function drawHud(ctx, g) {
  // top bar
  ctx.fillStyle = 'rgba(16,34,48,0.93)';
  roundRect(ctx, 14, 12, 1252, 56, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, 14, 12, 1252, 56, 14);
  ctx.stroke();

  const phase = phaseAt(g.hour);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(clockText(g), 34, 50);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#cfe4ec';
  ctx.fillText(`${phase.name} · Day ${g.day}`, 128, 50);
  // day progress ribbon
  const dayF = Math.min(1, Math.max(0, (g.hour - 6) / 14));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 268, 36, 150, 9, 4.5);
  ctx.fill();
  const rib = ctx.createLinearGradient(268, 0, 418, 0);
  rib.addColorStop(0, '#ffb37a');
  rib.addColorStop(0.5, '#ffe89a');
  rib.addColorStop(1, '#c96a8c');
  ctx.fillStyle = rib;
  if (dayF > 0.01) {
    roundRect(ctx, 268, 36, 150 * dayF, 9, 4.5);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(268 + 150 * dayF, 40.5, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#cfe4ec';
  ctx.fillText(g.weather.name, 446, 50);

  // right side: coins, catches, bait
  coinIcon(ctx, 852, 40, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(String(g.coins), 872, 50);
  ctx.fillStyle = '#cfe4ec';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(`Fish today: ${g.today.catches.length}`, 946, 50);
  const bait = baitOf(g);
  ctx.fillStyle = bait.color;
  ctx.beginPath();
  ctx.arc(1096, 40, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = g.baitStock[g.bait] > 0 ? '#ffffff' : '#f0a08a';
  ctx.fillText(`${bait.name} ×${g.baitStock[g.bait]}`, 1112, 50);

  drawOrders(ctx, g);
  drawControlsHint(ctx, g);
  drawToasts(ctx, g);
  if (g.message && g.t < g.message.until) drawMessage(ctx, g);
}

function drawOrders(ctx, g) {
  const x = 14;
  const y = 80;
  ctx.fillStyle = 'rgba(16,34,48,0.9)';
  roundRect(ctx, x, y, 348, 104, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 348, 104, 12);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText("CHANDLER'S ORDERS", x + 14, y + 24);
  g.orders.forEach((order, i) => {
    const oy = y + 46 + i * 21;
    const prog = orderProgress(g, order);
    ctx.fillStyle = order.done ? '#9fe8d8' : '#e8f2f6';
    ctx.font = '14.5px Georgia, serif';
    const label = order.text.length > 38 ? `${order.text.slice(0, 37)}…` : order.text;
    ctx.fillText(`${order.done ? '✓' : '·'} ${label}`, x + 14, oy);
    ctx.textAlign = 'right';
    ctx.fillStyle = order.done ? '#9fe8d8' : '#ffd97a';
    ctx.fillText(order.done ? `+${order.reward}` : `${prog}/${order.need}`, x + 334, oy);
    ctx.textAlign = 'left';
  });
}

function drawControlsHint(ctx, g) {
  ctx.fillStyle = 'rgba(16,34,48,0.62)';
  roundRect(ctx, 838, 668, 428, 40, 11);
  ctx.fill();
  ctx.fillStyle = '#d8e8ee';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  const hint = g.mode === 'fight'
    ? 'HOLD Space to reel · RELEASE when it surges!'
    : g.mode === 'bite'
      ? 'STRIKE! Press Space NOW!'
      : g.mode === 'waiting'
        ? 'Wait for the plip and the ! — nibbles are lies'
        : 'A/D spot · Q/E bait · hold Space cast · J journal · C shop';
  ctx.fillText(hint, 1052, 694);
}

function drawToasts(ctx, g) {
  ctx.textAlign = 'center';
  g.toasts.forEach((toast, i) => {
    const age = g.t - toast.born;
    const alpha = age < 0.25 ? age / 0.25 : age > 2.8 ? Math.max(0, (3.4 - age) / 0.6) : 1;
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 19px Georgia, serif';
    const w = ctx.measureText(toast.text).width + 36;
    const x = 640 - w / 2;
    const y = 196 + i * 40;
    ctx.fillStyle = 'rgba(16,34,48,0.82)';
    roundRect(ctx, x, y, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = toast.color;
    ctx.fillText(toast.text, 640, y + 23);
    ctx.globalAlpha = 1;
  });
}

function drawMessage(ctx, g) {
  const remain = g.message.until - g.t;
  ctx.globalAlpha = Math.min(1, remain / 0.5);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillStyle = 'rgba(10,26,38,0.55)';
  ctx.fillText(g.message.text, 642, 162);
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(g.message.text, 640, 160);
  if (g.message.sub) {
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = 'rgba(10,26,38,0.55)';
    ctx.fillText(g.message.sub, 641, 192);
    ctx.fillStyle = '#e8f2f6';
    ctx.fillText(g.message.sub, 640, 191);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------- cast & fight gauges

export function drawPowerMeter(ctx, g) {
  const x = g.anglerX - 118;
  const y = 318;
  const w = 236;
  ctx.fillStyle = 'rgba(16,34,48,0.85)';
  roundRect(ctx, x - 12, y - 38, w + 24, 76, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x - 12, y - 38, w + 24, 76, 13);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('CAST POWER — release in the green!', g.anglerX, y - 16);
  // track with zones: near / sweet / far / overcast
  const zones = [[0, 0.38, '#7a9ab0'], [0.38, 0.6, '#c9b48a'], [0.6, 0.86, '#57b06a'], [0.86, 0.96, '#e0a83a'], [0.96, 1, '#c94a42']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + a * w, y, (b - a) * w, 20);
  }
  ctx.strokeStyle = '#21323e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 20);
  const mx = x + g.power * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx - 8, y - 8);
  ctx.lineTo(mx + 8, y - 8);
  ctx.lineTo(mx, y + 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(mx - 2.5, y, 5, 20);
  ctx.fillStyle = '#cfe4ec';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('near', x + 0.19 * w, y + 36);
  ctx.fillText('sweet', x + 0.73 * w, y + 36);
  ctx.fillText('far', x + 0.91 * w, y + 36);
}

export function drawFightGauge(ctx, g) {
  const h = g.hooked;
  if (!h) return;
  const x = 390;
  const y = 84;
  const w = 500;
  ctx.fillStyle = 'rgba(16,34,48,0.86)';
  roundRect(ctx, x - 16, y - 10, w + 32, 104, 14);
  ctx.fill();
  ctx.strokeStyle = h.fishMode === 'surge' ? '#e86a5a' : 'rgba(240,220,170,0.55)';
  ctx.lineWidth = h.fishMode === 'surge' ? 3 : 1.6;
  roundRect(ctx, x - 16, y - 10, w + 32, 104, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  const call = h.fishMode === 'surge' ? 'IT SURGES — RELEASE!' : h.fishMode === 'telegraph' ? 'It gathers itself…' : 'Reel! Hold Space';
  ctx.fillStyle = h.fishMode === 'surge' ? '#ffb0a0' : h.fishMode === 'telegraph' ? '#ffd97a' : '#bfe8c8';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(call, 640, y + 20);
  // tension bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe4ec';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('LINE TENSION', x, y + 44);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b06a');
  grad.addColorStop(0.55, '#e0c23a');
  grad.addColorStop(0.8, '#e07a2e');
  grad.addColorStop(1, '#c93a2e');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y + 50, w, 17, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  if (h.tension > 1) {
    roundRect(ctx, x, y + 50, (w * h.tension) / 100, 17, 8);
    ctx.fill();
  }
  if (h.tension > 78 && Math.sin(g.t * 14) > 0) {
    ctx.fillStyle = '#ff6a5a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('SNAP RISK!', x + w, y + 44);
  }
  // distance-to-pier bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe4ec';
  ctx.font = '13px Georgia, serif';
  const distF = Math.min(1, h.dist / Math.max(1, g.castDist));
  ctx.fillText(`Fish ${Math.max(0, Math.round(h.dist / 9))} m out · stamina ${'▮'.repeat(Math.max(1, Math.round(h.stamina * 3)))}`, x, y + 86);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 300, y + 74, 200, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#6ab0e8';
  roundRect(ctx, x + 300, y + 74, 200 * (1 - distF) + 6, 10, 5);
  ctx.fill();
}

// ------------------------------------------------------------- catch card

export function drawCatchCard(ctx, g) {
  const c = g.caughtCard;
  if (!c) return;
  const x = 724;
  const y = 118;
  const w = 472;
  const hgt = 392;
  panel(ctx, x, y, w, hgt);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(c.isNew ? '★ NEW SPECIES FOR THE LEDGER ★' : 'CAUGHT!', x + w / 2, y + 36);
  // the fish, big and flopping
  const flop = Math.sin((g.t - c.landedAt) * 9) * Math.max(0, 1 - (g.t - c.landedAt) / 2.2);
  const size = 168 + Math.min(96, c.kg * 6);
  if (c.species.rarity >= 2) drawRaritySparkles(ctx, x + w / 2, y + 148, size * 0.62, g.t, RARITY_COLORS[c.species.rarity]);
  drawFish(ctx, c.species, x + w / 2, y + 148, size, { wag: g.t * 10, tilt: flop * 0.14 });
  ctx.fillStyle = INK;
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText(c.species.name, x + w / 2, y + 252);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = RARITY_COLORS[c.species.rarity] === '#b8c4c9' ? '#5a6e78' : RARITY_COLORS[c.species.rarity];
  ctx.fillText(`${RARITY_NAMES[c.species.rarity]} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`, x + w / 2, y + 282);
  ctx.fillStyle = '#5d6e78';
  ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillText(c.species.note, x + w / 2, y + 310);
  button(ctx, g, 'keep', x + 34, y + hgt - 66, 196, 48, `Keep · +${c.value}c`, { primary: true });
  button(ctx, g, 'release', x + w - 230, y + hgt - 66, 196, 48, 'Release · kindness');
}

// ------------------------------------------------------------------ title

export function drawTitle(ctx, g) {
  const grad = ctx.createLinearGradient(0, 300, 0, 720);
  grad.addColorStop(0, 'rgba(10,26,38,0)');
  grad.addColorStop(0.45, 'rgba(10,26,38,0.55)');
  grad.addColorStop(1, 'rgba(10,26,38,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 300, 1280, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,26,38,0.6)';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('BRINEWICK LEDGER', 643, 196);
  ctx.fillStyle = '#fff3d4';
  ctx.fillText('BRINEWICK LEDGER', 640, 192);
  ctx.font = 'italic 27px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('One day at the Ninth Bell — cast, read the water, write it in the book', 640, 240);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#e8f2f6';
  ctx.fillText('Three spots · four baits · fourteen species · weather, orders and a bell that rings at dusk', 640, 282);
  button(ctx, g, 'start', 470, 512, 340, 62, 'Start the Day', { primary: true });
  button(ctx, g, 'howto', 470, 590, 340, 52, 'How to Play');
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(232,242,246,0.85)';
  ctx.fillText('Keyboard + mouse · sound on for the plip · M mutes', 640, 684);
  void g;
}

export function drawHowto(ctx, g) {
  ctx.fillStyle = 'rgba(10,26,38,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 190, 74, 900, 572);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('How to fish Brinewick', 640, 132);
  const lines = [
    ['Walk the pier', 'A / D or ← → (or click a signpost). Shingle Steps is gentle,'],
    ['', 'the Kelp Garden is plump, the Ninth Bell Buoy is deep and heavy.'],
    ['Choose bait', 'Q / E cycles the tin. Crumb for surface fish, glow lures'],
    ['', 'for the rare dawn-and-dusk hunters. Buy more with C.'],
    ['Cast', 'Hold Space (or mouse), release in the green sweet zone.'],
    ['', 'Far casts reach deeper, rarer water — overcast and you spook them.'],
    ['The bite', 'Nibbles dip the bobber and lie. Strike only on the plip + !'],
    ['The fight', 'Hold Space to reel. When the fish gathers and SURGES,'],
    ['', 'release or the tension snaps your line. Reading beats mashing.'],
    ['The ledger', 'Keep fish for coins or release them for kindness, which'],
    ['', 'makes rare fish bolder. J opens the journal; orders pay bonuses.'],
    ['The day', '06:00–20:00. Dawn and dusk stir the big ones; rain wakes'],
    ['', 'the harbour; gusts bully your line. At eight, the ledger closes.'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([head, body], i) => {
    const y = 182 + i * 31;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(head, 252, y);
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(body, 430, y);
  });
  button(ctx, g, 'back', 500, 566, 280, 54, 'Back to the Pier', { primary: true });
  void g;
}

// ---------------------------------------------------------------- journal

export function drawJournal(ctx, g) {
  ctx.fillStyle = 'rgba(10,26,38,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 96, 66, 1088, 588);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 36px Georgia, serif';
  const found = Object.keys(g.journal).length;
  ctx.fillText(`The Ledger — ${found} of ${SPECIES.length} species recorded`, 640, 120);
  const cols = 7;
  const cw = 146;
  const ch = 196;
  SPECIES.forEach((sp, i) => {
    const x = 124 + (i % cols) * (cw + 6);
    const y = 142 + Math.floor(i / cols) * (ch + 12);
    const entry = g.journal[sp.id];
    ctx.fillStyle = entry ? '#fffaf0' : 'rgba(120,130,140,0.18)';
    roundRect(ctx, x, y, cw, ch, 11);
    ctx.fill();
    ctx.strokeStyle = entry ? RARITY_COLORS[sp.rarity] : 'rgba(120,130,140,0.5)';
    ctx.lineWidth = 2.4;
    roundRect(ctx, x, y, cw, ch, 11);
    ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, x + cw / 2, y + 58, 84, { wag: g.t * 5 + i });
      ctx.fillStyle = INK;
      ctx.font = 'bold 15.5px Georgia, serif';
      wrapName(ctx, sp.name, x + cw / 2, y + 116, cw - 12);
      ctx.font = '14px Georgia, serif';
      ctx.fillStyle = '#5d6e78';
      ctx.fillText(`${RARITY_NAMES[sp.rarity]}`, x + cw / 2, y + 158);
      ctx.fillText(`caught ×${entry.count} · best ${entry.best.toFixed(2)} kg`, x + cw / 2, y + 178);
    } else {
      drawFish(ctx, sp, x + cw / 2, y + 58, 84, { ghost: true, wag: g.t * 3 + i, alpha: 0.5 });
      ctx.fillStyle = '#7a8a94';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText('? ? ?', x + cw / 2, y + 124);
      ctx.font = '12.5px Georgia, serif';
      const hint = `${sp.spots.map((s) => SPOTS.find((p) => p.id === s).name.split(' ')[0]).join('/')} · ${sp.times.length ? sp.times[0] : 'any hour'}`;
      ctx.fillText(hint, x + cw / 2, y + 152);
      ctx.fillText(RARITY_NAMES[sp.rarity], x + cw / 2, y + 174);
    }
  });
  button(ctx, g, 'close-journal', 520, 584, 240, 50, 'Close (J)', { primary: true });
}

function wrapName(ctx, name, x, y, maxW) {
  if (ctx.measureText(name).width <= maxW) {
    ctx.fillText(name, x, y);
    return;
  }
  const words = name.split(' ');
  const mid = Math.ceil(words.length / 2);
  ctx.fillText(words.slice(0, mid).join(' '), x, y - 8);
  ctx.fillText(words.slice(mid).join(' '), x, y + 12);
}

// ------------------------------------------------------------------- shop

export function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(10,26,38,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 270, 52, 740, 616);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText("The Chandler's Counter", 640, 102);
  coinIcon(ctx, 566, 128, 11);
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.fillText(`${g.coins} coins`, 586, 136);
  ctx.textAlign = 'center';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#5d6e78';
  ctx.fillText('“Gear changes the cast, friend. Bait changes the conversation.”', 640, 162);
  const rows = shopRows(g);
  rows.forEach((row, i) => {
    const x = 306;
    const y = 182 + i * 43;
    const w = 668;
    const selected = i === g.shopSel;
    const afford = row.price <= g.coins || row.price === 0;
    ctx.fillStyle = selected ? '#f6df9e' : 'rgba(255,250,240,0.75)';
    roundRect(ctx, x, y, w, 38, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(138,106,66,0.45)';
    ctx.lineWidth = selected ? 2.6 : 1.4;
    roundRect(ctx, x, y, w, 38, 9);
    ctx.stroke();
    g.buttons.push({ id: `buy:${i}`, x, y, w, h: 38 });
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(row.name, x + 16, y + 25);
    ctx.font = '14.5px Georgia, serif';
    ctx.fillStyle = '#5d6e78';
    ctx.fillText(row.blurb, x + 238, y + 25);
    ctx.textAlign = 'right';
    if (row.note) {
      ctx.fillStyle = '#2e7d6b';
      ctx.font = 'bold 14.5px Georgia, serif';
      ctx.fillText(row.note, x + w - 104, y + 25);
    }
    ctx.fillStyle = afford ? GOLD : '#b0503a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(row.price === 0 ? '—' : `${row.price}c`, x + w - 16, y + 25);
  });
  ctx.textAlign = 'center';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#5d6e78';
  ctx.fillText('Click a row or use ↑ ↓ + Enter · Esc closes', 640, 642);
  void BAITS; void RODS; void LINES;
}

// ---------------------------------------------------------------- day end

export function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(10,22,36,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 330, 64, 620, 592);
  const totals = dayTotals(g);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(`Day ${g.day} — the Ledger Closes`, 640, 124);
  // stars
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, 580 + i * 60, 168, 24, i < g.dayEndStars ? '#f0c94a' : 'rgba(140,140,140,0.35)');
  }
  const rows = [
    ['Fish caught', String(totals.count)],
    ['Total weight', `${totals.kg.toFixed(2)} kg`],
    ['Best catch', totals.best ? `${speciesById(totals.best.species).name} · ${totals.best.kg.toFixed(2)} kg` : '—'],
    ['Released kindly', String(g.today.released)],
    ['Escaped / snapped', `${g.today.escaped} / ${g.today.snapped}`],
    ['Orders completed', `${g.orders.filter((o) => o.done).length} of 3`],
    ['Coins earned today', `${totals.earned}c`],
    ['Purse', `${g.coins}c`],
    ['Species in the ledger', `${Object.keys(g.journal).length} of ${SPECIES.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 226 + i * 38;
    ctx.textAlign = 'left';
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#5d6e78';
    ctx.fillText(label, 412, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(value, 868, y);
    ctx.strokeStyle = 'rgba(138,106,66,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(412, y + 10);
    ctx.lineTo(868, y + 10);
    ctx.stroke();
  });
  ctx.textAlign = 'center';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#5d6e78';
  const verdict = g.dayEndStars === 3 ? 'The harbour will talk about today.' : g.dayEndStars === 2 ? 'A fine day’s writing in the book.' : g.dayEndStars === 1 ? 'Every ledger starts somewhere.' : 'The fish wrote today’s page.';
  ctx.fillText(verdict, 640, 584);
  button(ctx, g, 'next-day', 490, 598, 300, 46, `Dawn of Day ${g.day + 1}`, { primary: true });
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawPause(ctx, g) {
  ctx.fillStyle = 'rgba(10,26,38,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 440, 232, 400, 256);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('Paused', 640, 306);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#5d6e78';
  ctx.fillText('The harbour waits. The fish pretend not to.', 640, 340);
  button(ctx, g, 'resume', 520, 372, 240, 52, 'Resume (P)', { primary: true });
  button(ctx, g, 'quit-title', 520, 434, 240, 44, 'Title Screen', { small: true });
  void g;
}
