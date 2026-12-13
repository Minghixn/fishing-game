// Brinewick Ledger — the rules of the day. A state machine runs the whole
// loop: walk the pier, pick a bait, charge the cast, read the nibbles, strike
// on the bite, then fight the fish home against its surges without snapping
// the line. Coins, orders, the journal and the day's ledger all live here;
// drawing lives in scene.js, fishart.js and ui.js.

import { SPOTS, SPECIES, BAITS, RODS, LINES, WEATHERS, ORDER_POOL, phaseAt, speciesById } from './data.js';
import { sfx } from './audio.js';

export const PIER_X = [300, 470, 640]; // where the angler stands for each spot
export const DAY_START = 6;
export const DAY_END = 20;
const SECONDS_PER_HOUR = 30; // a full day is about seven minutes of fishing

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function newGame() {
  const g = {
    screen: 'title', // title | howto | play | journal | shop | dayend
    paused: false,
    t: 0,
    day: 1,
    hour: DAY_START,
    weather: WEATHERS[1],
    weatherTimer: 0,
    lastPhase: 'dawn',
    spot: 1,
    anglerX: PIER_X[1],
    coins: 60,
    baitStock: { crumb: 8, worm: 6, shrimp: 2, glow: 0 },
    bait: 'worm',
    rod: 0,
    line: 0,
    journal: {}, // speciesId -> { count, best }
    kindness: 0, // released fish make the harbour generous
    orders: [],
    today: freshDayStats(),
    lifetime: { catches: 0, earned: 0, bestKg: 0, bestName: '—' },
    mode: 'idle', // idle | charging | casting | waiting | bite | fight | caught
    power: 0,
    powerDir: 1,
    castDist: 0,
    castZone: 'mid',
    bobber: null, // { x, y, tx, ty, f }
    biteTimer: 0,
    nibblesLeft: 0,
    nibbleAt: 0,
    nibbleFlash: 0,
    biteWindow: 0,
    hooked: null, // { species, kg, value, dist, tension, stamina, fishMode, modeTimer, leap }
    caughtCard: null,
    message: null, // { text, sub, until }
    toasts: [],
    particles: [],
    floaters: [],
    swimmers: [],
    bellPulse: 0,
    reelSpin: 0,
    rodBend: 0.06,
    castSwing: 0,
    holding: false,
    shopSel: 0,
    dayEndStars: 0,
  };
  g.orders = rollOrders(g.day);
  for (let i = 0; i < 9; i++) g.swimmers.push(newSwimmer(true));
  return g;
}

function freshDayStats() {
  return { catches: [], earned: 0, released: 0, escaped: 0, snapped: 0, casts: 0 };
}

export function rollOrders(day) {
  // A seeded shuffle so each morning's board is stable within the day.
  const pool = [...ORDER_POOL];
  let seed = day * 7919 + 13;
  const rnd = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3).map((o) => ({ ...o, done: false, paid: false }));
}

function newSwimmer(anywhere = false) {
  const sp = pick(SPECIES.filter((s) => s.rarity <= 2));
  const dir = Math.random() < 0.5 ? 1 : -1;
  return {
    species: sp,
    x: anywhere ? rand(120, 1240) : dir > 0 ? -90 : 1370,
    y: rand(492, 652),
    dir,
    speed: rand(14, 38),
    size: rand(46, 96),
    wag: rand(0, 9),
  };
}

export function spotOf(g) {
  return SPOTS[g.spot];
}

export function baitOf(g) {
  return BAITS.find((b) => b.id === g.bait);
}

export function clockText(g) {
  const h = Math.floor(g.hour);
  const m = Math.floor((g.hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toast(g, text, color = '#f6df9e') {
  g.toasts.push({ text, color, born: g.t });
  if (g.toasts.length > 4) g.toasts.shift();
}

export function say(g, text, sub = '', seconds = 2.6) {
  g.message = { text, sub, until: g.t + seconds };
}

function burst(g, x, y, n, color, speed = 130, gravity = 340) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = rand(speed * 0.35, speed);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: rand(0.35, 0.8), born: g.t, color, size: rand(1.8, 4.2), gravity,
    });
  }
}

