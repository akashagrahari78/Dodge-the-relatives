import { COLORS, GAME, PLAYER } from '../constants.js';
import { clamp, getPlayerBoxes } from '../physics.js';
import {
  INK,
  TAU,
  circle,
  fillStrokeRect,
  font,
  roundRectPath,
} from './helpers.js';

/* ------------------------------------------------------------------ */
/* Character parts (local origin = feet center, facing right)          */
/* ------------------------------------------------------------------ */

/** Head + glasses + oversized headphones + tilted Santa hat. Origin = head center. */
function drawHead(ctx, r = 10.5, mood = 'ok') {
  // Back hair and face.
  circle(ctx, -2.2, 0, r + 1.4, COLORS.hair, INK, 3);
  circle(ctx, 1.2, 0.2, r, COLORS.skin, INK, 3);

  // Fringe peeking out under the hat.
  ctx.beginPath();
  ctx.moveTo(-r * 0.95, -r * 0.3);
  ctx.quadraticCurveTo(-r * 0.55, -r * 1.15, r * 0.25, -r * 1.02);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.7, -r * 0.35, -r * 0.22);
  ctx.closePath();
  ctx.fillStyle = COLORS.hair;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Round glasses.
  const lensR = 3.7;
  const gy = -0.2;
  circle(ctx, -2.1, gy, lensR, 'rgba(255,255,255,0.58)', INK, 2.3);
  circle(ctx, 5.5, gy, lensR, 'rgba(255,255,255,0.58)', INK, 2.3);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(1.6, gy);
  ctx.lineTo(1.8, gy);
  ctx.moveTo(-5.8, gy - 0.2);
  ctx.lineTo(-8.2, gy - 1);
  ctx.stroke();

  circle(ctx, -0.9, gy + 0.2, 1.15, INK);
  circle(ctx, 6.7, gy + 0.2, 1.15, INK);

  // Mouth: tiny flat line normally, square "oof" after a collision.
  if (mood === 'oof') {
    ctx.fillStyle = INK;
    ctx.fillRect(3, 5.2, 4.4, 2.8);
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3.4, 5.6);
    ctx.lineTo(7.4, 5.6);
    ctx.stroke();
  }

  // Oversized headphone band.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r - 3.2, 2.6);
  ctx.bezierCurveTo(-r - 2.4, -r - 6.6, r + 1.4, -r - 6.8, r + 2.8, 1.6);
  ctx.stroke();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-r + 0.4, -r + 1.6);
  ctx.quadraticCurveTo(0, -r - 7, r + 1.6, -r + 1.2);
  ctx.stroke();

  // Ear cups: near (left) and far (right), with lime pads.
  roundRectPath(ctx, -r - 6.7, -8.6, 8.4, 17.6, 2.8);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRectPath(ctx, -r - 3.8, -4.7, 2.8, 10.2, 1.2);
  ctx.fillStyle = COLORS.lime;
  ctx.fill();

  roundRectPath(ctx, r - 0.7, -7.4, 6.8, 15.2, 2.4);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRectPath(ctx, r + 1.6, -3.9, 2.3, 8.4, 1);
  ctx.fillStyle = COLORS.lime;
  ctx.fill();

  // Santa hat: crimson cone bent to the right, white fur brim, pompom.
  ctx.beginPath();
  ctx.moveTo(-10.6, -12.2);
  ctx.quadraticCurveTo(-6.5, -20.8, 7.5, -20.2);
  ctx.quadraticCurveTo(16.5, -19.2, 24.2, -11.2);
  ctx.lineTo(11.5, -9.8);
  ctx.quadraticCurveTo(1.5, -12.8, -10.6, -12.2);
  ctx.closePath();
  ctx.fillStyle = COLORS.crimson;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2.5, -15.2);
  ctx.quadraticCurveTo(10.5, -15.2, 16.5, -12.6);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  ctx.translate(-0.2, -11.8);
  ctx.rotate(-0.14);
  roundRectPath(ctx, -14, -4.2, 28.5, 8.4, 3.2);
  ctx.fillStyle = COLORS.white;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.strokeStyle = COLORS.wallLine;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-7, -1.6);
  ctx.lineTo(-7, 1.4);
  ctx.moveTo(6, -1.6);
  ctx.lineTo(6, 1.4);
  ctx.stroke();
  ctx.restore();

  circle(ctx, 25.2, -11.2, 4.9, COLORS.white, INK, 3.2);
}

