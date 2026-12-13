// Brinewick Ledger — boot, input and the render loop. This file wires the
// harbour painting (scene.js), the fish (fishart.js), the rules (game.js),
// the panels (ui.js) and the synth (audio.js) into one playable day.

import { SPOTS, SPECIES, speciesById } from './data.js';
import { drawSky, drawSea, drawBellBuoy, drawPier, drawAngler, drawRain, HORIZON, DECK_Y } from './scene.js';
import { drawFish } from './fishart.js';
import {
  newGame, update, startDay, moveSpot, cycleBait, beginCharge, releaseCast,
  strike, resolveCatch, shopRows, buyRow, nextDay, toast, say, splashAt,
} from './game.js';
import {
  drawHud, drawPowerMeter, drawFightGauge, drawCatchCard, drawTitle,
  drawHowto, drawJournal, drawShop, drawDayEnd, drawPause,
} from './ui.js';
import { wakeAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const g = newGame();
g.buttons = [];

const spotsForPier = SPOTS.map((s, i) => ({ ...s, pierX: [300, 470, 640][i] }));

// ------------------------------------------------------------------ render

function rodAngleFor() {
  if (g.mode === 'charging') return -0.72 - g.power * 0.55;
  if (g.mode === 'casting') return -0.5;
  if (g.mode === 'fight') return -0.86;
  if (g.mode === 'bite') return -0.8;
  if (g.mode === 'waiting') return -0.62;
  return -0.55 + Math.sin(g.t * 1.1) * 0.03;
}

function drawLineAndBobber(tip) {
  const b = g.bobber;
  if (!b) return;
  let endX = b.x;
  let endY = b.y;
  if (g.mode === 'fight' && g.hooked) {
    const fishSize = 96 + Math.min(150, g.hooked.kg * 9);
    endX = g.anglerX + g.hooked.dist - fishSize * 0.44;
    endY = fishFightY() + 4;
  }
  const tension = g.mode === 'fight' && g.hooked ? g.hooked.tension / 100 : 0;
  const sag = (1 - tension) * 46 + 6;
  ctx.strokeStyle = tension > 0.78 ? 'rgba(255,120,100,0.95)' : 'rgba(245,250,252,0.88)';
  ctx.lineWidth = tension > 0.5 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + endX) / 2, Math.max(tip.tipY, endY) + sag, endX, endY);
  ctx.stroke();

  if (g.mode === 'waiting' || g.mode === 'bite' || g.mode === 'casting') {
    const dip = g.mode === 'bite' ? 9 : g.nibbleFlash * 6;
    const bobY = b.y + Math.sin(g.t * 2.6) * 2.4 + dip;
    // ripple
    if (g.mode !== 'casting') {
      ctx.strokeStyle = 'rgba(235,248,252,0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const r = 12 + ((g.t * 26 + i * 17) % 34);
        ctx.globalAlpha = Math.max(0, 0.65 - r / 60);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 4, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // red-and-white bobber
    ctx.save();
    ctx.translate(b.x, bobY);
    ctx.rotate(Math.sin(g.t * 2.2) * 0.16);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c93a2e';
    ctx.beginPath();
    ctx.arc(0, -2, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-2, -19, 4, 11);
    ctx.fillStyle = '#f0c94a';
    ctx.beginPath();
    ctx.arc(0, -20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (g.mode === 'bite') {
      const pop = 1 + Math.sin(g.t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x + 26, bobY - 52);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#c93a2e';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, 11);
      ctx.restore();
    }
  }
}

function fishFightY() {
  const h = g.hooked;
  if (!h) return 520;
  let y = 528 + Math.sin(g.t * 2.1) * 10;
  if (h.leap > 0) y -= Math.sin(h.leap * Math.PI) * 118;
  return y;
}

function drawFightFish() {
  const h = g.hooked;
  if (!h) return;
  const x = g.anglerX + h.dist;
  const y = fishFightY();
  const size = 96 + Math.min(150, h.kg * 9);
  const tilt = h.leap > 0 ? Math.cos(h.leap * Math.PI) * -0.55 : Math.sin(g.t * 6) * 0.08;
  drawFish(ctx, h.species, x, y, size, { flip: true, wag: h.wag, tilt });
  if (h.fishMode === 'telegraph') {
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - size * 0.52 - 12 + Math.sin(g.t * 16) * 3);
  }
  if (h.fishMode === 'surge' && Math.random() < 0.5) {
    splashAt(g, x + (Math.random() - 0.5) * 60, 498, false);
  }
}

