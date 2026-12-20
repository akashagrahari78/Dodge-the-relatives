import { COLORS } from '../constants.js';
import { clamp, easeOutCubic, lerp } from '../physics.js';
import {
  INK,
  TAU,
  circle,
  fillStrokeRect,
  font,
  mod,
  sceneMetrics,
  starPath,
} from './helpers.js';

/* ------------------------------------------------------------------ */
/* Wall, windows, frames, wreaths                                       */
/* ------------------------------------------------------------------ */

function drawWallBase(ctx, engine, view) {
  const { W, groundY } = view;
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, W, groundY);

  // Quiet wallpaper pin-lines sliding very slowly.
  const gap = 148;
  const shift = mod(engine.distance * 0.06, gap);
  ctx.save();
  ctx.strokeStyle = COLORS.wallLine;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 12]);
  for (let x = -shift; x < W + gap; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, groundY - 46);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindow(ctx, x, y, w, h, seed) {
  ctx.fillStyle = INK;
  ctx.fillRect(x + 7, y + 7, w, h);

  fillStrokeRect(ctx, x, y, w, h, COLORS.white, INK, 4);

  const gx = x + 14;
  const gy = y + 14;
  const gw = w - 28;
  const gh = h - 28;

  ctx.save();
  ctx.beginPath();
  ctx.rect(gx, gy, gw, gh);
  ctx.clip();

  ctx.fillStyle = COLORS.night;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.fillStyle = COLORS.nightDeep;
  ctx.fillRect(gx, gy, gw, gh * 0.4);

  // Moon.
  circle(ctx, gx + gw - 34, gy + 32, 14, COLORS.gold, INK, 2.5);
  circle(ctx, gx + gw - 29, gy + 28, 3.2, COLORS.cream);
  circle(ctx, gx + gw - 38, gy + 37, 2, COLORS.cream);

  // Distant pines inside the window.
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = COLORS.pine;
  for (let k = 0; k < 3; k += 1) {
    const px = gx + 26 + k * 38 + (seed % 2) * 8;
    const base = gy + gh;
    ctx.beginPath();
    ctx.moveTo(px, base - 76 - k * 5);
    ctx.lineTo(px + 22, base - 26);
    ctx.lineTo(px - 22, base - 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, base - 50);
    ctx.lineTo(px + 30, base);
    ctx.lineTo(px - 30, base);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Deterministic snowflakes.
  ctx.fillStyle = COLORS.snow;
  for (let k = 0; k < 11; k += 1) {
    const sx = gx + 10 + ((k * 53 + seed * 17) % Math.max(1, gw - 20));
    const sy = gy + 12 + ((k * 37 + seed * 11) % Math.max(1, Math.floor(gh * 0.55)));
    ctx.fillRect(sx, sy, 4, 4);
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(gx, gy, gw, gh);

  // Mullions.
  const cx = x + w / 2;
  const cy = gy + gh / 2;
  fillStrokeRect(ctx, cx - 4, gy, 8, gh, COLORS.white, INK, 2.5);
  fillStrokeRect(ctx, gx, cy - 4, gw, 8, COLORS.white, INK, 2.5);

  // Frosty sill.
  fillStrokeRect(ctx, x - 8, y + h - 6, w + 16, 12, COLORS.white, INK, 3);
}

function drawPhotoCluster(ctx, x, y, seed) {
  const frames = [
    { dx: 0, dy: 10, w: 46, h: 58, rot: -0.05, bg: COLORS.sage },
    { dx: 58, dy: 0, w: 42, h: 52, rot: 0.035, bg: COLORS.relativeDark },
    { dx: 112, dy: 16, w: 36, h: 44, rot: -0.02, bg: COLORS.relative },
  ];

  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    ctx.save();
    ctx.translate(f.dx + f.w / 2, f.dy + f.h / 2);
    ctx.rotate(f.rot);
    ctx.fillStyle = INK;
    ctx.fillRect(-f.w / 2 + 4, -f.h / 2 + 4, f.w, f.h);
    fillStrokeRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, COLORS.cream, INK, 3.5);

    const ix = -f.w / 2 + 7;
    const iy = -f.h / 2 + 7;
    const iw = f.w - 14;
    const ih = f.h - 14;
    fillStrokeRect(ctx, ix, iy, iw, ih, f.bg, INK, 2.2);

    // Tiny relative silhouette inside each frame.
    circle(ctx, ix + iw / 2, iy + ih * 0.38, iw * 0.19, COLORS.paper, INK, 2);
    ctx.beginPath();
    ctx.moveTo(ix + iw * 0.16, iy + ih);
    ctx.quadraticCurveTo(ix + iw / 2, iy + ih * 0.56, ix + iw * 0.84, iy + ih);
    ctx.closePath();
    ctx.fillStyle = COLORS.paper;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i === 0 && seed % 2 === 0) {
      circle(ctx, ix + iw * 0.72, iy + ih * 0.24, 3.4, COLORS.crimson, INK, 1.5);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawWreath(ctx, cx, cy, radius, clock, seed) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(clock * 1.25 + seed * 0.7) * 0.035);

  circle(ctx, 0, 0, radius, null, INK, 19);
  circle(ctx, 0, 0, radius, null, COLORS.pine, 11);

  // Blocky leaves around the ring.
  for (let k = 0; k < 12; k += 1) {
    const angle = (k / 12) * TAU + 0.2;
    const lx = Math.cos(angle) * radius;
    const ly = Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = k % 3 === 0 ? COLORS.night : COLORS.pine;
    ctx.fillRect(-6.5, -3.5, 13, 7);
    ctx.restore();
  }

  // Berries + bow.
  circle(ctx, Math.cos(-0.7) * radius, Math.sin(-0.7) * radius, 3.6, COLORS.crimson, INK, 1.8);
  circle(ctx, Math.cos(0.35) * radius, Math.sin(0.35) * radius, 3.6, COLORS.gold, INK, 1.8);
  circle(ctx, Math.cos(2.6) * radius, Math.sin(2.6) * radius, 3.2, COLORS.crimson, INK, 1.8);

  ctx.fillStyle = COLORS.crimson;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, radius + 2);
  ctx.lineTo(-15, radius - 2);
  ctx.lineTo(-13, radius + 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, radius + 2);
  ctx.lineTo(15, radius - 2);
  ctx.lineTo(13, radius + 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, radius + 3, 4.6, COLORS.crimson, INK, 2.5);

  ctx.restore();
}

