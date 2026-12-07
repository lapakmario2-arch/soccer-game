// Sunset Strikers: deterministic scenes for screenshots (?shot=start|play|goal|end).
// Each one stages a real moment of the game — the same world, players and
// renderer as live play — so a screenshot is a genuine render of the game's code.

import { PITCH } from './config.js';
import { resetKickoff, spawnConfetti } from './physics.js';
import { mulberry32 } from './random.js';

function place(world, teamId, role, x, y) {
  const p = world.players.find((q) => q.team === teamId && q.role === role);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.mx = 0;
  p.my = 0;
  return p;
}

export function setupShot(world, name, seed = 1) {
  const rng = mulberry32(seed);
  const cy = PITCH.y + PITCH.h / 2;
  world.shotMode = true;
  world.crowdExcite = 0;
  world.shake = 0;
  if (name === 'start') {
    world.state = 'title';
    world.stateT = 0;
    world.clock = 120;
    world.score = { ember: 0, azure: 0 };
    resetKickoff(world, 'ember');
    return;
  }
  if (name === 'play') {
    world.state = 'play';
    world.stateT = 0;
    world.clock = 83;
    world.score = { ember: 1, azure: 0 };
    resetKickoff(world, 'ember');
    // A live attack: the Ember forward dribbles toward the Azure goal.
    const fw = place(world, 'ember', 'FW', 830, 348);
    const mf = place(world, 'ember', 'MF', 700, 300);
    place(world, 'ember', 'DF', 560, 430);
    place(world, 'ember', 'DF', 600, 210);
    place(world, 'ember', 'GK', 150, cy);
    place(world, 'azure', 'DF', 905, 330);
    place(world, 'azure', 'DF', 880, 430);
    place(world, 'azure', 'MF', 960, 300);
    place(world, 'azure', 'FW', 1020, 470);
    place(world, 'azure', 'GK', 1130, cy);
    if (fw) {
      fw.face = { x: 1, y: 0.1 };
      world.ball.owner = fw;
      world.ball.x = fw.x + 20;
      world.ball.y = fw.y + 2;
    }
    for (const p of world.players) p.controlled = p === fw;
    return;
  }
  if (name === 'goal') {
    world.state = 'goal';
    world.stateT = 0.55;
    world.clock = 47;
    world.score = { ember: 2, azure: 1 };
    world.goalTeam = 'ember';
    world.crowdExcite = 1;
    resetKickoff(world, 'ember');
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w + 12;
    world.ball.y = cy - 20;
    world.ball.vx = 0;
    world.ball.vy = 0;
    place(world, 'ember', 'FW', 1010, cy - 60);
    place(world, 'ember', 'MF', 940, cy + 90);
    place(world, 'azure', 'GK', 1140, cy + 40);
    // Confetti, placed with the seeded generator so the frame is reproducible.
    for (let i = 0; i < 70; i++) {
      world.particles.push({
        kind: 'confetti', x: 640 + (rng() - 0.5) * 700, y: 200 + rng() * 260,
        vx: (rng() - 0.5) * 120, vy: -40 - rng() * 120,
        life: 0.8 + rng() * 0.8, max: 1.6, size: 3 + rng() * 4,
        colour: ['#ffd166', '#ff6b35', '#ffffff', '#2f80ed', '#ef476f'][i % 5],
        rot: rng() * Math.PI,
      });
    }
    return;
  }
  if (name === 'end') {
    world.state = 'fulltime';
    world.stateT = 0;
    world.clock = 0;
    world.score = { ember: 3, azure: 2 };
    resetKickoff(world, 'ember');
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w / 2;
    world.ball.y = cy;
    place(world, 'ember', 'FW', 700, cy - 50);
    place(world, 'ember', 'MF', 640, cy + 70);
    place(world, 'azure', 'FW', 600, cy - 90);
    place(world, 'azure', 'GK', 1120, cy);
    return;
  }
  // Unknown shot name: fall back to the title screen.
  world.state = 'title';
  world.stateT = 0;
  resetKickoff(world, 'ember');
}
