// Sunset Strikers: everything the eye sees — the sunset stands, the striped
// pitch, the players, the ball, the scoreboard and every menu — drawn on one
// canvas, with the same code for play and for screenshots.

import { VIEW, PITCH, GOAL, PLAYER_R, BALL_R, MATCH_SECONDS, TEAMS } from './config.js';
import { mulberry32, clamp } from './random.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

// The crowd, fixed for the life of the page so every render agrees.
const CROWD_COLOURS = ['#f4d35e', '#ee964b', '#faf0ca', '#8ecae6', '#e07a5f', '#ffffff', '#ffd6a5'];
const CROWD = (() => {
  const rng = mulberry32(7);
  const dots = [];
  const bands = [
    { x0: 6, x1: 84, y0: 78, y1: 106 },
    { x0: 1196, x1: 1274, y0: 78, y1: 106 },
    { x0: 6, x1: 1274, y0: 658, y1: 712 },
  ];
  for (const b of bands) {
    const n = Math.floor(((b.x1 - b.x0) * (b.y1 - b.y0)) / 55);
    for (let i = 0; i < n; i++) {
      dots.push({
        x: b.x0 + rng() * (b.x1 - b.x0), y: b.y0 + rng() * (b.y1 - b.y0),
        colour: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)],
        phase: rng() * Math.PI * 2, size: 1.6 + rng() * 2.2,
      });
    }
  }
  return dots;
})();

export const BUTTONS = {
  amateur: { x: 430, y: 398, w: 200, h: 52 },
  pro: { x: 650, y: 398, w: 200, h: 52 },
  kickoff: { x: 490, y: 478, w: 300, h: 64 },
  again: { x: 490, y: 512, w: 300, h: 64 },
};

