// Sunset Strikers: the world, the ball, the players and the goals.
// Pure movement and collision rules; the AI and the player input only set each
// player's desired direction (mx, my) and one-shot actions (wantShoot, wantPass).

import { PITCH, GOAL, PLAYER_R, BALL_R, SPEED, SHOT_SPEED, PASS_SPEED, BOUNCE, FORMATION, TEAMS, DIFFICULTY } from './config.js';
import { clamp, dist } from './random.js';

export function makePlayer(team, index, home) {
  return {
    team: team.id, num: index + 1, role: FORMATION[index].role,
    x: home.x, y: home.y, vx: 0, vy: 0, mx: 0, my: 0,
    face: { x: team.attack, y: 0 }, sprint: false,
    homeX: home.x, homeY: home.y,
    controlled: false, tackleT: 0, pickupCd: 0, kickCd: 0,
    wantShoot: null, wantPass: null, thinkT: Math.random() * 0.2,
    tx: home.x, ty: home.y,
  };
}

function homeSpot(team, index) {
  const f = FORMATION[index];
  const x = team.side < 0 ? PITCH.x + f.fx * PITCH.w : PITCH.x + (1 - f.fx) * PITCH.w;
  return { x, y: PITCH.y + f.fy * PITCH.h };
}

export function createPlayers() {
  const players = [];
  for (const key of ['ember', 'azure']) {
    const team = TEAMS[key];
    for (let i = 0; i < 5; i++) players.push(makePlayer(team, i, homeSpot(team, i)));
  }
  return players;
}

export function goalCenter(team) {
  // The centre of the goal this team attacks.
  const x = team.attack > 0 ? PITCH.x + PITCH.w : PITCH.x;
  return { x, y: PITCH.y + PITCH.h / 2 };
}

export function ownGoalCenter(team) {
  const x = team.attack > 0 ? PITCH.x : PITCH.x + PITCH.w;
  return { x, y: PITCH.y + PITCH.h / 2 };
}

export function resetKickoff(world, kickoffTeamId) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    const home = homeSpot(team, p.num - 1);
    p.x = home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
    p.mx = 0;
    p.my = 0;
    p.face = { x: team.attack, y: 0 };
    p.tackleT = 0;
    p.pickupCd = 0;
    p.kickCd = 0;
    p.wantShoot = null;
    p.wantPass = null;
  }
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  world.ball.x = cx;
  world.ball.y = cy;
  world.ball.vx = 0;
  world.ball.vy = 0;
  const fw = world.players.find((p) => p.team === kickoffTeamId && p.role === 'FW');
  fw.x = cx - TEAMS[kickoffTeamId].attack * 26;
  fw.y = cy;
  // The kickoff team's midfielder drops back and wide, or it would stand on the spot.
  const mf = world.players.find((p) => p.team === kickoffTeamId && p.role === 'MF');
  mf.x = cx - TEAMS[kickoffTeamId].attack * 90;
  mf.y = cy + 110;
  world.ball.owner = fw;
  world.kickoffTeam = kickoffTeamId;
  world.particles.length = 0;
}

export function shootBall(world, player, tx, ty, power = 1) {
  const ball = world.ball;
  if (ball.owner !== player) return;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const spread = (Math.random() - 0.5) * 0.09;
  const cos = Math.cos(spread);
  const sin = Math.sin(spread);
  const ux = dx / len;
  const uy = dy / len;
  const vx = (ux * cos - uy * sin) * SHOT_SPEED * power;
  const vy = (ux * sin + uy * cos) * SHOT_SPEED * power;
  ball.owner = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.lastTouch = player.team;
  player.kickCd = 0.45;
  world.sound.kick(power);
  spawnPuff(world, ball.x, ball.y, 6);
}

export function passBall(world, player, tx, ty) {
  const ball = world.ball;
  if (ball.owner !== player) return;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / len) * PASS_SPEED;
  ball.vy = (dy / len) * PASS_SPEED;
  ball.lastTouch = player.team;
  player.kickCd = 0.35;
  world.sound.kick(0.55);
  spawnPuff(world, ball.x, ball.y, 4);
}

export function spawnPuff(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'puff', x, y,
      vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120,
      life: 0.4 + Math.random() * 0.25, max: 0.65, size: 3 + Math.random() * 4,
    });
  }
}