function drawSwimmers() {
  for (const s of g.swimmers) {
    drawFish(ctx, s.species, s.x, s.y, s.size, { flip: s.dir < 0, wag: s.wag, ghost: true, alpha: 0.75 });
  }
}

function drawParticlesAndFloaters() {
  for (const p of g.particles) {
    const age = (g.t - p.born) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    const age = g.t - f.born;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.9);
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillStyle = 'rgba(10,26,38,0.6)';
    ctx.fillText(f.text, f.x + 1.5, f.y - age * 44 + 1.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - age * 44);
  }
  ctx.globalAlpha = 1;
}

function render() {
  g.buttons = [];
  const hour = g.screen === 'title' || g.screen === 'howto' ? 7.4 : g.hour;
  const weather = g.screen === 'title' ? 'breeze' : g.weather.id;
  drawSky(ctx, hour, weather, g.t);
  drawSea(ctx, hour, weather, g.t);
  drawSwimmers();
  drawBellBuoy(ctx, g.t, g.bellPulse);
  drawPier(ctx, spotsForPier, g.spot, g.t);
  // the catch bucket beside the angler fills as the day goes
  drawBucket();
  const tip = drawAngler(ctx, g.anglerX, {
    t: g.t,
    rodAngle: rodAngleFor(),
    bend: g.rodBend,
    reelSpin: g.reelSpin,
    castSwing: g.castSwing,
    straining: g.mode === 'fight' && g.hooked && g.hooked.tension > 55,
  });
  drawLineAndBobber(tip);
  drawFightFish();
  drawParticlesAndFloaters();
  if (weather === 'rain' && g.screen !== 'title') drawRain(ctx, g.t);

  if (g.screen === 'title') drawTitle(ctx, g);
  else if (g.screen === 'howto') drawHowto(ctx, g);
  else {
    drawHud(ctx, g);
    if (g.mode === 'charging') drawPowerMeter(ctx, g);
    if (g.mode === 'fight') drawFightGauge(ctx, g);
    if (g.mode === 'caught') drawCatchCard(ctx, g);
    if (g.screen === 'journal') drawJournal(ctx, g);
    if (g.screen === 'shop') drawShop(ctx, g);
    if (g.screen === 'dayend') drawDayEnd(ctx, g);
    if (g.paused) drawPause(ctx, g);
  }
}

function drawBucket() {
  const x = g.anglerX - 114;
  const y = DECK_Y;
  ctx.fillStyle = '#5a6e7a';
  ctx.beginPath();
  ctx.moveTo(x - 21, y - 34);
  ctx.lineTo(x + 21, y - 34);
  ctx.lineTo(x + 16, y);
  ctx.lineTo(x - 16, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7d97a5';
  ctx.fillRect(x - 22, y - 38, 44, 7);
  const kept = g.today.catches.filter((c) => c.kept);
  kept.slice(-3).forEach((c, i) => {
    drawFish(ctx, speciesById(c.species), x - 8 + i * 9, y - 40, 44, { tilt: -0.9 + i * 0.35, wag: g.t * 6 + i * 2 });
  });
  if (kept.length > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(kept.length), x, y - 12);
  }
}

// ------------------------------------------------------------------- input

function pressAction() {
  wakeAudio();
  if (g.screen !== 'play' || g.paused) return;
  if (g.mode === 'idle') beginCharge(g);
  else if (g.mode === 'waiting' || g.mode === 'bite') strike(g);
  else if (g.mode === 'fight') g.holding = true;
}

function releaseAction() {
  if (g.mode === 'charging') releaseCast(g);
  g.holding = false;
}

