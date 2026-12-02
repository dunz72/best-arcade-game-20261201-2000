// Lumen Drift — keyboard and mouse state. One job: turn raw events into
// "where does the ship want to go" and "which button was just pressed".
export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last frame was consumed
    mouse: { x: 0, y: 0, down: false },
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.toLowerCase());
    input.keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.toLowerCase());
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.mouse.down = true;
    input.pressed.add('mouse');
  });
  canvas.addEventListener('pointerup', () => {
    input.mouse.down = false;
  });
  window.addEventListener('blur', () => input.keys.clear());
}

// Normalised movement direction from WASD/arrows, or toward the mouse while held.
export function moveAxis(input, px, py) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  if (x === 0 && y === 0 && input.mouse.down) {
    const dx = input.mouse.x - px;
    const dy = input.mouse.y - py;
    const d = Math.hypot(dx, dy);
    if (d > 12) {
      x = dx / d;
      y = dy / d;
    }
  }
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function wasPressed(input, ...keys) {
  for (const k of keys) if (input.pressed.has(k)) return true;
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
}
