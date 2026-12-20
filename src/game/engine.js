import {
  BUBBLE,
  GAME,
  PLAYER,
  POWERUP,
  SPAWN,
  VIEW,
} from './constants.js';
import { QUOTE_TIERS, createShuffleBag, quoteTierIndexAt } from './quotes.js';
import { layoutBubble } from './bubbleLayout.js';
import { ParticleSystem } from './particles.js';
import { soundEngine as defaultSoundEngine } from './soundEngine.js';
import { renderGame } from './renderer.js';
import {
  aabbOverlap,
  beginJump,
  clamp,
  computeView,
  getObstacleBoxes,
  getPickupBoxes,
  getPlayerBoxes,
  getRankTitle,
  levelAt,
  minimumObstacleTimeGap,
  requiredGap,
  speedFor,
  stepJump,
} from './physics.js';

const nowMs = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

function randomRange(rng, min, max) {
  return min + (max - min) * rng();
}

/**
 * Canvas game engine. All simulation state lives here as plain mutable fields; React only
 * hears about discrete events (phase changes, game over, overtime) and throttled HUD snapshots.
 */
export class GameEngine {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {import('./input.js').InputController} [options.input]
   * @param {import('./soundEngine.js').SoundEngine} [options.sound]
   * @param {object} [options.callbacks] onHud, onGameOver, onOvertime, onPhaseChange, onShieldChange
   * @param {() => number} [options.rng]
   * @param {boolean} [options.debug]
   */
  constructor({ canvas, input = null, sound = defaultSoundEngine, callbacks = {}, rng = Math.random, debug = false }) {
    if (!canvas) throw new Error('GameEngine requires a canvas element');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('GameEngine could not acquire a 2D canvas context');

    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;
    this.sound = sound;
    this.callbacks = callbacks;
    this.rng = rng;
    this.debug =
      Boolean(debug) ||
      (typeof window !== 'undefined' &&
        typeof window.location !== 'undefined' &&
        new URLSearchParams(window.location.search).has('debug'));

    this.particles = new ParticleSystem(180, rng);

    this.phase = 'idle';
    this.paused = false;
    this.running = false;
    this.destroyed = false;
    this.rafId = null;
    this.lastTime = null;
    this.accumulator = 0;

    this.clock = 0;
    this.dpr = 1;
    this.view = computeView(800, 600);
    this.speed = 1;

    this._loop = this._loop.bind(this);
    this._resetRunState();

    this.resize(
      canvas.clientWidth || 800,
      canvas.clientHeight || 600,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    );

    if (input) input.setEnabled(false);
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */

  start() {
    if (this.running || this.destroyed) return;
    this.running = true;
    this.lastTime = nowMs();
    this.rafId = requestAnimationFrame(this._loop);
  }

  destroy() {
    this.destroyed = true;
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.input?.setEnabled(false);
  }

  resize(cssW, cssH, dpr = 1) {
    const prevView = this.view;
    const prevSpeed = this.speed > 0 ? this.speed : 1;

    const safeDpr = clamp(Number(dpr) || 1, 1, VIEW.MAX_DPR);
    this.dpr = safeDpr;

    const width = Math.max(1, Math.round(cssW * safeDpr));
    const height = Math.max(1, Math.round(cssH * safeDpr));
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;

    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : cssW;
    this.view = computeView(cssW, cssH, viewportWidth);
    const nextSpeed = speedFor(
      this.gameTime,
      this.view.playWidth,
      this.overtime,
      this.view.mobile,
    );

    // Preserve time-to-arrival for everything on screen so rotating the phone is never unfair.
    if (this.obstacles.length > 0 || this.pickups.length > 0) {
      for (const obstacle of this.obstacles) {
        const centerX = obstacle.x + obstacle.bodyW / 2;
        const tta = (centerX - prevView.arrivalX) / prevSpeed;
        obstacle.x = this.view.arrivalX + tta * nextSpeed - obstacle.bodyW / 2;
      }
      for (const pickup of this.pickups) {
        const centerX = pickup.x + POWERUP.VISUAL_SIZE / 2;
        const tta = (centerX - prevView.arrivalX) / prevSpeed;
        pickup.x = this.view.arrivalX + tta * nextSpeed - POWERUP.VISUAL_SIZE / 2;
      }
    }

    this.speed = nextSpeed;
  }

  startRun() {
    if (this.destroyed) return;

    this._resetRunState();
    this.phase = 'playing';
    this.paused = false;
    this.accumulator = 0;
    this.lastTime = nowMs();

    this.input?.reset();
    this.input?.setEnabled(true);

    this.sound?.unlock();
    this.sound?.resume();
    this.sound?.play('uiStart');

    this._emitHud(true);
    this._call('onPhaseChange', 'playing');
  }

  pause() {
    if (this.phase !== 'playing' || this.paused) return;
    this.paused = true;
    this.accumulator = 0;
    this.input?.setEnabled(false);
    this._call('onPhaseChange', 'paused');
  }

  resume() {
    if (this.phase !== 'playing' || !this.paused) return;
    this.paused = false;
    this.accumulator = 0;
    this.lastTime = nowMs();
    this.input?.reset();
    this.input?.setEnabled(true);
    this.sound?.resume();
    this._call('onPhaseChange', 'playing');
  }

  /* ------------------------------------------------------------------ */
  /* Run state                                                           */
  /* ------------------------------------------------------------------ */

  _resetRunState() {
    this.gameTime = 0;
    this.travelClock = 0;
    this.scoreFloat = 0;
    this.score = 0;
    this.overtime = false;
    this.multiplier = 1;
    this.shield = 0;
    this.smashCount = 0;
    this.level = 0;
    this.prevLevel = 0;
    this.distance = 0;

    this.player = {
      jumpOffset: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      jumpBuffer: 0,
      coyote: GAME.COYOTE_TIME,
      runPhase: 0,
    };
    this.jumpAge = 0;
    this.prevDuckHeld = false;

    this.obstacles = [];
    this.pickups = [];
    this.floatingBonuses = [];
    this.particles.reset();
    this.nextId = 1;

    this.quoteTierIndex = 0;
    this.bags = this._createQuoteBags(QUOTE_TIERS[0]);

    this.startDelay = SPAWN.START_DELAY;
    this.lastArrival = null;
    this.lastLane = null;
    this.lastKind = null;
    this.sameLaneRun = 0;
    this.nextPickupAt = POWERUP.FIRST_DUE;

    this.fatalObstacle = null;
    this.fatalQuote = '';
    this.fatalSpeaker = 'RELATIVE';
    this.fatalLane = null;
    this.gameOverEmitted = false;
    this.chatter = null;

    this.hitstop = 0;
    this.accumulator = 0;
    this.speed = speedFor(0, this.view.playWidth, false, this.view.mobile);

    this.shakeMagnitude = 0;
    this.shakeTime = 0;
    this.shakeDuration = 1;
    this.hitFlash = 0;
    this.bannerTime = 0;
    this.levelFlash = 0;

    this.hudAccumulator = 0;
  }

  _call(name, ...args) {
    const fn = this.callbacks[name];
    if (typeof fn === 'function') fn(...args);
  }

  /* ------------------------------------------------------------------ */
  /* Main loop                                                           */
  /* ------------------------------------------------------------------ */

  _loop(now) {
    if (!this.running || this.destroyed) return;
    this.rafId = requestAnimationFrame(this._loop);

    if (this.lastTime === null) this.lastTime = now;
    const elapsed = (now - this.lastTime) / 1000;
    const realDt = clamp(Number.isFinite(elapsed) ? elapsed : 0, 0, GAME.MAX_FRAME_DT);
    this.lastTime = now;

    if (!this.paused) {
      if (this.phase === 'dying') {
        // 150ms freeze-frame: the world, shake and hit flash hold while the impact lands.
        this.clock += realDt;
        this.hitstop = Math.max(0, this.hitstop - realDt);
        if (this.hitstop === 0) this._finishGameOver();
      } else if (this.phase === 'playing') {
        this.accumulator += realDt;
        let steps = 0;

        while (this.accumulator >= GAME.FIXED_DT && steps < GAME.MAX_STEPS) {
          this._update(GAME.FIXED_DT);
          this.accumulator -= GAME.FIXED_DT;
          steps += 1;
          if (this.phase !== 'playing' || this.paused) {
            this.accumulator = 0;
            break;
          }
        }
        if (steps >= GAME.MAX_STEPS) this.accumulator = 0;

        if (this.phase === 'playing' && !this.paused) {
          this._advanceEffects(realDt, true);
        }
      } else {
        this._advanceEffects(realDt, true);
        if (this.phase === 'idle') this.distance += 42 * realDt;
      }
    }

    renderGame(this.ctx, this, this.view, realDt);
  }

  _advanceEffects(realDt, includeParticles) {
    this.clock += realDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - realDt);
    }
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - realDt * 3.4);
    }
    if (this.bannerTime > 0) {
      this.bannerTime = Math.max(0, this.bannerTime - realDt);
    }
    if (this.levelFlash > 0) {
      this.levelFlash = Math.max(0, this.levelFlash - realDt);
    }
    if (includeParticles) this.particles.update(realDt);
  }

  /* ------------------------------------------------------------------ */
  /* Fixed-step gameplay update                                          */
  /* ------------------------------------------------------------------ */

  _update(dt) {
    const view = this.view;
    const input = this.input;

    this.gameTime += dt;
    this.travelClock += dt;

    if (!this.overtime && this.gameTime >= GAME.OVERTIME_AT) {
      this._enterOvertime();
    }

    this.level = levelAt(this.gameTime);
    if (this.level > this.prevLevel) {
      this.prevLevel = this.level;
      this.levelFlash = 1.5;
    }

    this.speed = speedFor(this.gameTime, view.playWidth, this.overtime, view.mobile);
    this.distance += this.speed * dt;

    this.scoreFloat += GAME.SCORE_PER_SECOND * this.multiplier * dt;
    this.score = Math.floor(this.scoreFloat);

    if (this.shield > 0) {
      this.shield = Math.max(0, this.shield - dt);
      if (this.shield === 0) {
        this._call('onShieldChange', false);
        this._emitHud(true);
      }
    }

    const jumpPressed = input ? input.consumeJumpPressed() : false;
    const swipeCancel = input ? input.consumeSwipeCancelJump() : false;
    const jumpHeld = input ? input.isJumpHeld() : false;
    const duckHeld = input ? input.isDuckHeld() : false;

    this._updatePlayer(dt, { jumpPressed, jumpHeld, duckHeld, swipeCancel });
    this.prevDuckHeld = duckHeld;

    this._maybeSpawn();

    for (let i = 0; i < this.obstacles.length; i += 1) {
      this.obstacles[i].x -= this.speed * dt;
    }
    for (let i = 0; i < this.pickups.length; i += 1) {
      this.pickups[i].x -= this.speed * dt;
    }
    this._cullOffscreen();
    this._updateFloatingBonuses(dt);

    if (this._resolveCollisions()) return;

    this.hudAccumulator += dt;
    if (this.hudAccumulator >= GAME.HUD_INTERVAL) {
      this.hudAccumulator = 0;
      this._emitHud(false);
    }
  }

  _updatePlayer(dt, { jumpPressed, jumpHeld, duckHeld, swipeCancel }) {
    const view = this.view;
    const feetX = view.playerX + PLAYER.STAND_W / 2;
    let player = this.player;

    if (jumpPressed) player.jumpBuffer = GAME.JUMP_BUFFER;
    else player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);

    // A finger that turned into a downward swipe cancels the early jump it started.
    if (swipeCancel && !player.grounded && this.jumpAge < 0.22) {
      this.player = {
        ...player,
        jumpOffset: 0,
        vy: 0,
        grounded: true,
        ducking: Boolean(duckHeld),
        jumpBuffer: 0,
        coyote: GAME.COYOTE_TIME,
      };
      this.jumpAge = 0;
      return;
    }

    let jumpedThisStep = false;
    const canJump = player.grounded || player.coyote > 0;

    if (player.jumpBuffer > 0 && canJump) {
      player = beginJump(player);
      player.jumpBuffer = 0;
      jumpedThisStep = true;
      this.jumpAge = 0;
      this.particles.dust(feetX, view.groundY, 6, -1);
      this.sound?.play('jump');
    } else if (player.grounded) {
      player = {
        ...player,
        ducking: Boolean(duckHeld),
        coyote: GAME.COYOTE_TIME,
      };
    }

    if (!jumpedThisStep && duckHeld && !this.prevDuckHeld && player.grounded) {
      this.sound?.play('duck');
    }

    if (!player.grounded) {
      const result = stepJump(player, { jumpHeld, duckHeld }, dt);
      player = result.player;
      if (result.landed) {
        this.jumpAge = 0;
        this.particles.dust(feetX, view.groundY, 5, -1);
        this.sound?.play('land');
      }
    }

    if (player.grounded) {
      player.jumpOffset = 0;
      player.vy = 0;
      player.ducking = Boolean(duckHeld);
      player.coyote = GAME.COYOTE_TIME;
      const cadence = player.ducking
        ? 6.5 + this.speed * 0.01
        : 8 + this.speed * 0.016;
      player.runPhase += cadence * dt;
    } else {
      this.jumpAge += dt;
    }

    this.player = player;
  }

  /* ------------------------------------------------------------------ */
  /* Spawning                                                            */
  /* ------------------------------------------------------------------ */

  _projectedArrival(x, width) {
    const view = this.view;
    return this.travelClock + (x + width / 2 - view.arrivalX) / Math.max(1, this.speed);
  }

  _maybeSpawn() {
    if (this.gameTime < this.startDelay) return;
    this._syncQuoteTier();

    // A due pickup takes the next spawn slot (obstacles wait while it is pending).
    if (this.gameTime >= this.nextPickupAt) {
      this._trySpawnPickup();
      return;
    }

    this._trySpawnObstacle();
  }

  _createQuoteBags(tier) {
    return {
      ground: createShuffleBag(tier.ground, this.rng),
      overhead: createShuffleBag(tier.overhead, this.rng),
    };
  }

  /** Swap in the next quote deck as the party gets more invasive. */
  _syncQuoteTier() {
    const nextIndex = quoteTierIndexAt(this.gameTime);
    if (nextIndex === this.quoteTierIndex) return;
    this.quoteTierIndex = nextIndex;
    this.bags = this._createQuoteBags(QUOTE_TIERS[nextIndex]);
  }

  _pickLane() {
    if (this.lastKind === 'obstacle' && this.sameLaneRun >= SPAWN.MAX_SAME_LANE_RUN) {
      return this.lastLane === 'ground' ? 'overhead' : 'ground';
    }
    const groundProbability = this.overtime
      ? SPAWN.OVERTIME_GROUND_PROBABILITY
      : SPAWN.GROUND_PROBABILITY;
    return this.rng() < groundProbability ? 'ground' : 'overhead';
  }

  _trySpawnPickup() {
    const view = this.view;
    const x = view.W + SPAWN.SPAWN_RIGHT_PAD;
    const width = POWERUP.VISUAL_SIZE;
    const arrival = this._projectedArrival(x, width);
    const gap = requiredGap(this.lastKind, this.lastLane, null, this.gameTime, this.overtime);

    if (this.lastKind && arrival < this.lastArrival + gap) return false;

    const pickup = {
      id: this.nextId,
      x,
      phaseOffset: this.rng() * Math.PI * 2,
    };
    this.nextId += 1;
    this.pickups.push(pickup);

    this.lastArrival = arrival;
    this.lastKind = 'pickup';
    this.lastLane = null;
    this.sameLaneRun = 0;
    this.nextPickupAt =
      this.gameTime + randomRange(this.rng, POWERUP.INTERVAL_MIN, POWERUP.INTERVAL_MAX);
    return true;
  }

  _trySpawnObstacle() {
    const view = this.view;
    const lane = this._pickLane();
    const bag = this.bags[lane];
    const quote = bag.peek();
    const shortLabel = quote.shortLabel || quote.text;
    const layout = layoutBubble(shortLabel, lane, view.bubbleMaxW, {
      fontSize: BUBBLE.LABEL_FONT_SIZE,
      lineHeight: BUBBLE.LABEL_LINE_HEIGHT,
    });

    const bodyW = layout.width;
    const bodyH =
      lane === 'ground' ? BUBBLE.GROUND_HEIGHTS[layout.lineCount] : BUBBLE.OVERHEAD_HEIGHT;
    const x = view.W + SPAWN.SPAWN_RIGHT_PAD;
    const arrival = this._projectedArrival(x, bodyW);
    const laneGap = requiredGap(this.lastKind, this.lastLane, lane, this.gameTime, this.overtime);
    // Consecutive obstacles always keep one full jump arc + recovery buffer of
    // horizontal distance (bigger on touch/mobile), even as speed ramps up.
    const airTimeGap =
      this.lastKind === 'obstacle'
        ? minimumObstacleTimeGap(this.speed, view.mobile)
        : 0;
    const gap = Math.max(laneGap, airTimeGap);

    if (this.lastKind && arrival < this.lastArrival + gap) return false;

    // Commit the peeked quote only after the spacing check passes.
    bag.next();

    const tailSign = this.rng() < 0.5 ? -1 : 1;
    const obstacle = {
      id: this.nextId,
      lane,
      quoteId: quote.id,
      quote: quote.text,
      shortLabel,
      speaker: quote.speaker,
      x,
      bodyW,
      bodyH,
      maxWidth: layout.maxWidth,
      tailOffset: lane === 'ground' ? tailSign * 8 : tailSign * 6,
      isFatal: false,
    };
    this.nextId += 1;

    this.obstacles.push(obstacle);
    this.lastArrival = arrival;
    this.sameLaneRun = this.lastKind === 'obstacle' && lane === this.lastLane ? this.sameLaneRun + 1 : 1;
    this.lastLane = lane;
    this.lastKind = 'obstacle';

    // Pin the full joke to the non-moving chatter bar so speed never hurts readability.
    this.chatter = {
      id: obstacle.id,
      text: quote.text,
      speaker: quote.speaker || 'RELATIVE',
      startedAt: this.clock,
      duration: GAME.CHATTER_DURATION,
    };
    return true;
  }

  _cullOffscreen() {
    const left = -SPAWN.OFFSCREEN_LEFT;

    let write = 0;
    for (let read = 0; read < this.obstacles.length; read += 1) {
      const obstacle = this.obstacles[read];
      if (obstacle.x + obstacle.bodyW > left) {
        this.obstacles[write] = obstacle;
        write += 1;
      }
    }
    this.obstacles.length = write;

    write = 0;
    for (let read = 0; read < this.pickups.length; read += 1) {
      const pickup = this.pickups[read];
      if (pickup.x + POWERUP.VISUAL_SIZE > left) {
        this.pickups[write] = pickup;
        write += 1;
      }
    }
    this.pickups.length = write;
  }

  /* ------------------------------------------------------------------ */
  /* Collisions + events                                                 */
  /* ------------------------------------------------------------------ */

  /** @returns {boolean} true if the run ended this step */
  _resolveCollisions() {
    const view = this.view;
    const { hitbox: playerHitbox } = getPlayerBoxes(this.player, view);

    // Pickups resolve first so a shield grabbed on the same step can save the player.
    for (let i = 0; i < this.pickups.length; ) {
      const pickup = this.pickups[i];
      const boxes = getPickupBoxes(pickup, view);
      if (aabbOverlap(playerHitbox, boxes.hitbox)) {
        this._collectPickup(boxes);
        this.pickups.splice(i, 1);
      } else {
        i += 1;
      }
    }

    for (let i = 0; i < this.obstacles.length; ) {
      const obstacle = this.obstacles[i];
      const boxes = getObstacleBoxes(obstacle, view);

      if (aabbOverlap(playerHitbox, boxes.hitbox)) {
        if (this.shield > 0) {
          this._smashObstacle(obstacle, boxes);
          this.obstacles.splice(i, 1);
          continue;
        }
        this._triggerGameOver(obstacle);
        return true;
      }
      i += 1;
    }

    return false;
  }

  _updateFloatingBonuses(dt) {
    for (let i = this.floatingBonuses.length - 1; i >= 0; i -= 1) {
      const pop = this.floatingBonuses[i];
      pop.age += dt;
      if (pop.age >= pop.life) this.floatingBonuses.splice(i, 1);
    }
  }

  _collectPickup(boxes) {
    this.shield = GAME.SHIELD_DURATION;
    this.particles.pickupSparkle(
      boxes.visual.x + boxes.visual.w / 2,
      boxes.visual.y + boxes.visual.h / 2,
      10,
    );
    this.sound?.play('pickup');
    this._call('onShieldChange', true);
    this._emitHud(true);
  }

  _smashObstacle(obstacle, boxes) {
    const bonus = GAME.SMASH_BONUS * this.multiplier;
    this.scoreFloat += bonus;
    this.score = Math.floor(this.scoreFloat);
    this.smashCount += 1;

    const burstX = boxes.body.x + boxes.body.w / 2;
    const burstY = boxes.body.y + boxes.body.h / 2;
    this.particles.burst(burstX, burstY, obstacle.lane, 18);
    this.floatingBonuses.push({
      id: obstacle.id,
      label: `CHAI SAVE! +${bonus}`,
      x: clamp(burstX, 70, this.view.W - 70),
      y: Math.max(46, boxes.body.y + 4),
      age: 0,
      life: 0.85,
    });
    this._startShake(GAME.SHAKE_SMASH, GAME.SHAKE_SMASH_TIME);
    this.sound?.play('smash');
    this._emitHud(true);
  }

  _enterOvertime() {
    this.overtime = true;
    this.multiplier = GAME.OVERTIME_MULT;
    this.speed = speedFor(this.gameTime, this.view.playWidth, true, this.view.mobile);
    this.bannerTime = 1.6;
    this.levelFlash = 0;

    this.particles.confetti(this.view.W, 90);
    this.sound?.play('overtime');
    this._call('onOvertime');
    this._emitHud(true);
  }

  _triggerGameOver(obstacle) {
    this.phase = 'dying';
    this.paused = false;
    this.accumulator = 0;
    this.hitstop = GAME.HITSTOP_DURATION;
    this.gameOverEmitted = false;

    this.fatalObstacle = obstacle;
    obstacle.isFatal = true;
    this.fatalQuote = obstacle.quote;
    this.fatalSpeaker = obstacle.speaker;
    this.fatalLane = obstacle.lane;

    this.hitFlash = 1;
    this._startShake(GAME.SHAKE_HIT, GAME.SHAKE_HIT_TIME);
    this.bannerTime = 0;
    this.levelFlash = 0;
    this.chatter = null;

    this.input?.setEnabled(false);
    this.sound?.play('hit');
    this._emitHud(true);
    this._call('onPhaseChange', 'dying');
  }

  _finishGameOver() {
    if (this.gameOverEmitted) return;
    this.gameOverEmitted = true;
    this.phase = 'gameover';

    this.input?.setEnabled(false);

    const result = this._buildResult();
    this._call('onPhaseChange', 'gameover');
    this._call('onGameOver', result);
  }

  _startShake(magnitude, duration) {
    const current = this.shakeTime > 0
      ? this.shakeMagnitude * Math.pow(this.shakeTime / this.shakeDuration, 2)
      : 0;
    if (magnitude >= current) {
      this.shakeMagnitude = magnitude;
      this.shakeDuration = duration;
      this.shakeTime = duration;
    }
  }

  _buildResult() {
    return {
      score: this.score,
      time: this.gameTime,
      fatalQuote: this.fatalQuote,
      fatalSpeaker: this.fatalSpeaker,
      lane: this.fatalLane,
      rankTitle: getRankTitle(this.gameTime),
      smashCount: this.smashCount,
      reachedCake: this.overtime,
      level: this.level,
    };
  }

  _emitHud(force = false) {
    const snapshot = {
      time: this.gameTime,
      progress: clamp(this.gameTime / GAME.OVERTIME_AT, 0, 1),
      overtime: this.overtime,
      multiplier: this.multiplier,
      score: this.score,
      shield: this.shield,
      shieldRatio: clamp(this.shield / GAME.SHIELD_DURATION, 0, 1),
      level: this.level,
      smashCount: this.smashCount,
      phase: this.phase,
    };
    void force;
    this._call('onHud', snapshot);
  }
}

export default GameEngine;
