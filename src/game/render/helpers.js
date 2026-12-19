import { COLORS, FONT_STACK } from '../constants.js';

export const TAU = Math.PI * 2;
export const INK = COLORS.ink;

export const font = (weight, size) => `${weight} ${size}px ${FONT_STACK}`;

export function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

export function fillStrokeRect(ctx, x, y, w, h, fill, stroke = INK, lineWidth = 3) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, w, h);
  }
}

export function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function circle(ctx, cx, cy, r, fill, stroke = null, lineWidth = 0) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function starPath(ctx, cx, cy, outer, inner, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Scene-relative vertical anchors shared by background elements. */
export function sceneMetrics(view) {
  const lightY = Math.min(350, Math.max(88, view.groundY - 470));
  return { lightY, winTop: lightY + 66 };
}

/** Small black smartphone glyph for shield/pickup badges. */
export function drawPhoneIcon(ctx, cx, cy, scale, color = INK, screenColor = COLORS.lime) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  roundRectPath(ctx, -4.2, -6.8, 8.4, 13.6, 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = screenColor;
  ctx.fillRect(-2.6, -4.4, 5.2, 6.8);
  circle(ctx, 0, 4.6, 0.9, screenColor);
  ctx.restore();
}
