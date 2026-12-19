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
 * Draw one frame in design units (view.W x view.H). DPR + unit scale are folded into
 * the canvas transform, so every draw module works in a single consistent coordinate space.
 */
export function renderGame(ctx, engine, view) {
  const canvas = engine.canvas;
  const dpr = Math.min(VIEW.MAX_DPR, Math.max(1, engine.dpr || 1));
  const scale = dpr * view.u;

  // Clear the full backing store, then switch to design-unit coordinates.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.setLineDash([]);

  // Base coat: covers any sliver exposed by screen shake at the viewport edges.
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
}

export default renderGame;
