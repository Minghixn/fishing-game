// Brinewick Ledger — fish portraiture. Every species is drawn from code:
// a body shape (slim, deep, flat, eel, ray, seahorse, bell…), its own colours,
// fins, stripes or spots, and a tail that beats while it fights or flops on
// the pier. `size` is the body length in pixels; the fish faces +x.

function bodyPath(ctx, shape, L, H) {
  ctx.beginPath();
  if (shape === 'flat' || shape === 'ray') {
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.28, -H * 0.62, L * 0.18, -H * 0.58, L * 0.5, -H * 0.06);
    ctx.bezierCurveTo(L * 0.3, H * 0.42, -L * 0.2, H * 0.55, -L * 0.5, 0);
  } else if (shape === 'eel') {
    ctx.moveTo(-L * 0.52, H * 0.1);
    ctx.bezierCurveTo(-L * 0.2, -H * 0.5, L * 0.22, -H * 0.42, L * 0.5, -H * 0.12);
    ctx.bezierCurveTo(L * 0.52, H * 0.22, L * 0.1, H * 0.4, -L * 0.2, H * 0.34);
    ctx.bezierCurveTo(-L * 0.42, H * 0.3, -L * 0.54, H * 0.22, -L * 0.52, H * 0.1);
  } else if (shape === 'deep' || shape === 'bell') {
    ctx.moveTo(-L * 0.46, 0);
    ctx.bezierCurveTo(-L * 0.34, -H * 0.66, L * 0.08, -H * 0.72, L * 0.38, -H * 0.3);
    ctx.bezierCurveTo(L * 0.54, -H * 0.08, L * 0.54, H * 0.14, L * 0.36, H * 0.34);
    ctx.bezierCurveTo(L * 0.02, H * 0.7, -L * 0.36, H * 0.62, -L * 0.46, 0);
  } else if (shape === 'stubby') {
    ctx.moveTo(-L * 0.44, -H * 0.05);
    ctx.bezierCurveTo(-L * 0.3, -H * 0.55, L * 0.2, -H * 0.6, L * 0.46, -H * 0.22);
    ctx.bezierCurveTo(L * 0.56, H * 0.1, L * 0.34, H * 0.48, -L * 0.05, H * 0.5);
    ctx.bezierCurveTo(-L * 0.34, H * 0.46, -L * 0.5, H * 0.22, -L * 0.44, -H * 0.05);
  } else { // slim / torpedo
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.26, -H * 0.52, L * 0.2, -H * 0.5, L * 0.5, -H * 0.08);
    ctx.bezierCurveTo(L * 0.52, H * 0.14, L * 0.18, H * 0.48, -L * 0.24, H * 0.44);
    ctx.bezierCurveTo(-L * 0.42, H * 0.34, -L * 0.52, H * 0.16, -L * 0.5, 0);
  }
  ctx.closePath();
}

function drawTail(ctx, sp, L, H, wag) {
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  const tx = -L * 0.44;
  const spread = sp.shape === 'eel' ? H * 0.3 : H * 0.52;
  ctx.moveTo(tx, 0);
  ctx.quadraticCurveTo(tx - L * 0.13, -spread + wag, tx - L * 0.21, -spread * 1.02 + wag * 1.4);
  ctx.quadraticCurveTo(tx - L * 0.11, wag * 0.6, tx - L * 0.21, spread * 1.02 + wag * 1.4);
  ctx.quadraticCurveTo(tx - L * 0.13, spread + wag, tx, 0);
  ctx.fill();
  if (sp.shape === 'ray') { // a ray's whip tail
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(2, L * 0.02);
    ctx.beginPath();
    ctx.moveTo(-L * 0.44, H * 0.05);
    ctx.quadraticCurveTo(-L * 0.8, H * 0.3 + wag, -L * 1.05, H * 0.12 + wag * 1.6);
    ctx.stroke();
  }
}

