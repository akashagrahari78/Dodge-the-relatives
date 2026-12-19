import {
  BUBBLE,
  GAME,
  PLAYER,
  POWERUP,
  SPAWN,
  VIEW,
} from './constants.js';

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOutCubic(t) {
  const p = clamp(t, 0, 1);
  return 1 - Math.pow(1 - p, 3);
}

/* ------------------------------------------------------------------ */
/* View + responsive design units                                      */
/* ------------------------------------------------------------------ */

export function unitScale(cssW, cssH) {
  return clamp(
    Math.min(cssW / VIEW.BASE_WIDTH, cssH / VIEW.BASE_HEIGHT),
    VIEW.MIN_SCALE,
    VIEW.MAX_SCALE,
  );
}

export function computeView(cssW, cssH) {
  const safeW = Math.max(1, Number(cssW) || 1);
  const safeH = Math.max(1, Number(cssH) || 1);
  const u = unitScale(safeW, safeH);
  const W = safeW / u;
  const H = safeH / u;
  const groundY = H - clamp(H * VIEW.GROUND_FRACTION, VIEW.GROUND_MIN, VIEW.GROUND_MAX);
  const playerX = clamp(W * VIEW.PLAYER_X_FRACTION, VIEW.PLAYER_X_MIN, VIEW.PLAYER_X_MAX);
  const playWidth = Math.max(120, W - playerX - VIEW.RIGHT_MARGIN);
  const bubbleMaxW = Math.min(BUBBLE.MAX_WIDTH, W * BUBBLE.MAX_WIDTH_FRACTION);

  return {
    u,
    cssW: safeW,
    cssH: safeH,
    W,
    H,
    groundY,
    playerX,
    playWidth,
    bubbleMaxW,
    arrivalX: playerX + PLAYER.STAND_W / 2,
  };
}

/* ------------------------------------------------------------------ */
/* Forgiving hitboxes + AABB                                           */
/* ------------------------------------------------------------------ */

/** Shrink a visual rect by 15% on each axis (7.5% inset per side), keeping it centered. */
export function forgivingHitbox(visual) {
  const insetX = visual.w * GAME.HITBOX_INSET;
  const insetY = visual.h * GAME.HITBOX_INSET;
  return {
    x: visual.x + insetX,
    y: visual.y + insetY,
    w: visual.w * GAME.HITBOX_SCALE,
    h: visual.h * GAME.HITBOX_SCALE,
  };
}

export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function getPlayerBoxes(player, view) {
  const ducking = Boolean(player.ducking);
  const visualW = ducking ? PLAYER.DUCK_W : PLAYER.STAND_W;
  const visualH = ducking ? PLAYER.DUCK_H : PLAYER.STAND_H;
  // Both stances share the standing center so ducking does not slide the player.
  const centerX = view.playerX + PLAYER.STAND_W / 2;
  const visual = {
    x: centerX - visualW / 2,
    y: view.groundY - player.jumpOffset - visualH,
    w: visualW,
    h: visualH,
  };
  return { visual, hitbox: forgivingHitbox(visual) };
}

/**
 * Vertical layout for a speech bubble body + tail.
 * - Ground bubbles: tail touches the floor, body floats 12u above it.
 * - Overhead bubbles: body bottom sits 56u above the floor, tail hangs below (tail has no hitbox).
 */
export function getObstacleBoxes(obstacle, view) {
  const { x, bodyW, bodyH, lane } = obstacle;

  if (lane === 'ground') {
    const bottom = view.groundY - BUBBLE.GROUND_TAIL;
    const top = bottom - bodyH;
    const body = { x, y: top, w: bodyW, h: bodyH };
    return {
      body,
      hitbox: forgivingHitbox(body),
      tail: {
        baseX: x + bodyW / 2,
        baseY: bottom - 1,
        tipX: x + bodyW / 2 + (obstacle.tailOffset ?? 8),
        tipY: view.groundY,
        baseWidth: BUBBLE.TAIL_BASE,
      },
    };
  }

  const bottom = view.groundY - BUBBLE.OVERHEAD_BOTTOM_ABOVE_GROUND;
  const top = bottom - bodyH;
  const body = { x, y: top, w: bodyW, h: bodyH };
  return {
    body,
    hitbox: forgivingHitbox(body),
    tail: {
      baseX: x + bodyW / 2,
      baseY: bottom - 1,
      tipX: x + bodyW / 2 - (obstacle.tailOffset ?? 6),
      tipY: bottom + BUBBLE.OVERHEAD_TAIL,
      baseWidth: BUBBLE.TAIL_BASE,
    },
  };
}

