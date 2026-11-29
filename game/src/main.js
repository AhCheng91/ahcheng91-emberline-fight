// Browser boot and instrumentation. The first milestone is a black WebGL frame and HUD bounds.
import { createStage3D } from './stage3d.js';
import { createFighter3D } from './fighter3d.js';
import { createHud } from './hud.js';
import { Match } from './match.js';
import { createInput } from './input.js';
import { STEP } from './config.js';
const stage = createStage3D(document.querySelector('#world'));
const models = ['volt', 'kiln'].map(k => createFighter3D(k, stage.scene, stage.glowMap));
const match = new Match(7);
const input = createInput();
const hud = createHud(document.querySelector('#hud'));
let frame = 0;
let frameMs = 0;
const errors = [];
addEventListener('error', e => errors.push(e.message));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
function resize() {
  stage.resize();
  hud.resize();
}
let last = performance.now(), accumulator = 0;
function draw(now) {
  const start = performance.now();
  frame++;
  accumulator += Math.min(.25, (now - last) / 1000); last = now;
  while (accumulator >= STEP) { match.step(input.sample()); accumulator -= STEP; }
  stage.update(match);
  models.forEach((m, i) => m.pose(match.fighters[i], frame));
  stage.draw();
  hud.draw();
  frameMs = performance.now() - start;
  requestAnimationFrame(draw);
}
window.__shotInfo = () => ({ screen: 'shell', frame, frameMs, errors });
resize();
addEventListener('resize', resize);
requestAnimationFrame(draw);
