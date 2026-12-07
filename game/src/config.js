// Sunset Strikers: shared constants for the pitch, the teams, the physics and the match.
// One place for every number the other modules agree on, so a tweak here retunes the game.

export const VIEW = { w: 1280, h: 720 };

// The pitch rectangle on the 1280x720 canvas. Stands and the scoreboard live outside it.
export const PITCH = { x: 90, y: 112, w: 1100, h: 540 };
export const GOAL = { mouth: 150, depth: 26, post: 5 };

export const MATCH_SECONDS = 120;
export const PLAYER_R = 15;
export const BALL_R = 8;

export const TEAMS = {
  ember: {
    id: 'ember', name: 'EMBER FC', short: 'EMB', colour: '#ff6b35', dark: '#b23a12',
    trim: '#ffd166', side: -1, attack: 1, // attacks the right-hand goal
  },
  azure: {
    id: 'azure', name: 'AZURE FC', short: 'AZU', colour: '#2f80ed', dark: '#17457f',
    trim: '#8ec9ff', side: 1, attack: -1, // attacks the left-hand goal
  },
};

// Movement speeds in pitch units per second.
export const SPEED = {
  walk: 235, sprint: 305, dribble: 195, ai: 232, aiPro: 248, gk: 265,
};

export const SHOT_SPEED = 640;
export const PASS_SPEED = 470;
export const BALL_FRICTION = 0.92; // per-second velocity retention while rolling
export const BOUNCE = 0.55;

export const DIFFICULTY = {
  amateur: { label: 'AMATEUR', aiSpeed: 218, aiReact: 0.55, aiShoot: 0.35, tackle: 0.32 },
  pro: { label: 'PRO', aiSpeed: 248, aiReact: 0.85, aiShoot: 0.6, tackle: 0.55 },
};

// Formation home spots, as fractions of the pitch from the team's own goal line.
export const FORMATION = [
  { role: 'GK', fx: 0.04, fy: 0.5 },
  { role: 'DF', fx: 0.24, fy: 0.26 },
  { role: 'DF', fx: 0.24, fy: 0.74 },
  { role: 'MF', fx: 0.48, fy: 0.5 },
  { role: 'FW', fx: 0.66, fy: 0.5 },
];

export const CONTROLS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  shoot: ['Space'],
  pass: ['KeyX', 'KeyK'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  start: ['Enter'],
};