/** Pickup hitbox is intentionally larger than the visual (48u vs 40u). */
export function getPickupBoxes(pickup, view) {
  const centerX = pickup.x + POWERUP.VISUAL_SIZE / 2;
  const centerY = view.groundY - POWERUP.HOVER_ABOVE_GROUND;
  const visual = {
    x: centerX - POWERUP.VISUAL_SIZE / 2,
    y: centerY - POWERUP.VISUAL_SIZE / 2,
    w: POWERUP.VISUAL_SIZE,
    h: POWERUP.VISUAL_SIZE,
  };
  return {
    visual,
    hitbox: {
      x: centerX - POWERUP.HIT_SIZE / 2,
      y: centerY - POWERUP.HIT_SIZE / 2,
      w: POWERUP.HIT_SIZE,
      h: POWERUP.HIT_SIZE,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Jump, gravity, fast-fall                                            */
/* ------------------------------------------------------------------ */

export function jumpApex(velocity = GAME.JUMP_V0, gravity = GAME.GRAVITY) {
  return (velocity * velocity) / (2 * gravity);
}

export function fullAirtime(velocity = GAME.JUMP_V0, gravity = GAME.GRAVITY) {
  return (2 * velocity) / gravity;
}

/** Seconds a full jump spends at or above `height` design units. */
export function timeAboveHeight(height, velocity = GAME.JUMP_V0, gravity = GAME.GRAVITY) {
  const inner = velocity * velocity - 2 * gravity * height;
  if (inner <= 0) return 0;
  return (2 * Math.sqrt(inner)) / gravity;
}

export function beginJump(player) {
  return {
    ...player,
    jumpOffset: 0,
    vy: -GAME.JUMP_V0,
    grounded: false,
    ducking: false,
    coyote: 0,
  };
}

/**
 * Advance vertical motion by dt. While airborne, holding duck applies 1.6x gravity;
 * releasing jump early clamps upward velocity to JUMP_CUT_VY. On landing, ducking
 * immediately reflects whether duck is still held.
 */
export function stepJump(player, { jumpHeld = false, duckHeld = false } = {}, dt) {
  if (player.grounded) {
    return {
      player: {
        ...player,
        jumpOffset: 0,
        vy: 0,
        grounded: true,
        ducking: Boolean(duckHeld),
      },
      landed: false,
      tookOff: false,
    };
  }

  let vy = player.vy;
  if (!jumpHeld && vy < -GAME.JUMP_CUT_VY) {
    vy = -GAME.JUMP_CUT_VY;
  }

  const gravity = GAME.GRAVITY * (duckHeld ? GAME.FAST_FALL_MULT : 1);
  vy = Math.min(GAME.MAX_FALL_SPEED, vy + gravity * dt);

  // vy is negative while rising, so offset grows as offset -= vy * dt.
  let jumpOffset = player.jumpOffset - vy * dt;

  if (jumpOffset <= 0 && vy > 0) {
    return {
      player: {
        ...player,
        jumpOffset: 0,
        vy: 0,
        grounded: true,
        ducking: Boolean(duckHeld),
        coyote: GAME.COYOTE_TIME,
      },
      landed: true,
      tookOff: false,
    };
  }

  if (jumpOffset < 0) jumpOffset = 0;

  return {
    player: {
      ...player,
      jumpOffset,
      vy,
      grounded: false,
      // In the air the player always presents the standing hitbox; duck is fast-fall only.
      ducking: false,
      coyote: Math.max(0, player.coyote - dt),
    },
    landed: false,
    tookOff: false,
  };
}

/* ------------------------------------------------------------------ */
/* Difficulty, speed, spacing                                          */
/* ------------------------------------------------------------------ */

export function levelAt(gameTime) {
  return Math.floor(Math.max(0, gameTime) / SPAWN.LEVEL_SECONDS);
}

export function traversalTimeAt(gameTime, overtime = false) {
  const base = Math.max(
    SPAWN.MIN_TRAVERSAL,
    SPAWN.BASE_TRAVERSAL - SPAWN.STEP_TRAVERSAL * levelAt(gameTime),
  );
  return overtime ? Math.min(base, SPAWN.OVERTIME_TRAVERSAL) : base;
}

/** Minimum speed so the widest bubble + player hitbox cannot overlap for longer than MAX_OVERLAP_TIME. */
export function overlapFloorSpeed() {
  const widestHit = BUBBLE.MAX_WIDTH * GAME.HITBOX_SCALE;
  return (widestHit + PLAYER.STAND_HIT_W) / SPAWN.MAX_OVERLAP_TIME;
}

export function speedFor(gameTime, playWidth, overtime = false) {
  const progression = Math.max(1, playWidth) / traversalTimeAt(gameTime, overtime);
  return Math.max(progression, overlapFloorSpeed());
}

export function overlapDurationFor(bubbleWidth, speed) {
  return ((bubbleWidth * GAME.HITBOX_SCALE) + PLAYER.STAND_HIT_W) / Math.max(1, speed);
}

export function gapScaleAt(gameTime, overtime = false) {
  let scale = Math.max(
    SPAWN.GAP_SCALE_MIN,
    1 - SPAWN.GAP_SCALE_STEP * levelAt(gameTime),
  );
  if (overtime) scale *= SPAWN.GAP_OVERTIME_MULT;
  return scale;
}

/**
 * Minimum time between the world-arrival of two spawned entities.
 * prevKind: 'obstacle' | 'pickup' | null. prevLane/nextLane: 'ground' | 'overhead'.
 */
export function requiredGap(prevKind, prevLane, nextLane, gameTime, overtime = false) {
  if (!prevKind) return 0;
  const scale = gapScaleAt(gameTime, overtime);

  if (prevKind === 'pickup') {
    return Math.max(SPAWN.GAP_MIN_CROSS, SPAWN.GAP_AFTER_PICKUP * scale);
  }

  if (prevLane === nextLane) {
    const base = prevLane === 'ground' ? SPAWN.GAP_SAME_GROUND : SPAWN.GAP_SAME_OVERHEAD;
    return Math.max(SPAWN.GAP_MIN_SAME, base * scale);
  }

  return Math.max(SPAWN.GAP_MIN_CROSS, SPAWN.GAP_CROSS * scale);
}

/* ------------------------------------------------------------------ */
/* Jump clearance helpers + rank                                       */
/* ------------------------------------------------------------------ */

/** Jump offset required for the player's hitbox bottom to clear a ground bubble of bodyH. */
export function requiredJumpOffsetForGround(bodyH) {
  const bubbleHitboxTopAboveGround =
    BUBBLE.GROUND_TAIL + bodyH * (GAME.HITBOX_SCALE + GAME.HITBOX_INSET);
  return bubbleHitboxTopAboveGround - PLAYER.STAND_H * GAME.HITBOX_INSET;
}

export function getRankTitle(seconds) {
  if (seconds < 10) return 'Trapped in the Corner';
  if (seconds < 20) return 'Polite Smile & Nod';
  if (seconds < 30) return 'Kitchen Escape Artist';
  return 'Certified Plum Cake Champion';
}

export function rankDescriptor(title) {
  switch (title) {
    case 'Trapped in the Corner':
      return 'Aunty spotted you before you could reach the snacks.';
    case 'Polite Smile & Nod':
      return 'You mastered the head-tilt. The relatives want more.';
    case 'Kitchen Escape Artist':
      return 'So close to the plum cake you could smell the icing.';
    default:
      return 'The plum cake is yours. The relatives remain undefeated.';
  }
}
