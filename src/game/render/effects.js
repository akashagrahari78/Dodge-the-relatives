import { BUBBLE, COLORS, GAME, POWERUP } from '../constants.js';
import {
  clamp,
  easeOutCubic,
  getObstacleBoxes,
  getPickupBoxes,
  getPlayerBoxes,
} from '../physics.js';
import { layoutFreeText } from '../bubbleLayout.js';
import { INK, TAU, circle, fillStrokeRect, font, starPath } from './helpers.js';

/* ------------------------------------------------------------------ */
/* Pooled particles (dust, confetti, shield smash bursts, sparkles)    */
/* ------------------------------------------------------------------ */

export function drawParticles(ctx, engine) {
  const particles = engine.particles;
  if (!particles) return;
  const pool = particles.pool;
  const active = particles.active;

  for (let i = 0; i < active.length; i += 1) {
    const p = pool[active[i]];
    if (!p || p.delay > 0 || p.age >= p.life) continue;
    const alpha = clamp(1 - p.age / p.life, 0, 1);

    if (p.shape === 'dust') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.7;
      circle(ctx, p.x, p.y, p.size * (0.55 + 0.45 * alpha), p.color);
      ctx.restore();
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha * 2.2);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'circle') {
      circle(ctx, 0, 0, p.size * 0.48, p.color);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      // Confetti shard with a tiny folded highlight.
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-p.size / 2 + 1.2, -p.size * 0.32 + 1.2, p.size * 0.3, 1.5);
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Overtime + speed-up banners                                         */
/* ------------------------------------------------------------------ */

