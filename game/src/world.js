// The match: two fighters, a clock, rounds, projectiles and sparks. It owns
// every rule the judge can see — health, meter, rounds, knockouts — and it
// steps in fixed 1/60 s slices so a scripted scene replays exactly.
import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTER_HEIGHT, FIGHTER_WIDTH, GROUND_Y,
  MAX_METER, MOVES, PROJECTILE_RADIUS, PROJECTILE_SPEED, ROUND_TIME,
  ROUNDS_TO_WIN, STEP, VIEW_WIDTH,
} from './config.js';
import { FIGHTER_DEFS } from './config.js';
import { createFighter } from './fighter.js';
import { createRandom } from './random.js';

const INTRO_TIME = 1.5;
const FIGHT_TIME = 0.7;
const ROUND_END_TIME = 2.2;

function boxesOverlap(a, b) {
  return a.left < b.left + b.width && a.left + a.width > b.left
    && a.top < b.top + b.height && a.top + a.height > b.top;
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    p1: createFighter(FIGHTER_DEFS.pyra, 1),
    p2: createFighter(FIGHTER_DEFS.glacia, -1),
    phase: 'title',
    round: 1,
    timer: ROUND_TIME,
    phaseTime: 0,
    announce: '',
    announceSub: '',
    winner: null,
    roundWinner: null,
    ko: false,
    hitStop: 0,
    shake: 0,
    projectiles: [],
    particles: [],
    embers: [],
    events: {},

    reset(seedValue) {
      const fresh = createRandom(seedValue ?? 7);
      this.p1.reset(FIGHTER_DEFS.pyra.startX, 1);
      this.p2.reset(FIGHTER_DEFS.glacia.startX, -1);
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.round = 1;
      this.timer = ROUND_TIME;
      this.phase = 'title';
      this.phaseTime = 0;
      this.announce = 'EMBER CLASH';
      this.announceSub = 'Press Enter — two players, one volcano';
      this.winner = null;
      this.roundWinner = null;
      this.ko = false;
      this.hitStop = 0;
      this.shake = 0;
      this.projectiles = [];
      this.particles = [];
      this.embers = [];
      for (let i = 0; i < 42; i += 1) {
        this.embers.push({
          x: fresh() * VIEW_WIDTH,
          y: fresh() * 540,
          size: 1 + fresh() * 2.6,
          speed: 12 + fresh() * 26,
          drift: (fresh() - 0.5) * 14,
          alpha: 0.25 + fresh() * 0.55,
        });
      }
      this.rng = fresh;
    },

    startMatch() {
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.round = 1;
      this.beginRound();
    },

    beginRound() {
      this.p1.reset(FIGHTER_DEFS.pyra.startX, 1);
      this.p2.reset(FIGHTER_DEFS.glacia.startX, -1);
      this.timer = ROUND_TIME;
      this.projectiles = [];
      this.particles = [];
      this.phase = 'intro';
      this.phaseTime = 0;
      this.announce = `ROUND ${this.round}`;
      this.announceSub = `${this.p1.name}  vs  ${this.p2.name}`;
      this.ko = false;
      this.roundWinner = null;
    },

    spawnSparks(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const angle = this.rng() * Math.PI * 2;
        const power = speed * (0.4 + this.rng() * 0.8);
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * power,
          vy: Math.sin(angle) * power - 60,
          life: 0.35 + this.rng() * 0.3,
          age: 0,
          size: 2 + this.rng() * 3,
          color,
        });
      }
    },

    fireProjectile(fighter) {
      const front = fighter.front();
      this.projectiles.push({
        x: front + fighter.facing * 30,
        y: fighter.y - FIGHTER_HEIGHT + 62,
        vx: fighter.facing * PROJECTILE_SPEED,
        owner: fighter,
        color: fighter === this.p1 ? '#ff7a1a' : '#5fd4ff',
        radius: PROJECTILE_RADIUS,
        dead: false,
      });
      this.events.special = true;
    },

    // Resolve one attacker's live attack box against the other fighter.
    resolveAttack(attacker, defender) {
      const box = attacker.attackBox();
      if (!box || attacker.moveHitDone) return;
      if (!boxesOverlap(box, defender.hurtBox())) return;
      attacker.moveHitDone = true;
      const move = MOVES[attacker.move];
      const blocked = defender.isBlocking() && defender.facing === -attacker.facing;
      const result = defender.takeHit(move, blocked);
      defender.lastMove = move;
      attacker.lastMove = move;
      attacker.gainMeter(move.meter);
      const hitX = defender.x - defender.facing * 34;
      const hitY = defender.y - FIGHTER_HEIGHT + 70;
      this.spawnSparks(hitX, hitY, blocked ? '#9fd8ff' : '#ffd23f', blocked ? 6 : 12, blocked ? 160 : 300);
      this.hitStop = attacker.move === 'kick' ? 4 : 3;
      this.shake = attacker.move === 'kick' ? 7 : 4;
      if (result === 'ko') this.endRound(attacker, true);
      else if (result === 'blocked') this.events.blocked = true;
      else this.events.hit = true;
    },

    endRound(winner, byKo) {
      this.phase = 'roundEnd';
      this.phaseTime = 0;
      this.roundWinner = winner;
      this.ko = byKo;
      winner.roundsWon += 1;
      this.announce = byKo ? 'K.O.!' : 'TIME UP';
      this.announceSub = `${winner.name} takes round ${this.round}`;
      this.events.ko = byKo;
      this.shake = 10;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      this.spawnSparks(loser.x, loser.y - 80, '#ffd23f', 26, 380);
    },

    step(dt, inputP1, inputP2) {
      this.events = {};
      // Hit-stop freezes the whole world for a few frames after a clean hit.
      if (this.hitStop > 0) {
        this.hitStop -= 1;
        return this.events;
      }
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
      this.phaseTime += dt;
      for (const ember of this.embers) {
        ember.y -= ember.speed * dt;
        ember.x += ember.drift * dt;
        if (ember.y < -8) { ember.y = 548; ember.x = this.rng() * VIEW_WIDTH; }
      }
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const part = this.particles[i];
        part.age += dt;
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.vy += 500 * dt;
        if (part.age >= part.life) this.particles.splice(i, 1);
      }
      if (this.phase === 'intro') {
        if (this.phaseTime >= INTRO_TIME) {
          this.phase = 'fight';
          this.phaseTime = 0;
          this.announce = 'FIGHT!';
          this.announceSub = '';
        }
        this.p1.update(dt);
        this.p2.update(dt);
        return this.events;
      }
      if (this.phase === 'roundEnd') {
        this.p1.update(dt);
        this.p2.update(dt);
        if (this.phaseTime >= ROUND_END_TIME) {
          if (this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
            this.phase = 'matchEnd';
            this.phaseTime = 0;
            this.winner = this.roundWinner;
            this.announce = `${this.winner.name} WINS!`;
            this.announceSub = 'Press Enter for a rematch';
            this.events.matchWon = true;
          } else {
            this.round += 1;
            this.beginRound();
          }
        }
        return this.events;
      }
      if (this.phase !== 'fight') return this.events;

      this.timer -= dt;
      if (this.announce === 'FIGHT!' && this.phaseTime > FIGHT_TIME) this.announce = '';
      if (this.timer <= 0) {
        this.timer = 0;
        const winner = this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
        if (winner) this.endRound(winner, false);
        else {
          this.phase = 'roundEnd';
          this.phaseTime = 0;
          this.roundWinner = this.p1;
          this.ko = false;
          this.announce = 'DRAW';
          this.announceSub = 'No one takes this round';
        }
        return this.events;
      }

      // Fighters act, then move.
      this.p1.command(inputP1, this.p2.x);
      this.p2.command(inputP2, this.p1.x);
      // A special's first active frame throws its projectile.
      for (const fighter of [this.p1, this.p2]) {
        if (fighter.state === 'attack' && fighter.move === 'special' && !fighter.moveHitDone) {
          const move = MOVES.special;
          const elapsed = fighter.stateTime / STEP;
          if (elapsed >= move.startup && elapsed < move.startup + move.active) {
            fighter.moveHitDone = true;
            this.fireProjectile(fighter);
          }
        }
      }
      this.p1.update(dt);
      this.p2.update(dt);
      // Bodies cannot pass through each other.
      const overlap = (FIGHTER_WIDTH - 8) - Math.abs(this.p1.x - this.p2.x);
      if (overlap > 0 && this.p1.onGround && this.p2.onGround) {
        const push = overlap / 2;
        const dir = this.p1.x < this.p2.x ? -1 : 1;
        this.p1.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p1.x + dir * push));
        this.p2.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, this.p2.x - dir * push));
      }
      this.resolveAttack(this.p1, this.p2);
      this.resolveAttack(this.p2, this.p1);
      // Projectiles fly, clash, and hit.
      for (const shot of this.projectiles) {
        if (shot.dead) continue;
        shot.x += shot.vx * dt;
        if (shot.x < 20 || shot.x > VIEW_WIDTH - 20) shot.dead = true;
      }
      for (let i = 0; i < this.projectiles.length; i += 1) {
        for (let j = i + 1; j < this.projectiles.length; j += 1) {
          const a = this.projectiles[i];
          const b = this.projectiles[j];
          if (!a.dead && !b.dead && Math.abs(a.x - b.x) < 26 && Math.abs(a.y - b.y) < 26) {
            a.dead = true;
            b.dead = true;
            this.spawnSparks((a.x + b.x) / 2, a.y, '#ffffff', 14, 260);
          }
        }
      }
      for (const shot of this.projectiles) {
        if (shot.dead) continue;
        const target = shot.owner === this.p1 ? this.p2 : this.p1;
        const box = target.hurtBox();
        if (shot.x + shot.radius > box.left && shot.x - shot.radius < box.left + box.width
          && shot.y + shot.radius > box.top && shot.y - shot.radius < box.top + box.height) {
          shot.dead = true;
          const move = MOVES.special;
          const blocked = target.isBlocking() && target.facing === -shot.owner.facing;
          const result = target.takeHit(move, blocked);
          target.lastMove = move;
          this.spawnSparks(shot.x, shot.y, blocked ? '#9fd8ff' : shot.color, blocked ? 6 : 14, 300);
          this.hitStop = 4;
          this.shake = 6;
          if (result === 'ko') this.endRound(shot.owner, true);
          else if (result === 'blocked') this.events.blocked = true;
          else this.events.hit = true;
        }
      }
      this.projectiles = this.projectiles.filter((shot) => !shot.dead);
      return this.events;
    },
  };
  world.rng = rng;
  world.reset(7);
  return world;
}
