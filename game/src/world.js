// Lumen Drift — the world: ship, wisps, void eels, waves, scoring and death.
// One job: given a direction each frame, advance the simulation one step.
// Nothing here touches the canvas or the DOM, so the same step runs the live
// game and the deterministic autopilot that stages the screenshots.
import { COLORS, EEL, PLAYER, RULES, VIEW, WAVES, WISP } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    rng,
    seed,
    time: 0,
    state: 'title', // title | playing | paused | over
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    lives: RULES.lives,
    wave: 1,
    wispsThisWave: 0,
    wispsTarget: WAVES.wispsNeeded(1),
    collected: 0,
    grazes: 0,
    deathReason: '',
    shake: 0,
    banner: '',
    bannerTimer: 0,
    beacon: { x: VIEW.w / 2, y: VIEW.h / 2 },
    player: {
      x: VIEW.w / 2,
      y: VIEW.h / 2 + 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: 0,
      trail: [],
    },
    wisps: [],
    eels: [],
    particles: [],
    popups: [],
    stars: [],
    lastGrazeAt: -99,
    eelSeq: 0,
  };
  for (let i = 0; i < 130; i++) {
    world.stars.push({
      x: rng() * VIEW.w,
      y: rng() * VIEW.h,
      r: range(rng, 0.6, 2.0),
      tw: range(rng, 0, Math.PI * 2),
    });
  }
  spawnWisps(world, WISP.onField);
  spawnEels(world, WAVES.eelStart);
  return world;
}

export function startRun(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.state = 'playing';
  world.banner = 'WAVE 1 — COLLECT THE WISPS';
  world.bannerTimer = 2.2;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function spawnWisps(world, n) {
  for (let i = 0; i < n; i++) {
    const angle = world.rng() * Math.PI * 2;
    const r = range(world.rng, 60, 560);
    world.wisps.push({
      x: Math.min(Math.max(world.beacon.x + Math.cos(angle) * r, 30), VIEW.w - 30),
      y: Math.min(Math.max(world.beacon.y + Math.sin(angle) * r, 30), VIEW.h - 30),
      vx: range(world.rng, -14, 14),
      vy: range(world.rng, -14, 14),
      phase: world.rng() * Math.PI * 2,
      deep: false,
    });
  }
  refreshDeep(world);
}

function refreshDeep(world) {
  for (const w of world.wisps) {
    w.deep = dist(w.x, w.y, world.beacon.x, world.beacon.y) > WISP.deepRadius;
  }
}

function spawnEels(world, n) {
  for (let i = 0; i < n; i++) {
    const edge = Math.floor(world.rng() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = range(world.rng, 0, VIEW.w); y = -30; }
    if (edge === 1) { x = VIEW.w + 30; y = range(world.rng, 0, VIEW.h); }
    if (edge === 2) { x = range(world.rng, 0, VIEW.w); y = VIEW.h + 30; }
    if (edge === 3) { x = -30; y = range(world.rng, 0, VIEW.h); }
    world.eels.push({
      id: ++world.eelSeq,
      x,
      y,
      vx: 0,
      vy: 0,
      wobble: world.rng() * Math.PI * 2,
      grazeAt: -99,
      trail: [],
    });
  }
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(world.rng, 0.35, 0.8),
      max: 0.8,
      color,
      r: range(world.rng, 1.5, 3.5),
    });
  }
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

// The autopilot that plays the game for the screenshots: chase the nearest
// wisp, flee an eel that gets close. Deterministic for a fixed seed.
export function autopilotAxis(world, reckless) {
  const p = world.player;
  let tx = 0;
  let ty = 0;
  let nearest = null;
  let nd = Infinity;
  for (const w of world.wisps) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < nd) {
      nd = d;
      nearest = w;
    }
  }
  if (nearest) {
    tx = nearest.x - p.x;
    ty = nearest.y - p.y;
  }
  if (!reckless) {
    for (const e of world.eels) {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < 150) {
        const f = (150 - d) / 150 * 2.2;
        tx += ((p.x - e.x) / (d || 1)) * f * 100;
        ty += ((p.y - e.y) / (d || 1)) * f * 100;
      }
    }
  }
  const len = Math.hypot(tx, ty);
  if (len < 1) return { x: 0, y: 0 };
  return { x: tx / len, y: ty / len };
}

