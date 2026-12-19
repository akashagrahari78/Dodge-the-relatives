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

function measureTextWidth(text, ctx, fontSize = BUBBLE.TEXT_FONT_SIZE) {
  if (ctx) {
    ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
    const measured = ctx.measureText(text).width;
    if (Number.isFinite(measured) && measured > 0) return measured;
  }
  // Deterministic fallback for Node tests or a missing 2D context.
  return text.length * fontSize * BUBBLE.CHAR_ADVANCE_RATIO;
}

function splitLongWord(word, maxWidth, ctx, fontSize) {
  const parts = [];
  let chunk = '';
  for (const char of word) {
    const next = chunk + char;
    if (chunk && measureTextWidth(next, ctx, fontSize) > maxWidth) {
      parts.push(chunk);
      chunk = char;
    } else {
      chunk = next;
    }
  }
  if (chunk) parts.push(chunk);
  return parts;
}

function wrapText(text, maxWidth, ctx, fontSize) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;

    if (measureTextWidth(candidate, ctx, fontSize) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    }

    if (measureTextWidth(word, ctx, fontSize) <= maxWidth) {
      current = word;
    } else {
      const parts = splitLongWord(word, maxWidth, ctx, fontSize);
      for (let i = 0; i < parts.length - 1; i += 1) lines.push(parts[i]);
      current = parts[parts.length - 1] ?? '';
    }
  }

  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function clampLines(lines, maxLines) {
  if (lines.length <= maxLines) return lines;
  return [
    ...lines.slice(0, maxLines - 1),
    lines.slice(maxLines - 1).join(' '),
  ];
}

/**
 * @param {string} text
 * @param {'ground'|'overhead'} lane
 * @param {number} bubbleMaxW maximum bubble body width in design units
 * @param {{ fontSize?: number, lineHeight?: number, maxLines?: number }} [options]
 */
export function layoutBubble(
  text,
  lane = 'ground',
  bubbleMaxW = BUBBLE.MAX_WIDTH,
  options = {},
) {
  const fontSize = options.fontSize ?? BUBBLE.TEXT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? BUBBLE.TEXT_LINE_HEIGHT;
  const maxLines = options.maxLines ?? BUBBLE.MAX_LINES;

  const safeMaxW = Math.max(
    BUBBLE.MIN_WIDTH,
    Math.min(BUBBLE.MAX_WIDTH, Math.floor(bubbleMaxW * 10) / 10),
  );
  const key = `${cacheEpoch}|bubble|${Math.round(safeMaxW * 10)}|${lane}|${fontSize}|${lineHeight}|${maxLines}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const ctx = getProbeContext();
  const maxTextWidth = Math.max(40, safeMaxW - BUBBLE.PAD_X * 2);
  const lines = clampLines(
    wrapText(text, maxTextWidth, ctx, fontSize),
    maxLines,
  );

  let maxLineWidth = 0;
  for (const line of lines) {
    maxLineWidth = Math.max(maxLineWidth, measureTextWidth(line, ctx, fontSize));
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
    fontSize,
    lineHeight,
    padX: BUBBLE.PAD_X,
    padY: BUBBLE.PAD_Y,
  });

  cache.set(key, layout);
  return layout;
}

/**
 * Free-width wrapped text for canvas UI bars (such as the live chatter banner),
 * where the available width is wider than a gameplay speech bubble.
 *
 * @param {string} text
 * @param {number} maxWidth available text width in design units
 * @param {{ fontSize?: number, lineHeight?: number, maxLines?: number, keyPrefix?: string }} [options]
 */
export function layoutFreeText(text, maxWidth, options = {}) {
  const fontSize = options.fontSize ?? BUBBLE.TEXT_FONT_SIZE;
  const lineHeight = options.lineHeight ?? BUBBLE.TEXT_LINE_HEIGHT;
  const maxLines = options.maxLines ?? BUBBLE.MAX_LINES;
  const keyPrefix = options.keyPrefix ?? 'free';

  const safeMaxW = Math.max(24, Math.floor(Number(maxWidth) || 24));
  const key = `${cacheEpoch}|${keyPrefix}|${safeMaxW}|${fontSize}|${lineHeight}|${maxLines}|${text}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const ctx = getProbeContext();
  const lines = clampLines(wrapText(text, safeMaxW, ctx, fontSize), maxLines);

  let maxLineWidth = 0;
  for (const line of lines) {
    maxLineWidth = Math.max(maxLineWidth, measureTextWidth(line, ctx, fontSize));
  }

  const layout = Object.freeze({
    text,
    lines: Object.freeze(lines),
    lineCount: lines.length,
    maxWidth: safeMaxW,
    maxLineWidth,
    fontSize,
    lineHeight,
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
