// Twinlight celebration layer: a small canvas particle system that sits
// above the game board. Finding a difference throws a short spark burst at
// the ring; finishing a scene launches confetti and a few firework shells.
// The physics core (spawn / step / cull) is pure and importable from Node
// tests: no browser API is touched at module top level, only inside the
// Celebration class methods that a page actually calls.

export const THEMES = {
  harbor: ['#ffd166', '#ff8fa3', '#8ecae6', '#90e0a8', '#fff3b0'],
  garden: ['#ffb4a2', '#ffcdb2', '#b5838d', '#e5989b', '#ffe5d9'],
  observatory: ['#caf0f8', '#90e0ef', '#ffd60a', '#e0aaff', '#ffffff'],
  finale: ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#e0aaff'],
};

const GRAVITY = 520; // px per second squared, tuned for a 720p stage
const DRAG = 0.92; // velocity kept per 1/60s tick for confetti flutter
const MAX_PARTICLES = 900; // hard pool ceiling so a finale never janks

let nextId = 1;

/**
 * Create one particle. `rng` is injectable so tests can be deterministic;
 * in the browser it defaults to Math.random.
 */
export function makeParticle(options = {}, rng = Math.random) {
  const angle = options.angle ?? rng() * Math.PI * 2;
  const speed = options.speed ?? 60 + rng() * 180;
  const palette = options.palette ?? THEMES.finale;
  return {
    id: nextId++,
    x: options.x ?? 0,
    y: options.y ?? 0,
    vx: options.vx ?? Math.cos(angle) * speed,
    vy: options.vy ?? Math.sin(angle) * speed - (options.lift ?? 60),
    size: options.size ?? 3 + rng() * 5,
    color: options.color ?? palette[Math.floor(rng() * palette.length) % palette.length],
    shape: options.shape ?? (rng() < 0.45 ? 'rect' : 'circle'),
    rotation: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 12,
    born: options.now ?? 0,
    life: options.life ?? 0.9 + rng() * 0.9,
    gravityScale: options.gravityScale ?? 1,
    flutter: options.flutter ?? 0,
    phase: rng() * Math.PI * 2,
  };
}

/** A radial spark burst, used when a difference is found. */
export function spawnBurst(pool, x, y, options = {}, rng = Math.random) {
  const count = Math.min(options.count ?? 26, MAX_PARTICLES - pool.length);
  const palette = THEMES[options.theme] ?? THEMES.finale;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    pool.push(makeParticle({
      x, y, angle,
      speed: 70 + rng() * 210,
      lift: 40,
      size: 2.5 + rng() * 3.5,
      life: 0.55 + rng() * 0.55,
      gravityScale: 0.55,
      palette,
      now: options.now ?? 0,
    }, rng));
  }
  return pool;
}

/** Confetti raining from the top edge, used when a scene is completed. */
export function spawnConfetti(pool, width, options = {}, rng = Math.random) {
  const count = Math.min(options.count ?? 140, MAX_PARTICLES - pool.length);
  const palette = THEMES[options.theme] ?? THEMES.finale;
  for (let i = 0; i < count; i += 1) {
    pool.push(makeParticle({
      x: rng() * width,
      y: -12 - rng() * 160,
      vx: (rng() - 0.5) * 90,
      vy: 40 + rng() * 110,
      size: 5 + rng() * 6,
      shape: rng() < 0.75 ? 'rect' : 'circle',
      life: 2.4 + rng() * 1.6,
      gravityScale: 0.32,
      flutter: 46 + rng() * 70,
      palette,
      now: options.now ?? 0,
    }, rng));
  }
  return pool;
}

/** One firework shell: a bright core ring plus slower trailing embers. */
export function spawnFirework(pool, x, y, options = {}, rng = Math.random) {
  const palette = THEMES[options.theme] ?? THEMES.observatory;
  const ring = Math.min(options.count ?? 54, MAX_PARTICLES - pool.length);
  const baseHue = palette[Math.floor(rng() * palette.length) % palette.length];
  for (let i = 0; i < ring; i += 1) {
    const angle = (i / Math.max(1, ring)) * Math.PI * 2;
    const speed = 150 + rng() * 130;
    pool.push(makeParticle({
      x, y, angle, speed,
      lift: 0,
      size: 2 + rng() * 2.6,
      color: i % 5 === 0 ? '#ffffff' : baseHue,
      shape: 'circle',
      life: 1.0 + rng() * 0.7,
      gravityScale: 0.42,
      now: options.now ?? 0,
    }, rng));
  }
  const embers = Math.min(18, MAX_PARTICLES - pool.length);
  for (let i = 0; i < embers; i += 1) {
    pool.push(makeParticle({
      x: x + (rng() - 0.5) * 30,
      y: y + (rng() - 0.5) * 30,
      vx: (rng() - 0.5) * 60,
      vy: 10 + rng() * 50,
      size: 1.4 + rng() * 1.6,
      color: '#ffe9a8',
      shape: 'circle',
      life: 1.6 + rng() * 1.1,
      gravityScale: 0.18,
      now: options.now ?? 0,
    }, rng));
  }
  return pool;
}

/**
 * Advance every particle by dt seconds and drop the dead ones in place.
 * Returns the same pool array so callers can keep one reference.
 */
