// One fighter: its body, its state machine and its hurt. The world owns the
// match; the fighter only knows how it moves, what it is doing, and what a
// hit does to it. Every pose the renderer draws comes from these fields.
import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTER_HEIGHT, FIGHTER_WIDTH, GRAVITY,
  GROUND_Y, JUMP_SPEED, MAX_METER, MOVES, WALK_SPEED,
} from './config.js';

const FRAMES = 1 / 60;

export function createFighter(def, facing) {
  const fighter = {
    def,
    name: def.name,
    x: def.startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveHitDone: false,
    flash: 0,
    walkPhase: 0,
    onGround: true,
    ko: false,

    reset(x, facingTo) {
      this.x = x;
      this.y = GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = facingTo;
      this.hp = 100;
      this.meter = 0;
      this.state = 'idle';
      this.stateTime = 0;
      this.move = null;
      this.moveHitDone = false;
      this.flash = 0;
      this.ko = false;
    },

    // The front edge of the body, where attacks start from.
    front() {
      return this.x + (this.facing * FIGHTER_WIDTH) / 2;
    },

    // The box an active attack threatens, or null when no attack is live.
    attackBox() {
      if (this.state !== 'attack' || !this.move) return null;
      const move = MOVES[this.move];
      const elapsed = this.stateTime / FRAMES;
      if (elapsed < move.startup || elapsed >= move.startup + move.active) return null;
      const reach = this.move === 'special' ? 0 : move.range;
      if (reach === 0) return null;
      const front = this.front();
      const left = this.facing === 1 ? front : front - reach;
      return { left, top: this.y - FIGHTER_HEIGHT + 28, width: reach, height: 78 };
    },

    hurtBox() {
      return {
        left: this.x - FIGHTER_WIDTH / 2,
        top: this.y - FIGHTER_HEIGHT,
        width: FIGHTER_WIDTH,
        height: FIGHTER_HEIGHT,
      };
    },

    isBlocking() {
      return this.state === 'block';
    },

    canAct() {
      return this.state === 'idle' || this.state === 'walk' || this.state === 'block' || this.state === 'jump';
    },

    startAttack(name) {
      if (name === 'special' && this.meter < 50) return false;
      if (name === 'special') this.meter -= 50;
      this.state = 'attack';
      this.move = name;
      this.stateTime = 0;
      this.moveHitDone = false;
      this.vx = 0;
      return true;
    },

    takeHit(move, blocked) {
      const damage = blocked ? 1 : move.damage;
      this.hp = Math.max(0, this.hp - damage);
      this.meter = Math.min(MAX_METER, this.meter + 6);
      this.flash = 0.12;
      if (this.hp <= 0) {
        this.state = 'ko';
        this.ko = true;
        this.stateTime = 0;
        this.vx = -this.facing * 140;
        return 'ko';
      }
      if (blocked) {
        this.state = 'blockstun';
        this.stateTime = 0;
        this.vx = -this.facing * move.push * 1.6;
      } else {
        this.state = 'hit';
        this.stateTime = 0;
        this.vx = -this.facing * move.push * 2.4;
      }
      return blocked ? 'blocked' : 'hit';
    },

    gainMeter(amount) {
      this.meter = Math.min(MAX_METER, this.meter + amount);
    },

    // One fixed step of orders: what the fighter tries to do this frame.
    command(input, foeX) {
      if (!this.canAct()) return;
      this.facing = foeX >= this.x ? 1 : -1;
      if (this.state === 'jump' && !this.onGround) return;
      if (input.punch) { this.startAttack('jab'); return; }
      if (input.kick) { this.startAttack('kick'); return; }
      if (input.special) { this.startAttack('special'); return; }
      if (input.block && this.onGround) {
        this.state = 'block';
        this.stateTime = 0;
        this.vx = 0;
        return;
      }
      if (input.jump && this.onGround) {
        this.state = 'jump';
        this.stateTime = 0;
        this.vy = -JUMP_SPEED;
        this.onGround = false;
        return;
      }
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir !== 0 && this.onGround) {
        this.state = 'walk';
        this.vx = dir * WALK_SPEED;
        this.walkPhase += 0.28;
      } else if (this.onGround) {
        this.state = 'idle';
        this.vx = 0;
      }
      if (this.state === 'block' && !input.block) {
        this.state = 'idle';
        this.stateTime = 0;
      }
    },

    // One fixed step of physics and timers; returns 'landed' when a jump ends.
    update(dt) {
      this.stateTime += dt;
      if (this.flash > 0) this.flash -= dt;
      if (!this.onGround) {
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          this.vy = 0;
          this.onGround = true;
          if (this.state === 'jump') { this.state = 'idle'; this.stateTime = 0; }
          return 'landed';
        }
      }
      if (this.state === 'attack' && this.move) {
        const move = MOVES[this.move];
        const total = (move.startup + move.active + move.recover) * FRAMES;
        if (this.stateTime >= total) {
          this.state = 'idle';
          this.move = null;
          this.stateTime = 0;
        }
      } else if (this.state === 'hit') {
        const move = this.lastMove;
        const stun = (move ? move.hitstun : 13) * FRAMES;
        if (this.stateTime >= stun) { this.state = 'idle'; this.stateTime = 0; }
      } else if (this.state === 'blockstun') {
        const move = this.lastMove;
        const stun = (move ? move.blockstun : 9) * FRAMES;
        if (this.stateTime >= stun) { this.state = 'idle'; this.stateTime = 0; }
      }
      // Friction on the ground: knockback slides, then stops.
      if (this.onGround && this.state !== 'walk') this.vx *= Math.pow(0.0001, dt);
      if (Math.abs(this.vx) < 4) this.vx = 0;
      this.x += this.vx * dt;
      this.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, this.x));
      return null;
    },
  };
  return fighter;
}
