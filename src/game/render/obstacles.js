import { BUBBLE, COLORS, POWERUP } from '../constants.js';
import { layoutBubble } from '../bubbleLayout.js';
import { clamp, getObstacleBoxes, getPickupBoxes } from '../physics.js';
import {
  INK,
  TAU,
  circle,
  fillStrokeRect,
  font,
  roundRectPath,
  starPath,
} from './helpers.js';

/* ------------------------------------------------------------------ */
/* Speech bubbles                                                      */
/* ------------------------------------------------------------------ */

const HEADER_H = 17;
const FOOTER_H = 14;
const HEADER_RULE = 2.5;

function traceTail(ctx, tail, offsetX = 0, offsetY = 0) {
  const half = tail.baseWidth / 2;
  const overlap = 4; // tuck the tail base inside the body to hide the seam
  ctx.beginPath();
  ctx.moveTo(tail.baseX - half + offsetX, tail.baseY + overlap + offsetY);
  ctx.lineTo(tail.tipX + offsetX, tail.tipY + offsetY);
  ctx.lineTo(tail.baseX + half + offsetX, tail.baseY + overlap + offsetY);
  ctx.closePath();
}

function drawBubbleFooter(ctx, body, lane, accent) {
  const x = body.x + 4;
  const w = body.w - 8;
  const h = FOOTER_H;
  const y = body.y + body.h - 4 - h;

  ctx.fillStyle = INK;
  ctx.fillRect(x, y, w, h);

  const label = lane === 'ground' ? 'JUMP' : 'DUCK';
  ctx.font = font(800, 8.5);
  const textW = ctx.measureText(label).width;
  const triW = 7;
  const gap = 4;
  const total = triW + gap + textW;
  const startX = x + w / 2 - total / 2;
  const cy = y + h / 2 + 0.5;

  // Tiny direction triangle + label.
  ctx.beginPath();
  if (lane === 'ground') {
    ctx.moveTo(startX + triW / 2, cy - 4);
    ctx.lineTo(startX + triW, cy + 3);
    ctx.lineTo(startX, cy + 3);
  } else {
    ctx.moveTo(startX, cy - 3.5);
    ctx.lineTo(startX + triW, cy - 3.5);
    ctx.lineTo(startX + triW / 2, cy + 3.5);
  }
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, startX + triW + gap, cy);
}

function drawBubbleHeader(ctx, body, speaker, accent, fatal) {
  const x = body.x + 4;
  const w = body.w - 8;
  const y = body.y + 4;
  const h = HEADER_H;

  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, h);

  // Black rule separating the header from the quote text.
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + h, w, HEADER_RULE);

  // Speaker name tag.
  const label = speaker || 'RELATIVE';
  ctx.font = font(800, 9);
  const textW = ctx.measureText(label).width;
  const badgeW = Math.min(w - 12, textW + 14);
  const badgeH = 13;
  const bx = x + 5;
  const by = y + (h - badgeH) / 2;

  ctx.fillStyle = INK;
  ctx.fillRect(bx, by, badgeW, badgeH);
  ctx.fillStyle = fatal ? COLORS.paper : accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + badgeW / 2, by + badgeH / 2 + 0.6, badgeW - 6);

  // Decorative ticks on the right of the header.
  const rightX = x + w - 9;
  ctx.fillStyle = INK;
  ctx.fillRect(rightX, by + 3, 4, 7);
  ctx.fillRect(rightX - 6, by + 3, 2.5, 7);
}

/**
 * Draw one relative's speech bubble (and its hard shadow, tail, badges).
 * Reads obstacle positioning from physics.getObstacleBoxes so the art and hitbox
 * can never drift apart.
 */