export function splashAt(g, x, y, big = false) {
  burst(g, x, y, big ? 42 : 18, 'rgba(226,246,252,0.95)', big ? 210 : 120);
  burst(g, x, y, big ? 16 : 7, 'rgba(150,210,230,0.9)', big ? 150 : 90);
  sfx.splash(big);
}

function floater(g, x, y, text, color = '#ffe89a') {
  g.floaters.push({ x, y, text, color, born: g.t });
}

// ------------------------------------------------------------------ actions

export function startDay(g) {
  g.screen = 'play';
  g.mode = 'idle';
  say(g, `Day ${g.day} at Brinewick`, 'The bell tolls six. The ledger is open.', 3);
  sfx.bell();
  g.bellPulse = 1;
}

export function moveSpot(g, delta) {
  if (g.mode !== 'idle') return;
  const next = clamp(g.spot + delta, 0, SPOTS.length - 1);
  if (next === g.spot) return;
  g.spot = next;
  toast(g, `${SPOTS[next].name} — ${SPOTS[next].depth} water`);
}

export function cycleBait(g, delta) {
  if (g.mode !== 'idle' && g.mode !== 'charging') return;
  const idx = BAITS.findIndex((b) => b.id === g.bait);
  const next = BAITS[(idx + delta + BAITS.length) % BAITS.length];
  g.bait = next.id;
  toast(g, `Bait: ${next.name} ×${g.baitStock[next.id]}`);
}

export function beginCharge(g) {
  if (g.mode !== 'idle') return false;
  if (g.baitStock[g.bait] <= 0) {
    say(g, `No ${baitOf(g).name} left`, 'Press C for the chandler, or Q/E to change bait.', 2.4);
    sfx.denied();
    return false;
  }
  g.mode = 'charging';
  g.power = 0;
  g.powerDir = 1;
  return true;
}

export function releaseCast(g) {
  if (g.mode !== 'charging') return;
  const spot = spotOf(g);
  const p = g.power;
  g.castDist = spot.castMin + p * (spot.castMax - spot.castMin);
  g.castZone = p < 0.38 ? 'near' : p < 0.76 ? 'mid' : 'far';
  const sweet = p >= 0.6 && p <= 0.86;
  g.baitStock[g.bait]--;
  g.today.casts++;
  const tx = g.anglerX + g.castDist;
  const ty = 552 - p * 88;
  g.bobber = { x: g.anglerX + 190, y: 372, sx: g.anglerX + 190, sy: 372, tx, ty, f: 0, sweet };
  g.mode = 'casting';
  g.castSwing = 0.0001;
  sfx.cast();
  if (sweet) floater(g, tx, ty - 46, 'Perfect cast!', '#9fe8d8');
  else if (p > 0.96) floater(g, tx, ty - 46, 'Overcast!', '#f0a08a');
}

function settleBobber(g) {
  const b = g.bobber;
  b.x = b.tx;
  b.y = b.ty;
  splashAt(g, b.x, b.y, false);
  g.mode = 'waiting';
  const spot = spotOf(g);
  if (Math.random() < spot.snag) {
    say(g, 'Snagged on the kelp!', 'You lose the bait. The kelp keeps its secrets.', 2.2);
    g.mode = 'idle';
    g.bobber = null;
    return;
  }
  scheduleBite(g);
}

function scheduleBite(g) {
  const wait = rand(2.2, 6.5) / g.weather.bite / (g.bobber.sweet ? 1.35 : 1);
  g.biteTimer = wait;
  g.nibblesLeft = Math.floor(rand(0, 3.4));
  g.nibbleAt = wait * rand(0.3, 0.75);
}

