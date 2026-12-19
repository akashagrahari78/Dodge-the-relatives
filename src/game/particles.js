import { CONFETTI_COLORS, COLORS } from './constants.js';

const DEFAULT_MAX = 180;

function createParticle() {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    gravity: 0,
    drag: 0,
    size: 6,
    color: COLORS.ink,
    rotation: 0,
    vr: 0,
    age: 0,
    life: 1,
    shape: 'rect',
    delay: 0,
  };
}

/**
 * Fixed-capacity particle pool. Live particles are tracked by index; dead particles
 * return to a free-index stack. At capacity the oldest particle is recycled.
 */
export class ParticleSystem {
  constructor(max = DEFAULT_MAX, rng = Math.random) {
    this.max = max;
    this.rng = rng;
    this.pool = Array.from({ length: max }, (_, index) => ({
      ...createParticle(),
      _index: index,
    }));
    this.active = [];
    this.free = Array.from({ length: max }, (_, i) => max - 1 - i);
  }

  get count() {
    return this.active.length;
  }

  reset() {
    this.active.length = 0;
    this.free.length = 0;
    for (let i = this.max - 1; i >= 0; i -= 1) this.free.push(i);
  }

  _acquire() {
    let index;
    if (this.free.length > 0) {
      index = this.free.pop();
    } else {
      // Recycle the oldest live particle so bursts never spike allocations.
      index = this.active.shift();
    }
    return this.pool[index];
  }

  _emit(config) {
    const p = this._acquire();
    p.x = config.x;
    p.y = config.y;
    p.vx = config.vx ?? 0;
    p.vy = config.vy ?? 0;
    p.gravity = config.gravity ?? 0;
    p.drag = config.drag ?? 0;
    p.size = config.size ?? 6;
    p.color = config.color ?? COLORS.ink;
    p.rotation = config.rotation ?? 0;
    p.vr = config.vr ?? 0;
    p.age = 0;
    p.life = config.life ?? 1;
    p.shape = config.shape ?? 'rect';
    p.delay = config.delay ?? 0;
    this.active.push(p._index);
    return p;
  }

  /** Jump take-off puff: small grey/paper circles kicked backward along the floor. */
  dust(x, y, count = 6, direction = -1) {
    const rng = this.rng;
    for (let i = 0; i < count; i += 1) {
      this._emit({
        x: x + (rng() - 0.5) * 18,
        y: y - rng() * 4,
        vx: direction * (20 + rng() * 70) - rng() * 20,
        vy: -(12 + rng() * 44),
        gravity: -20,
        drag: 2.6,
        size: 3 + rng() * 4,
        color: i % 2 === 0 ? COLORS.floorLine : COLORS.relativeDark,
        rotation: rng() * Math.PI,
        vr: (rng() - 0.5) * 5,
        life: 0.28 + rng() * 0.2,
        shape: 'dust',
      });
    }
  }

  /** Confetti celebration raining from the top of the logical viewport. */
  confetti(viewportW, count = 90) {
    const rng = this.rng;
    for (let i = 0; i < count; i += 1) {
      this._emit({
        x: rng() * viewportW,
        y: -12 - rng() * 80,
        vx: (rng() - 0.5) * 150,
        vy: 70 + rng() * 190,
        gravity: 190,
        drag: 0.25,
        size: 6 + rng() * 7,
        color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
        rotation: rng() * Math.PI * 2,
        vr: (rng() - 0.5) * 12,
        life: 2.4 + rng() * 1.6,
        shape: i % 5 === 0 ? 'circle' : 'rect',
        delay: rng() * 0.35,
      });
    }
  }

  /** Shield smash burst: radial paper scraps + lane-colored bits centered on the bubble. */
  burst(x, y, lane = 'ground', count = 18) {
    const rng = this.rng;
    const accent = lane === 'ground' ? COLORS.lime : COLORS.crimson;
    const palette = [accent, COLORS.paper, COLORS.ink, accent, COLORS.gold];

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
      const speed = 95 + rng() * 190;
      this._emit({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 520,
        drag: 0.9,
        size: 5 + rng() * 7,
        color: palette[Math.floor(rng() * palette.length)],
        rotation: rng() * Math.PI * 2,
        vr: (rng() - 0.5) * 16,
        life: 0.45 + rng() * 0.35,
        shape: i % 4 === 0 ? 'circle' : 'rect',
      });
    }
  }

  /** Small positive sparkle when the player grabs chai + samosa. */
  pickupSparkle(x, y, count = 10) {
    const rng = this.rng;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + rng() * 0.5;
      const speed = 50 + rng() * 70;
      this._emit({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        gravity: 120,
        drag: 1.4,
        size: 4 + rng() * 3,
        color: i % 2 === 0 ? COLORS.lime : COLORS.gold,
        rotation: rng() * Math.PI,
        vr: (rng() - 0.5) * 8,
        life: 0.35 + rng() * 0.2,
        shape: 'rect',
      });
    }
  }

  update(dt) {
    const active = this.active;
    const pool = this.pool;
    let write = 0;

    for (let read = 0; read < active.length; read += 1) {
      const index = active[read];
      const p = pool[index];

      if (p.delay > 0) {
        p.delay -= dt;
        if (p.delay > 0) {
          active[write] = index;
          write += 1;
          continue;
        }
      }

      p.age += dt;
      if (p.age >= p.life) {
        this.free.push(index);
        continue;
      }

      if (p.drag > 0) {
        const damp = Math.max(0, 1 - p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;

      active[write] = index;
      write += 1;
    }

    active.length = write;
  }
}
