// Ember Clash — tuning constants. One place for every number the fight
// balances on, so a round can be retuned without touching the fighters.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 540;
export const GROUND_Y = 470;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = VIEW_WIDTH - 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

export const FIGHTER_DEFS = {
  pyra: {
    name: 'PYRA',
    title: 'Ember of the Deep',
    body: '#e8491d',
    dark: '#8f1f0a',
    light: '#ffb347',
    hair: '#ff6a00',
    accent: '#ffd23f',
    skin: '#f2a65a',
    startX: 250,
  },
  glacia: {
    name: 'GLACIA',
    title: 'Frost of the Peaks',
    body: '#2b9fd8',
    dark: '#0f4c81',
    light: '#a5e8ff',
    hair: '#7fd4ff',
    accent: '#d6f6ff',
    skin: '#cfe8f5',
    startX: VIEW_WIDTH - 250,
  },
};

// One move, one row: how far it reaches, how hard it hits, and how long
// each part of it lasts, in frames at 60 fps.
export const MOVES = {
  jab: { range: 84, damage: 4, startup: 6, active: 4, recover: 10, hitstun: 13, blockstun: 9, push: 26, meter: 10 },
  kick: { range: 112, damage: 7, startup: 11, active: 5, recover: 17, hitstun: 17, blockstun: 12, push: 48, meter: 14 },
  special: { range: 0, damage: 10, startup: 14, active: 1, recover: 22, hitstun: 20, blockstun: 14, push: 60, meter: 0 },
};

export const WALK_SPEED = 265;
export const JUMP_SPEED = 780;
export const GRAVITY = 2100;
export const FIGHTER_WIDTH = 64;
export const FIGHTER_HEIGHT = 148;
export const PROJECTILE_SPEED = 560;
export const PROJECTILE_RADIUS = 14;