export function updateWorld(world, dt, axis, sfx) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 2.2);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pp of world.popups) {
    pp.y -= 34 * dt;
    pp.life -= dt;
  }
  world.popups = world.popups.filter((pp) => pp.life > 0);

  if (world.state !== 'playing') return;

  const p = world.player;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (p.invuln > 0) p.invuln -= dt;

  // Ship: accelerate toward the input, damp the rest, clamp to the arena.
  p.vx += axis.x * PLAYER.accel * dt;
  p.vy += axis.y * PLAYER.accel * dt;
  const damp = Math.max(0, 1 - PLAYER.drag * dt);
  p.vx *= damp;
  p.vy *= damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x = Math.min(Math.max(p.x + p.vx * dt, 20), VIEW.w - 20);
  p.y = Math.min(Math.max(p.y + p.vy * dt, 20), VIEW.h - 20);
  if (speed > 40) p.angle = Math.atan2(p.vy, p.vx);
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.shift();

  const shipSpeed = Math.hypot(p.vx, p.vy);

  // Wisps drift; collecting one pays points, doubled in the deep dark.
  for (const w of world.wisps) {
    w.phase += dt * 2;
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    if (w.x < 16 || w.x > VIEW.w - 16) w.vx *= -1;
    if (w.y < 16 || w.y > VIEW.h - 16) w.vy *= -1;
  }
  for (let i = world.wisps.length - 1; i >= 0; i--) {
    const w = world.wisps[i];
    if (dist(p.x, p.y, w.x, w.y) < WISP.collectRadius + WISP.radius) {
      world.wisps.splice(i, 1);
      world.combo = world.comboTimer > 0 ? Math.min(world.combo + 1, RULES.maxCombo) : 1;
      world.comboTimer = RULES.comboWindow;
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      const points = WISP.basePoints * (w.deep ? RULES.deepMultiplier : 1) * world.combo;
      world.score += points;
      world.collected++;
      world.wispsThisWave++;
      burst(world, w.x, w.y, w.deep ? COLORS.wispDeep : COLORS.wisp, 10, 130);
      popup(world, w.x, w.y - 14, `+${points}${w.deep ? ' DEEP x2' : ''}${world.combo > 1 ? ` x${world.combo}` : ''}`, w.deep ? COLORS.wispDeep : COLORS.wisp);
      if (sfx) sfx('collect', world.combo);
      if (world.wispsThisWave >= world.wispsTarget) {
        world.wave++;
        world.wispsThisWave = 0;
        world.wispsTarget = WAVES.wispsNeeded(world.wave);
        world.score += WAVES.clearBonus;
        world.banner = `WAVE ${world.wave} — +${WAVES.clearBonus} BONUS`;
        world.bannerTimer = 2.2;
        spawnEels(world, 1);
        if (sfx) sfx('wave');
      }
    }
  }
  if (world.wisps.length < WISP.onField) spawnWisps(world, WISP.onField - world.wisps.length);

  // Eels hunt the ship, wobbling as they close in. A fast ship's light aura
  // shoves back any eel that enters it; a slow ship is prey.
  const eelSpeed = Math.min(EEL.baseSpeed + world.wave * EEL.speedPerWave, 260);
  for (const e of world.eels) {
    e.wobble += dt * 3;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    const wob = Math.sin(e.wobble) * 0.45;
    let ax = nx + -ny * wob;
    let ay = ny + nx * wob;
    const al = Math.hypot(ax, ay) || 1;
    ax /= al;
    ay /= al;
    e.vx += ax * eelSpeed * 2.4 * dt;
    e.vy += ay * eelSpeed * 2.4 * dt;
    const es = Math.hypot(e.vx, e.vy);
    const cap = eelSpeed * (d < PLAYER.aura && shipSpeed > PLAYER.repelSpeed ? -1 : 1);
    if (es > Math.abs(cap) && cap > 0) {
      e.vx = (e.vx / es) * cap;
      e.vy = (e.vy / es) * cap;
    }
    if (d < PLAYER.aura && shipSpeed > PLAYER.repelSpeed) {
      // Repelled: the light aura throws the eel backwards, away from the ship.
      e.vx += -nx * 520 * dt;
      e.vy += -ny * 520 * dt;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.trail.push({ x: e.x, y: e.y });
    if (e.trail.length > 10) e.trail.shift();

    const ed = dist(p.x, p.y, e.x, e.y);
    if (ed < EEL.grazeRadius && ed >= EEL.touchRadius && world.time - e.grazeAt > EEL.grazeCooldown) {
      e.grazeAt = world.time;
      world.lastGrazeAt = world.time;
      world.grazes++;
      world.score += EEL.grazePoints;
      popup(world, p.x, p.y - 30, `GRAZE +${EEL.grazePoints}`, COLORS.gold);
      burst(world, p.x, p.y, COLORS.gold, 6, 90);
      if (sfx) sfx('graze');
    }
    if (ed < EEL.touchRadius && p.invuln <= 0) {
      killPlayer(world, 'A void eel caught you in the dark', sfx);
      return;
    }
  }
}

function killPlayer(world, reason, sfx) {
  const p = world.player;
  world.lives--;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = 1;
  burst(world, p.x, p.y, COLORS.ship, 26, 260);
  burst(world, p.x, p.y, COLORS.eel, 14, 180);
  if (world.lives <= 0) {
    world.state = 'over';
    world.deathReason = reason;
    // A clean game-over screen: no stale banner or popups over the verdict.
    world.popups = [];
    world.banner = '';
    world.bannerTimer = 0;
    if (sfx) sfx('over');
  } else {
    p.invuln = RULES.invulnSeconds;
    p.x = world.beacon.x;
    p.y = world.beacon.y + 120;
    p.vx = 0;
    p.vy = 0;
    world.banner = `${reason.toUpperCase()} — ${world.lives} ${world.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`;
    world.bannerTimer = 2.4;
    // The eel that scored the hit dissolves, so the respawn is survivable.
    world.eels = world.eels.filter((e) => dist(p.x, p.y, e.x, e.y) > 240);
    spawnEels(world, 1);
    if (sfx) sfx('hit');
  }
}