function drawShoe(ctx, footX, footY) {
  roundRectPath(ctx, footX - 5, footY - 4, 15, 8.2, 3);
  ctx.fillStyle = COLORS.shoe;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.sole;
  ctx.fillRect(footX - 2, footY + 1.7, 9.8, 1.7);
  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(footX + 4.6, footY - 1.6, 3.2, 1.8);
}

function drawLeg(ctx, hipX, hipY, footX, footY, color, kneeBias) {
  const kneeX = (hipX + footX) / 2 + kneeBias;
  const kneeY = (hipY + footY) / 2 - 1.5;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12.5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  drawShoe(ctx, footX, footY);
}

function drawSleeveArm(ctx, sx, sy, hx, hy, bendX, bendY, fill) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(bendX, bendY, hx, hy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = 7.4;
  ctx.stroke();
  ctx.restore();
  circle(ctx, hx, hy, 4, COLORS.skin, INK, 2.6);
}

function drawHoodieTorso(ctx) {
  ctx.beginPath();
  ctx.moveTo(-19, -26);
  ctx.quadraticCurveTo(-23, -38, -21, -50);
  ctx.quadraticCurveTo(-19, -61, -8, -62);
  ctx.quadraticCurveTo(2, -65, 12, -61);
  ctx.quadraticCurveTo(21, -57, 21, -42);
  ctx.quadraticCurveTo(21, -32, 18, -25);
  ctx.quadraticCurveTo(4, -20, -19, -26);
  ctx.closePath();
  ctx.fillStyle = COLORS.hoodie;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Kangaroo pocket.
  ctx.beginPath();
  ctx.moveTo(-13, -35);
  ctx.lineTo(9, -35);
  ctx.lineTo(14, -26);
  ctx.lineTo(-16, -26);
  ctx.closePath();
  ctx.fillStyle = COLORS.hoodieDark;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Nerd patch on the chest.
  fillStrokeRect(ctx, -14, -53, 11, 9, COLORS.paper, INK, 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(-11.5, -50.2, 6, 1.5);
  ctx.fillRect(-11.5, -47.2, 4, 1.5);
  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(-6.2, -50.2, 1.6, 4.5);

  // Lime drawstrings.
  ctx.lineCap = 'butt';
  for (const [x1, x2] of [
    [1, 0],
    [7, 8],
  ]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(x1, -59);
    ctx.lineTo(x2, -48);
    ctx.stroke();
    ctx.strokeStyle = COLORS.lime;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(x1, -59);
    ctx.lineTo(x2, -48);
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------ */
/* Poses                                                               */
/* ------------------------------------------------------------------ */

function drawStandingStudent(ctx, { runPhase = 0, idle = false, airborne = false, clock = 0, mood = 'ok' }) {
  const stride = idle || airborne ? 0 : Math.sin(runPhase);
  const liftA = idle || airborne ? 0 : Math.max(0, Math.cos(runPhase)) * 8;
  const liftB =
    idle
      ? Math.max(0, Math.sin(clock * 2.6)) * 3.2
      : airborne
        ? 0
        : Math.max(0, -Math.cos(runPhase)) * 8;

  const bob = idle ? Math.sin(clock * 2.2) * 1.1 : airborne ? 0 : -Math.abs(Math.sin(runPhase)) * 1.6;

  let footA;
  let footB;
  if (airborne) {
    footA = { x: 10, y: -14 };
    footB = { x: -11, y: -7 };
  } else {
    footA = { x: 4 + stride * 13, y: -liftA - 2 };
    footB = { x: -4 - stride * 13, y: -liftB - 2 };
  }

  let handB;
  let handF;
  if (airborne) {
    handB = { x: -20, y: -59 };
    handF = { x: 20, y: -58 };
  } else if (idle) {
    handB = { x: -15, y: -38 + bob };
    handF = { x: 16, y: -38 + bob };
  } else {
    handB = { x: -15 + stride * 9, y: -43 + bob - Math.max(0, stride) * 2 };
    handF = { x: 16 - stride * 10, y: -43 + bob - Math.max(0, -stride) * 2 };
  }

  // Far arm sits behind the torso.
  drawSleeveArm(ctx, -9, -55 + bob, handB.x, handB.y, -14, -46 + bob, COLORS.hoodieDark);

  // Legs.
  drawLeg(ctx, -4, -27, footB.x, footB.y, COLORS.denimDark, -4);
  drawLeg(ctx, 4, -27, footA.x, footA.y, COLORS.denim, 4);

  // Upper body bobs slightly with the stride.
  ctx.save();
  ctx.translate(0, bob);

  // Hood bump behind the neck.
  ctx.beginPath();
  ctx.ellipse(-12, -57.5, 9, 10, -0.25, 0, TAU);
  ctx.fillStyle = COLORS.hoodieDark;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  drawHoodieTorso(ctx);
  drawSleeveArm(ctx, 10, -54, handF.x, handF.y - bob, 18, -42, COLORS.hoodie);

  ctx.save();
  ctx.translate(3, -69);
  drawHead(ctx, 10.5, mood);
  ctx.restore();

  ctx.restore();
}

function drawDuckingStudent(ctx, runPhase = 0, clock = 0, mood = 'ok') {
  const wobble = Math.sin(runPhase) * 2.6;

  drawLeg(ctx, -8, -15, -15 - wobble * 0.5, -2, COLORS.denimDark, -7);
  drawLeg(ctx, 2, -14, 13 + wobble, -2, COLORS.denim, 7);

  // Hood bump at the back.
  ctx.beginPath();
  ctx.ellipse(-25, -30, 8, 10, -0.3, 0, TAU);
  ctx.fillStyle = COLORS.hoodieDark;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Torso squashed forward.
  ctx.beginPath();
  ctx.moveTo(-31, -10);
  ctx.quadraticCurveTo(-35, -24, -26, -36);
  ctx.quadraticCurveTo(-16, -45, -2, -43);
  ctx.lineTo(12, -41);
  ctx.quadraticCurveTo(21, -35, 21, -22);
  ctx.quadraticCurveTo(20, -12, 11, -8);
  ctx.lineTo(-20, -7);
  ctx.closePath();
  ctx.fillStyle = COLORS.hoodie;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Pocket seam.
  ctx.beginPath();
  ctx.moveTo(-21, -20);
  ctx.quadraticCurveTo(-10, -24, 3, -19);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Trailing drawstring.
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-7, -39);
  ctx.lineTo(-14, -31);
  ctx.stroke();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-7, -39);
  ctx.lineTo(-14, -31);
  ctx.stroke();

  // Arm hugging the knees.
  drawSleeveArm(ctx, 2, -34, 25, -17, 20, -22, COLORS.hoodie);

  // Head tucked forward under the headphones + hat.
  ctx.save();
  ctx.translate(15, -29 + Math.sin(clock * 6 + runPhase * 2) * 0.7);
  ctx.rotate(0.14);
  ctx.scale(0.9, 0.9);
  drawHead(ctx, 10.5, mood);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Fake Phone Call shield                                              */
/* ------------------------------------------------------------------ */

function drawShieldRings(ctx, engine, visual) {
  const cx = visual.x + visual.w / 2;
  const cy = visual.y + visual.h / 2;
  const t = engine.clock;

  for (let i = 0; i < 3; i += 1) {
    const pad = 9 + i * 9 + Math.sin(t * 7 - i * 0.9) * 2.5;
    const w = visual.w + pad * 2;
    const h = visual.h + pad * 2;
    const x = cx - w / 2;
    const y = cy - h / 2;

    ctx.save();
    ctx.globalAlpha = (0.18 - i * 0.045) * (0.75 + 0.25 * Math.sin(t * 8 - i));
    ctx.fillStyle = COLORS.lime;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.92 - i * 0.24;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = COLORS.lime;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}

function drawShieldBadge(ctx, engine, visual) {
  const t = engine.clock;
  const cx = visual.x + visual.w / 2;
  const top = visual.y;
  const ratio = clamp(engine.shield / GAME.SHIELD_DURATION, 0, 1);

  // Callout label above the student.
  const label = 'URGENT RECRUITER CALL';
  ctx.font = font(800, 10);
  const textW = ctx.measureText(label).width;
  const bw = Math.max(142, textW + 20);
  const bh = 22;
  const bx = cx - bw / 2;
  const by = Math.max(14, top - 34);

  ctx.fillStyle = INK;
  ctx.fillRect(bx + 3, by + 3, bw, bh);
  fillStrokeRect(ctx, bx, by, bw, bh, INK, COLORS.lime, 2.6);
  ctx.fillStyle = COLORS.lime;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, by + bh / 2 + 0.5);

  // Timer bar.
  const barY = by + bh + 4;
  ctx.fillStyle = INK;
  ctx.fillRect(bx, barY, bw, 7);
  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(bx + 1.5, barY + 1.5, (bw - 3) * ratio, 4);

  // Pulsing phone badge on the shoulder.
  const pulse = 1 + 0.08 * Math.sin(t * 11);
  const px = visual.x + visual.w + 2;
  const py = top + 2;

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = INK;
  ctx.fillRect(3, 3, 24, 24);
  fillStrokeRect(ctx, 0, 0, 24, 24, COLORS.lime, INK, 3.2);

  // Smartphone glyph.
  roundRectPath(ctx, 7.4, 4.6, 9.2, 14.8, 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(9.6, 7, 4.8, 7.4);
  circle(ctx, 12, 16.8, 1.1, COLORS.lime);
  ctx.restore();

  // Ringing arcs.
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 12);
  ctx.beginPath();
  ctx.arc(px + 18, py + 12, 10, -0.7, 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + 18, py + 12, 15, -0.65, 0.65);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Public entry                                                        */
/* ------------------------------------------------------------------ */

export function drawStudent(ctx, engine, view) {
  const player = engine.player;
  const { visual } = getPlayerBoxes(player, view);
  const cx = view.playerX + PLAYER.STAND_W / 2;
  const feetY = view.groundY - player.jumpOffset;
  const hover = player.jumpOffset;

  // Ground shadow stays on the floor and shrinks with height.
  const shadowScale = clamp(1 - hover / 320, 0.45, 1);
  ctx.save();
  ctx.globalAlpha = 0.16 * shadowScale + 0.04;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(cx, view.groundY + 4, 27 * shadowScale, 6 * shadowScale, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  if (engine.shield > 0) drawShieldRings(ctx, engine, visual);

  const mood = engine.phase === 'dying' || engine.phase === 'gameover' ? 'oof' : 'ok';
  const idle = engine.phase === 'idle';

  ctx.save();
  ctx.translate(cx, feetY);

  if (player.ducking && player.grounded) {
    drawDuckingStudent(ctx, player.runPhase, engine.clock, mood);
  } else if (!player.grounded) {
    drawStandingStudent(ctx, {
      airborne: true,
      clock: engine.clock,
      mood,
    });
  } else {
    drawStandingStudent(ctx, {
      runPhase: player.runPhase,
      idle,
      airborne: false,
      clock: engine.clock,
      mood,
    });
  }

  ctx.restore();

  if (engine.shield > 0) drawShieldBadge(ctx, engine, visual);
}