export function drawObstacle(ctx, engine, obstacle, view) {
  const { body, tail } = getObstacleBoxes(obstacle, view);
  const labelText = obstacle.shortLabel || obstacle.quote;
  const layout = layoutBubble(
    labelText,
    obstacle.lane,
    obstacle.maxWidth ?? view.bubbleMaxW,
    {
      fontSize: BUBBLE.LABEL_FONT_SIZE,
      lineHeight: BUBBLE.LABEL_LINE_HEIGHT,
    },
  );
  const fatal =
    obstacle.isFatal && (engine.phase === 'dying' || engine.phase === 'gameover');

  const laneAccent = obstacle.lane === 'ground' ? COLORS.lime : COLORS.crimson;
  const accent = fatal ? COLORS.crimson : laneAccent;
  const fill = fatal
    ? COLORS.crimson
    : obstacle.lane === 'ground'
      ? COLORS.white
      : COLORS.cream;
  const inkColor = fatal ? COLORS.paper : INK;
  const borderColor = fatal ? COLORS.crimson : INK;
  const shadow = BUBBLE.SHADOW_OFFSET;

  ctx.save();

  // Fatal bubbles rattle in place during the hitstop freeze-frame.
  if (fatal) {
    ctx.translate(
      Math.sin(engine.clock * 88) * 1.8,
      Math.cos(engine.clock * 72) * 1.3,
    );
  }

  // Hard offset shadow: one flat silhouette behind body + tail.
  ctx.fillStyle = fatal ? INK : INK;
  traceTail(ctx, tail, shadow, shadow);
  ctx.fill();
  ctx.fillRect(body.x + shadow, body.y + shadow, body.w, body.h);

  // Tail first; the body fill tucks over the tail base.
  traceTail(ctx, tail);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  // Body.
  ctx.fillStyle = fill;
  ctx.fillRect(body.x, body.y, body.w, body.h);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = fatal ? 5 : 4;
  ctx.strokeRect(body.x, body.y, body.w, body.h);

  drawBubbleHeader(ctx, body, obstacle.speaker, accent, fatal);
  drawBubbleFooter(ctx, body, obstacle.lane, accent);

  // Short, high-contrast label text, sized for fast reading mid-jump.
  const textTop = body.y + 4 + HEADER_H + HEADER_RULE;
  const textBottom = body.y + body.h - 4 - FOOTER_H;
  const blockH = layout.lines.length * layout.lineHeight;
  const firstCenterY = textTop + (textBottom - textTop - blockH) / 2 + layout.lineHeight / 2;

  ctx.font = font(800, layout.fontSize);
  ctx.fillStyle = inkColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cx = body.x + body.w / 2;
  for (let i = 0; i < layout.lines.length; i += 1) {
    ctx.fillText(
      layout.lines[i],
      cx,
      firstCenterY + i * layout.lineHeight,
      body.w - layout.padX * 2 + 2,
    );
  }

  ctx.restore();
}

export function drawObstacles(ctx, engine, view) {
  for (let i = 0; i < engine.obstacles.length; i += 1) {
    drawObstacle(ctx, engine, engine.obstacles[i], view);
  }
}

/* ------------------------------------------------------------------ */
/* Chai + samosa shield pickup                                         */
/* ------------------------------------------------------------------ */

function drawChaiGlass(ctx) {
  // Cutting-chai glass: white glass, milky tea, steam.
  ctx.save();
  ctx.translate(-8.5, 0.5);

  // Steam wisps.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.5, -14.5);
  ctx.quadraticCurveTo(-4.5, -16.5, -2.5, -18.5);
  ctx.moveTo(1.5, -14.5);
  ctx.quadraticCurveTo(3.5, -16.5, 1.5, -18.5);
  ctx.stroke();

  // Glass silhouette.
  ctx.beginPath();
  ctx.moveTo(-6.2, -11.5);
  ctx.lineTo(5.4, -11.5);
  ctx.lineTo(3.4, 11.5);
  ctx.lineTo(-4.4, 11.5);
  ctx.closePath();
  ctx.fillStyle = COLORS.white;
  ctx.fill();

  // Milky tea inside.
  ctx.beginPath();
  ctx.moveTo(-4.9, -4.2);
  ctx.lineTo(4.1, -4.2);
  ctx.lineTo(2.6, 9.8);
  ctx.lineTo(-3.6, 9.8);
  ctx.closePath();
  ctx.fillStyle = COLORS.tea;
  ctx.fill();

  // Tea highlight.
  ctx.fillStyle = COLORS.cream;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(-3.2, -1.5, 1.8, 8.5);
  ctx.globalAlpha = 1;

  // Glass rim + outline.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6.2, -11.5);
  ctx.lineTo(5.4, -11.5);
  ctx.lineTo(3.4, 11.5);
  ctx.lineTo(-4.4, 11.5);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-5.8, -8.6);
  ctx.lineTo(5, -8.6);
  ctx.stroke();

  ctx.restore();
}

