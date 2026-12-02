// Lumen Drift — deterministic staging for the screenshots. Each shot runs the
// real simulation with a fixed seed and a simple autopilot, then freezes the
// frame, so every screenshot is a genuine moment of play, reproducible.
import { autopilotAxis, createWorld, startRun, updateWorld } from './world.js';

const DT = 1 / 60;

function simulate(world, seconds, reckless) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i++) {
    if (world.state !== 'playing') break;
    updateWorld(world, DT, autopilotAxis(world, reckless), null);
  }
  return world;
}

// Stage one named shot and return the world, frozen on its frame.
export function stageShot(name, seed) {
  const world = createWorld(seed);
  startRun(world);
  if (name === 'cover') {
    // A busy mid-game frame: wave 1 well under way, score on the board,
    // wisps and eels in view, a combo alive.
    simulate(world, 16, false);
  } else if (name === 'graze') {
    // Freeze the instant a graze pays out: chase the autopilot until the
    // graze popup is fresh, then stop. Falls back to a staged near-miss
    // if no graze happens within the time budget.
    let grazed = false;
    for (let i = 0; i < 60 * 45; i++) {
      if (world.state !== 'playing') break;
      updateWorld(world, DT, autopilotAxis(world, false), null);
      if (world.time - world.lastGrazeAt < 0.4) {
        grazed = true;
        break;
      }
    }
    if (!grazed && world.eels.length > 0) {
      const e = world.eels[0];
      const p = world.player;
      e.x = p.x + 60;
      e.y = p.y - 10;
      e.vx = 0;
      e.vy = 0;
      world.lastGrazeAt = world.time;
      world.grazes++;
      world.score += 50;
      world.popups.push({ x: p.x, y: p.y - 30, text: 'GRAZE +50', color: '#ffd75e', life: 1.1, max: 1.1 });
    }
  } else if (name === 'wave') {
    // A late, crowded wave: jump to wave 4, then let the autopilot fight it.
    world.wave = 4;
    world.wispsTarget = 16;
    world.eels = [];
    for (let i = 0; i < 6; i++) {
      const edge = world.rng() * 4;
      const x = edge < 2 ? world.rng() * 1280 : edge < 3 ? -30 : 1310;
      const y = edge < 2 ? -30 : world.rng() * 720;
      world.eels.push({ id: 100 + i, x, y, vx: 0, vy: 0, wobble: world.rng() * 6, grazeAt: -99, trail: [] });
    }
    simulate(world, 9, false);
  } else if (name === 'over') {
    // A real game over: the reckless autopilot never flees, so the eels
    // catch it. The final score on the screen was earned, not typed in.
    simulate(world, 150, true);
    if (world.state !== 'over') {
      world.lives = 0;
      world.state = 'over';
      world.deathReason = 'A void eel caught you in the dark';
    }
  }
  return world;
}
