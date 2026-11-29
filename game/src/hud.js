// Second canvas, fixed logical coordinates: health, timer and meter remain crisp at every size.
import { HUD } from './config.js';
export function createHud(canvas) {
  const c = canvas.getContext('2d');
  function resize() { canvas.width = HUD.width; canvas.height = HUD.height; }
  function draw() {
    c.clearRect(0, 0, 1280, 720);
    c.font = `bold 24px ${HUD.font}`;
    for (const [x, color, name] of [[48, HUD.cyan, 'VOLT'], [752, HUD.orange, 'KILN']]) {
      c.strokeStyle = color; c.strokeRect(x, 62, 480, 24); c.strokeRect(x, 656, 300, 14);
      c.fillStyle = color; c.fillText(name, x, 48);
    }
    c.strokeStyle = '#a9c3cc'; c.strokeRect(592, 30, 96, 72);
    c.textAlign = 'center'; c.fillStyle = '#eff8fa'; c.fillText('60', 640, 76);
    c.font = `bold 40px ${HUD.font}`; c.fillText('EMBERLINE', 640, 330); c.textAlign = 'left';
  }
  resize();
  return { resize, draw };
}