// Which fish takes the bait: spot, phase, bait, cast zone, weather and a
// little harbour kindness all bend the odds.
export function rollFish(g) {
  const spot = spotOf(g);
  const phase = phaseAt(g.hour).id;
  const base = [100, 40, 13, 2.4];
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = base[sp.rarity];
    if (sp.spots.includes(spot.id)) w *= 2.6;
    else w *= 0.12;
    if (sp.times.length) w *= sp.times.includes(phase) ? 2.2 : 0.22;
    if (sp.baits.includes(g.bait)) w *= 2.4;
    else w *= 0.35;
    if (g.castZone === 'far') w *= sp.rarity >= 2 ? 1.9 : 0.8;
    if (g.castZone === 'near') w *= sp.rarity === 0 ? 1.5 : 0.45;
    if (g.weather.id === 'rain' && sp.rarity >= 1) w *= 1.35;
    if (sp.rarity >= 2) w *= 1 + Math.min(0.9, g.kindness * 0.12);
    total += w;
    return w;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function fishWeight(sp) {
  const [lo, hi] = sp.kg;
  const f = Math.pow(Math.random(), 1.6); // big ones are rare
  return lo + (hi - lo) * f;
}

function startBite(g) {
  g.mode = 'bite';
  const sp = rollFish(g);
  const kg = fishWeight(sp);
  g.pendingFish = { species: sp, kg };
  g.biteWindow = sp.rarity >= 2 ? 0.72 : 0.95;
  splashAt(g, g.bobber.x, g.bobber.y, sp.rarity >= 2);
  sfx.bite();
}

export function strike(g) {
  if (g.mode === 'waiting') {
    // Struck at a nibble: the fish bolts.
    splashAt(g, g.bobber.x, g.bobber.y, false);
    say(g, 'Too soon!', 'That was only a nibble. Wait for the plip and the !', 2.2);
    g.mode = 'idle';
    g.bobber = null;
    sfx.escape();
    return;
  }
  if (g.mode !== 'bite') return;
  const { species, kg } = g.pendingFish;
  const value = Math.max(2, Math.round(species.coin * (0.55 + kg / species.kg[1])));
  g.hooked = {
    species, kg, value,
    dist: g.castDist,
    tension: 22,
    stamina: clamp(0.45 + kg * 0.16 * species.fight, 0.4, 2.4),
    fishMode: 'calm',
    modeTimer: rand(1.4, 2.4),
    leap: 0,
    wag: rand(0, 9),
    strainTick: 0,
  };
  g.mode = 'fight';
  sfx.hook();
  splashAt(g, g.bobber.x, g.bobber.y, true);
  floater(g, g.bobber.x, g.bobber.y - 58, 'Hooked!', '#ffe89a');
}

function loseFish(g, kind) {
  const h = g.hooked;
  if (kind === 'snap') {
    g.today.snapped++;
    say(g, 'The line snapped!', `${h.species.name} keeps the ${baitOf(g).name}. Ease off during surges.`, 2.8);
    sfx.snap();
  } else {
    g.today.escaped++;
    say(g, 'It shook the hook!', `${h.species.name} is gone. Keep some pressure on.`, 2.8);
    sfx.escape();
  }
  if (g.bobber) splashAt(g, g.anglerX + h.dist, 500, true);
  g.hooked = null;
  g.bobber = null;
  g.mode = 'idle';
}

function landFish(g) {
  const h = g.hooked;
  const isNew = !g.journal[h.species.id];
  g.caughtCard = { ...h, isNew, spot: spotOf(g).id, landedAt: g.t };
  g.mode = 'caught';
  splashAt(g, g.anglerX + 70, 512, true);
  sfx.catchJingle(h.species.rarity);
  g.hooked = null;
  g.bobber = null;
}

export function resolveCatch(g, keep) {
  if (g.mode !== 'caught' || !g.caughtCard) return;
  const c = g.caughtCard;
  const entry = g.journal[c.species.id] || { count: 0, best: 0 };
  entry.count++;
  entry.best = Math.max(entry.best, c.kg);
  g.journal[c.species.id] = entry;
  g.today.catches.push({ species: c.species.id, kg: c.kg, value: keep ? c.value : 0, spot: c.spot, kept: keep });
  g.lifetime.catches++;
  if (c.kg > g.lifetime.bestKg) {
    g.lifetime.bestKg = c.kg;
    g.lifetime.bestName = c.species.name;
  }
  if (keep) {
    g.coins += c.value;
    g.today.earned += c.value;
    g.lifetime.earned += c.value;
    floater(g, g.anglerX + 90, 400, `+${c.value} coins`, '#ffe89a');
    sfx.coin();
  } else {
    g.kindness++;
    g.today.released++;
    floater(g, g.anglerX + 90, 400, 'Released · kindness +1', '#9fe8d8');
    splashAt(g, g.anglerX + 130, 522, false);
  }
  g.caughtCard = null;
  g.mode = 'idle';
  checkOrders(g);
}

export function orderProgress(g, order) {
  const t = g.today;
  switch (order.kind) {
    case 'species': return t.catches.filter((c) => c.species === order.species).length;
    case 'weight': return Math.floor(t.catches.reduce((s, c) => s + c.kg, 0) * 10) / 10;
    case 'rare': return t.catches.filter((c) => speciesById(c.species).rarity >= 2).length;
    case 'count': return t.catches.length;
    case 'spot': return t.catches.filter((c) => c.spot === order.spot).length;
    case 'release': return t.released;
    default: return 0;
  }
}

function checkOrders(g) {
  for (const order of g.orders) {
    if (!order.paid && orderProgress(g, order) >= order.need) {
      order.done = true;
      order.paid = true;
      g.coins += order.reward;
      g.today.earned += order.reward;
      toast(g, `Order complete! +${order.reward} coins`, '#9fe8d8');
      sfx.coin();
    }
  }
}

// -------------------------------------------------------------------- shop

export function shopRows(g) {
  const rows = [];
  for (const b of BAITS) {
    rows.push({ kind: 'bait', id: b.id, name: `${b.name} ×1`, price: b.price, blurb: b.blurb, note: `in tin: ${g.baitStock[b.id]}` });
  }
  RODS.forEach((r, i) => {
    rows.push({ kind: 'rod', id: r.id, index: i, name: r.name, price: r.price, blurb: r.blurb, note: i === g.rod ? 'in hand' : i < g.rod ? 'owned' : '' });
  });
  LINES.forEach((l, i) => {
    rows.push({ kind: 'line', id: l.id, index: i, name: l.name, price: l.price, blurb: l.blurb, note: i === g.line ? 'spooled' : i < g.line ? 'owned' : '' });
  });
  return rows;
}

export function buyRow(g, row) {
  if (row.kind === 'bait') {
    if (g.coins < row.price) { sfx.denied(); toast(g, 'Not enough coins', '#f0a08a'); return; }
    g.coins -= row.price;
    g.baitStock[row.id]++;
    sfx.buy();
    toast(g, `${row.name} — tin now ×${g.baitStock[row.id]}`);
    return;
  }
  const owned = row.kind === 'rod' ? g.rod : g.line;
  if (row.index <= owned) {
    if (row.kind === 'rod') g.rod = Math.max(g.rod, row.index);
    else g.line = Math.max(g.line, row.index);
    toast(g, `${row.name} already yours`);
    return;
  }
  if (g.coins < row.price) { sfx.denied(); toast(g, 'Not enough coins', '#f0a08a'); return; }
  g.coins -= row.price;
  if (row.kind === 'rod') g.rod = row.index;
  else g.line = row.index;
  sfx.buy();
  toast(g, `${row.name} is yours!`, '#9fe8d8');
}

// ------------------------------------------------------------------ update

export function update(g, dt) {
  g.t += dt;
  g.bellPulse = Math.max(0, g.bellPulse - dt * 0.5);
  g.nibbleFlash = Math.max(0, g.nibbleFlash - dt * 3);
  if (g.castSwing > 0) {
    g.castSwing += dt * 1.9;
    if (g.castSwing >= 1) g.castSwing = 0;
  }
  // ambient swimmers always drift past
  for (const s of g.swimmers) {
    s.x += s.dir * s.speed * dt;
    s.wag += dt * 7;
    s.y += Math.sin(g.t * 0.7 + s.wag * 0.2) * 4 * dt;
    if (s.x < -140 || s.x > 1420) Object.assign(s, newSwimmer(false));
  }
  g.particles = g.particles.filter((p) => g.t - p.born < p.life);
  for (const p of g.particles) {
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.floaters = g.floaters.filter((f) => g.t - f.born < 1.9);
  g.toasts = g.toasts.filter((t) => g.t - t.born < 3.4);

  if (g.screen !== 'play' || g.paused) return;

  // the day advances; the bell marks each phase
  g.hour += dt / SECONDS_PER_HOUR;
  const phase = phaseAt(g.hour);
  if (phase.id !== g.lastPhase && g.hour < DAY_END) {
    g.lastPhase = phase.id;
    g.bellPulse = 1;
    sfx.bell();
    toast(g, `The bell tolls — ${phase.name}. Different fish stir.`);
    if (Math.random() < 0.55) rollWeather(g);
  }
  g.weatherTimer += dt;
  if (g.weatherTimer > 105) {
    g.weatherTimer = 0;
    if (Math.random() < 0.6) rollWeather(g);
  }
  if (g.hour >= DAY_END && (g.mode === 'idle' || g.mode === 'caught')) {
    if (g.mode === 'idle') endDay(g);
  }

  // walk toward the chosen spot
  const targetX = PIER_X[g.spot];
  g.anglerX += clamp(targetX - g.anglerX, -dt * 240, dt * 240);

  if (g.mode === 'charging') {
    g.power += g.powerDir * dt * 1.25;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
    g.rodBend += (0.1 + g.power * 0.32 - g.rodBend) * dt * 8;
  } else if (g.mode === 'casting' && g.bobber) {
    const b = g.bobber;
    b.f += dt / 0.62;
    const f = Math.min(1, b.f);
    b.x = b.sx + (b.tx - b.sx) * f;
    b.y = b.sy + (b.ty - b.sy) * f - Math.sin(f * Math.PI) * 130;
    if (b.f >= 1) settleBobber(g);
    g.rodBend += (0.05 - g.rodBend) * dt * 6;
  } else if (g.mode === 'waiting') {
    g.biteTimer -= dt;
    if (g.nibblesLeft > 0 && g.biteTimer <= g.nibbleAt) {
      g.nibblesLeft--;
      g.nibbleAt = g.biteTimer * rand(0.35, 0.7);
      g.nibbleFlash = 1;
      splashAt(g, g.bobber.x, g.bobber.y, false);
      sfx.nibble();
    }
    if (g.biteTimer <= 0) startBite(g);
    g.rodBend += (0.07 - g.rodBend) * dt * 5;
  } else if (g.mode === 'bite') {
    g.biteWindow -= dt;
    g.rodBend += (0.34 - g.rodBend) * dt * 10;
    if (g.biteWindow <= 0) {
      say(g, 'It spat the hook!', 'Strike the moment the ! appears.', 2.2);
      g.mode = 'idle';
      g.bobber = null;
      g.today.escaped++;
      sfx.escape();
    }
  } else if (g.mode === 'fight' && g.hooked) {
    updateFight(g, dt);
  } else {
    g.rodBend += (0.06 + Math.sin(g.t * 1.4) * 0.015 - g.rodBend) * dt * 5;
  }
}

function rollWeather(g) {
  const next = pick(WEATHERS);
  if (next.id === g.weather.id) return;
  g.weather = next;
  toast(g, `${next.name} — ${next.blurb}`);
}

function updateFight(g, dt) {
  const h = g.hooked;
  const rod = RODS[g.rod];
  const line = LINES[g.line];
  h.wag += dt * (h.fishMode === 'surge' ? 15 : 8);
  h.modeTimer -= dt;
  if (h.modeTimer <= 0) {
    if (h.fishMode === 'calm') {
      h.fishMode = 'telegraph';
      h.modeTimer = 0.55;
    } else if (h.fishMode === 'telegraph') {
      h.fishMode = 'surge';
      h.modeTimer = rand(1.0, 1.8) * clamp(h.stamina, 0.5, 1.6);
      splashAt(g, g.anglerX + h.dist, 496, true);
      if (h.species.id === 'salmon' || Math.random() < 0.3) h.leap = 0.0001;
    } else {
      h.fishMode = 'calm';
      h.modeTimer = rand(1.5, 2.7);
    }
  }
  if (h.leap > 0) {
    h.leap += dt * 1.7;
    if (h.leap >= 1) {
      h.leap = 0;
      splashAt(g, g.anglerX + h.dist, 496, true);
    }
  }

  const surging = h.fishMode === 'surge';
  const telegraph = h.fishMode === 'telegraph';
  if (g.holding) {
    const reelRate = (surging ? 30 : 108) * rod.power;
    h.dist -= reelRate * dt;
    const strain = (surging ? 40 : telegraph ? 20 : 8.5) * h.species.fight * g.weather.tension;
    h.tension += (strain / line.strength / rod.control) * dt;
    if (!surging) h.stamina = Math.max(0.25, h.stamina - dt * 0.16);
    g.reelSpin += dt * 16;
    if (Math.random() < dt * 14) sfx.reelTick();
  } else {
    h.tension -= 46 * dt;
    h.dist += (surging ? 52 * clamp(h.stamina, 0.5, 1.5) : 7) * dt;
    h.stamina = Math.min(2.4, h.stamina + dt * 0.03);
  }
  h.tension = clamp(h.tension, 0, 100);
  g.rodBend += ((0.18 + h.tension / 100 * 0.75 + (surging ? 0.16 : 0)) - g.rodBend) * dt * 9;

  h.strainTick -= dt;
  if (h.tension > 78 && h.strainTick <= 0) {
    h.strainTick = 0.4;
    sfx.strain();
  }
  if (h.tension >= 100) return loseFish(g, 'snap');
  if (h.dist > g.castDist + 190) return loseFish(g, 'escape');
  if (h.dist <= 58) return landFish(g);
}

export function endDay(g) {
  g.screen = 'dayend';
  g.mode = 'idle';
  g.bobber = null;
  const earned = g.today.earned;
  const ordersDone = g.orders.filter((o) => o.done).length;
  g.dayEndStars = earned >= 420 || ordersDone === 3 ? 3 : earned >= 190 || ordersDone >= 2 ? 2 : earned > 0 ? 1 : 0;
  sfx.dayEnd();
}

export function nextDay(g) {
  g.day++;
  g.hour = DAY_START;
  g.lastPhase = 'dawn';
  g.today = freshDayStats();
  g.orders = rollOrders(g.day);
  g.weather = pick(WEATHERS);
  g.weatherTimer = 0;
  g.screen = 'play';
  g.mode = 'idle';
  say(g, `Day ${g.day} at Brinewick`, `${g.weather.name}. ${g.weather.blurb}`, 3);
  sfx.bell();
  g.bellPulse = 1;
}

export function dayTotals(g) {
  const t = g.today;
  const kg = t.catches.reduce((s, c) => s + c.kg, 0);
  const best = t.catches.reduce((b, c) => (c.kg > (b?.kg ?? 0) ? c : b), null);
  return { count: t.catches.length, kg, best, earned: t.earned };
}