function drawMarkings(ctx, sp, L, H) {
  ctx.save();
  bodyPath(ctx, sp.shape, L, H);
  ctx.clip();
  if (sp.id === 'mullet' || sp.id === 'salmon' || sp.id === 'pout') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.42, -H * 0.3 + i * H * 0.17, L * 0.85, H * 0.05);
  }
  if (sp.id === 'wrasse' || sp.id === 'bream' || sp.id === 'opal') {
    ctx.fillStyle = 'rgba(60,30,10,0.28)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.36 + i * L * 0.16, -H * 0.7, L * 0.055, H * 1.4);
  }
  if (sp.id === 'dab' || sp.id === 'ray' || sp.id === 'goby' || sp.id === 'stargazer') {
    ctx.fillStyle = 'rgba(40,30,50,0.3)';
    const spots = [[-0.3, -0.18], [-0.08, 0.12], [0.14, -0.24], [0.3, 0.08], [-0.18, 0.28], [0.02, -0.05]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx * L, fy * H, L * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (sp.id === 'ninth') { // bell bands and a bright rim
    ctx.fillStyle = 'rgba(255,246,200,0.75)';
    ctx.fillRect(-L * 0.05, -H * 0.75, L * 0.07, H * 1.5);
    ctx.fillRect(L * 0.16, -H * 0.75, L * 0.045, H * 1.5);
  }
  if (sp.id === 'conger') {
    ctx.fillStyle = 'rgba(220,235,220,0.25)';
    for (let i = 0; i < 7; i++) ctx.fillRect(-L * 0.44 + i * L * 0.13, -H * 0.5, L * 0.03, H);
  }
  // pale belly
  ctx.fillStyle = sp.belly;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(L * 0.02, H * 0.52, L * 0.46, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSeahorse(ctx, sp, L, H, wag) {
  ctx.strokeStyle = sp.body;
  ctx.lineCap = 'round';
  ctx.lineWidth = H * 0.34;
  ctx.beginPath();
  ctx.moveTo(L * 0.28, -H * 0.42);
  ctx.bezierCurveTo(L * 0.05, -H * 0.2, -L * 0.05, H * 0.05, L * 0.08, H * 0.3);
  ctx.bezierCurveTo(L * 0.18, H * 0.5, -L * 0.12, H * 0.58, -L * 0.2, H * 0.4);
  ctx.stroke();
  ctx.lineWidth = H * 0.2;
  ctx.beginPath(); // snout
  ctx.moveTo(L * 0.3, -H * 0.44);
  ctx.lineTo(L * 0.52, -H * 0.38);
  ctx.stroke();
  ctx.fillStyle = sp.fin; // coronet + fluttering back fin
  ctx.beginPath();
  ctx.moveTo(L * 0.14, -H * 0.52);
  ctx.lineTo(L * 0.24, -H * 0.78);
  ctx.lineTo(L * 0.36, -H * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(-L * 0.14, -H * 0.02 + wag * 0.4, L * 0.16, H * 0.24, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(L * 0.3, -H * 0.48, Math.max(2, L * 0.035), 0, Math.PI * 2);
  ctx.fill();
}

// Draw one fish centred at (x, y). opts: flip, wag (tail phase), ghost (a
// dark underwater silhouette), alpha.
export function drawFish(ctx, sp, x, y, size, opts = {}) {
  const { flip = false, wag = 0, ghost = false, alpha = 1, tilt = 0 } = opts;
  const L = size;
  const H = size * (sp.shape === 'deep' || sp.shape === 'bell' ? 0.72 : sp.shape === 'flat' || sp.shape === 'ray' ? 0.5 : sp.shape === 'eel' ? 0.34 : 0.46);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const wagPx = Math.sin(wag) * L * 0.06;
  if (ghost) {
    ctx.fillStyle = 'rgba(10,34,48,0.55)';
    drawTail(ctx, { ...sp, fin: 'rgba(10,34,48,0.55)' }, L, H, wagPx);
    bodyPath(ctx, sp.shape, L, H);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (sp.shape === 'horse') {
    drawSeahorse(ctx, sp, L, H * 1.5, wagPx);
    ctx.restore();
    return;
  }
  drawTail(ctx, sp, L, H, wagPx);
  // dorsal fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.24, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.0, -H * 0.52, -L * 0.22, -H * 0.42);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -H * 0.6, 0, H * 0.6);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, sp.shape, L, H);
  ctx.fill();
  drawMarkings(ctx, sp, L, H);
  // pectoral fin, beating
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.ellipse(L * 0.08, H * 0.22, L * 0.16, H * 0.2, 0.7 + Math.sin(wag * 1.7) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  // gill curve
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.5, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.22, 0, H * 0.42, -1.1, 1.1);
  ctx.stroke();
  // eye — stargazers carry theirs on top
  const eyeY = sp.id === 'stargazer' ? -H * 0.42 : -H * 0.14;
  ctx.fillStyle = '#fdfdf8';
  ctx.beginPath();
  ctx.arc(L * 0.34, eyeY, Math.max(2.5, L * 0.05), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16242e';
  ctx.beginPath();
  ctx.arc(L * 0.355, eyeY, Math.max(1.4, L * 0.028), 0, Math.PI * 2);
  ctx.fill();
  // mouth
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = Math.max(1.5, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.47, H * 0.08, L * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

// A little rarity sparkle halo for rare and legendary catches.
export function drawRaritySparkles(ctx, x, y, size, t, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.9;
    const r = size * (0.62 + 0.14 * Math.sin(t * 3 + i * 1.7));
    const sx = x + Math.cos(a) * r;
    const sy = y + Math.sin(a) * r * 0.55;
    const s = 3 + 2.4 * Math.abs(Math.sin(t * 4 + i));
    ctx.beginPath();
    ctx.moveTo(sx, sy - s);
    ctx.lineTo(sx + s * 0.32, sy - s * 0.32);
    ctx.lineTo(sx + s, sy);
    ctx.lineTo(sx + s * 0.32, sy + s * 0.32);
    ctx.lineTo(sx, sy + s);
    ctx.lineTo(sx - s * 0.32, sy + s * 0.32);
    ctx.lineTo(sx - s, sy);
    ctx.lineTo(sx - s * 0.32, sy - s * 0.32);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