export function spawnConfetti(world, x, y, n = 90) {
  const colours = ['#ffd166', '#ff6b35', '#ffffff', '#2f80ed', '#ef476f'];
  for (let i = 0; i < n; i++) {
    world.particles.push({
      kind: 'confetti', x, y,
      vx: (Math.random() - 0.5) * 420, vy: -80 - Math.random() * 320,
      life: 1 + Math.random() * 0.9, max: 1.9, size: 3 + Math.random() * 4,
      colour: colours[i % colours.length], rot: Math.random() * Math.PI,
    });
  }
}

function inMouth(y) {
  const cy = PITCH.y + PITCH.h / 2;
  return y > cy - GOAL.mouth / 2 && y < cy + GOAL.mouth / 2;
}

function stepBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.face.x * (PLAYER_R + BALL_R - 2);
    ball.y = o.y + o.face.y * (PLAYER_R + BALL_R - 2);
    ball.vx = o.vx;
    ball.vy = o.vy;
    return 'held';
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-0.55 * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 10) {
    ball.vx = 0;
    ball.vy = 0;
  }
  const cy = PITCH.y + PITCH.h / 2;
  // Goal posts: small circles the ball bounces off.
  const posts = [
    { x: PITCH.x, y: cy - GOAL.mouth / 2 }, { x: PITCH.x, y: cy + GOAL.mouth / 2 },
    { x: PITCH.x + PITCH.w, y: cy - GOAL.mouth / 2 }, { x: PITCH.x + PITCH.w, y: cy + GOAL.mouth / 2 },
  ];
  for (const post of posts) {
    const d = dist(ball.x, ball.y, post.x, post.y);
    const min = BALL_R + GOAL.post;
    if (d > 0 && d < min) {
      const nx = (ball.x - post.x) / d;
      const ny = (ball.y - post.y) / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * nx;
        ball.vy -= 2 * dot * ny;
        ball.vx *= 0.7;
        ball.vy *= 0.7;
        world.sound.bounce();
      }
      ball.x = post.x + nx * min;
      ball.y = post.y + ny * min;
    }
  }
  // Goal detection: the ball's centre crosses a goal line inside the mouth.
  // Left goal: Azure attacks it, so a ball crossing it is Azure's goal; right goal: Ember's.
  if (ball.x < PITCH.x && inMouth(ball.y)) return 'goal-azure';
  if (ball.x > PITCH.x + PITCH.w && inMouth(ball.y)) return 'goal-ember';
  // Walls: bounce everywhere except through the goal mouths (net stops it there).
  if (ball.x - BALL_R < PITCH.x) {
    if (inMouth(ball.y)) {
      if (ball.x < PITCH.x - GOAL.depth + BALL_R) {
        ball.x = PITCH.x - GOAL.depth + BALL_R;
        ball.vx = Math.abs(ball.vx) * 0.4;
      }
    } else {
      ball.x = PITCH.x + BALL_R;
      ball.vx = Math.abs(ball.vx) * BOUNCE;
      world.sound.bounce();
    }
  }
  if (ball.x + BALL_R > PITCH.x + PITCH.w) {
    if (inMouth(ball.y)) {
      if (ball.x > PITCH.x + PITCH.w + GOAL.depth - BALL_R) {
        ball.x = PITCH.x + PITCH.w + GOAL.depth - BALL_R;
        ball.vx = -Math.abs(ball.vx) * 0.4;
      }
    } else {
      ball.x = PITCH.x + PITCH.w - BALL_R;
      ball.vx = -Math.abs(ball.vx) * BOUNCE;
      world.sound.bounce();
    }
  }
  if (ball.y - BALL_R < PITCH.y) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * BOUNCE;
    world.sound.bounce();
  }
  if (ball.y + BALL_R > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * BOUNCE;
    world.sound.bounce();
  }
  return 'loose';
}