export function uiHit(world, x, y) {
  const inside = (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  if (world.state === 'title') {
    if (inside(BUTTONS.kickoff)) return 'kickoff';
    if (inside(BUTTONS.amateur)) return 'amateur';
    if (inside(BUTTONS.pro)) return 'pro';
  }
  if (world.state === 'fulltime' && inside(BUTTONS.again)) return 'again';
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function font(size, weight = 700) {
  return `${weight} ${size}px Arial, Helvetica, sans-serif`;
}

function drawSkyAndStands(ctx, world) {
  // Sunset band behind the scoreboard.
  const sky = ctx.createLinearGradient(0, 0, 0, 72);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.55, '#c94b6d');
  sky.addColorStop(1, '#ff7b33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, 72);
  // Stands.
  ctx.fillStyle = '#131b28';
  ctx.fillRect(0, 72, VIEW.w, 40);
  ctx.fillRect(0, 652, VIEW.w, 68);
  ctx.fillRect(0, 72, 84, 580);
  ctx.fillRect(1196, 72, 84, 580);
  // Crowd dots, bouncing harder after a goal.
  for (const d of CROWD) {
    const bounce = Math.abs(Math.sin(world.time * 5 + d.phase)) * (1.5 + world.crowdExcite * 9);
    ctx.fillStyle = d.colour;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  ctx.save();
  ctx.fillStyle = '#3d9b4f';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = '#37914a';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  // Warm golden-hour vignette.
  const vig = ctx.createRadialGradient(CX, CY, 200, CX, CY, 900);
  vig.addColorStop(0, 'rgba(255,190,90,0)');
  vig.addColorStop(1, 'rgba(255,120,40,0.14)');
  ctx.fillStyle = vig;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y);
  ctx.lineTo(CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(CX, CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and goal areas, both ends.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(x0, CY - 150, 150, 300);
    const gx0 = s < 0 ? PITCH.x : PITCH.x + PITCH.w - 64;
    ctx.strokeRect(gx0, CY - 95, 64, 190);
    const spotX = s < 0 ? PITCH.x + 104 : PITCH.x + PITCH.w - 104;
    ctx.beginPath();
    ctx.arc(spotX, CY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [x, y, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  // Goals with nets.
  for (const s of [-1, 1]) {
    const gx = s < 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(gx, CY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * GOAL.depth) / 6, CY - GOAL.mouth / 2);
      ctx.lineTo(gx + (i * GOAL.depth) / 6, CY + GOAL.mouth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, CY - GOAL.mouth / 2 + (i * GOAL.mouth) / 10);
      ctx.lineTo(gx + GOAL.depth, CY - GOAL.mouth / 2 + (i * GOAL.mouth) / 10);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, CY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
  }
  ctx.restore();
}

function drawPlayers(ctx, world) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_R * 0.75, PLAYER_R * 0.95, PLAYER_R * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: pulsing ring and marker.
    if (p.controlled) {
      const pulse = 1 + 0.12 * Math.sin(world.time * 6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (PLAYER_R + 7) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - PLAYER_R - 16);
      ctx.lineTo(p.x - 7, p.y - PLAYER_R - 26);
      ctx.lineTo(p.x + 7, p.y - PLAYER_R - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = font(11);
      ctx.textAlign = 'center';
      ctx.fillText('YOU', p.x, p.y - PLAYER_R - 30);
    }
    // Body.
    const grad = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, PLAYER_R + 2);
    grad.addColorStop(0, team.colour);
    grad.addColorStop(1, team.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.role === 'GK' ? '#ffe45e' : team.trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R - 1, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.face.x * (PLAYER_R - 2), p.y + p.face.y * (PLAYER_R - 2));
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = font(13);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawBall(ctx, world) {
  const ball = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R * 0.8, BALL_R * 0.9, BALL_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, BALL_R + 1);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#c8ccd4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22252c';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 4.5, ball.y - 3, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.5, ball.y + 2.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'confetti') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.colour;
      ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      ctx.restore();
    } else {
      ctx.globalAlpha = a * 0.7;
      ctx.fillStyle = '#d9f2c2';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const pill = { x: 400, y: 10, w: 480, h: 52 };
  ctx.fillStyle = 'rgba(8,12,22,0.88)';
  roundRect(ctx, pill.x, pill.y, pill.w, pill.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, pill.x, pill.y, pill.w, pill.h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team chips.
  ctx.fillStyle = TEAMS.ember.colour;
  roundRect(ctx, pill.x + 14, pill.y + 12, 96, 28, 7);
  ctx.fill();
  ctx.fillStyle = TEAMS.azure.colour;
  roundRect(ctx, pill.x + pill.w - 110, pill.y + 12, 96, 28, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(17);
  ctx.fillText('EMBER', pill.x + 62, pill.y + 27);
  ctx.fillText('AZURE', pill.x + pill.w - 62, pill.y + 27);
  // Score.
  ctx.font = font(30);
  ctx.fillText(`${world.score.ember}`, pill.x + 145, pill.y + 27);
  ctx.fillText('–', pill.x + 200, pill.y + 27);
  ctx.fillText(`${world.score.azure}`, pill.x + 255, pill.y + 27);
  // Clock.
  ctx.font = font(24);
  ctx.fillStyle = world.clock <= 15 && world.state === 'play' ? '#ff5d5d' : '#ffd166';
  ctx.fillText(fmtClock(world.clock), pill.x + 330, pill.y + 27);
  // Side labels.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(20);
  ctx.fillText('SUNSET STRIKERS', 24, 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = font(14);
  const mute = world.sound.muted ? 'MUTED' : 'SOUND ON';
  ctx.fillText(`${world.difficulty.toUpperCase()} • ${mute}`, VIEW.w - 24, 38);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
}

function drawHints(ctx) {
  const text = 'WASD / ARROWS move   •   SPACE shoot   •   X pass   •   SHIFT sprint   •   CLICK pass to a point   •   P pause   •   M mute';
  ctx.font = font(13, 600);
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(8,10,20,0.65)';
  roundRect(ctx, VIEW.w / 2 - w / 2 - 14, 688, w + 28, 28, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, 706);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,10,20,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, 150, 0, 260);
  grad.addColorStop(0, '#ffd166');
  grad.addColorStop(0.5, '#ff7b33');
  grad.addColorStop(1, '#ef476f');
  ctx.fillStyle = grad;
  ctx.font = font(76);
  ctx.fillText('SUNSET STRIKERS', VIEW.w / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(20, 600);
  ctx.fillText('5-A-SIDE STREET SOCCER AT GOLDEN HOUR', VIEW.w / 2, 262);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = font(15, 600);
  ctx.fillText('A full 2-minute match — goals, a clock, AI teammates and opponents, synthesized sound', VIEW.w / 2, 296);
  // Difficulty buttons.
  for (const key of ['amateur', 'pro']) {
    const b = BUTTONS[key];
    const selected = world.difficulty === key;
    ctx.fillStyle = selected ? '#ff6b35' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = font(18);
    ctx.fillText(key.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2 + 6);
  }
  // Kick off button.
  const k = BUTTONS.kickoff;
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, k.x, k.y, k.w, k.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#b7f5c6';
  ctx.lineWidth = 2;
  roundRect(ctx, k.x, k.y, k.w, k.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(26);
  ctx.fillText('▶  KICK OFF', k.x + k.w / 2, k.y + k.h / 2 + 9);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = font(14, 600);
  ctx.fillText('WASD move  •  SPACE shoot  •  X pass  •  SHIFT sprint  •  CLICK pass to a point  •  P pause  •  M mute', VIEW.w / 2, 586);
  ctx.fillText('Press ENTER or click KICK OFF — you play as EMBER FC (orange), against AZURE FC (blue)', VIEW.w / 2, 614);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = font(12, 600);
  ctx.fillText('An original game — no commercial teams, art or sounds', VIEW.w / 2, 690);
}

function drawCountdown(ctx, world) {
  const n = world.stateT < 0.7 ? '3' : world.stateT < 1.4 ? '2' : world.stateT < 2.1 ? '1' : 'KICK OFF!';
  ctx.fillStyle = 'rgba(8,10,20,0.35)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(n === 'KICK OFF!' ? 84 : 150);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText(n, VIEW.w / 2, 400);
  ctx.shadowBlur = 0;
}

function drawGoalBanner(ctx, world) {
  const pop = 1 + 0.35 * Math.exp(-world.stateT * 4);
  const flash = Math.max(0, 0.35 - world.stateT * 0.3);
  ctx.fillStyle = `rgba(255,255,255,${flash})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.translate(VIEW.w / 2, 330);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  const team = TEAMS[world.goalTeam];
  ctx.fillStyle = team.colour;
  ctx.font = font(110);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 30;
  ctx.fillText('GOAL!', 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = font(30);
  ctx.fillText(`${team.name} SCORES!`, 0, 52);
  ctx.font = font(44);
  ctx.fillText(`${world.score.ember}  –  ${world.score.azure}`, 0, 118);
  ctx.restore();
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(8,10,20,0.8)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = font(64);
  ctx.fillText('FULL TIME', VIEW.w / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(72);
  ctx.fillText(`${world.score.ember}  –  ${world.score.azure}`, VIEW.w / 2, 320);
  const winner = world.score.ember > world.score.azure
    ? 'EMBER FC WINS THE SUNSET CUP!'
    : world.score.azure > world.score.ember
      ? 'AZURE FC WINS THE SUNSET CUP!'
      : "IT'S A DRAW — NOBODY TAKES THE CUP!";
  ctx.fillStyle = world.score.ember === world.score.azure ? '#ffffff' : TEAMS[world.score.ember > world.score.azure ? 'ember' : 'azure'].colour;
  ctx.font = font(28);
  ctx.fillText(winner, VIEW.w / 2, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = font(15, 600);
  ctx.fillText('Thanks for playing Sunset Strikers — a full match, played to the final whistle.', VIEW.w / 2, 420);
  const b = BUTTONS.again;
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#b7f5c6';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(24);
  ctx.fillText('↻  PLAY AGAIN', b.x + b.w / 2, b.y + b.h / 2 + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = font(14, 600);
  ctx.fillText('Press ENTER or click PLAY AGAIN', VIEW.w / 2, 612);
}

export function draw(ctx, world) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawSkyAndStands(ctx, world);
  drawPitch(ctx);
  drawPlayers(ctx, world);
  drawBall(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawScoreboard(ctx, world);
  if (world.state === 'play') drawHints(ctx);
  if (world.state === 'title') drawTitle(ctx, world);
  else if (world.state === 'countdown') drawCountdown(ctx, world);
  else if (world.state === 'goal') drawGoalBanner(ctx, world);
  else if (world.state === 'fulltime') drawFullTime(ctx, world);
  else if (world.state === 'paused') {
    ctx.fillStyle = 'rgba(8,10,20,0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(64);
    ctx.fillText('PAUSED', VIEW.w / 2, 360);
    ctx.font = font(18, 600);
    ctx.fillText('Press P to resume', VIEW.w / 2, 410);
  }
}
