import { BUBBLE, FONT_STACK } from './constants.js';

/**
 * Canvas text wrapping + caching for speech bubbles.
 * Layouts are measured at 1:1 design units; the renderer scales them uniformly, so the
 * same cached layout is valid at every DPR and viewport size (only bubbleMaxW matters).
 */

const cache = new Map();
let cacheEpoch = 0;
let probeCtx;
let probeCtxFailed = false;

function getProbeContext() {
  if (typeof document === 'undefined' || probeCtxFailed) return null;
  if (!probeCtx) {
    try {
      probeCtx = document.createElement('canvas').getContext('2d');
    } catch {
      probeCtx = null;
    }
    if (!probeCtx) probeCtxFailed = true;
  }
  return probeCtx;
}

function measureTextWidth(text, ctx) {
  if (ctx) {
    ctx.font = `700 ${BUBBLE.TEXT_FONT_SIZE}px ${FONT_STACK}`;
    const measured = ctx.measureText(text).width;
    if (Number.isFinite(measured) && measured > 0) return measured;
  }
  // Deterministic fallback for Node tests or a missing 2D context.
  return text.length * BUBBLE.TEXT_FONT_SIZE * BUBBLE.CHAR_ADVANCE_RATIO;
}

function splitLongWord(word, maxWidth, ctx) {
  const parts = [];
  let chunk = '';
  for (const char of word) {
    const next = chunk + char;
    if (chunk && measureTextWidth(next, ctx) > maxWidth) {
      parts.push(chunk);
      chunk = char;
    } else {
      chunk = next;
    }
  }
  if (chunk) parts.push(chunk);
  return parts;
}

function wrapText(text, maxWidth, ctx) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;

    if (measureTextWidth(candidate, ctx) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    }

    if (measureTextWidth(word, ctx) <= maxWidth) {
      current = word;
    } else {
      const parts = splitLongWord(word, maxWidth, ctx);
      for (let i = 0; i < parts.length - 1; i += 1) lines.push(parts[i]);
      current = parts[parts.length - 1] ?? '';
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * @param {string} text
 * @param {'ground'|'overhead'} lane
 * @param {number} bubbleMaxW maximum bubble body width in design units
 */
export function layoutBubble(text, lane = 'ground', bubbleMaxW = BUBBLE.MAX_WIDTH) {
  const safeMaxW = Math.max(
    BUBBLE.MIN_WIDTH,
    Math.min(BUBBLE.MAX_WIDTH, Math.floor(bubbleMaxW * 10) / 10),
  );
  const key = `${cacheEpoch}|${Math.round(safeMaxW * 10)}|${lane}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const ctx = getProbeContext();
  const maxTextWidth = Math.max(40, safeMaxW - BUBBLE.PAD_X * 2);
  let lines = wrapText(text, maxTextWidth, ctx);

  // The game's quotes always fit in 3 lines; squeeze pathological input into the last line.
  if (lines.length > BUBBLE.MAX_LINES) {
    lines = [
      ...lines.slice(0, BUBBLE.MAX_LINES - 1),
      lines.slice(BUBBLE.MAX_LINES - 1).join(' '),
    ];
  }

  let maxLineWidth = 0;
  for (const line of lines) {
    maxLineWidth = Math.max(maxLineWidth, measureTextWidth(line, ctx));
  }

  const width = Math.min(
    safeMaxW,
    Math.max(
      BUBBLE.MIN_WIDTH,
      Math.ceil(maxLineWidth + BUBBLE.PAD_X * 2 + BUBBLE.TEXT_PROBE_PAD),
    ),
  );

  const layout = Object.freeze({
    text,
    lane,
    lines: Object.freeze(lines),
    lineCount: lines.length,
    width,
    maxWidth: safeMaxW,
    maxTextWidth,
    maxLineWidth,
    fontSize: BUBBLE.TEXT_FONT_SIZE,
    lineHeight: BUBBLE.TEXT_LINE_HEIGHT,
    padX: BUBBLE.PAD_X,
    padY: BUBBLE.PAD_Y,
  });

  cache.set(key, layout);
  return layout;
}

/** Call after `document.fonts.ready` or a font swap so bubbles re-measure with the real font. */
export function invalidateBubbleLayouts() {
  cache.clear();
  cacheEpoch += 1;
}

export function getBubbleLayoutCacheSize() {
  return cache.size;
}
