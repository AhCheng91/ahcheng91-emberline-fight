// Capture replays: real keyboard-shaped inputs, fixed seed, earned damage and round scores; freeze, never paint a mock fight.
import { neutralInput } from './input.js';

export function stageShot(name, match) {
  match.reset();
  const pair = (a = {}, b = {}) => [{ ...neutralInput(), ...a }, { ...neutralInput(), ...b }];
  const step = (a, b) => match.step(pair(a, b));
  function wait(n, a = {}, b = {}) { for (let i = 0; i < n; i++) step(a, b); }
  function until(predicate, inputs = () => pair(), limit = 12000) {
    for (let i = 0; i < limit; i++) { if (predicate()) return; match.step(inputs(i)); }
    throw new Error(`Replay ${name}: a scripted condition was not reached at frame ${match.frame}`);
  }
  function walkTo(index, x) {
    until(() => Math.abs(match.fighters[index].x - x) < .045, () => {
      const input = { move: Math.sign(x - match.fighters[index].x) }; return index ? pair({}, input) : pair(input, {});
    }, 500);
    wait(2);
  }
  function strike(index, key, defender = {}) {
    let pressed = false;
    until(() => match.events.some(e => (e.type === 'hit' || e.type === 'block') && e.owner === index), () => {
      const input = pressed ? {} : { [key]: true }; pressed = true;
      return index ? pair(defender, input) : pair(input, defender);
    }, 240);
  }
  until(() => match.phase === 'fight');
  if (name === 'title' || name === 'select' || !['cover', 'range', 'ko', 'clash', 'guard'].includes(name)) {
    wait(80); return { screen: name === 'select' ? 'select' : 'title', mode: name === 'select' ? 'select' : 'title', frozen: true };
  }
  if (name === 'range') {
    walkTo(0, -1.4); walkTo(1, 1.4); wait(80);
    return { screen: 'fight', mode: 'range', frozen: true };
  }
  if (name === 'guard') {
    until(() => match.timer <= 3189);
    strike(0, 'light', { guard: true }); wait(2, {}, { guard: true });
    return { screen: 'fight', mode: 'guard', frozen: true };
  }
  if (name === 'clash') {
    walkTo(0, -.05);
    until(() => match.timer <= 3199);
    step({}, { heavy: true });
    until(() => match.fighters[1].moveFrame >= 14);
    step({ light: true });
    until(() => match.events.some(e => e.type === 'hit' && e.owner === 1)); wait(2);
    return { screen: 'fight', mode: 'clash', frozen: true };
  }

  // Two complete rounds are played to timeout. KILN takes the first on health;
  // VOLT's opening long-range heavy wins the second. The deciding round is then replayed.
  until(() => match.phase === 'roundOver');
  until(() => match.round === 2 && match.phase === 'fight');
  strike(0, 'heavy');
  until(() => match.phase === 'roundOver');
  until(() => match.round === 3 && match.phase === 'fight');
  for (let i = 0; i < 2; i++) {
    walkTo(0, match.fighters[1].x - 1.6); strike(1, 'light'); wait(40);
  }
  // A low special chips two health through low guard: VOLT now has 82 / 100.
  step({ crouch: true, guard: true }, { crouch: true, light: true });
  until(() => match.events.some(e => e.type === 'block'), () => pair({ crouch: true, guard: true })); wait(45);
  for (let i = 0; i < 4; i++) {
    walkTo(0, match.fighters[1].x - 1.6); strike(1, 'light', { guard: true }); wait(28, { guard: true });
  }
  for (let i = 0; i < 2; i++) {
    walkTo(0, -1.65); walkTo(1, 1.05); strike(0, 'heavy'); wait(150);
  }
  walkTo(0, -1.65); walkTo(1, 1.25);
  until(() => match.timer <= 2486);
  step({ light: true }, { heavy: true });
  until(() => match.fighters[0].connected && match.fighters[0].moveFrame >= 10);
  step({ heavy: true });
  until(() => match.events.some(e => e.type === 'hit' && e.move.key === 'heavy' && e.combo === 2));
  wait(2);
  if (name === 'cover') return { screen: 'fight', mode: 'cover', frozen: true };

  // Finish the same deciding round, without changing health or forcing a result.
  wait(155);
  for (let i = 0; i < 5 && match.phase === 'fight'; i++) {
    walkTo(0, -1.5); walkTo(1, 1.25); strike(0, 'heavy');
    if (match.phase === 'fight') wait(150);
  }
  until(() => match.phase === 'matchOver'); wait(27);
  return { screen: 'ko', mode: 'ko', frozen: true };
}
