// Browser boot and instrumentation. The first milestone is a black WebGL frame and HUD bounds.
import { createStage3D } from './stage3d.js';
import { createFighter3D } from './fighter3d.js';
import { createHud } from './hud.js';
const stage = createStage3D(document.querySelector('#world'));
const models = ['volt', 'kiln'].map(k => createFighter3D(k, stage.scene, stage.glowMap));
const match = { frame: 0, fighters: [{ x: -1.7, facing: 1, state: 'idle' }, { x: 1.7, facing: -1, state: 'idle' }] };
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
function draw() {
  const start = performance.now();
  frame++;
  match.frame = frame;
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
