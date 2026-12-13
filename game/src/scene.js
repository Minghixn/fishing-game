// Brinewick Ledger — the harbour itself, painted in code: a sky that turns
// from dawn pink to dusk violet as the day runs, the headland and lighthouse,
// harbour houses with lit windows, the bell buoy, kelp beds, the wooden pier
// and the angler in the yellow coat whose rod bends with the fight.

export const HORIZON = 428;
export const DECK_Y = 512;

const SKY_KEYS = [
  { h: 6,   top: '#5a6aa8', mid: '#e88ca0', low: '#ffc98a', sea: '#3d6a8c', deep: '#1d4258', sun: '#ffd9a0' },
  { h: 8.5, top: '#4a90c9', mid: '#8fc8e8', low: '#dcefe8', sea: '#2e7d9b', deep: '#17506b', sun: '#fff3c4' },
  { h: 12,  top: '#3a86cc', mid: '#7ec3ea', low: '#e4f4ee', sea: '#1f84a3', deep: '#0f5570', sun: '#fff8d8' },
  { h: 15.5, top: '#4a84bc', mid: '#93c4de', low: '#f2e4c0', sea: '#2b7d96', deep: '#164e66', sun: '#ffeec0' },
  { h: 18,  top: '#5a5a9c', mid: '#d97a7a', low: '#ffb37a', sea: '#33627f', deep: '#1a3c52', sun: '#ffb37a' },
  { h: 20,  top: '#232c52', mid: '#5a4a7d', low: '#c96a5e', sea: '#24455e', deep: '#10283c', sun: '#ff9a6a' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, f) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const f = Math.min(1, Math.max(0, (hour - a.h) / Math.max(0.001, b.h - a.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sea', 'deep', 'sun']) out[k] = mix(a[k], b[k], f);
  return out;
}

// Deterministic pseudo-random from a seed, so the harbour never flickers.
export function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, hour, weather, t) {
  const pal = paletteAt(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, HORIZON + 30);

  // the sun walks its arc; at dusk it kisses the water
  const dayF = (hour - 6) / 14;
  const sunX = 150 + dayF * 980;
  const sunY = 360 - Math.sin(Math.min(1, dayF) * Math.PI) * 265;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,230,170,0.35)');
  glow.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  // stars fade in as dusk deepens
  if (hour > 18.4) {
    ctx.fillStyle = 'rgba(255,255,240,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = seeded(i * 3 + 1) * 1280;
      const sy = seeded(i * 7 + 2) * 260;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i));
      ctx.globalAlpha = Math.min(1, (hour - 18.4) / 1.2) * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // clouds drift; rain and gust fronts bring heavier banks
  const heavy = weather === 'rain' || weather === 'gust';
  const drift = weather === 'gust' ? 26 : 7;
  for (let i = 0; i < 9; i++) {
    const cx = ((seeded(i * 13 + 5) * 1500 + t * drift * (0.5 + seeded(i))) % 1500) - 110;
    const cy = 42 + seeded(i * 17 + 3) * 150;
    const s = 0.7 + seeded(i * 19) * 0.9;
    ctx.fillStyle = heavy ? 'rgba(96,108,128,0.82)' : 'rgba(255,252,246,0.88)';
    cloudPuff(ctx, cx, cy, s);
    if (heavy) {
      ctx.fillStyle = 'rgba(70,82,102,0.55)';
      cloudPuff(ctx, cx + 14, cy + 16, s * 0.85);
    }
  }

  drawHeadland(ctx, hour);
  drawHouses(ctx, hour, t);
  drawLighthouse(ctx, hour, t);
  drawGulls(ctx, t);
  return pal;
}