function drawHazardStripes(ctx, x, y, w, h, color, phase) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  const step = 16;
  const shift = phase % step;
  for (let sx = x - h - step + shift; sx < x + w + step; sx += step) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + h, y);
    ctx.lineTo(sx + h + step / 2, y);
    ctx.lineTo(sx + step / 2, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawOvertimeBanner(ctx, engine, view, chatter = null) {
  if (engine.bannerTime <= 0) return;

  const total = 1.6;
  const elapsed = total - engine.bannerTime;
  let slide = 1;
  if (elapsed < 0.24) slide = easeOutCubic(elapsed / 0.24);
  else if (engine.bannerTime < 0.3) slide = clamp(engine.bannerTime / 0.3, 0, 1);

  const W = Math.min(view.W - 36, 372);
  const H = 86;
  const x = (view.W - W) / 2;
  const naturalY = Math.min(156, Math.max(74, view.H * 0.17));
  // Keep the pinned chatter bar readable during the overtime entrance.
  const baseY = chatter ? Math.max(naturalY, chatter.bottom + 10) : naturalY;
  const y = baseY - (1 - slide) * (H + baseY + 26);

  // Hard shadow.
  ctx.fillStyle = INK;
  ctx.fillRect(x + 7, y + 7, W, H);

  // Card.
  fillStrokeRect(ctx, x, y, W, H, COLORS.lime, INK, 4.5);

  // Hazard tape top + bottom.
  drawHazardStripes(ctx, x + 4.5, y + 4.5, W - 9, 8, INK, engine.clock * 60);
  drawHazardStripes(ctx, x + 4.5, y + H - 12.5, W - 9, 8, INK, -engine.clock * 60);

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Headline.
  ctx.font = font(800, 30);
  ctx.fillText('OVERTIME!', x + W / 2, y + 35, W - 28);

  // Divider.
  ctx.fillRect(x + 18, y + 54, W - 36, 2.5);

  // Subtitle.
  ctx.font = font(700, 10.5);
  ctx.fillText('2× POINTS // RASGULLA TABLE AHEAD', x + W / 2, y + 69, W - 26);

  // Corner sparkles.
  const tw = 0.5 + 0.5 * Math.sin(engine.clock * 10);
  starPath(ctx, x + 15, y + 33, 6 + tw * 2, 2.2, 4);
  ctx.fillStyle = COLORS.crimson;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  starPath(ctx, x + W - 15, y + 33, 6 + (1 - tw) * 2, 2.2, 4);
  ctx.fillStyle = COLORS.crimson;
  ctx.fill();
  ctx.stroke();
}

function drawLevelToast(ctx, engine, view, chatter = null) {
  if (engine.bannerTime > 0.05) return;
  if (engine.levelFlash <= 0) return;

  const alpha = clamp(engine.levelFlash / 0.55, 0, 1);
  const rise = (1 - clamp(engine.levelFlash / 1.5, 0, 1)) * 8;
  const label = 'SPEED UP!';
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font(800, 11.5);
  const textW = ctx.measureText(label).width;
  const bw = textW + 28;
  const bh = 25;
  const x = (view.W - bw) / 2;
  const baseY = chatter ? chatter.bottom + 8 : 92;
  const y = baseY - rise;

  ctx.fillStyle = INK;
  ctx.fillRect(x + 3, y + 3, bw, bh);
  fillStrokeRect(ctx, x, y, bw, bh, COLORS.crimson, INK, 3);
  ctx.fillStyle = COLORS.paper;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + bw / 2, y + bh / 2 + 0.6);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Pinned live relative chatter banner                                 */
/* ------------------------------------------------------------------ */

const CHATTER_FADE_IN = 0.12;
const CHATTER_FADE_OUT = 0.22;
const CHATTER_HEADER_H = 19;
const CHATTER_PAD_X = 11;
const CHATTER_PAD_Y = 7;
const CHATTER_FONT_SIZE = 13.5;
const CHATTER_LINE_HEIGHT = 17.5;
const CHATTER_FALLBACK_HUD_BOTTOM = 86;

let hudBottomCache = { bucket: -1, bottom: 0 };
function getHudBottomCss(engine) {
  const bucket = Math.floor((Number(engine.clock) || 0) * 2);
  if (hudBottomCache.bucket === bucket && hudBottomCache.bottom > 0) {
    return hudBottomCache.bottom;
  }
  let bottom = 0;
  if (typeof document !== 'undefined') {
    const hud = document.querySelector('.hud-safe');
    if (hud) bottom = hud.getBoundingClientRect().bottom || 0;
  }
  hudBottomCache = {
    bucket,
    bottom: bottom > 0 ? bottom : CHATTER_FALLBACK_HUD_BOTTOM,
  };
  return hudBottomCache.bottom;
}

/**
 * Geometry + text layout for the pinned "Live Relative Chatter" bar. It sits
 * just below the HTML HUD (measured in CSS px, then converted into design
 * units) and never scrolls with the world.
 */
function getChatterLayout(engine, view) {
  const chatter = engine.chatter;
  if (!chatter || engine.phase !== 'playing') return null;

  const duration = Math.max(0.1, Number(chatter.duration) || GAME.CHATTER_DURATION);
  const elapsed = engine.clock - chatter.startedAt;
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= duration) return null;

  const fadeIn = clamp(elapsed / CHATTER_FADE_IN, 0, 1);
  const fadeOut = clamp((duration - elapsed) / CHATTER_FADE_OUT, 0, 1);
  const alpha = Math.min(fadeIn, fadeOut);
  if (alpha <= 0) return null;

  const w = Math.max(160, Math.min(view.W - 24, 396));
  const speaker = String(chatter.speaker || 'RELATIVE').toUpperCase();
  const quoteLine = `${speaker} // "${chatter.text}"`;
  const textLayout = layoutFreeText(quoteLine, w - CHATTER_PAD_X * 2, {
    fontSize: CHATTER_FONT_SIZE,
    lineHeight: CHATTER_LINE_HEIGHT,
    maxLines: 3,
    keyPrefix: 'chatter',
  });
  const bodyH = CHATTER_PAD_Y * 2 + textLayout.lineCount * textLayout.lineHeight;
  const h = CHATTER_HEADER_H + bodyH;
  const x = Math.round((view.W - w) / 2);
  const hudUnits = Math.max(0.5, Number(view.u) || 1);
  const offsetY = Number(view.offsetY) || 0;
  const y = Math.round(
    Math.max(60, (getHudBottomCss(engine) + 10) / hudUnits - offsetY),
  );

  return {
    x,
    y,
    w,
    h,
    bottom: y + h,
    alpha,
    headerH: CHATTER_HEADER_H,
    padX: CHATTER_PAD_X,
    padY: CHATTER_PAD_Y,
    speaker,
    quoteLine,
    textLayout,
  };
}

