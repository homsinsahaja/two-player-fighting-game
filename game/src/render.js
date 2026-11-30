// Every pixel of Ember Clash: the volcano arena, the two fighters in their
// poses, the health bars, the timer and the announcements. Fighters are
// drawn from their state — no image files, no sprites, just canvas shapes.
import { FIGHTER_HEIGHT, FIGHTER_WIDTH, GROUND_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { MOVES } from './config.js';

const FRAMES = 1 / 60;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px "Arial Black", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(10, 6, 4, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// How far an attack's limb is extended right now, 0 at rest, 1 fully out.
function limbExtension(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return 0;
  const move = MOVES[fighter.move];
  const elapsed = fighter.stateTime / FRAMES;
  const total = move.startup + move.active + move.recover;
  if (elapsed < move.startup) return 0.25 + 0.75 * (elapsed / move.startup);
  if (elapsed < move.startup + move.active) return 1;
  return Math.max(0, 1 - (elapsed - move.startup - move.active) / move.recover);
}

function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const f = fighter.facing;
  const ext = limbExtension(fighter);
  const bob = fighter.state === 'idle' ? Math.sin(time * 3 + fighter.x * 0.01) * 2 : 0;
  const lean = fighter.state === 'hit' || fighter.state === 'blockstun' ? -0.28 * f
    : fighter.state === 'attack' && fighter.move === 'kick' ? 0.1 * f
    : fighter.state === 'block' ? -0.06 * f
    : 0.03 * f;
  const crouch = fighter.state === 'block' ? 10 : 0;
  const hipY = fighter.y - 72 + crouch;
  const shoulderY = fighter.y - 112 + crouch - bob;
  const headY = fighter.y - 130 + crouch - bob;
  const hipX = fighter.x;
  const shoulderX = fighter.x + Math.sin(lean) * 40;

  ctx.save();
  if (fighter.flash > 0) ctx.globalAlpha = 0.75;

  if (fighter.state === 'ko') {
    // Flat on the ground, face up, arms out.
    ctx.translate(fighter.x, GROUND_Y - 16);
    ctx.rotate(-f * 0.06);
    ctx.fillStyle = def.body;
    roundRect(ctx, -70, -14, 140, 28, 14);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-70, -4, 30, 8);
    ctx.beginPath();
    ctx.arc(78 * f, -6, 15, 0, Math.PI * 2);
    ctx.fillStyle = def.skin;
    ctx.fill();
    ctx.strokeStyle = def.body;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58, -10);
    ctx.lineTo(-84, -26);
    ctx.moveTo(-58, 6);
    ctx.lineTo(-84, 20);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Back leg.
  const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 22 : 0;
  const kickOut = fighter.state === 'attack' && fighter.move === 'kick' ? ext : 0;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX - 6 * f, hipY);
  if (fighter.state === 'jump') {
    ctx.lineTo(hipX - 18 * f, fighter.y - 26);
    ctx.lineTo(hipX - 30 * f, fighter.y - 8);
  } else {
    ctx.lineTo(hipX - 10 * f - walkSwing * 0.5, fighter.y - 34);
    ctx.lineTo(hipX - 16 * f - walkSwing, fighter.y - 2);
  }
  ctx.stroke();

  // Front leg (kicks out straight when kicking).
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX + 6 * f, hipY);
  if (kickOut > 0) {
    ctx.lineTo(hipX + (30 + kickOut * 62) * f, fighter.y - 96 - kickOut * 6);
  } else if (fighter.state === 'jump') {
    ctx.lineTo(hipX + 16 * f, fighter.y - 30);
    ctx.lineTo(hipX + 28 * f, fighter.y - 10);
  } else {
    ctx.lineTo(hipX + 12 * f + walkSwing * 0.5, fighter.y - 34);
    ctx.lineTo(hipX + 18 * f + walkSwing, fighter.y - 2);
  }
  ctx.stroke();

  // Torso, leaning with the pose.
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(lean);
  ctx.fillStyle = def.body;
  roundRect(ctx, -21, -8, 42, 52, 12);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-21, 30, 42, 7);
  ctx.fillStyle = def.dark;
  ctx.fillRect(-21, -8, 42, 8);
  ctx.restore();

  // Back arm.
  const armY = shoulderY + 8;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4 * f, armY);
  if (fighter.state === 'block') {
    ctx.lineTo(shoulderX - 16 * f, armY + 22);
  } else {
    ctx.lineTo(shoulderX - 22 * f, armY + 26);
  }
  ctx.stroke();

  // Front arm: punches and specials reach out, blocks guard the chest.
  const punchOut = fighter.state === 'attack' && (fighter.move === 'jab' || fighter.move === 'special') ? ext : 0;
  ctx.strokeStyle = def.skin;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 6 * f, armY);
  if (fighter.state === 'block') {
    ctx.lineTo(shoulderX + 26 * f, armY - 6);
    ctx.lineTo(shoulderX + 30 * f, armY + 20);
  } else if (punchOut > 0) {
    const reach = fighter.move === 'jab' ? 66 : 52;
    ctx.lineTo(shoulderX + (16 + punchOut * reach) * f, armY - 4);
  } else {
    ctx.lineTo(shoulderX + 20 * f, armY + 26);
  }
  ctx.stroke();
  // Fist.
  const fistX = fighter.state === 'block' ? shoulderX + 30 * f
    : punchOut > 0 ? shoulderX + (16 + punchOut * (fighter.move === 'jab' ? 66 : 52)) * f
    : shoulderX + 20 * f;
  const fistY = fighter.state === 'block' ? armY + 20 : punchOut > 0 ? armY - 4 : armY + 26;
  ctx.beginPath();
  ctx.arc(fistX, fistY, 9, 0, Math.PI * 2);
  ctx.fillStyle = fighter.move === 'special' && fighter.state === 'attack'
    ? (fighter.name === 'PYRA' ? '#ff9d00' : '#7fd4ff')
    : def.accent;
  ctx.fill();
  if (fighter.move === 'special' && fighter.state === 'attack' && ext > 0.5) {
    ctx.beginPath();
    ctx.arc(fistX + 10 * f, fistY, 12 + ext * 8, 0, Math.PI * 2);
    ctx.fillStyle = fighter.name === 'PYRA' ? 'rgba(255, 122, 26, 0.55)' : 'rgba(95, 212, 255, 0.55)';
    ctx.fill();
  }

  // Head with hair or crown.
  ctx.beginPath();
  ctx.arc(shoulderX + Math.sin(lean) * 14, headY, 17, 0, Math.PI * 2);
  ctx.fillStyle = def.skin;
  ctx.fill();
  if (fighter.name === 'PYRA') {
    // Flame hair, flickering.
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    const flick = Math.sin(time * 9 + fighter.x) * 3;
    ctx.moveTo(shoulderX - 17, headY - 6);
    ctx.quadraticCurveTo(shoulderX - 20, headY - 30 + flick, shoulderX - 6, headY - 24);
    ctx.quadraticCurveTo(shoulderX - 2, headY - 36 + flick, shoulderX + 8, headY - 24);
    ctx.quadraticCurveTo(shoulderX + 18, headY - 28, shoulderX + 16, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(shoulderX - 17, headY - 8, 34, 4);
  } else {
    // Ice crown.
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 16, headY - 8);
    ctx.lineTo(shoulderX - 12, headY - 30);
    ctx.lineTo(shoulderX - 4, headY - 14);
    ctx.lineTo(shoulderX + 2, headY - 32);
    ctx.lineTo(shoulderX + 10, headY - 14);
    ctx.lineTo(shoulderX + 16, headY - 28);
    ctx.lineTo(shoulderX + 16, headY - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes, always looking at the foe.
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(shoulderX + 7 * f, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHealthBar(ctx, x, y, width, fighter, alignLeft) {
  const hpFrac = Math.max(0, fighter.hp) / 100;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  roundRect(ctx, x - 3, y - 3, width + 6, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, width, 20);
  const fillW = width * hpFrac;
  const grad = ctx.createLinearGradient(x, y, x + width, y);
  if (alignLeft) {
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(1, '#ff5a1f');
  } else {
    grad.addColorStop(0, '#ff5a1f');
    grad.addColorStop(1, '#ffe14d');
  }
  ctx.fillStyle = grad;
  if (alignLeft) ctx.fillRect(x, y, fillW, 20);
  else ctx.fillRect(x + width - fillW, y, fillW, 20);
  // Ghost of recent damage.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(x, y, width, 3);
  // Meter.
  const meterFrac = fighter.meter / 100;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  roundRect(ctx, x - 3, y + 28, width + 6, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#12303f';
  ctx.fillRect(x, y + 31, width, 6);
  ctx.fillStyle = fighter.meter >= 50 ? '#37e0ff' : '#2b9fd8';
  if (alignLeft) ctx.fillRect(x, y + 31, width * meterFrac, 6);
  else ctx.fillRect(x + width - width * meterFrac, y + 31, width * meterFrac, 6);
  if (fighter.meter >= 50) text(ctx, 'SPECIAL READY', alignLeft ? x : x + width, y + 52, 11, '#37e0ff', alignLeft ? 'left' : 'right');
}

function drawPips(ctx, x, y, won, facing) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 26 * facing, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? '#ffd23f' : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffd23f';
    ctx.stroke();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  let time = 0;

  function drawArena(world) {
    // Sky: deep dusk over a volcano.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    sky.addColorStop(0, '#1a0b2e');
    sky.addColorStop(0.55, '#4a1533');
    sky.addColorStop(1, '#7a2415');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Volcano silhouette and glowing crater.
    ctx.fillStyle = '#160a18';
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.lineTo(300, 120);
    ctx.lineTo(380, 120);
    ctx.lineTo(430, 210);
    ctx.lineTo(470, 120);
    ctx.lineTo(560, 120);
    ctx.lineTo(660, 340);
    ctx.lineTo(960, 340);
    ctx.lineTo(960, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.ellipse(340, 122, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(340, 120, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lava fall from the crater.
    ctx.fillStyle = 'rgba(255, 122, 26, 0.5)';
    ctx.fillRect(330, 126, 8, 190);
    ctx.fillRect(352, 126, 5, 150);
    // Distant torches.
    for (const tx of [120, 840]) {
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath();
      ctx.arc(tx, 330, 6 + Math.sin(time * 6 + tx) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 157, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(tx, 330, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Floor: dark stone slabs.
    ctx.fillStyle = '#241a20';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#2e2230';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 6);
    ctx.fillStyle = '#ff5a1a';
    ctx.fillRect(0, GROUND_Y + 6, VIEW_WIDTH, 3);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 2;
    for (let x = 80; x < VIEW_WIDTH; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 10);
      ctx.lineTo(x - 14, VIEW_HEIGHT);
      ctx.stroke();
    }
    // Lava pool glowing at the very bottom.
    const lava = ctx.createLinearGradient(0, VIEW_HEIGHT - 26, 0, VIEW_HEIGHT);
    lava.addColorStop(0, 'rgba(255, 90, 26, 0)');
    lava.addColorStop(1, 'rgba(255, 90, 26, 0.55)');
    ctx.fillStyle = lava;
    ctx.fillRect(0, VIEW_HEIGHT - 26, VIEW_WIDTH, 26);
    // Floating embers.
    for (const ember of world.embers) {
      ctx.globalAlpha = ember.alpha;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawProjectiles(world) {
    for (const shot of world.projectiles) {
      ctx.save();
      ctx.translate(shot.x, shot.y);
      ctx.fillStyle = shot.color;
      ctx.beginPath();
      ctx.arc(0, 0, shot.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(-3, -3, shot.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shot.color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, shot.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(world) {
    for (const part of world.particles) {
      ctx.globalAlpha = Math.max(0, 1 - part.age / part.life);
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(world) {
    const { p1, p2 } = world;
    text(ctx, p1.name, 30, 26, 22, '#ffb347', 'left');
    text(ctx, p2.name, VIEW_WIDTH - 30, 26, 22, '#7fd4ff', 'right');
    drawHealthBar(ctx, 30, 40, 360, p1, true);
    drawHealthBar(ctx, VIEW_WIDTH - 390, 40, 360, p2, false);
    drawPips(ctx, 44, 110, p1.roundsWon, 1);
    drawPips(ctx, VIEW_WIDTH - 44, 110, p2.roundsWon, -1);
    // Timer.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    roundRect(ctx, VIEW_WIDTH / 2 - 42, 30, 84, 52, 10);
    ctx.fill();
    text(ctx, String(Math.max(0, Math.ceil(world.timer))), VIEW_WIDTH / 2, 57, 34, world.timer <= 10 && world.phase === 'fight' ? '#ff5a4d' : '#ffffff');
    text(ctx, `ROUND ${world.round}`, VIEW_WIDTH / 2, 96, 13, '#ffd23f');
    // Controls reminder during the fight.
    if (world.phase === 'fight' || world.phase === 'intro') {
      text(ctx, 'P1: A/D move · W jump · S block · F punch · G kick · H fireball', 30, VIEW_HEIGHT - 16, 12, 'rgba(255, 255, 255, 0.6)', 'left', 700);
      text(ctx, 'P2: ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; shard', VIEW_WIDTH - 30, VIEW_HEIGHT - 16, 12, 'rgba(255, 255, 255, 0.6)', 'right', 700);
    }
  }

  function drawAnnounce(world) {
    if (!world.announce) return;
    const big = world.phase === 'matchEnd' || world.announce === 'K.O.!';
    const size = big ? 64 : 52;
    const y = world.phase === 'matchEnd' ? 190 : 220;
    const color = world.announce === 'K.O.!' ? '#ff4d2e' : world.phase === 'matchEnd' ? '#ffd23f' : '#ffffff';
    const scale = world.phase === 'intro' ? 1 + Math.max(0, 0.25 - world.phaseTime) : 1;
    ctx.save();
    ctx.translate(VIEW_WIDTH / 2, y);
    ctx.scale(scale, scale);
    text(ctx, world.announce, 0, 0, size, color);
    ctx.restore();
    if (world.announceSub) text(ctx, world.announceSub, VIEW_WIDTH / 2, y + 48, 18, '#ffe9b0');
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(10, 4, 8, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text(ctx, 'EMBER CLASH', VIEW_WIDTH / 2, 108, 72, '#ffb347');
    text(ctx, 'TWO-PLAYER FIGHTING · ONE VOLCANO · BEST OF THREE', VIEW_WIDTH / 2, 152, 16, '#ffe9b0', 'center', 700);
    // The two fighters posed, facing each other.
    ctx.save();
    ctx.translate(0, 0);
    drawFighter(ctx, { ...world.p1, x: 300, y: GROUND_Y, facing: 1, state: 'idle', stateTime: 0, flash: 0, walkPhase: 0 }, time);
    drawFighter(ctx, { ...world.p2, x: VIEW_WIDTH - 300, y: GROUND_Y, facing: -1, state: 'idle', stateTime: 0, flash: 0, walkPhase: 0 }, time);
    ctx.restore();
    text(ctx, 'VS', VIEW_WIDTH / 2, 380, 44, '#ff4d2e');
    const blink = Math.sin(time * 4) > -0.2;
    if (blink) text(ctx, 'PRESS ENTER TO START', VIEW_WIDTH / 2, 452, 24, '#ffffff');
    text(ctx, 'P1  A/D move · W jump · S block · F punch · G kick · H fireball', VIEW_WIDTH / 2, 496, 14, 'rgba(255, 255, 255, 0.75)', 'center', 700);
    text(ctx, 'P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; ice shard', VIEW_WIDTH / 2, 518, 14, 'rgba(255, 255, 255, 0.75)', 'center', 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 4, 6, 0.7)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text(ctx, 'PAUSED', VIEW_WIDTH / 2, 240, 56, '#ffffff');
    text(ctx, 'Press P to resume', VIEW_WIDTH / 2, 300, 18, '#ffe9b0');
  }

  return {
    draw(world, screen) {
      time += 1 / 60;
      ctx.save();
      if (world.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawArena(world);
      if (screen === 'title') {
        drawTitle(world);
      } else {
        drawProjectiles(world);
        drawFighter(ctx, world.p2, time);
        drawFighter(ctx, world.p1, time);
        drawParticles(world);
        drawHud(world);
        drawAnnounce(world);
        if (screen === 'paused') drawPaused();
      }
      ctx.restore();
    },
  };
}