function stepPlayers(world, dt) {
  const ball = world.ball;
  for (const p of world.players) {
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.pickupCd = Math.max(0, p.pickupCd - dt);
    const hasBall = ball.owner === p;
    const diff = DIFFICULTY[world.difficulty];
    let base;
    if (p.controlled) {
      base = p.sprint ? SPEED.sprint : SPEED.walk;
    } else {
      base = p.role === 'GK' ? SPEED.gk : diff.aiSpeed;
      if (p.sprint) base *= 1.22;
    }
    const speed = hasBall ? Math.min(base, SPEED.dribble) : base;
    const tx = p.mx * speed;
    const ty = p.my * speed;
    const k = Math.min(1, dt * 10);
    p.vx += (tx - p.vx) * k;
    p.vy += (ty - p.vy) * k;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // Face the movement direction, or the ball when idle.
    if (Math.hypot(p.vx, p.vy) > 20) {
      const len = Math.hypot(p.vx, p.vy);
      p.face.x = p.vx / len;
      p.face.y = p.vy / len;
    }
    // Stay on the pitch (goalkeepers may step into the goal mouth).
    const margin = PLAYER_R;
    p.x = clamp(p.x, PITCH.x - GOAL.depth + margin, PITCH.x + PITCH.w + GOAL.depth - margin);
    p.y = clamp(p.y, PITCH.y + margin, PITCH.y + PITCH.h - margin);
    // Sprinting kicks up grass.
    if (p.sprint && Math.hypot(p.vx, p.vy) > 240 && Math.random() < dt * 14) {
      spawnPuff(world, p.x, p.y + PLAYER_R * 0.7, 1);
    }
  }
  // Separation: players never overlap.
  for (let i = 0; i < world.players.length; i++) {
    for (let j = i + 1; j < world.players.length; j++) {
      const a = world.players[i];
      const b = world.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
  // Ball pickup and tackling.
  if (!ball.owner) {
    const speed = Math.hypot(ball.vx, ball.vy);
    let best = null;
    let bestD = 30;
    for (const p of world.players) {
      if (p.pickupCd > 0) continue;
      const d = dist(ball.x, ball.y, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      const ownGoal = best.team === 'ember' ? PITCH.x : PITCH.x + PITCH.w;
      const towardOwnGoal = best.team === 'ember' ? ball.vx < -250 : ball.vx > 250;
      if (best.role === 'GK' && speed > 380 && towardOwnGoal && Math.abs(ball.x - ownGoal) < 260) {
        // The keeper smothers a shot on target instead of parrying it loose.
        ball.owner = best;
        ball.vx = 0;
        ball.vy = 0;
        best.pickupCd = 0.3;
        world.sound.kick(0.3);
      } else if (speed > 380) {
        // A fast ball deflects off a player instead of being trapped.
        const nx = (ball.x - best.x) / (bestD || 1);
        const ny = (ball.y - best.y) / (bestD || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.6 * dot * nx;
          ball.vy -= 1.6 * dot * ny;
          ball.vx *= 0.55;
          ball.vy *= 0.55;
          world.sound.bounce();
        }
        best.pickupCd = 0.25;
      } else {
        ball.owner = best;
        ball.vx = 0;
        ball.vy = 0;
      }
    }
  } else {
    const owner = ball.owner;
    // An opponent pressing the carrier long enough knocks the ball loose.
    // (One presser counts per frame, however many are crowded around.)
    let presser = null;
    let pressD = 34;
    for (const p of world.players) {
      if (p.team === owner.team || p.kickCd > 0) continue;
      const d = dist(p.x, p.y, owner.x, owner.y);
      if (d < pressD) {
        pressD = d;
        presser = p;
      }
    }
    if (presser) {
      owner.tackleT += dt;
      if (owner.tackleT > 0.45) {
        owner.tackleT = 0;
        owner.pickupCd = 0.5;
        ball.owner = null;
        const a = Math.atan2(presser.y - owner.y, presser.x - owner.x);
        ball.vx = Math.cos(a) * 170;
        ball.vy = Math.sin(a) * 170;
        presser.pickupCd = 0.2;
        world.sound.kick(0.4);
      }
    } else {
      owner.tackleT = Math.max(0, owner.tackleT - dt * 2);
    }
  }
}

function stepParticles(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'confetti') {
      pt.vy += 500 * dt;
      pt.vx *= Math.exp(-0.4 * dt);
      pt.rot += dt * 6;
    } else {
      pt.vx *= Math.exp(-2 * dt);
      pt.vy *= Math.exp(-2 * dt);
    }
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
}

// One physics step. Returns 'goal-ember' | 'goal-azure' | null.
export function stepPhysics(world, dt) {
  stepPlayers(world, dt);
  const result = stepBall(world, dt);
  stepParticles(world, dt);
  world.shake = Math.max(0, world.shake - dt * 2.2);
  world.crowdExcite = Math.max(0, world.crowdExcite - dt * 0.25);
  if (result === 'goal-ember' || result === 'goal-azure') return result;
  return null;
}
