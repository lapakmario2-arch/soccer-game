// Sunset Strikers: bootstrap, the fixed-step loop and the match state machine.
// Title -> countdown -> play -> goal -> kickoff -> ... -> full time.

import { VIEW, MATCH_SECONDS, TEAMS } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { updateAI } from './ai.js';
import { createPlayers, resetKickoff, stepPhysics, shootBall, passBall, goalCenter, spawnConfetti } from './physics.js';
import { draw, uiHit } from './render.js';
import { setupShot } from './shots.js';
import { dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

function createWorld() {
  return {
    difficulty: 'amateur',
    state: 'title',
    stateT: 0,
    time: 0,
    clock: MATCH_SECONDS,
    score: { ember: 0, azure: 0 },
    players: createPlayers(),
    ball: { x: 640, y: 382, vx: 0, vy: 0, owner: null, lastTouch: null },
    kickoffTeam: 'ember',
    goalTeam: null,
    particles: [],
    shake: 0,
    crowdExcite: 0,
    sound: new SoundBank(),
    shotMode: false,
    muteToast: 0,
  };
}

const world = createWorld();
const input = new Input(canvas);
resetKickoff(world, 'ember');

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function controlledPlayer() {
  return world.players.find((p) => p.controlled) || null;
}

function switchControl() {
  const ball = world.ball;
  let next = null;
  if (ball.owner && ball.owner.team === 'ember') {
    next = ball.owner;
  } else {
    let bestD = Infinity;
    for (const p of world.players) {
      if (p.team !== 'ember') continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) {
        bestD = d;
        next = p;
      }
    }
  }
  for (const p of world.players) p.controlled = p === next;
}

function startMatch() {
  world.score = { ember: 0, azure: 0 };
  world.clock = MATCH_SECONDS;
  world.kickoffTeam = 'ember';
  resetKickoff(world, 'ember');
  world.state = 'countdown';
  world.stateT = 0;
  world.sound.ensure();
  world.sound.whistle(1);
  setStatus('Kick off! Ember FC against Azure FC, two minutes on the clock.');
}

function onGoal(scoringTeam) {
  world.score[scoringTeam]++;
  world.goalTeam = scoringTeam;
  world.state = 'goal';
  world.stateT = 0;
  world.shake = 1;
  world.crowdExcite = 1;
  const goal = goalCenter(TEAMS[scoringTeam]);
  spawnConfetti(world, goal.x, goal.y, 90);
  world.sound.goalCheer();
  setStatus(`Goal! ${TEAMS[scoringTeam].name} scores. ${world.score.ember} to ${world.score.azure}.`);
}

function endMatch() {
  world.state = 'fulltime';
  world.stateT = 0;
  world.sound.whistle(3);
  const w = world.score.ember > world.score.azure
    ? 'Ember FC wins'
    : world.score.azure > world.score.ember
      ? 'Azure FC wins'
      : 'It is a draw';
  setStatus(`Full time. ${w}, ${world.score.ember} to ${world.score.azure}.`);
}