function drawWindowsAndDecor(ctx, engine, view) {
  const { W } = view;
  const { winTop } = sceneMetrics(view);
  const spacing = 680;
  const shift = mod(engine.distance * 0.16, spacing);

  for (let i = -1; i < Math.ceil(W / spacing) + 2; i += 1) {
    const x = shift + i * spacing - 180;
    if (x > W + 80 || x + spacing < -80) continue;
    drawWindow(ctx, x + 56, winTop, 186, 188, i);
    drawPhotoCluster(ctx, x + 292, winTop + 34, i);
    drawWreath(ctx, x + 566, winTop + 78, 27, engine.clock, i);
  }
}

/* ------------------------------------------------------------------ */
/* Pine trees                                                          */
/* ------------------------------------------------------------------ */

function drawPineTree(ctx, x, baseY, seed) {
  const topY = baseY - 204;
  const ink = INK;

  fillStrokeRect(ctx, x - 6, baseY - 34, 12, 34, COLORS.woodDark, ink, 3);

  const tiers = [
    { tip: topY + 86, base: topY + 178, half: 57 },
    { tip: topY + 42, base: topY + 132, half: 43 },
    { tip: topY + 2, base: topY + 90, half: 29 },
  ];

  for (const tier of tiers) {
    ctx.beginPath();
    ctx.moveTo(x, tier.tip);
    ctx.lineTo(x + tier.half, tier.base);
    ctx.lineTo(x - tier.half, tier.base);
    ctx.closePath();
    ctx.fillStyle = COLORS.pine;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.6;
    ctx.lineJoin = 'miter';
    ctx.stroke();

    // Single hard-edged highlight facet.
    ctx.beginPath();
    ctx.moveTo(x, tier.tip + 6);
    ctx.lineTo(x - tier.half * 0.42, tier.base - 8);
    ctx.lineTo(x - tier.half * 0.1, tier.base - 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
  }

  // Ornaments.
  const ornaments = [
    { dx: -26, frac: 0.62, color: COLORS.crimson },
    { dx: 20, frac: 0.7, color: COLORS.gold },
    { dx: -7, frac: 0.84, color: COLORS.white },
    { dx: 31, frac: 0.9, color: COLORS.lime },
    { dx: -36, frac: 0.86, color: COLORS.crimson },
  ];
  for (const o of ornaments) {
    const y = tiers[0].tip + (tiers[0].base - tiers[0].tip) * o.frac;
    circle(ctx, x + o.dx + (seed % 2) * 2, y, 3.9, o.color, ink, 1.8);
  }

  starPath(ctx, x, topY - 8, 11.5, 5.2);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawPineTrees(ctx, engine, view) {
  const spacing = 615;
  const shift = mod(engine.distance * 0.24 + 170, spacing);
  for (let x = shift - spacing; x < view.W + spacing; x += spacing) {
    drawPineTree(ctx, x + 90, view.groundY, Math.round(x));
  }
}

/* ------------------------------------------------------------------ */
/* Background relatives (non-colliding silhouettes)                    */
/* ------------------------------------------------------------------ */

function drawRelativeFigure(ctx, x, baseY, height, kind, bob, accent) {
  const ink = INK;
  const w = height * 0.36;
  const top = baseY - height + bob;
  const r = height * 0.12;
  const headCy = top + r;
  const bodyTop = headCy + r * 0.82;

  ctx.save();

  // Robe / torso trapezoid.
  ctx.beginPath();
  ctx.moveTo(x - w * 0.34, bodyTop);
  ctx.lineTo(x + w * 0.34, bodyTop);
  ctx.lineTo(x + w * 0.54, baseY);
  ctx.lineTo(x - w * 0.54, baseY);
  ctx.closePath();
  ctx.fillStyle = kind === 'uncle' ? COLORS.relativeDark : COLORS.relative;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Festive border stripe.
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(2.4, w * 0.12);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.24, bodyTop + 5);
  ctx.lineTo(x - w * 0.38, baseY - 4);
  ctx.stroke();

  // Head.
  circle(ctx, x, headCy, r, COLORS.relative, ink, 2.6);

  if (kind === 'aunty') {
    // Hair bun + hair cap.
    circle(ctx, x - r * 0.95, headCy - r * 0.28, r * 0.58, COLORS.relativeDark, ink, 2.4);
    ctx.beginPath();
    ctx.arc(x, headCy, r, Math.PI * 1.02, Math.PI * 1.95);
    ctx.closePath();
    ctx.fillStyle = COLORS.relativeDark;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Bindi dot.
    circle(ctx, x + r * 0.35, headCy - r * 0.32, 1.6, accent);
  } else if (kind === 'uncle') {
    // Turban cap.
    ctx.beginPath();
    ctx.moveTo(x - r - 2.5, headCy - r * 0.28);
    ctx.quadraticCurveTo(x, headCy - r * 2.05, x + r + 2.5, headCy - r * 0.28);
    ctx.closePath();
    ctx.fillStyle = COLORS.relativeDark;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Moustache.
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, headCy + r * 0.35);
    ctx.quadraticCurveTo(x, headCy + r * 0.12, x + r * 0.5, headCy + r * 0.35);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else {
    // Cousin: flat hair + glasses.
    ctx.beginPath();
    ctx.moveTo(x - r, headCy - r * 0.3);
    ctx.quadraticCurveTo(x, headCy - r * 1.8, x + r, headCy - r * 0.3);
    ctx.closePath();
    ctx.fillStyle = COLORS.relativeDark;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    circle(ctx, x - r * 0.35, headCy + r * 0.05, r * 0.27, null, ink, 1.8);
    circle(ctx, x + r * 0.35, headCy + r * 0.05, r * 0.27, null, ink, 1.8);
  }

  ctx.restore();
}

function drawRelativeGroup(ctx, x, baseY, index, clock) {
  const variant = mod(index, 3);
  const accents = [COLORS.pine, COLORS.crimson, COLORS.gold];
  const bob = (offset) => Math.sin(clock * 1.25 + index * 1.7 + offset) * 1.15;

  const specs =
    variant === 0
      ? [
          { dx: -38, h: 108, kind: 'aunty' },
          { dx: 2, h: 124, kind: 'uncle' },
          { dx: 42, h: 86, kind: 'cousin' },
        ]
      : variant === 1
        ? [
            { dx: -26, h: 120, kind: 'uncle' },
            { dx: 22, h: 102, kind: 'aunty' },
          ]
        : [
            { dx: -42, h: 98, kind: 'aunty' },
            { dx: 2, h: 88, kind: 'cousin' },
            { dx: 40, h: 114, kind: 'uncle' },
          ];

  for (let i = 0; i < specs.length; i += 1) {
    const s = specs[i];
    drawRelativeFigure(
      ctx,
      x + s.dx,
      baseY,
      s.h,
      s.kind,
      bob(i),
      accents[mod(index + i, accents.length)],
    );
  }
}

function drawRelatives(ctx, engine, view) {
  const spacing = 520;
  const scroll = engine.distance * 0.36;
  const first = Math.floor((scroll - 200) / spacing);
  const last = Math.ceil((scroll + view.W + 200) / spacing);

  for (let n = first; n <= last; n += 1) {
    const x = n * spacing - scroll + 90;
    drawRelativeGroup(ctx, x, view.groundY, n, engine.clock);
  }
}

/* ------------------------------------------------------------------ */
/* Wainscot, baseboard, fairy lights                                   */
/* ------------------------------------------------------------------ */

function drawWainscot(ctx, engine, view) {
  const { W, groundY } = view;
  const bandTop = groundY - 46;
  const bandHeight = 34;

  ctx.fillStyle = COLORS.wallShade;
  ctx.fillRect(0, bandTop, W, bandHeight);

  // Panel seams sliding slowly.
  const gap = 76;
  const shift = mod(engine.distance * 0.2, gap);
  ctx.save();
  ctx.strokeStyle = COLORS.wallLine;
  ctx.lineWidth = 2;
  for (let x = -shift; x < W + gap; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, bandTop + 4);
    ctx.lineTo(x, bandTop + bandHeight - 4);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, bandTop);
  ctx.lineTo(W, bandTop);
  ctx.stroke();

  fillStrokeRect(ctx, -2, groundY - 12, W + 4, 12, COLORS.white, INK, 3);
}

