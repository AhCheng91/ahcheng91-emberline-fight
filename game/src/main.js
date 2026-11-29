// Boot, title → versus → fight → result, fixed 60 Hz stepping and capture diagnostics.
import { Match } from './match.js';
import { STEP } from './config.js';
import { createInput, neutralInput } from './input.js';
import { createStage3D } from './stage3d.js';
import { createFighter3D } from './fighter3d.js';
import { createHud } from './hud.js';
import { createFx3D } from './fx3d.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const errors = [];
addEventListener('error', event => errors.push(event.message));
addEventListener('unhandledrejection', event => errors.push(String(event.reason)));
const match = new Match(Number(params.get('seed') || 7));
const stage = createStage3D(document.querySelector('#world'));
const models = ['volt', 'kiln'].map(kind => createFighter3D(kind, stage.scene, stage.glowMap));
const hud = createHud(document.querySelector('#hud'));
const fx = createFx3D(stage, models), audio = createAudio();
const input = createInput(() => audio.unlock());
const status = document.querySelector('#status');
let screen = 'title', training = false, renderedFrames = 0, frameMs = 0, accumulator = 0, last = performance.now();
const shot = params.get('shot');
const replay = shot ? stageShot(shot, match) : null;
if (replay) { screen = replay.screen; training = replay.mode === 'range'; }

function startFight() { match.reset(); screen = 'fight'; input.clear(); status.textContent = 'Round one. VOLT versus KILN. Fight.'; }
function menuActions() {
  const keys = input.takeMenu();
  if (keys.has('Enter')) {
    audio.play('menu');
    if (screen === 'title') { screen = 'select'; match.reset(); status.textContent = 'VOLT, arc duelist. KILN, furnace bruiser. Enter to fight.'; }
    else if (screen === 'select') startFight();
    else if (screen === 'paused') screen = 'fight';
  }
  if (keys.has('KeyR') && ['fight', 'ko'].includes(screen)) startFight();
  if (keys.has('KeyP') || keys.has('Escape')) { if (screen === 'fight') screen = 'paused'; else if (screen === 'paused') screen = 'fight'; }
  if (keys.has('KeyT')) { if (screen === 'title' || screen === 'select') startFight(); training = !training; }
}
function fixedStep() {
  if (screen === 'paused') return;
  const events = match.step(screen === 'fight' || screen === 'ko' ? input.sample() : [neutralInput(), neutralInput()]);
  for (const event of events) {
    if (screen === 'fight' || screen === 'ko') audio.play(event);
    if (event.type === 'hit') status.textContent = `${match.fighters[event.owner].spec.name}, ${event.move.name}, ${event.damage} damage.`;
    if (event.type === 'ko' && match.phase === 'matchOver' && screen === 'fight') { screen = 'ko'; status.textContent = `${match.fighters[match.winner]?.spec.name || 'Draw'} wins. R to rematch.`; }
  }
}
function render() {
  const begin = performance.now();
  const mode = replay?.mode || (training ? 'range' : screen);
  stage.update(match, mode);
  models.forEach((model, i) => model.pose(match.fighters[i], match.frame,
    replay?.mode === 'cover' ? 'cover' : screen === 'select' || screen === 'title' ? 'select' : screen));
  if (mode === 'cover') models[0].aimCoverStrike(models[1].guardContact());
  const flash = fx.update(match, mode);
  stage.draw(Boolean(replay)); hud.draw(match, screen, stage, { mode, flash });
  frameMs = performance.now() - begin; renderedFrames++;
}
function frame(now) {
  menuActions(); accumulator += Math.min(.25, (now - last) / 1000); last = now;
  while (accumulator >= STEP) { fixedStep(); accumulator -= STEP; }
  render(); requestAnimationFrame(frame);
}
function resize() { stage.resize(); hud.resize(); }
addEventListener('resize', () => { resize(); if (replay) render(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'fight') screen = 'paused'; accumulator = 0; last = performance.now(); });
window.__shotInfo = () => ({ screen, frame: match.frame, frameMs: Math.round(frameMs * 100) / 100, errors, renderedFrames, drawCalls: stage.renderer.info.render.calls });
window.__gameInfo = () => ({ ...match.snapshot(), screen, training, lastContact: match.lastContact, recentEvents: match.history.slice(-4) });
resize();
if (replay) {
  requestAnimationFrame(() => { render(); requestAnimationFrame(() => { render(); window.__shotReady = true; }); });
} else requestAnimationFrame(frame);
