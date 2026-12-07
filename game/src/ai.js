// Sunset Strikers: the brains. Every player the human does not control gets its
// orders here — support runs, pressing, goalkeeping, shooting and passing —
// tuned by the chosen difficulty.

import { PITCH, GOAL, DIFFICULTY, TEAMS } from './config.js';
import { goalCenter, ownGoalCenter, shootBall, passBall } from './physics.js';
import { clamp, dist } from './random.js';

function nearestTeammateTo(world, teamId, x, y, exclude = null) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== teamId || p === exclude) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestOpponentTo(world, teamId, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team === teamId) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

function setMove(p, tx, ty, sprint = false) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) {
    p.mx = 0;
    p.my = 0;
  } else {
    p.mx = dx / len;
    p.my = dy / len;
  }
  p.sprint = sprint;
}

function bestPassTarget(world, p) {
  const team = TEAMS[p.team];
  const goal = goalCenter(team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== p.team || mate === p || mate.role === 'GK') continue;
    const opp = nearestOpponentTo(world, p.team, mate.x, mate.y);
    const forward = (mate.x - p.x) * team.attack;
    const score = opp.dist * 1.2 + forward * 0.9 - dist(p.x, p.y, mate.x, mate.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function thinkGoalkeeper(world, p, diff) {
  const ball = world.ball;
  const team = TEAMS[p.team];
  const own = ownGoalCenter(team);
  const cy = PITCH.y + PITCH.h / 2;
  const lineX = own.x + (team.attack > 0 ? 34 : -34); // just inside the pitch
  if (ball.owner === p) {
    p.gkHold = (p.gkHold || 0) + 0.15;
    if (p.gkHold > 0.8) {
      p.gkHold = 0;
      const target = bestPassTarget(world, p);
      if (target) p.wantPass = { x: target.x + target.vx * 0.25, y: target.y + target.vy * 0.25 };
    }
    setMove(p, lineX, cy);
    return;
  }
  p.gkHold = 0;
  // A loose ball close to goal: rush it when this keeper is the nearest of the team.
  if (!ball.owner) {
    const nearest = nearestTeammateTo(world, p.team, ball.x, ball.y);
    if (nearest === p && dist(ball.x, ball.y, own.x, cy) < 190) {
      setMove(p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, true);
      return;
    }
  }
  // Track the ball along the line; dive across when a fast shot is on target.
  let ty = clamp(ball.y, cy - GOAL.mouth / 2 + 10, cy + GOAL.mouth / 2 - 10);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const towardGoal = team.attack > 0 ? ball.vx < -200 : ball.vx > 200;
  if (!ball.owner && ballSpeed > 300 && towardGoal) {
    const t = (own.x - ball.x) / (ball.vx || 1);
    if (t > 0 && t < 0.9) ty = clamp(ball.y + ball.vy * t, cy - GOAL.mouth / 2, cy + GOAL.mouth / 2);
  }
  setMove(p, lineX, ty, Math.abs(ty - p.y) > 60);
}

function thinkOutfield(world, p, diff) {
  const ball = world.ball;
  const team = TEAMS[p.team];
  const goal = goalCenter(team);
  const own = ownGoalCenter(team);
  const cy = PITCH.y + PITCH.h / 2;

  if (ball.owner === p) {
    // With the ball: dribble at goal, shoot in range, pass when pressed.
    const dGoal = dist(p.x, p.y, goal.x, goal.y);
    const press = nearestOpponentTo(world, p.team, p.x, p.y);
    if (dGoal < 300 && Math.random() < diff.aiShoot) {
      const aimY = cy + (p.y < cy ? 42 : -42);
      p.wantShoot = { x: goal.x, y: aimY, power: 1 };
      setMove(p, goal.x, aimY);
      return;
    }
    if (press.dist < 42 && Math.random() < 0.55) {
      const target = bestPassTarget(world, p);
      if (target) {
        p.wantPass = { x: target.x + target.vx * 0.25, y: target.y + target.vy * 0.25 };
        setMove(p, p.x + p.face.x * 40, p.y + p.face.y * 40);
        return;
      }
    }
    // Dribble toward goal, swerving around the nearest defender.
    let tx = goal.x;
    let ty = goal.y + (p.role === 'FW' ? 0 : (p.y < cy ? -60 : 60));
    if (press.dist < 70) {
      const side = press.player.y < p.y ? 1 : -1;
      ty = p.y + side * 90;
    }
    setMove(p, tx, ty, dGoal > 220);
    return;
  }

  if (ball.owner && ball.owner.team === p.team) {
    // Teammate has it: spread out and offer a run toward goal.
    const shift = p.role === 'FW' ? 0.34 : p.role === 'MF' ? 0.16 : 0.04;
    const tx = clamp(p.homeX + team.attack * PITCH.w * shift, PITCH.x + 40, PITCH.x + PITCH.w - 40);
    const ty = clamp(p.homeY + (ball.owner.y - p.homeY) * 0.25, PITCH.y + 40, PITCH.y + PITCH.h - 40);
    setMove(p, tx, ty);
    return;
  }

  if (ball.owner) {
    // Opponent has it: the nearest presses, the rest drop goalside.
    const presser = nearestTeammateTo(world, p.team, ball.owner.x, ball.owner.y);
    const second = world.players
      .filter((q) => q.team === p.team && q !== presser && q.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, ball.owner.x, ball.owner.y) - dist(b.x, b.y, ball.owner.x, ball.owner.y))[0];
    if (p === presser || p === second) {
      setMove(p, ball.owner.x, ball.owner.y, true);
    } else {
      const tx = (p.homeX + own.x) / 2 + team.attack * -30;
      const ty = clamp((p.homeY + ball.y) / 2, PITCH.y + 40, PITCH.y + PITCH.h - 40);
      setMove(p, tx, ty);
    }
    return;
  }

  // Loose ball: the nearest chases the interception point, the rest hold shape.
  const chaser = nearestTeammateTo(world, p.team, ball.x, ball.y);
  if (p === chaser) {
    setMove(p, ball.x + ball.vx * 0.3, ball.y + ball.vy * 0.3, true);
  } else {
    setMove(p, p.homeX, p.homeY);
  }
}

export function updateAI(world, dt) {
  const diff = DIFFICULTY[world.difficulty];
  for (const p of world.players) {
    if (p.controlled) continue;
    p.thinkT -= dt;
    if (p.thinkT <= 0) {
      p.thinkT = 0.15;
      if (p.role === 'GK') thinkGoalkeeper(world, p, diff);
      else thinkOutfield(world, p, diff);
    }
    if (p.wantShoot) {
      const s = p.wantShoot;
      p.wantShoot = null;
      if (world.ball.owner === p) shootBall(world, p, s.x, s.y, s.power);
    }
    if (p.wantPass) {
      const s = p.wantPass;
      p.wantPass = null;
      if (world.ball.owner === p) passBall(world, p, s.x, s.y);
    }
  }
}