function bestPassTarget(player) {
  const team = TEAMS[player.team];
  const goal = goalCenter(team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== player.team || mate === player || mate.role === 'GK') continue;
    let nearestOpp = Infinity;
    for (const q of world.players) {
      if (q.team === player.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(q.x, q.y, mate.x, mate.y));
    }
    const forward = (mate.x - player.x) * team.attack;
    const score = nearestOpp * 1.2 + forward * 0.9 - dist(player.x, player.y, mate.x, mate.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function playerShoot(player) {
  const goal = goalCenter(TEAMS[player.team]);
  const cy = 112 + 540 / 2;
  const aimY = cy + (player.y < cy ? 42 : -42);
  shootBall(world, player, goal.x, aimY, 1);
}

function playerPass(player) {
  const target = bestPassTarget(player);
  if (!target) return;
  passBall(world, player, target.x + target.vx * 0.25, target.y + target.vy * 0.25);
}

function update(dt) {
  world.time += dt;
  world.stateT += dt;
  world.muteToast = Math.max(0, world.muteToast - dt);

  if (input.wasPressed('mute')) {
    world.sound.setMuted(!world.sound.muted);
    world.muteToast = 1.5;
  }

  if (world.state === 'title') {
    if (input.wasPressed('start')) {
      world.sound.ensure();
      world.sound.click();
      startMatch();
    } else if (input.consumeClick()) {
      const hit = uiHit(world, input.mouse.x, input.mouse.y);
      if (hit === 'kickoff') {
        world.sound.ensure();
        world.sound.click();
        startMatch();
      } else if (hit === 'amateur' || hit === 'pro') {
        world.difficulty = hit;
        world.sound.ensure();
        world.sound.click();
      }
    }
    if (input.wasPressed('left') || input.wasPressed('right')) {
      world.difficulty = world.difficulty === 'amateur' ? 'pro' : 'amateur';
    }
    return;
  }

  if (world.state === 'countdown') {
    if (world.stateT >= 2.1) {
      world.state = 'play';
      world.stateT = 0;
      world.sound.whistle(1);
      switchControl();
    }
    return;
  }

  if (world.state === 'goal') {
    stepPhysics(world, dt);
    if (world.stateT >= 1.8) {
      const conceding = world.goalTeam === 'ember' ? 'azure' : 'ember';
      resetKickoff(world, conceding);
      world.state = 'countdown';
      world.stateT = 0;
    }
    return;
  }

  if (world.state === 'fulltime') {
    if (input.wasPressed('start')) {
      world.sound.click();
      startMatch();
    } else if (input.consumeClick()) {
      if (uiHit(world, input.mouse.x, input.mouse.y) === 'again') {
        world.sound.click();
        startMatch();
      }
    }
    return;
  }

  if (world.state === 'paused') {
    if (input.wasPressed('pause') || input.wasPressed('start')) {
      world.state = 'play';
      world.stateT = 0;
    }
    return;
  }

  // state === 'play'
  if (input.wasPressed('pause')) {
    world.state = 'paused';
    world.stateT = 0;
    setStatus('Paused.');
    return;
  }

  const me = controlledPlayer();
  if (me) {
    const mv = input.moveVector();
    me.mx = mv.x;
    me.my = mv.y;
    me.sprint = input.down('sprint');
    if (input.wasPressed('shoot')) {
      if (world.ball.owner === me) playerShoot(me);
      else if (dist(me.x, me.y, world.ball.x, world.ball.y) < 42 && !world.ball.owner) {
        const goal = goalCenter(TEAMS.ember);
        world.ball.vx = ((goal.x - world.ball.x) / (dist(world.ball.x, world.ball.y, goal.x, goal.y) || 1)) * 560;
        world.ball.vy = ((goal.y - world.ball.y) / (dist(world.ball.x, world.ball.y, goal.x, goal.y) || 1)) * 560;
        world.ball.lastTouch = 'ember';
        world.sound.kick(0.9);
      }
    }
    if (input.wasPressed('pass')) {
      if (world.ball.owner === me) playerPass(me);
      else if (dist(me.x, me.y, world.ball.x, world.ball.y) < 42 && !world.ball.owner) {
        const target = bestPassTarget(me);
        if (target) {
          world.ball.vx = ((target.x - world.ball.x) / (dist(world.ball.x, world.ball.y, target.x, target.y) || 1)) * 470;
          world.ball.vy = ((target.y - world.ball.y) / (dist(world.ball.x, world.ball.y, target.x, target.y) || 1)) * 470;
          world.ball.lastTouch = 'ember';
          world.sound.kick(0.55);
        }
      }
    }
    if (input.consumeClick()) {
      if (world.ball.owner === me) {
        passBall(world, me, input.mouse.x, input.mouse.y);
      }
    }
  }

  updateAI(world, dt);
  const result = stepPhysics(world, dt);
  if (result === 'goal-ember') onGoal('ember');
  else if (result === 'goal-azure') onGoal('azure');

  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    endMatch();
    return;
  }
  switchControl();
}

// Screenshot mode: stage one frozen frame and render it, nothing else.
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || '1');
  setupShot(world, shot, seed);
  draw(ctx, world);
  setStatus(`Sunset Strikers screenshot: ${shot}.`);
} else {
  setStatus('Sunset Strikers. Press Enter or click Kick Off to start the match.');
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    draw(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