function handleButton(id) {
  wakeAudio();
  if (id === 'start') startDay(g);
  else if (id === 'howto') g.screen = 'howto';
  else if (id === 'back') g.screen = g.day === 1 && g.today.casts === 0 && g.hour === 6 ? 'title' : 'play';
  else if (id === 'keep') resolveCatch(g, true);
  else if (id === 'release') resolveCatch(g, false);
  else if (id === 'close-journal') g.screen = 'play';
  else if (id === 'next-day') nextDay(g);
  else if (id === 'resume') g.paused = false;
  else if (id === 'quit-title') { g.paused = false; g.screen = 'title'; }
  else if (id.startsWith('buy:')) {
    const i = Number(id.slice(4));
    g.shopSel = i;
    buyRow(g, shopRows(g)[i]);
  }
}

window.addEventListener('keydown', (e) => {
  wakeAudio();
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === 'm') {
    toast(g, toggleMute() ? 'Sound off' : 'Sound on');
    return;
  }
  if (g.screen === 'title') {
    if (k === 'enter' || k === ' ') startDay(g);
    if (k === 'h') g.screen = 'howto';
    return;
  }
  if (g.screen === 'howto') {
    if (k === 'escape' || k === 'enter' || k === 'h') handleButton('back');
    return;
  }
  if (g.screen === 'dayend') {
    if (k === 'enter' || k === ' ') nextDay(g);
    return;
  }
  if (k === 'p' || (k === 'escape' && g.screen === 'play')) {
    g.paused = !g.paused;
    return;
  }
  if (g.paused) return;
  if (g.screen === 'journal') {
    if (k === 'j' || k === 'escape' || k === 'enter') g.screen = 'play';
    return;
  }
  if (g.screen === 'shop') {
    const rows = shopRows(g);
    if (k === 'escape' || k === 'c') g.screen = 'play';
    else if (k === 'arrowup' || k === 'w') g.shopSel = (g.shopSel + rows.length - 1) % rows.length;
    else if (k === 'arrowdown' || k === 's') g.shopSel = (g.shopSel + 1) % rows.length;
    else if (k === 'enter' || k === ' ') buyRow(g, rows[g.shopSel]);
    return;
  }
  // play screen
  if (k === ' ') pressAction();
  else if (k === 'a' || k === 'arrowleft') moveSpot(g, -1);
  else if (k === 'd' || k === 'arrowright') moveSpot(g, 1);
  else if (k === 'q') cycleBait(g, -1);
  else if (k === 'e') cycleBait(g, 1);
  else if (k === 'j') { if (g.mode === 'idle' || g.mode === 'waiting') g.screen = 'journal'; }
  else if (k === 'c') { if (g.mode === 'idle') g.screen = 'shop'; }
  else if (k === 'h') g.screen = 'howto';
  else if (k === 'enter' && g.mode === 'caught') resolveCatch(g, true);
  else if (k === 'r' && g.mode === 'caught') resolveCatch(g, false);
  else if (k === '1') { g.spot = 0; }
  else if (k === '2') { g.spot = 1; }
  else if (k === '3') { g.spot = 2; }
});

window.addEventListener('keyup', (e) => {
  if (e.key === ' ') releaseAction();
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * 1280,
    y: ((e.clientY - rect.top) / rect.height) * 720,
  };
}

