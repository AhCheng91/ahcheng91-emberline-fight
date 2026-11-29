// Browser boot and instrumentation. The first milestone is a black WebGL frame and HUD bounds.
import * as THREE from 'three';
import { createHud } from './hud.js';
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#world'), antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60);
const hud = createHud(document.querySelector('#hud'));
let frame = 0;
let frameMs = 0;
const errors = [];
addEventListener('error', e => errors.push(e.message));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
function resize() {
  const box = document.querySelector('#arena').getBoundingClientRect();
  renderer.setSize(box.width, box.height, false);
  hud.resize();
}
function draw() {
  const start = performance.now();
  frame++;
  renderer.render(scene, camera);
  hud.draw();
  frameMs = performance.now() - start;
  requestAnimationFrame(draw);
}
window.__shotInfo = () => ({ screen: 'shell', frame, frameMs, errors });
resize();
addEventListener('resize', resize);
requestAnimationFrame(draw);
