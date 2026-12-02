// Lumen Drift — boot, the frame loop and the state machine. One job: read
// input, step the world, draw it. In shot mode (?shot=cover&seed=7) it stages
// one frozen frame instead of running the live game.
import { createAudio, sfxCollect, sfxGraze, sfxHit, sfxOver, sfxWave } from './audio.js';
import { VIEW } from './config.js';
import { attachInput, createInput, endFrame, moveAxis, wasPressed } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, startRun, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const audio = createAudio();
const input = createInput();
attachInput(input, canvas);

function sfx(kind, combo) {
  if (kind === 'collect') sfxCollect(audio, combo || 1);
  if (kind === 'graze') sfxGraze(audio);
  if (kind === 'hit') sfxHit(audio);
  if (kind === 'wave') sfxWave(audio);
  if (kind === 'over') sfxOver(audio);
}

if (shotName) {
  // Staged screenshot: one deterministic frame, no live loop.
  const world = stageShot(shotName, seed);
  render(ctx, world);
} else {
  const world = createWorld(20261201);
  let last = performance.now();

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;

    if (wasPressed(input, 'm')) audio.muted = !audio.muted;
    if (world.state === 'title' && (wasPressed(input, 'enter', ' ', 'mouse'))) {
      startRun(world);
    } else if (world.state === 'playing') {
      if (wasPressed(input, 'p')) world.state = 'paused';
      if (wasPressed(input, 'r')) startRun(world);
      updateWorld(world, dt, moveAxis(input, world.player.x, world.player.y), sfx);
    } else if (world.state === 'paused') {
      if (wasPressed(input, 'p')) world.state = 'playing';
      if (wasPressed(input, 'r')) startRun(world);
    } else if (world.state === 'over') {
      if (wasPressed(input, 'r', 'enter', ' ', 'mouse')) startRun(world);
    }

    render(ctx, world);
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
