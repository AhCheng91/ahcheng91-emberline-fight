// One deterministic fighter: axis motion, buffered actions, guard, jump and move-phase hit volumes.
import { FIGHTERS, STAGE, STEP } from './config.js';
import { MOVES } from './moves.js';
import { INPUT_BUFFER_FRAMES } from './input.js';

export class Fighter {
  constructor(kind, index) { this.kind = kind; this.index = index; this.spec = FIGHTERS[kind]; this.reset(); }
  reset(meter = 0) {
    Object.assign(this, { x: this.index ? 1.7 : -1.7, y: 0, vy: 0, vx: 0, facing: this.index ? -1 : 1,
      health: this.spec.health, ghost: this.spec.health, meter, state: 'idle', stun: 0, move: null, moveFrame: 0,
      moveSerial: 0, hitWindows: [], connected: false, crouching: false, guarding: false, buffer: null,
      koFrame: 0, victory: false, interruptedMove: null, lastHitFrame: -1000 });
  }
  canAct() { return !['ko', 'hitstun', 'blockstun'].includes(this.state); }
  queueInput(input) {
    const action = input.super ? 'super' : input.heavy ? 'heavy' : input.light ? 'light' : input.jump ? 'jump' : null;
    if (!action) return;
    const special = action === 'light' && ((this.kind === 'volt' && input.move === this.facing) || (this.kind === 'kiln' && input.crouch));
    this.buffer = { key: special ? 'special' : action, frames: INPUT_BUFFER_FRAMES };
  }
  startMove(key) {
    const move = MOVES[this.kind][key];
    if (!move || this.meter < move.meterCost) return false;
    this.meter -= move.meterCost; this.move = move; this.moveFrame = 0; this.moveSerial++;
    this.state = 'attack'; this.hitWindows = []; this.connected = false; this.buffer = null; this.guarding = false; return true;
  }
  step(input, opponent) {
    if (this.state === 'ko') { this.koFrame++; this.move = null; this.x += this.vx; this.vx *= .88; this.clamp(); return; }
    if (this.state !== 'attack' && this.state !== 'hitstun') this.facing = opponent.x < this.x ? -1 : 1;
    this.crouching = Boolean(input.crouch && this.y === 0);
    this.guarding = Boolean((input.guard || input.move === -this.facing) && this.y === 0);
    if (this.buffer) { this.buffer.frames--; if (this.buffer.frames < 0) this.buffer = null; }
    this.queueInput(input);
    if (this.y > 0 || this.vy > 0) {
      const gravity = 2 * 1.3 / (this.spec.jumpApex ** 2);
      this.y = Math.max(0, this.y + this.vy * STEP); this.vy -= gravity * STEP;
      if (this.y === 0) this.vy = 0;
    }
    this.x += this.vx; this.vx *= .75;
    if (Math.abs(this.vx) < .001) this.vx = 0;
    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stun--;
      if (this.stun <= 0) { this.state = this.y ? 'jump' : 'idle'; this.interruptedMove = null; }
      else { this.clamp(); return; }
    }
    if (this.state === 'attack') {
      this.moveFrame++;
      if (this.move.motion === 'dash' && this.moveFrame <= this.move.startup) this.x += this.facing * this.move.dash / this.move.startup;
      const canCancel = this.move.cancel && this.connected && this.moveFrame >= this.move.startup + this.move.active;
      if (canCancel && this.buffer && ['heavy', 'special', 'super'].includes(this.buffer.key)) this.startMove(this.buffer.key);
      if (this.moveFrame >= this.move.startup + this.move.active + this.move.recovery) { this.state = this.y ? 'jump' : 'idle'; this.move = null; }
      else { this.clamp(); return; }
    }
    if (this.buffer && this.canAct()) {
      if (this.buffer.key === 'jump' && this.y === 0) {
        this.vy = 2 * 1.3 / this.spec.jumpApex; this.state = 'jump'; this.buffer = null;
      } else if (this.buffer.key !== 'jump' && this.startMove(this.buffer.key)) { this.clamp(); return; }
    }
    if (this.y > 0 || this.vy > 0) { this.state = 'jump'; this.x += input.move * this.spec.walk * STEP * .8; }
    else if (this.guarding && (input.guard || opponent.state === 'attack')) this.state = 'guard';
    else if (input.crouch) this.state = 'crouch';
    else if (input.move) { this.x += input.move * this.spec.walk * STEP; this.state = 'walk'; }
    else this.state = 'idle';
    this.clamp();
  }
  clamp() { this.x = Math.max(-STAGE.edge, Math.min(STAGE.edge, this.x)); }
  phase() {
    if (!this.move) return 'none';
    return this.moveFrame < this.move.startup ? 'startup' : this.moveFrame < this.move.startup + this.move.active ? 'active' : 'recovery';
  }
  liveHitVolume() {
    if (this.state !== 'attack' || !this.move || this.phase() !== 'active') return null;
    if (this.move.key === 'special' && this.move.motion === 'shockwave') return null;
    const offset = this.moveFrame - this.move.startup;
    let window = 0, damage = this.move.damage;
    if (this.move.hits) {
      window = this.move.hits.findIndex(h => offset >= h.at && offset < h.at + 3);
      if (window < 0) return null; damage = this.move.hits[window].damage;
    }
    if (this.hitWindows.includes(window)) return null;
    return { owner: this.index, x: this.x, y: this.y, facing: this.facing, near: this.move.near,
      far: this.move.far, height: this.move.height, move: this.move, window, damage };
  }
  receiveHit(move, frame, blocked, pushDirection, damage) {
    this.lastHitFrame = frame; this.health = Math.max(0, this.health - damage);
    this.interruptedMove = this.move || this.interruptedMove; this.move = null; this.buffer = null;
    this.state = this.health === 0 ? 'ko' : blocked ? 'blockstun' : 'hitstun';
    this.stun = blocked ? move.blockstun : move.hitstun;
    this.vx = pushDirection * move.pushback * (blocked ? .2 : .32);
    this.x += pushDirection * move.pushback * (blocked ? .2 : .4);
    if (!blocked && move.launch && this.health > 0) this.vy = move.launch;
    this.clamp();
  }
}