function drawChatterBanner(ctx, engine, view, chatter) {
  if (!chatter) return;
  const { x, y, w, h, headerH, alpha, padX, padY, textLayout } = chatter;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Hard offset shadow first, then the paper panel + chunky ink border.
  ctx.fillStyle = INK;
  ctx.fillRect(x + 4, y + 4, w, h);
  fillStrokeRect(ctx, x, y, w, h, COLORS.paper, INK, 3);

  // Ink header strip makes this read as UI chrome, never an obstacle bubble.
  const headerTop = y + 2;
  const headerInnerH = headerH - 2;
  const cy = headerTop + headerInnerH / 2;
  ctx.fillStyle = INK;
  ctx.fillRect(x + 2, headerTop, w - 4, headerInnerH);

  // Pulsing LIVE dot + title.
  const pulse = 0.72 + 0.28 * Math.abs(Math.sin(engine.clock * 6));
  circle(ctx, x + 13, cy, 2.4 + pulse * 1.2, COLORS.crimson);

  ctx.fillStyle = COLORS.lime;
  ctx.font = font(800, 8.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE RELATIVE CHATTER', x + 21, cy + 0.4);

  // Reminder that this is a pinned UI feed, not a duckable hazard.
  ctx.save();
  ctx.globalAlpha = alpha * 0.8;
  ctx.fillStyle = COLORS.paper;
  ctx.font = font(800, 7.5);
  ctx.textAlign = 'right';
  ctx.fillText("JUST FOR FUN // CAN'T HURT YOU", x + w - 9, cy + 0.4);
  ctx.restore();

  // Full joke + speaker tag: `UNCLE // "Aage kya plan hai?"`.
  ctx.font = font(800, textLayout.fontSize);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const firstCenterY = y + headerH + padY + textLayout.lineHeight / 2;
  for (let i = 0; i < textLayout.lines.length; i += 1) {
    ctx.fillText(
      textLayout.lines[i],
      x + padX,
      firstCenterY + i * textLayout.lineHeight,
      w - padX * 2 + 2,
    );
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Hit flash, smoke puffs, debug overlays                              */
/* ------------------------------------------------------------------ */

function drawHitFlash(ctx, engine, view) {
  if (engine.hitFlash <= 0) return;
  const alpha = clamp(engine.hitFlash, 0, 1);

  ctx.save();
  ctx.fillStyle = COLORS.crimson;
  ctx.globalAlpha = alpha * 0.36;
  ctx.fillRect(0, 0, view.W, view.H);

  // Chunky impact rays radiating from the player.
  const cx = view.playerX + 28;
  const cy = view.groundY - 46;
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 4;
  ctx.lineCap = 'square';
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * TAU + 0.25;
    const inner = 58 + (1 - alpha) * 26;
    const outer = inner + 30 + (i % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner * 1.1, cy + Math.sin(angle) * inner * 0.8);
    ctx.lineTo(cx + Math.cos(angle) * outer * 1.1, cy + Math.sin(angle) * outer * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

/** Floating "SMASH! +150" / "+300" comic pop for shield hits. */
export function drawFloatingBonuses(ctx, engine, view) {
  for (let i = 0; i < engine.floatingBonuses.length; i += 1) {
    const pop = engine.floatingBonuses[i];
    const p = clamp(pop.age / pop.life, 0, 1);
    if (p >= 1) continue;
    const alpha = p < 0.7 ? 1 : clamp((1 - p) / 0.3, 0, 1);
    const x = pop.x;
    const y = pop.y - easeOutCubic(p) * 44;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font(800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const scale = p < 0.16 ? 0.7 + (p / 0.16) * 0.4 : 1;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(-0.06);
    const w = ctx.measureText(pop.label).width + 18;
    const h = 26;
    ctx.fillStyle = INK;
    ctx.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
    fillStrokeRect(ctx, -w / 2, -h / 2, w, h, COLORS.lime, INK, 3);
    ctx.fillStyle = INK;
    ctx.fillText(pop.label, 0, 0.8);
    ctx.restore();
  }
}

export function drawScreenEffects(ctx, engine, view) {
  drawHitFlash(ctx, engine, view);
  drawFloatingBonuses(ctx, engine, view);
  const chatter = getChatterLayout(engine, view);
  drawLevelToast(ctx, engine, view, chatter);
  drawOvertimeBanner(ctx, engine, view, chatter);
  drawChatterBanner(ctx, engine, view, chatter);
}

export function drawDebugOverlays(ctx, engine, view) {
  if (!engine.debug) return;

  const stroke = (box, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  };

  ctx.save();
  ctx.setLineDash([]);

  const playerBoxes = getPlayerBoxes(engine.player, view);
  stroke(playerBoxes.visual, COLORS.crimson, 1.6);
  stroke(playerBoxes.hitbox, COLORS.lime, 2.2);

  for (const obstacle of engine.obstacles) {
    const boxes = getObstacleBoxes(obstacle, view);
    stroke(boxes.body, 'rgba(255,59,48,0.75)', 1.5);
    stroke(boxes.hitbox, COLORS.lime, 2.2);
  }

  for (const pickup of engine.pickups) {
    const boxes = getPickupBoxes(pickup, view);
    stroke(boxes.visual, 'rgba(255,59,48,0.75)', 1.5);
    stroke(boxes.hitbox, COLORS.lime, 2.2);
  }

  // Ground line + arrival marker.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(view.arrivalX, 0);
  ctx.lineTo(view.arrivalX, view.H);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = font(700, 10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `player hit ${Math.round(playerBoxes.hitbox.w)}x${Math.round(playerBoxes.hitbox.h)} | ` +
      `speed ${Math.round(engine.speed)}u/s | tread ${BUBBLE.OVERHEAD_HEIGHT}/${POWERUP.HIT_SIZE}`,
    8,
    view.H - 18,
  );
  ctx.restore();
}

void GAME;