function cloudPuff(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 62 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 38 * s, y + 6 * s, 40 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 40 * s, y + 5 * s, 44 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 38 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeadland(ctx, hour) {
  const dusk = hour > 17.5 || hour < 7;
  ctx.fillStyle = dusk ? '#3d4a68' : '#5d7d8c';
  ctx.beginPath();
  ctx.moveTo(760, HORIZON);
  ctx.bezierCurveTo(900, 372, 1010, 348, 1120, 372);
  ctx.bezierCurveTo(1200, 388, 1250, 404, 1280, 410);
  ctx.lineTo(1280, HORIZON);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dusk ? '#2f3a54' : '#4a6a7a';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  ctx.bezierCurveTo(90, 392, 190, 384, 300, 404);
  ctx.bezierCurveTo(360, 414, 400, 420, 440, HORIZON);
  ctx.closePath();
  ctx.fill();
}

// A row of harbour houses on the left shore; windows light up toward dusk.
function drawHouses(ctx, hour, t) {
  const walls = ['#e8dcc8', '#d9b8a0', '#b8cdd4', '#e4c9a8', '#c4b4d4', '#a8c4b0'];
  const roofs = ['#8c4a3a', '#5a4a6a', '#7a3a3a', '#4a5a6a', '#8c5a3a', '#5d4a3a'];
  const lit = hour > 17.2 || hour < 7.2;
  for (let i = 0; i < 6; i++) {
    const x = 18 + i * 62;
    const w = 54;
    const hgt = 58 + seeded(i * 31) * 34;
    const y = HORIZON - hgt + 6;
    ctx.fillStyle = walls[i];
    ctx.fillRect(x, y, w, hgt);
    ctx.fillStyle = roofs[i];
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 2);
    ctx.lineTo(x + w / 2, y - 24);
    ctx.lineTo(x + w + 5, y + 2);
    ctx.closePath();
    ctx.fill();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const wx = x + 10 + c * 24;
        const wy = y + 14 + r * 26;
        const on = lit && seeded(i * 41 + r * 7 + c) > 0.3;
        ctx.fillStyle = on ? (Math.sin(t * 2 + i + r) > -0.92 ? '#ffd97a' : '#c9a24a') : '#39505e';
        ctx.fillRect(wx, wy, 13, 16);
        ctx.strokeStyle = 'rgba(40,50,60,0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(wx, wy, 13, 16);
      }
    }
  }
  // the chandler's shop sign by the pier root
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(392, HORIZON - 64, 8, 70);
  ctx.fillStyle = '#f0e2c0';
  roundRect(ctx, 356, HORIZON - 96, 86, 36, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2.5;
  roundRect(ctx, 356, HORIZON - 96, 86, 36, 6);
  ctx.stroke();
  ctx.fillStyle = '#5d4630';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHANDLER', 399, HORIZON - 72);
}