function drawFairyLights(ctx, engine, view) {
  const { W } = view;
  const { lightY } = sceneMetrics(view);
  const spacing = 44;
  const scroll = engine.distance * 0.12;
  const first = Math.floor((scroll - 60) / spacing);
  const last = Math.ceil((scroll + W + 60) / spacing);
  const bulbColors = [COLORS.lime, COLORS.gold, COLORS.crimson, COLORS.white];

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let k = first; k <= last; k += 1) {
    const sx = k * spacing - scroll;
    const sy = lightY + 13 + 8 * Math.sin((k * spacing) / 138 + 0.8);
    if (k === first) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  for (let k = first; k <= last; k += 1) {
    const sx = k * spacing - scroll;
    const sy = lightY + 13 + 8 * Math.sin((k * spacing) / 138 + 0.8);
    const color = bulbColors[mod(k, bulbColors.length)];
    const twinkle = 0.62 + 0.38 * Math.sin(engine.clock * 3 + k * 1.37);

    // Socket.
    fillStrokeRect(ctx, sx - 2.5, sy - 1, 5, 5, INK, null, 0);

    // Soft square glow + crisp bulb.
    ctx.globalAlpha = 0.2 * twinkle;
    ctx.fillStyle = color;
    ctx.fillRect(sx - 12, sy + 1, 24, 22);
    ctx.globalAlpha = 1;

    fillStrokeRect(ctx, sx - 5, sy + 3, 10, 12, color, INK, 2.4);

    ctx.globalAlpha = 0.75 * twinkle;
    ctx.fillStyle = COLORS.white;
    ctx.fillRect(sx - 3, sy + 5.2, 2.6, 3.6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Floor                                                               */
/* ------------------------------------------------------------------ */

function drawFloor(ctx, engine, view) {
  const { W, H, groundY } = view;
  const floorH = H - groundY;

  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, groundY, W, floorH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, groundY, W, floorH);
  ctx.clip();

  // Perspective-ish tile lines scrolling at ground speed.
  const gap = 72;
  const shift = mod(engine.distance, gap);
  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = 2;
  for (let x = -shift - gap; x < W + gap * 2; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x + 40, groundY + 14);
    ctx.lineTo(x - 10, H);
    ctx.stroke();
  }

  const hy = groundY + floorH * 0.38;
  ctx.beginPath();
  ctx.moveTo(0, hy);
  ctx.lineTo(W, hy);
  ctx.stroke();

  // Darker running ticks just below the ground line.
  const tickGap = 58;
  const tickShift = mod(engine.distance * 1.15, tickGap);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.22;
  for (let x = -tickShift; x < W + tickGap; x += tickGap) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 21);
    ctx.lineTo(x - 12, groundY + 33);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Thick ground rule.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 2);
  ctx.lineTo(W, groundY + 2);
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* Plum Cake table (approaches during 24–30s)                          */
/* ------------------------------------------------------------------ */

