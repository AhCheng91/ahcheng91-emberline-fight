// Best-of-three deterministic rules. step(inputs) advances exactly one 60 Hz frame, including hitstop.
import { Fighter } from './fighter.js';
import { MATCH } from './config.js';
import { neutralInput } from './input.js';

export class Match {
  constructor(seed = 7) { this.seed = seed >>> 0; this.reset(); }
  reset() {
    this.frame = 0; this.round = 1; this.score = [0, 0]; this.timer = MATCH.timer * 60;
    this.fighters = [new Fighter('volt', 0), new Fighter('kiln', 1)];
    this.phase = 'intro'; this.phaseFrame = 0; this.hitstop = 0; this.events = []; this.projectiles = [];
    this.combo = [{ count: 0, damage: 0, until: 0 }, { count: 0, damage: 0, until: 0 }];
    this.lastImpactFrame = -1000; this.lastContact = null; this.winner = null; this.roundWinner = null;
    this.lastCallout = null; this.history = []; this.rng = this.seed;
  }
  random() { this.rng ^= this.rng << 13; this.rng ^= this.rng >>> 17; this.rng ^= this.rng << 5; return (this.rng >>> 0) / 4294967296; }
  emit(type, data = {}) {
    const event = { type, frame: this.frame, seed: this.random(), ...data }; this.events.push(event); this.history.push(event);
    if (this.history.length > 80) this.history.shift(); return event;
  }
  nextRound() {
    this.round++; this.timer = MATCH.timer * 60; this.phase = 'intro'; this.phaseFrame = 0;
    this.fighters.forEach(f => f.reset()); this.projectiles = [];
    this.combo.forEach(c => Object.assign(c, { count: 0, damage: 0, until: 0 }));
    this.emit('round');
  }
  finishRound(reason) {
    if (this.phase !== 'fight') return;
    const [a, b] = this.fighters;
    const winner = a.health === b.health ? null : a.health > b.health ? 0 : 1;
    this.roundWinner = winner;
    if (winner !== null) this.score[winner]++;
    this.phaseFrame = 0; this.phase = winner !== null && this.score[winner] >= MATCH.wins ? 'matchOver' : 'roundOver';
    if (this.phase === 'matchOver') this.winner = winner;
    if (winner !== null) this.fighters[winner].victory = true;
    this.emit('ko', { winner, reason });
  }
  step(inputs = [neutralInput(), neutralInput()]) {
    this.frame++; this.events = [];
    for (const f of this.fighters) if (this.frame - f.lastHitFrame > 28) f.ghost = Math.max(f.health, f.ghost - .5);
    if (this.hitstop > 0) { this.fighters.forEach((f, i) => f.queueInput(inputs[i] || neutralInput())); this.hitstop--; return this.events; }
    if (this.phase === 'intro') {
      if (++this.phaseFrame >= MATCH.intro) { this.phase = 'fight'; this.phaseFrame = 0; this.emit('fight'); }
      return this.events;
    }
    if (this.phase === 'roundOver' || this.phase === 'matchOver') {
      this.phaseFrame++;
      this.fighters.forEach((f, i) => { if (f.state === 'ko') f.step(neutralInput(), this.fighters[1 - i]); });
      if (this.phase === 'roundOver' && this.phaseFrame >= MATCH.intermission) this.nextRound();
      return this.events;
    }
    this.timer = Math.max(0, this.timer - 1);
    const serials = this.fighters.map(f => f.moveSerial);
    this.fighters.forEach((f, i) => f.step(inputs[i] || neutralInput(), this.fighters[1 - i]));
    this.separateFighters();
    this.fighters.forEach((f, i) => {
      if (f.moveSerial !== serials[i]) this.emit(f.move.key === 'super' ? 'super' : 'whoosh', { owner: i, move: f.move, x: f.x, y: f.y + 1.3 });
      if (f.state === 'attack' && f.move.key === 'special' && f.move.motion === 'shockwave' && f.moveFrame === f.move.startup) {
        this.projectiles.push({ owner: i, x: f.x + f.facing * .5, origin: f.x, facing: f.facing, travel: 0, move: f.move, active: true });
        this.emit('shockwave', { owner: i, x: f.x, y: .1 });
      }
    });
    // Gather before applying so a genuine same-frame trade can connect both ways.
    const volumes = this.fighters.map(f => f.liveHitVolume()).filter(Boolean);
    for (const p of this.projectiles) if (p.active) {
      p.x += p.facing * .15; p.travel += .15;
      if (p.travel > p.move.far) { p.active = false; continue; }
      volumes.push({ owner: p.owner, x: p.x, y: 0, facing: p.facing, near: 0, far: .6, height: 'low', move: p.move, damage: p.move.damage, projectile: p, window: 0 });
    }
    const hits = volumes.filter(v => this.inRange(v, this.fighters[1 - v.owner]));
    for (const v of hits) this.resolveHit(v);
    this.projectiles = this.projectiles.filter(p => p.active);
    if (this.fighters.some(f => f.health <= 0)) this.finishRound('ko');
    else if (this.timer === 0) this.finishRound('timeout');
    return this.events;
  }
  inRange(v, defender) {
    if (defender.state === 'ko') return false;
    const distance = (defender.x - v.x) * v.facing;
    if (distance < v.near - defender.spec.radius || distance > v.far + defender.spec.radius) return false;
    if (v.height === 'low' && defender.y > .25) return false;
    if (v.height !== 'low' && Math.abs(defender.y - v.y) > (defender.crouching ? .75 : 1.55)) return false;
    return true;
  }
  resolveHit(v) {
    const attacker = this.fighters[v.owner], defender = this.fighters[1 - v.owner], move = v.move;
    const blocked = defender.guarding && defender.y === 0 && !['attack', 'hitstun', 'ko'].includes(defender.state)
      && (v.height === 'mid' || (v.height === 'low' ? defender.crouching : !defender.crouching));
    const combo = this.combo[v.owner];
    const continuing = defender.state === 'hitstun' && combo.count > 0;
    if (!blocked && !continuing) Object.assign(combo, { count: 0, damage: 0 });
    const scale = Math.max(.4, 1 - Math.max(0, combo.count - 1) * .14);
    const damage = blocked ? move.chip : Math.max(1, Math.round(v.damage * scale));
    const x = defender.x - v.facing * (defender.spec.radius + .32), y = v.height === 'low' ? .22 : 1.42 + defender.y;
    if (v.projectile) v.projectile.active = false; else attacker.hitWindows.push(v.window);
    attacker.connected = true;
    defender.receiveHit(move, this.frame, blocked, v.facing, damage);
    attacker.meter = Math.min(100, attacker.meter + (blocked ? 2 : move.meterGain));
    defender.meter = Math.min(100, defender.meter + (blocked ? 2 + move.meterGain / 2 : Math.max(2, damage * .5)));
    if (!blocked) { combo.count++; combo.damage += damage; combo.until = this.frame + move.hitstun + 45; }
    this.hitstop = blocked ? Math.max(3, move.hitstop - 3) : move.hitstop;
    this.lastImpactFrame = this.frame; this.lastContact = { x, y, blocked, owner: v.owner };
    const event = this.emit(blocked ? 'block' : 'hit', { owner: v.owner, defender: defender.index, x, y, move, damage, combo: combo.count });
    if (!blocked && move.key !== 'light') this.lastCallout = event;
  }
  separateFighters() {
    const [a, b] = this.fighters, min = a.spec.radius + b.spec.radius + .12;
    const distance = b.x - a.x;
    if (Math.abs(distance) >= min || Math.abs(a.y - b.y) > 1) return;
    const sign = distance < 0 ? -1 : 1, shift = (min - Math.abs(distance)) / 2;
    a.x -= shift * sign; b.x += shift * sign; a.clamp(); b.clamp();
  }
  snapshot() {
    return { seed: this.seed, frame: this.frame, phase: this.phase, timer: this.timer, score: [...this.score],
      fighters: this.fighters.map(f => ({ kind: f.kind, x: f.x, y: f.y, health: f.health, meter: f.meter, state: f.state, move: f.move?.key, moveFrame: f.moveFrame })),
      combo: this.combo.map(c => ({ ...c })) };
  }
}