function drawSamosa(ctx) {
  ctx.save();
  ctx.translate(8.8, 2.2);

  // Pastry triangle.
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.lineTo(9.4, 8.2);
  ctx.lineTo(-9.4, 8.2);
  ctx.closePath();
  ctx.fillStyle = COLORS.samosa;
  ctx.fill();

  // Golden highlight facet.
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.lineTo(-4.6, 1);
  ctx.lineTo(1.8, 2.2);
  ctx.closePath();
  ctx.fillStyle = '#F0BE58';
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.lineTo(9.4, 8.2);
  ctx.lineTo(-9.4, 8.2);
  ctx.closePath();
  ctx.stroke();

  // Crimped edge seam.
  ctx.strokeStyle = COLORS.samosaDark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-6.2, 4.6);
  ctx.lineTo(6.2, 4.6);
  ctx.stroke();

  // Little filling dots.
  ctx.fillStyle = COLORS.samosaDark;
  circle(ctx, -2.4, 0.6, 1.1, COLORS.samosaDark);
  circle(ctx, 2.2, 1.2, 1.1, COLORS.samosaDark);
  circle(ctx, 0, -4.5, 1, COLORS.samosaDark);

  ctx.restore();
}

export function drawPickup(ctx, engine, view, pickup) {
  const { visual, hitbox } = getPickupBoxes(pickup, view);
  const cx = visual.x + visual.w / 2;
  const cy =
    visual.y +
    visual.h / 2 +
    Math.sin(engine.clock * 3.2 + pickup.phaseOffset) * 4;
  const t = engine.clock + pickup.phaseOffset;

  // Soft floor shadow.
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(cx, view.groundY + 5, 18, 4.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Orbiting sparkles.
  for (let i = 0; i < 4; i += 1) {
    const angle = t * 1.5 + (i * TAU) / 4;
    const radius = 28 + Math.sin(t * 2.4 + i) * 2;
    const sx = cx + Math.cos(angle) * radius;
    const sy = cy + Math.sin(angle) * radius * 0.82;
    starPath(ctx, sx, sy, 5.5, 2.1, 4);
    ctx.fillStyle = i % 2 === 0 ? COLORS.gold : COLORS.white;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 2.2) * 0.07);

  // Hard shadow + lime sticker tile.
  ctx.fillStyle = INK;
  ctx.fillRect(-20 + 4, -20 + 4, 40, 40);
  fillStrokeRect(ctx, -20, -20, 40, 40, COLORS.lime, INK, 3.5);

  // Corner tape accents.
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(-17, -17, 9, 3);
  ctx.fillStyle = INK;
  ctx.fillRect(12, 14, 5, 3);

  ctx.save();
  ctx.beginPath();
  ctx.rect(-18.5, -18.5, 37, 37);
  ctx.clip();
  drawChaiGlass(ctx);
  drawSamosa(ctx);
  ctx.restore();

  ctx.restore();

  // Optional debug hitbox is handled by drawDebugOverlays via getPickupBoxes.
  void hitbox;
}

export function drawPickups(ctx, engine, view) {
  for (let i = 0; i < engine.pickups.length; i += 1) {
    drawPickup(ctx, engine, view, engine.pickups[i]);
  }
}