export function getCakeTableX(engine, view) {
  if (engine.phase === 'idle') return view.W + 280;
  const t = engine.gameTime;
  const target = view.W * 0.76;

  if (t < 24) return view.W + 250;
  if (t < 30) {
    const p = (t - 24) / 6;
    return lerp(view.W + 190, target, easeOutCubic(p));
  }
  return target - (t - 30) * engine.speed * 0.55;
}

function drawCakeTable(ctx, engine, view) {
  const x = getCakeTableX(engine, view);
  if (x < -180 || x > view.W + 180) return;

  const baseY = view.groundY + 4;
  ctx.save();
  ctx.translate(x, baseY);

  // Hard floor shadows.
  ctx.fillStyle = INK;
  ctx.fillRect(-78 + 6, -54 + 6, 156, 60);
  ctx.fillRect(-78 + 6, -72 + 6, 156, 16);

  // Legs + top slab.
  fillStrokeRect(ctx, -64, -56, 11, 62, COLORS.woodDark, INK, 3);
  fillStrokeRect(ctx, 53, -56, 11, 62, COLORS.woodDark, INK, 3);
  fillStrokeRect(ctx, -80, -74, 160, 17, COLORS.wood, INK, 4);
  fillStrokeRect(ctx, -72, -57, 144, 7, COLORS.woodDark, INK, 2.5);

  // Runner cloth.
  fillStrokeRect(ctx, -30, -64, 60, 12, COLORS.paper, INK, 2.5);
  ctx.fillStyle = COLORS.crimson;
  ctx.fillRect(-24, -62, 48, 3.5);

  // Cake stand.
  fillStrokeRect(ctx, -47, -81, 94, 8, COLORS.paper, INK, 3);
  fillStrokeRect(ctx, -7, -89, 14, 9, COLORS.paper, INK, 2.5);

  // Bottom tier.
  ctx.fillStyle = INK;
  ctx.fillRect(-36 + 4, -116 + 4, 72, 32);
  fillStrokeRect(ctx, -36, -116, 72, 32, COLORS.cake, INK, 4);
  fillStrokeRect(ctx, -34, -114, 68, 10, COLORS.icing, null, 0);
  // Icing drips.
  ctx.fillStyle = COLORS.icing;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(-28 + i * 14, -105, 5, 6 + ((i + 1) % 3) * 3);
  }
  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(-30, -98, 5, 5);
  ctx.fillRect(24, -96, 5, 5);
  circle(ctx, -10, -96, 3, COLORS.crimson, INK, 1.5);
  circle(ctx, 12, -98, 3, COLORS.crimson, INK, 1.5);

  // Top tier.
  ctx.fillStyle = INK;
  ctx.fillRect(-24 + 4, -146 + 4, 48, 30);
  fillStrokeRect(ctx, -24, -146, 48, 30, COLORS.cake, INK, 4);
  fillStrokeRect(ctx, -22, -144, 44, 9, COLORS.icing, null, 0);
  ctx.fillStyle = COLORS.icing;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(-19 + i * 11, -136, 4.5, 5 + (i % 2) * 3);
  }

  // Cherries on top.
  circle(ctx, -12, -151, 5.2, COLORS.crimson, INK, 2.5);
  circle(ctx, 0, -154, 5.6, COLORS.crimson, INK, 2.5);
  circle(ctx, 12, -151, 5.2, COLORS.crimson, INK, 2.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -159);
  ctx.lineTo(4, -166);
  ctx.stroke();
  circle(ctx, 5, -167, 3, COLORS.pine, INK, 1.5);

  // Sparkles around the cake.
  const tw = 0.5 + 0.5 * Math.sin(engine.clock * 4.2);
  ctx.globalAlpha = 0.55 + 0.45 * tw;
  starPath(ctx, -58, -130, 6.5, 2.4, 4);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  starPath(ctx, 60, -112, 5.5, 2.2, 4);
  ctx.fillStyle = COLORS.lime;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Sign.
  const signY = -206 + Math.sin(engine.clock * 2.2) * 2;
  ctx.fillStyle = INK;
  ctx.fillRect(-62 + 5, signY + 5, 124, 32);
  fillStrokeRect(ctx, -62, signY, 124, 32, COLORS.lime, INK, 4);
  ctx.fillStyle = INK;
  ctx.font = font(700, 11);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RASGULLA & CAKE', 0, signY + 16.5);

  // Pointer notch from sign to cake.
  ctx.beginPath();
  ctx.moveTo(-8, signY + 32);
  ctx.lineTo(8, signY + 32);
  ctx.lineTo(0, signY + 44);
  ctx.closePath();
  ctx.fillStyle = COLORS.lime;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Public entry                                                        */
/* ------------------------------------------------------------------ */

export function drawBackdrop(ctx, engine, view) {
  drawWallBase(ctx, engine, view);
  drawWindowsAndDecor(ctx, engine, view);
  drawPineTrees(ctx, engine, view);
  drawRelatives(ctx, engine, view);
  drawWainscot(ctx, engine, view);
  drawFairyLights(ctx, engine, view);
}

export function drawEnvironmentFront(ctx, engine, view) {
  drawFloor(ctx, engine, view);
  drawCakeTable(ctx, engine, view);
}
