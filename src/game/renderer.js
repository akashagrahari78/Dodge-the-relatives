import { COLORS, VIEW } from './constants.js';
import { drawBackdrop, drawEnvironmentFront } from './render/environment.js';
import { drawPickups, drawObstacles } from './render/obstacles.js';
import { drawStudent } from './render/student.js';
import {
  drawDebugOverlays,
  drawParticles,
  drawScreenEffects,
} from './render/effects.js';

function computeShake(engine) {
  if (engine.shakeTime <= 0 || engine.shakeMagnitude <= 0) return { x: 0, y: 0 };
  const ratio = engine.shakeTime / Math.max(0.001, engine.shakeDuration);
  const amp = engine.shakeMagnitude * ratio * ratio;
  return {
    x: Math.sin(engine.clock * 93) * amp,
    y: Math.cos(engine.clock * 71) * amp * 0.62,
  };
}

/**
 * Draw one frame in fixed logical world units (view.W x view.H). DPR + fit scale
 * are folded into the canvas transform and the fixed world is centred in the
 * viewport with paper letterboxing when the aspect ratios differ.
 */
export function renderGame(ctx, engine, view) {
  const canvas = engine.canvas;
  const dpr = Math.min(VIEW.MAX_DPR, Math.max(1, engine.dpr || 1));
  const scale = dpr * view.u;
  const offsetX = Number(view.offsetX) || 0;
  const offsetY = Number(view.offsetY) || 0;
  const letterboxed = offsetX > 0.01 || offsetY > 0.01;

  // Clear the full backing store, then paint letterbox bars outside the world.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Switch to fixed-world design units, centred inside the viewport.
  ctx.setTransform(scale, 0, 0, scale, offsetX * scale, offsetY * scale);
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.setLineDash([]);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, view.W, view.H);
  ctx.clip();

  // Base coat: covers any sliver exposed by screen shake at the world edges.
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, view.W, view.H);
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, view.groundY, view.W, view.H - view.groundY + 14);

  const shake = computeShake(engine);

  ctx.save();
  ctx.translate(shake.x, shake.y);

  // Layered scene: parallax background -> floor + plum cake table -> actors.
  drawBackdrop(ctx, engine, view);
  drawEnvironmentFront(ctx, engine, view);

  drawPickups(ctx, engine, view);
  drawObstacles(ctx, engine, view);
  drawStudent(ctx, engine, view);
  drawParticles(ctx, engine);
  drawDebugOverlays(ctx, engine, view);

  ctx.restore();

  // Screen-space overlays stay steady while the world shakes.
  drawScreenEffects(ctx, engine, view);

  // Crisp neo-brutalist frame when the world does not fill the viewport.
  if (letterboxed) {
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, view.W - 4, view.H - 4);
  }

  ctx.restore();
}

export default renderGame;