function drawLighthouse(ctx, hour, t) {
  const x = 1176;
  const base = HORIZON + 4;
  ctx.fillStyle = '#4a4f58';
  ctx.beginPath();
  ctx.moveTo(x - 44, base);
  ctx.lineTo(x - 18, base - 26);
  ctx.lineTo(x + 30, base - 20);
  ctx.lineTo(x + 48, base);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#c94a42' : '#f2ece0';
    const wTop = 17 - i * 1.6;
    const wBot = 18.6 - i * 1.6;
    const yTop = base - 26 - (i + 1) * 30;
    const yBot = base - 26 - i * 30;
    ctx.beginPath();
    ctx.moveTo(x - wBot, yBot);
    ctx.lineTo(x - wTop, yTop);
    ctx.lineTo(x + wTop, yTop);
    ctx.lineTo(x + wBot, yBot);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2e3440';
  ctx.fillRect(x - 13, base - 162, 26, 18);
  ctx.beginPath();
  ctx.moveTo(x - 16, base - 162);
  ctx.lineTo(x, base - 182);
  ctx.lineTo(x + 16, base - 162);
  ctx.closePath();
  ctx.fill();
  const lampOn = hour > 17 || hour < 7.5;
  ctx.fillStyle = lampOn ? '#ffe89a' : '#9fc4d4';
  ctx.fillRect(x - 8, base - 158, 16, 12);
  if (lampOn) {
    const sweep = Math.sin(t * 0.45) * 0.5;
    ctx.save();
    ctx.translate(x, base - 152);
    ctx.rotate(sweep - 0.12);
    const beam = ctx.createLinearGradient(0, 0, -430, 0);
    beam.addColorStop(0, 'rgba(255,232,150,0.4)');
    beam.addColorStop(1, 'rgba(255,232,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-430, -52);
    ctx.lineTo(-430, 58);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawGulls(ctx, t) {
  ctx.strokeStyle = 'rgba(250,250,246,0.9)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((seeded(i * 23 + 9) * 1400 + t * (16 + i * 3)) % 1450) - 80;
    const gy = 96 + seeded(i * 29) * 130 + Math.sin(t * 1.3 + i * 2) * 9;
    const flap = Math.sin(t * 6 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

// The sea: a gradient body, a sun glitter path, moving wave lines, the
// seabed shelf, shingle shallows on the left and kelp beds in the middle.
export function drawSea(ctx, hour, weather, t) {
  const pal = paletteAt(hour);
  const grad = ctx.createLinearGradient(0, HORIZON, 0, 720);
  grad.addColorStop(0, pal.sea);
  grad.addColorStop(0.35, pal.deep);
  grad.addColorStop(1, '#0a2c40');
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, 1280, 720 - HORIZON);

  // sun glitter
  const dayF = (hour - 6) / 14;
  const sunX = 150 + dayF * 980;
  ctx.fillStyle = 'rgba(255,236,180,0.5)';
  for (let i = 0; i < 46; i++) {
    const gy = HORIZON + 8 + seeded(i * 37) * 150;
    const spread = 26 + (gy - HORIZON) * 0.55;
    const gx = sunX + (seeded(i * 41 + 3) - 0.5) * spread * 2 + Math.sin(t * 2 + i) * 5;
    const w = 10 + seeded(i * 43) * 30 * (0.4 + (gy - HORIZON) / 160);
    ctx.globalAlpha = 0.14 + 0.3 * Math.abs(Math.sin(t * 1.8 + i * 2.3));
    ctx.fillRect(gx - w / 2, gy, w, 2.6);
  }
  ctx.globalAlpha = 1;

  // wave lines
  const rough = weather === 'gust' ? 2.2 : weather === 'rain' ? 1.3 : 1;
  ctx.strokeStyle = 'rgba(230,246,250,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const wy = HORIZON + 16 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const yy = wy + Math.sin(x * 0.02 + t * (1.4 + row * 0.16) + row * 1.7) * 2.6 * rough;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.5 - row * 0.055;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawSeabed(ctx, t);
  drawKelpBeds(ctx, t, weather);
}

function drawSeabed(ctx, t) {
  ctx.fillStyle = '#8a7a56';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 646);
  ctx.bezierCurveTo(240, 624, 420, 652, 640, 676);
  ctx.bezierCurveTo(880, 700, 1080, 692, 1280, 678);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,60,80,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 646);
  ctx.bezierCurveTo(240, 624, 420, 652, 640, 676);
  ctx.bezierCurveTo(880, 700, 1080, 692, 1280, 678);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();
  // shingle stones in the shallows
  for (let i = 0; i < 60; i++) {
    const sx = seeded(i * 53) * 460;
    const sy = 640 + seeded(i * 59) * 66;
    ctx.fillStyle = i % 3 ? 'rgba(190,178,150,0.8)' : 'rgba(140,132,116,0.9)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 5 + seeded(i) * 9, 3 + seeded(i * 2) * 4, seeded(i * 3), 0, Math.PI * 2);
    ctx.fill();
  }
  // a sunken rowing boat in the deep corner, home to pout
  ctx.save();
  ctx.translate(1096, 688);
  ctx.rotate(0.1);
  ctx.fillStyle = '#3d4a42';
  ctx.beginPath();
  ctx.moveTo(-86, 0);
  ctx.quadraticCurveTo(0, 30, 88, -4);
  ctx.lineTo(70, -18);
  ctx.quadraticCurveTo(0, 2, -66, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,220,200,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-66, -14);
  ctx.quadraticCurveTo(0, 2, 70, -18);
  ctx.stroke();
  ctx.restore();
  void t;
}

function drawKelpBeds(ctx, t, weather) {
  const sway = weather === 'gust' ? 15 : 8;
  for (let bed = 0; bed < 3; bed++) {
    const baseX = 648 + bed * 118;
    for (let i = 0; i < 7; i++) {
      const x = baseX + seeded(bed * 71 + i * 7) * 78;
      const hgt = 92 + seeded(bed * 73 + i * 11) * 96;
      const baseY = 700 - seeded(bed * 79 + i) * 18;
      ctx.strokeStyle = i % 2 ? 'rgba(38,110,74,0.85)' : 'rgba(24,86,58,0.9)';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.bezierCurveTo(
        x + Math.sin(t * 0.9 + i + bed) * sway * 0.4, baseY - hgt * 0.4,
        x - Math.sin(t * 0.8 + i * 1.3) * sway * 0.6, baseY - hgt * 0.72,
        x + Math.sin(t * 1.05 + i * 1.7 + bed * 2) * sway, baseY - hgt,
      );
      ctx.stroke();
      // kelp leaves
      ctx.fillStyle = 'rgba(52,132,88,0.8)';
      for (let leaf = 1; leaf <= 3; leaf++) {
        const f = leaf / 3.6;
        const lx = x + Math.sin(t * 0.95 + i + leaf) * sway * f;
        const ly = baseY - hgt * f;
        ctx.beginPath();
        ctx.ellipse(lx + 9, ly, 13, 5.5, -0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// The Ninth Bell buoy: red hull, a frame, and the bell that rings at dusk.
export function drawBellBuoy(ctx, t, ringPulse = 0) {
  const x = 1046;
  const bob = Math.sin(t * 1.25) * 4.5;
  const y = HORIZON + 34 + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.25 + 0.6) * 0.055);
  ctx.fillStyle = '#a83a34';
  ctx.beginPath();
  ctx.moveTo(-40, 6);
  ctx.lineTo(40, 6);
  ctx.lineTo(27, 30);
  ctx.lineTo(-27, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0e6d4';
  ctx.fillRect(-40, 0, 80, 8);
  ctx.strokeStyle = '#5a3a30';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(0, -52);
  ctx.lineTo(24, 0);
  ctx.stroke();
  // the bell itself
  const swing = Math.sin(t * 1.25) * 0.16 + ringPulse * Math.sin(t * 14) * 0.3;
  ctx.save();
  ctx.translate(0, -46);
  ctx.rotate(swing);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(-13, 18);
  ctx.bezierCurveTo(-12, 2, -7, -8, 0, -10);
  ctx.bezierCurveTo(7, -8, 12, 2, 13, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-15, 17, 30, 5);
  ctx.fillStyle = '#8a6d14';
  ctx.beginPath();
  ctx.arc(0, 26, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // ripple rings
  ctx.strokeStyle = 'rgba(235,248,252,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = 46 + ((t * 22 + i * 26) % 78);
    ctx.globalAlpha = Math.max(0, 0.5 - r / 170);
    ctx.beginPath();
    ctx.ellipse(x, HORIZON + 62, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The pier: planks, posts with rope, crates, a bucket, spot signposts.
export function drawPier(ctx, spots, activeSpot, t) {
  // posts into the water
  for (let x = 40; x <= 760; x += 90) {
    ctx.fillStyle = '#4c3826';
    ctx.fillRect(x, DECK_Y + 8, 15, 132);
    ctx.fillStyle = 'rgba(30,70,80,0.55)';
    ctx.fillRect(x, DECK_Y + 74, 15, 66);
  }
  // deck
  ctx.fillStyle = '#7d5c3c';
  ctx.fillRect(0, DECK_Y, 792, 17);
  ctx.fillStyle = '#93714a';
  ctx.fillRect(0, DECK_Y, 792, 6);
  ctx.strokeStyle = 'rgba(60,40,22,0.55)';
  ctx.lineWidth = 2;
  for (let x = 26; x < 792; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x, DECK_Y + 1);
    ctx.lineTo(x - 7, DECK_Y + 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(0, DECK_Y + 17, 792, 9);
  // rope rail at the pier root
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(6, DECK_Y - 42);
  ctx.quadraticCurveTo(90, DECK_Y - 24, 176, DECK_Y - 42);
  ctx.stroke();
  for (const px of [6, 176]) {
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(px - 4, DECK_Y - 46, 8, 46);
  }
  // crates, barrel and the catch bucket
  drawCrate(ctx, 96, DECK_Y - 38, 38);
  drawCrate(ctx, 132, DECK_Y - 30, 30);
  ctx.fillStyle = '#6a4c30';
  roundRect(ctx, 196, DECK_Y - 42, 34, 42, 7);
  ctx.fill();
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(196, DECK_Y - 30);
  ctx.lineTo(230, DECK_Y - 30);
  ctx.moveTo(196, DECK_Y - 12);
  ctx.lineTo(230, DECK_Y - 12);
  ctx.stroke();
  // spot signposts
  spots.forEach((spot, i) => {
    const x = spot.pierX;
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(x - 58, DECK_Y - 58, 6, 58);
    const active = i === activeSpot;
    ctx.fillStyle = active ? '#f6df9e' : 'rgba(240,230,205,0.92)';
    roundRect(ctx, x - 118, DECK_Y - 92, 122, 36, 7);
    ctx.fill();
    ctx.strokeStyle = active ? '#b8860b' : '#8a6a42';
    ctx.lineWidth = active ? 3.5 : 2;
    roundRect(ctx, x - 118, DECK_Y - 92, 122, 36, 7);
    ctx.stroke();
    ctx.fillStyle = '#4c3826';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.name, x - 57, DECK_Y - 69);
    if (active) {
      ctx.fillStyle = '#b8860b';
      const bounce = Math.sin(t * 4) * 3;
      ctx.beginPath();
      ctx.moveTo(x - 65, DECK_Y - 108 + bounce);
      ctx.lineTo(x - 49, DECK_Y - 108 + bounce);
      ctx.lineTo(x - 57, DECK_Y - 97 + bounce);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawCrate(ctx, x, y, s) {
  ctx.fillStyle = '#a37c4e';
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = '#6e5132';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, s, s);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + s, y + s);
  ctx.moveTo(x + s, y);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

// The angler in the yellow oilskin coat. rodAngle and bend describe the rod;
// reelSpin turns the reel handle; castSwing 0..1 throws the cast.
export function drawAngler(ctx, x, opts) {
  const { t, rodAngle, bend, reelSpin, castSwing, straining } = opts;
  const feetY = DECK_Y;
  const lean = straining ? -0.1 : 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);
  // boots and legs
  ctx.fillStyle = '#33414e';
  ctx.fillRect(-13, -52, 11, 44);
  ctx.fillRect(3, -52, 11, 44);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(-16, -11, 17, 11);
  ctx.fillRect(2, -11, 17, 11);
  // yellow coat
  const coatGrad = ctx.createLinearGradient(0, -128, 0, -44);
  coatGrad.addColorStop(0, '#f2c230');
  coatGrad.addColorStop(1, '#dd9c1e');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-19, -46);
  ctx.bezierCurveTo(-23, -92, -16, -118, -6, -126);
  ctx.lineTo(15, -126);
  ctx.bezierCurveTo(24, -108, 23, -74, 19, -46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,10,0.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(4, -124);
  ctx.lineTo(4, -48);
  ctx.stroke();
  ctx.fillStyle = '#8c5f0e';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(4, -108 + i * 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // head, sou'wester hat, beard
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(5, -140, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9c2b4';
  ctx.beginPath();
  ctx.arc(10, -128, 11, 0.15, Math.PI * 0.95);
  ctx.fill();
  ctx.fillStyle = '#e0aa1e';
  ctx.beginPath();
  ctx.ellipse(3, -150, 27, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3, -152, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(15, -141, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // scarf
  ctx.fillStyle = '#a83a34';
  ctx.fillRect(-8, -128, 27, 9);
  ctx.beginPath();
  const flutter = Math.sin(t * 3.2) * 4;
  ctx.moveTo(-8, -122);
  ctx.quadraticCurveTo(-26, -116 + flutter, -30, -96 + flutter);
  ctx.lineTo(-16, -96);
  ctx.quadraticCurveTo(-14, -110, -6, -116);
  ctx.closePath();
  ctx.fill();

  // arms + rod: hands grip at (26,-104); rod points along rodAngle
  const handX = 27;
  const handY = -103;
  ctx.strokeStyle = '#e8ae22';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -116);
  ctx.quadraticCurveTo(30, -108, handX + 8, handY + 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -108);
  ctx.quadraticCurveTo(20, -92, handX - 6, handY + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(handX + 8, handY + 2, 6.5, 0, Math.PI * 2);
  ctx.arc(handX - 6, handY + 12, 6.5, 0, Math.PI * 2);
  ctx.fill();

  const rodLen = 218;
  const swing = castSwing ? Math.sin(castSwing * Math.PI) * -0.85 : 0;
  const ang = rodAngle + swing;
  const tipX = handX + Math.cos(ang) * rodLen;
  const tipY = handY + Math.sin(ang) * rodLen;
  const ctrlX = handX + Math.cos(ang) * rodLen * 0.55;
  const ctrlY = handY + Math.sin(ang) * rodLen * 0.55 + bend * 66;
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(ang) * 26, handY - Math.sin(ang) * 26 + 8);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  // reel with spinning handle
  const reelX = handX + Math.cos(ang) * 34;
  const reelY = handY + Math.sin(ang) * 34 + 13;
  ctx.fillStyle = '#39434e';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d4da';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#39434e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(reelX, reelY);
  ctx.lineTo(reelX + Math.cos(reelSpin) * 15, reelY + Math.sin(reelSpin) * 15);
  ctx.stroke();
  ctx.fillStyle = '#a83a34';
  ctx.beginPath();
  ctx.arc(reelX + Math.cos(reelSpin) * 15, reelY + Math.sin(reelSpin) * 15, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // rod tip in world space, for the line
  const cosL = Math.cos(lean);
  const sinL = Math.sin(lean);
  return {
    tipX: x + tipX * cosL - tipY * sinL,
    tipY: feetY + tipX * sinL + tipY * cosL,
    handX: x + handX,
    handY: feetY + handY,
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function drawRain(ctx, t, count = 130) {
  ctx.strokeStyle = 'rgba(200,226,240,0.55)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const rx = (seeded(i * 61) * 1400 + t * 190) % 1400 - 60;
    const ry = (seeded(i * 67) * 760 + t * 620) % 760;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 17);
  }
  ctx.stroke();
  // rain rings on the water
  ctx.strokeStyle = 'rgba(220,240,248,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const rx = seeded(i * 71 + Math.floor(t * 2)) * 1280;
    const ry = HORIZON + 14 + seeded(i * 73 + Math.floor(t * 2)) * 190;
    const r = 3 + ((t * 26 + i * 7) % 13);
    ctx.globalAlpha = Math.max(0, 0.55 - r / 26);
    ctx.beginPath();
    ctx.ellipse(rx, ry, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