export function stepParticles(pool, dt, now = 0) {
  const dragFactor = Math.pow(DRAG, dt * 60);
  let write = 0;
  for (let read = 0; read < pool.length; read += 1) {
    const p = pool[read];
    const age = now - p.born;
    if (age >= p.life) continue;
    p.vy += GRAVITY * p.gravityScale * dt;
    if (p.flutter > 0) {
      p.vx += Math.sin(p.phase + age * 6.5) * p.flutter * dt;
      p.vx *= dragFactor;
      p.vy *= Math.pow(0.985, dt * 60);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.spin * dt;
    pool[write] = p;
    write += 1;
  }
  pool.length = write;
  return pool;
}

/** Opacity curve: full for most of the life, easing out at the end. */
export function particleAlpha(particle, now = 0) {
  const t = (now - particle.born) / particle.life;
  if (t <= 0) return 1;
  if (t >= 1) return 0;
  return t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38;
}

/**
 * Browser wrapper: owns an overlay canvas pinned over the viewport.
 * Honours prefers-reduced-motion by shrinking every effect to a handful
 * of slow sparks, and never intercepts pointer events.
 */
export class Celebration {
  constructor({ theme = 'finale' } = {}) {
    this.theme = theme;
    this.pool = [];
    this.canvas = null;
    this.ctx = null;
    this.raf = 0;
    this.lastTick = 0;
    this.reducedMotion = false;
    this.pendingShells = [];
    this.onResize = () => this.resize();
  }

  mount() {
    if (this.canvas || typeof document === 'undefined') return this;
    this.reducedMotion = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = document.createElement('canvas');
    canvas.id = 'celebration-layer';
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '40',
    });
    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', this.onResize);
    return this;
  }

  resize() {
    if (!this.canvas || typeof window === 'undefined') return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(window.innerWidth * ratio);
    this.canvas.height = Math.round(window.innerHeight * ratio);
    this.ratio = ratio;
  }

  setTheme(theme) {
    if (THEMES[theme]) this.theme = theme;
    return this.theme;
  }

  /** Spark burst at viewport coordinates (clientX / clientY space). */
  burst(x, y, options = {}) {
    if (!this.canvas) return;
    const now = performance.now() / 1000;
    spawnBurst(this.pool, x, y, {
      count: this.reducedMotion ? 8 : (options.count ?? 26),
      theme: options.theme ?? this.theme,
      now,
    });
    this.start();
  }

  /** Full finale: confetti rain plus staggered firework shells. */
  finale(options = {}) {
    if (!this.canvas || typeof window === 'undefined') return;
    const now = performance.now() / 1000;
    const theme = options.theme ?? 'finale';
    if (this.reducedMotion) {
      spawnBurst(this.pool, window.innerWidth / 2, window.innerHeight / 3,
        { count: 10, theme, now });
      this.start();
      return;
    }
    spawnConfetti(this.pool, window.innerWidth, { count: 150, theme, now });
    const shells = options.shells ?? 4;
    for (let i = 0; i < shells; i += 1) {
      this.pendingShells.push({
        at: now + 0.18 * i,
        x: window.innerWidth * (0.18 + 0.21 * i) + (Math.random() - 0.5) * 60,
        y: window.innerHeight * (0.22 + Math.random() * 0.2),
        theme,
      });
    }
    this.start();
  }

  start() {
    if (!this.canvas || this.raf) return;
    this.lastTick = performance.now() / 1000;
    const loop = (ms) => {
      const now = ms / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - this.lastTick));
      this.lastTick = now;
      this.pendingShells = this.pendingShells.filter((shell) => {
        if (now < shell.at) return true;
        spawnFirework(this.pool, shell.x, shell.y, { theme: shell.theme, now });
        return false;
      });
      stepParticles(this.pool, dt, now);
      this.draw(now);
      if (this.pool.length > 0 || this.pendingShells.length > 0) {
        this.raf = window.requestAnimationFrame(loop);
      } else {
        this.raf = 0;
        this.clear();
      }
    };
    this.raf = window.requestAnimationFrame(loop);
  }

  draw(now) {
    if (!this.ctx) return;
    const { ctx } = this;
    const ratio = this.ratio || 1;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width / ratio, this.canvas.height / ratio);
    for (const p of this.pool) {
      ctx.save();
      ctx.globalAlpha = particleAlpha(p, now);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      if (p.shape === 'rect') {
        // Squash the rect as it spins so confetti appears to tumble.
        const squash = Math.max(0.18, Math.abs(Math.cos(p.rotation * 1.7)));
        ctx.fillRect(-p.size / 2, (-p.size * squash) / 2, p.size, p.size * squash);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  stop() {
    if (this.raf && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.raf);
    }
    this.raf = 0;
    this.pool.length = 0;
    this.pendingShells.length = 0;
    this.clear();
  }

  destroy() {
    this.stop();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
    if (this.canvas) this.canvas.remove();
    this.canvas = null;
    this.ctx = null;
  }

  get activeCount() {
    return this.pool.length;
  }
}

/** Convenience factory used by main.js. */
export function createCelebration(options = {}) {
  return new Celebration(options).mount();
}
