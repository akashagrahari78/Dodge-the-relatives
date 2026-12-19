/**
 * Single source of truth for gameplay tuning, design units, and the canvas palette.
 * All spatial values are design units ("u"); all time values are seconds.
 */

export const GAME = Object.freeze({
  FIXED_DT: 1 / 120,
  MAX_FRAME_DT: 0.05,
  MAX_STEPS: 6,

  GRAVITY: 1500,
  JUMP_V0: 780,
  JUMP_CUT_VY: 450,
  FAST_FALL_MULT: 1.6,
  MAX_FALL_SPEED: 1400,
  JUMP_BUFFER: 0.1,
  COYOTE_TIME: 0.08,

  HITBOX_INSET: 0.075,
  HITBOX_SCALE: 0.85,

  OVERTIME_AT: 30,
  OVERTIME_MULT: 2,
  SCORE_PER_SECOND: 100,
  SMASH_BONUS: 150,
  SHIELD_DURATION: 3.5,

  HITSTOP_DURATION: 0.15,
  HUD_INTERVAL: 0.08,
  CHATTER_DURATION: 1.5,

  SHAKE_HIT: 10,
  SHAKE_HIT_TIME: 0.25,
  SHAKE_SMASH: 7,
  SHAKE_SMASH_TIME: 0.18,
});

export const VIEW = Object.freeze({
  BASE_WIDTH: 440,
  BASE_HEIGHT: 760,
  MIN_SCALE: 0.62,
  MAX_SCALE: 1.35,
  MAX_DPR: 2.5,
  GROUND_FRACTION: 0.18,
  GROUND_MIN: 96,
  GROUND_MAX: 140,
  PLAYER_X_FRACTION: 0.2,
  PLAYER_X_MIN: 72,
  PLAYER_X_MAX: 170,
  RIGHT_MARGIN: 24,
});

export const PLAYER = Object.freeze({
  STAND_W: 56,
  STAND_H: 86,
  DUCK_W: 68,
  DUCK_H: 48,
  // Derived forgiving hitboxes (85% of the visual box, 7.5% inset per side).
  STAND_HIT_W: 47.6,
  STAND_HIT_H: 73.1,
  DUCK_HIT_W: 57.8,
  DUCK_HIT_H: 40.8,
});

export const GROUND_HEIGHTS = Object.freeze({ 1: 62, 2: 84, 3: 106 });

export const BUBBLE = Object.freeze({
  GROUND_TAIL: 12,
  GROUND_HEIGHTS,
  OVERHEAD_HEIGHT: 176,
  OVERHEAD_BOTTOM_ABOVE_GROUND: 56,
  OVERHEAD_TAIL: 16,

  TEXT_FONT_SIZE: 14,
  TEXT_LINE_HEIGHT: 18,
  LABEL_FONT_SIZE: 17,
  LABEL_LINE_HEIGHT: 20,
  PAD_X: 10,
  PAD_Y: 10,
  CHAR_ADVANCE_RATIO: 0.6,
  MIN_WIDTH: 118,
  MAX_WIDTH: 200,
  MAX_WIDTH_FRACTION: 0.38,
  MAX_LINES: 3,

  BORDER: 4,
  TAIL_BASE: 24,
  SHADOW_OFFSET: 5,
  BADGE_SIZE: 22,
  TEXT_PROBE_PAD: 4,
});

export const POWERUP = Object.freeze({
  FIRST_DUE: 7.5,
  INTERVAL_MIN: 10,
  INTERVAL_MAX: 12,
  VISUAL_SIZE: 40,
  HIT_SIZE: 48,
  HOVER_ABOVE_GROUND: 64,
});

export const SPAWN = Object.freeze({
  START_DELAY: 0.55,
  SPAWN_RIGHT_PAD: 18,
  OFFSCREEN_LEFT: 36,

  GROUND_PROBABILITY: 0.55,
  OVERTIME_GROUND_PROBABILITY: 0.5,
  MAX_SAME_LANE_RUN: 2,

  BASE_TRAVERSAL: 1.65,
  STEP_TRAVERSAL: 0.085,
  MIN_TRAVERSAL: 0.92,
  OVERTIME_TRAVERSAL: 0.86,
  LEVEL_SECONDS: 5,
  MAX_OVERLAP_TIME: 0.62,

  GAP_SAME_GROUND: 0.78,
  GAP_SAME_OVERHEAD: 0.68,
  GAP_CROSS: 1.02,
  GAP_AFTER_PICKUP: 0.95,
  GAP_SCALE_STEP: 0.035,
  GAP_SCALE_MIN: 0.78,
  GAP_OVERTIME_MULT: 0.8,
  GAP_MIN_SAME: 0.62,
  GAP_MIN_CROSS: 0.82,
});

export const COLORS = Object.freeze({
  paper: '#F8F8F5',
  ink: '#000000',
  lime: '#D4FF00',
  crimson: '#FF3B30',
  pine: '#16A34A',

  white: '#FFFFFF',
  floor: '#ECEBE2',
  floorAlt: '#E4E3D9',
  floorLine: '#CFCEC4',
  wallLine: '#DCDAD0',
  wallShade: '#F0EFE9',

  night: '#22314A',
  nightDeep: '#172338',
  nightPane: '#2E4262',
  snow: '#F8F8F5',

  skin: '#F1B28B',
  skinShade: '#D9946C',
  hair: '#2A1B12',
  hoodie: '#2D3748',
  hoodieDark: '#1F2733',
  hoodieLight: '#48586D',
  denim: '#3C5D7E',
  denimDark: '#2B435C',
  shoe: '#111111',
  sole: '#F8F8F5',

  gold: '#FFD23F',
  wood: '#C58B4E',
  woodDark: '#8C5A2B',
  cake: '#7A4A2A',
  cakeDark: '#55321C',
  icing: '#FFF8EC',
  cream: '#FFF3D6',
  tea: '#C7813F',
  samosa: '#E0A43A',
  samosaDark: '#B57A22',

  relative: '#D8D6CB',
  relativeDark: '#BDBBAF',
  sage: '#8FA98C',
  shadow: '#000000',
});

export const CONFETTI_COLORS = Object.freeze([
  COLORS.lime,
  COLORS.gold,
  COLORS.crimson,
  COLORS.pine,
  COLORS.white,
]);

export const FONT_STACK = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
