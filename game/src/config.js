// Lumen Drift — every number the game balances on, in one place.
// Tuning lives here so the rest of the code reads as rules, not magic numbers.
export const VIEW = { w: 1280, h: 720 };

export const PLAYER = {
  radius: 14,
  accel: 2600, // px/s^2 while a direction key is held
  maxSpeed: 360, // px/s
  drag: 2.6, // velocity damping per second
  aura: 120, // light radius: eels inside it are pushed away while the ship is fast
  repelSpeed: 210, // ship speed above which the aura repels eels
};

export const WISP = {
  radius: 8,
  collectRadius: 28,
  onField: 14, // wisps kept alive at once
  deepRadius: 330, // farther than this from the beacon, a wisp pays double
  basePoints: 10,
};

export const EEL = {
  radius: 16,
  baseSpeed: 95, // px/s, plus per-wave bonus
  speedPerWave: 12,
  maxCount: 8,
  grazeRadius: 82, // inside this, not touching: a graze pays +50
  touchRadius: 28, // touching the ship costs a life
  grazePoints: 50,
  grazeCooldown: 2.0, // seconds before the same eel can graze again
};

export const WAVES = {
  wispsNeeded: (wave) => 8 + wave * 2, // wisps to collect to clear the wave
  clearBonus: 100,
  eelStart: 2, // eels on wave 1
};

export const RULES = {
  lives: 3,
  comboWindow: 2.5, // seconds between collections to keep the combo alive
  maxCombo: 5,
  invulnSeconds: 2.0, // after a hit
  deepMultiplier: 2,
};

export const COLORS = {
  voidTop: '#070b24',
  voidBottom: '#120a33',
  nebulaA: 'rgba(88, 60, 220, 0.16)',
  nebulaB: 'rgba(20, 160, 190, 0.12)',
  beacon: '#ffd75e',
  wisp: '#7df9ff',
  wispDeep: '#ffb3ec',
  eel: '#ff4d8d',
  eelEye: '#ffffff',
  ship: '#eaf6ff',
  shipGlow: '#7df9ff',
  hud: '#ffffff',
  hudDim: '#b9c4e8',
  danger: '#ff5a5a',
  gold: '#ffd75e',
};