canvas.addEventListener('mousedown', (e) => {
  wakeAudio();
  const p = canvasPoint(e);
  for (const b of g.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (g.screen === 'play' && !g.paused && g.mode === 'idle') {
    // clicking a signpost walks there
    for (let i = 0; i < 3; i++) {
      const sx = [300, 470, 640][i] - 57;
      if (Math.abs(p.x - sx) < 70 && p.y > DECK_Y - 110 && p.y < DECK_Y + 10) {
        g.spot = i;
        toast(g, `${SPOTS[i].name} — ${SPOTS[i].depth} water`);
        return;
      }
    }
  }
  pressAction();
});

window.addEventListener('mouseup', () => releaseAction());

// -------------------------------------------------------------------- loop

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(g, dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small, harmless staging hook: lets the maker (and curious players in the
// console) inspect state and set up scenes for screenshots.
window.__brinewick = {
  state: g,
  species: SPECIES,
  start: () => startDay(g),
  setHour: (h) => { g.hour = h; },
  giveCoins: (n) => { g.coins += n; },
  muted: () => isMuted(),
  // Stage a mid-fight cover moment: dusk at the buoy, a salmon leaping.
  stageCover: () => {
    g.screen = 'play';
    g.hour = 18.6;
    g.lastPhase = 'dusk';
    g.spot = 2;
    g.anglerX = 640;
    g.coins = 486;
    g.bait = 'glow';
    g.baitStock.glow = 5;
    g.today.catches = [
      { species: 'wrasse', kg: 1.8, value: 34, spot: 'kelp', kept: true },
      { species: 'bream', kg: 2.4, value: 42, spot: 'kelp', kept: true },
      { species: 'pout', kg: 1.9, value: 48, spot: 'buoy', kept: true },
      { species: 'mullet', kg: 1.2, value: 18, spot: 'steps', kept: true },
    ];
    g.today.earned = 142;
    for (const c of g.today.catches) {
      g.journal[c.species] = { count: 2, best: c.kg };
    }
    g.journal.sprat = { count: 5, best: 0.3 };
    g.journal.dab = { count: 3, best: 0.9 };
    g.journal.seahorse = { count: 1, best: 0.14 };
    g.castDist = 430;
    g.castZone = 'far';
    g.bobber = { x: 1070, y: 472, tx: 1070, ty: 472, f: 1, sweet: true };
    const salmon = speciesById('salmon');
    g.hooked = {
      species: salmon, kg: 5.8, value: 158, dist: 372, tension: 64,
      stamina: 1.5, fishMode: 'surge', modeTimer: 1.2, leap: 0.42, wag: 2, strainTick: 0,
    };
    g.mode = 'fight';
    g.rodBend = 0.82;
    say(g, '', '', 0);
    g.message = null;
  },
  stageCatch: () => {
    g.screen = 'play';
    g.hour = 7.6;
    g.lastPhase = 'dawn';
    g.spot = 1;
    g.anglerX = 470;
    g.mode = 'caught';
    g.caughtCard = {
      species: speciesById('wrasse'), kg: 2.31, value: 39, isNew: true,
      spot: 'kelp', landedAt: g.t - 0.4,
    };
    g.message = null;
  },
  stageJournal: () => {
    g.screen = 'journal';
    g.mode = 'idle';
    const seen = { sprat: [5, 0.31], goby: [2, 0.5], dab: [3, 0.94], mullet: [4, 1.6], wrasse: [2, 2.31], bream: [1, 2.4], pout: [2, 1.9], seahorse: [1, 0.14], salmon: [1, 5.8] };
    for (const [id, [count, best]] of Object.entries(seen)) g.journal[id] = { count, best };
  },
  stageDayEnd: () => {
    g.screen = 'dayend';
    g.hour = 19.9;
    g.dayEndStars = 3;
    g.coins = 712;
    g.today.catches = [
      { species: 'salmon', kg: 5.8, value: 158, spot: 'buoy', kept: true },
      { species: 'wrasse', kg: 2.31, value: 39, spot: 'kelp', kept: true },
      { species: 'bream', kg: 2.4, value: 42, spot: 'kelp', kept: true },
      { species: 'pout', kg: 1.9, value: 48, spot: 'buoy', kept: true },
      { species: 'mullet', kg: 1.2, value: 18, spot: 'steps', kept: true },
      { species: 'dab', kg: 0.9, value: 14, spot: 'steps', kept: true },
      { species: 'sprat', kg: 0.3, value: 6, spot: 'steps', kept: true },
      { species: 'seahorse', kg: 0.14, value: 55, spot: 'kelp', kept: false },
    ];
    g.today.earned = 468;
    g.today.released = 2;
    g.today.escaped = 1;
    g.orders[0].done = true;
    g.orders[1].done = true;
  },
};
void HORIZON;
