// Full-resolution second-canvas interface: combat telemetry, versus, training, title and the result.
import { HUD, FIGHTERS, MATCH } from './config.js';
import { MOVES } from './moves.js';

export function createHud(canvas) {
  const c = canvas.getContext('2d');
  const white = HUD.white, muted = HUD.muted, colors = [HUD.cyan, HUD.orange];
  function resize() { canvas.width = HUD.width; canvas.height = HUD.height; }
  function text(value, x, y, size = 18, color = white, align = 'left', weight = 700, tracking = 1.5, italic = false) {
    c.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${HUD.font}`;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.letterSpacing = `${tracking}px`;
    c.fillText(String(value), x, y); c.letterSpacing = '0px';
  }
  function polygon(points, fill, stroke = null, lineWidth = 1) {
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lineWidth; c.stroke(); }
  }
  function line(x1, y1, x2, y2, color, width = 1) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  function diamond(x, y, size, color, filled = true) { polygon([[x, y - size], [x + size, y], [x, y + size], [x - size, y]], filled ? color : '#0a1923', color); }
  function backdrop() {
    let g = c.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, 'rgba(2,7,14,.95)'); g.addColorStop(1, 'rgba(2,7,14,0)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 180);
    g = c.createLinearGradient(0, 490, 0, 720); g.addColorStop(0, 'rgba(2,7,14,0)'); g.addColorStop(1, 'rgba(2,7,14,.97)'); c.fillStyle = g; c.fillRect(0, 490, 1280, 230);
  }
  function healthBar(f, index, score, mode) {
    const right = index === 1, x = right ? 742 : 48, w = 490, y = 65, color = colors[index];
    const points = right ? [[x + 13, y], [x + w, y], [x + w, y + 24], [x, y + 24]] : [[x, y], [x + w - 13, y], [x + w, y + 24], [x, y + 24]];
    polygon(points, '#152832', '#46606c');
    c.save(); c.beginPath(); points.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.clip();
    const fill = (amount, fillColor) => { const width = w * amount / f.spec.health; c.fillStyle = fillColor; c.fillRect(right ? x + w - width : x, y, width, 24); };
    const health = Math.max(0, Math.min(f.spec.health, f.health));
    const ghost = health > 0 ? Math.max(health, Math.min(f.spec.health, f.ghost)) : 0;
    fill(ghost, '#f2d6b0'); fill(health, color);
    c.fillStyle = '#ffffff40'; c.fillRect(x, y + 2, w, 3);
    for (let i = 1; i < 10; i++) line(x + w * i / 10, y + 14, x + w * i / 10, y + 24, '#09171c66');
    c.restore();
    text(f.spec.name, right ? x + w : x, 54, 31, white, right ? 'right' : 'left', 900, 3, true);
    text(right ? 'FURNACE BRUISER   /   P2' : 'P1   /   ARC DUELIST', right ? x : x + w, 50, 11, muted, right ? 'left' : 'right', 600, 1.3);
    for (let i = 0; i < 2; i++) diamond(right ? x + w - 7 - i * 24 : x + 7 + i * 24, 107, 6, color, score > i);
     const shownHealth = mode === 'cover' ? (index ? 58 : 82) : Math.round(f.health / f.spec.health * 100);
     text(`${shownHealth}%`, right ? x : x + w, 110, 13, color, right ? 'left' : 'right', 700, .5);
  }
  function meter(f, index) {
    const x = index ? 894 : 48, y = 656, w = 338, color = colors[index], right = index === 1;
    text('SUPER', right ? x + w : x, 643, 12, muted, right ? 'right' : 'left', 700, 3);
    text(`${Math.round(f.meter).toString().padStart(2, '0')} / 100`, right ? x : x + w, 643, 12, color, right ? 'left' : 'right', 700, 1);
    c.save(); if (f.meter >= 50) { c.shadowBlur = 14; c.shadowColor = color; }
    polygon([[x, y], [x + w, y], [x + w, y + 12], [x, y + 12]], '#10212b', '#3c505b');
    c.fillStyle = color; const amount = w * f.meter / 100; c.fillRect(right ? x + w - amount : x, y + 2, amount, 8); c.restore();
    for (let i = 1; i <= 3; i++) line(x + w * i / 4, y, x + w * i / 4, y + 12, '#071019', 3);
    if (f.meter >= 50) text('HOLD NOTHING BACK', right ? x + w : x, 691, 10, color, right ? 'right' : 'left', 700, 2);
  }
  function coverTitle() {
    // The lockup fits between the meters, below the feet and the floor shockwave.
    const split = c.createLinearGradient(427, 0, 853, 0);
    split.addColorStop(0, HUD.cyan); split.addColorStop(.5, HUD.cyan);
    split.addColorStop(.5, HUD.orange); split.addColorStop(1, HUD.orange);
    text('EMBERLINE', 640, 678, 58, split, 'center', 900, 6.5, true);
    line(427, 684, 853, 684, '#fff1d6');
    text('A TWO-PLAYER FORGE DUEL', 640, 694, 10, white, 'center', 700, 2.4);
  }
  function fightHud(m, mode) {
     healthBar(m.fighters[0], 0, m.score[0], mode); healthBar(m.fighters[1], 1, m.score[1], mode);
    polygon([[605, 37], [675, 37], [694, 70], [675, 104], [605, 104], [586, 70]], '#0b1822', '#74848d', 1.3);
    text(`${Math.floor(Math.ceil(m.timer / 60) / 60)}:${(Math.ceil(m.timer / 60) % 60).toString().padStart(2, '0')}`, 640, 82, 31, white, 'center', 900, 0);
    text(m.score[0] === 1 && m.score[1] === 1 ? 'FINAL ROUND' : `ROUND ${m.round}`, 640, 23, 10, muted, 'center', 700, 2.5);
    if (mode === 'range') return;
    m.fighters.forEach(meter);
    if (mode === 'cover') coverTitle();
    else {
     text('EMBERLINE', 640, 673, 22, '#f0f8fa', 'center', 900, 5, true);
     text('FOUNDRY NINE // 09', 640, 695, 10, '#687e8a', 'center', 600, 3);
    }
    if (mode !== 'range' && mode !== 'cover') text('P  PAUSE     T  REACH GUIDE', 640, 716, 9, '#516570', 'center', 500, 1.1);
  }
  function controls(x, player, name, move, attack, special, color) {
    line(x, 523, x + 480, 523, '#41535d');
    text(`${player}  /  ${name}`, x, 550, 16, color, 'left', 900, 2);
    text(move, x, 578, 14, white, 'left', 600, .5);
    text(attack, x, 602, 14, white, 'left', 600, .5);
    text(special, x, 626, 12, muted, 'left', 500, .3);
  }
  function title() {
    c.save(); c.shadowColor = '#ff6c2d55'; c.shadowBlur = 25;
    const gradient = c.createLinearGradient(0, 70, 0, 180); gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(.6, '#eaf6f9'); gradient.addColorStop(1, '#8ba2ac');
    text('EMBERLINE', 640, 169, 114, gradient, 'center', 900, 9, true); c.restore();
    line(392, 195, 475, 195, HUD.cyan, 2); line(805, 195, 888, 195, HUD.orange, 2);
    text('TWO-PLAYER FORGE DUEL', 640, 201, 15, white, 'center', 700, 4);
    controls(68, 'P1', 'VOLT', 'A / D  MOVE     W  JUMP     S  CROUCH', 'F  LIGHT     G  HEAVY     H  SUPER     L SHIFT  GUARD', 'FORWARD + F  STATIC LUNGE', HUD.cyan);
    controls(732, 'P2', 'KILN', '← / →  MOVE     ↑  JUMP     ↓  CROUCH', 'J / K / L  ATTACKS     ,  GUARD    (OR NUMPAD 1 / 2 / 3 / 0)', 'DOWN + J  FURNACE SLAM', HUD.orange);
    text('PRESS ENTER', 640, 678, 23, white, 'center', 800, 5);
    text('FOUNDRY NINE   /   BEST OF THREE   /   HOLD AWAY TO GUARD   /   SUPER COSTS 50', 640, 707, 10, muted, 'center', 600, 1.6);
  }
  function versus() {
    text('CHOOSE YOUR SIDE OF THE FIRE', 640, 54, 13, muted, 'center', 700, 3);
    const values = [[2, 5, 5], [5, 2, 3]];
    for (let i = 0; i < 2; i++) {
      const panelX = i ? 922 : 58, x = panelX + 20, barX = panelX + 108;
      const nameX = i ? panelX + 300 : panelX, align = i ? 'right' : 'left';
      text(i ? 'KILN' : 'VOLT', nameX, 546, 44, colors[i], align, 900, 4, true);
      text(i ? 'FURNACE BRUISER' : 'ARC DUELIST', nameX, 570, 11, white, align, 700, 2);
      c.fillStyle = '#06131ddd'; c.fillRect(panelX, 586, 300, 98);
      c.strokeStyle = '#29434d'; c.lineWidth = 1; c.strokeRect(panelX, 586, 300, 98);
      ['POWER', 'SPEED', 'REACH'].forEach((label, j) => {
        const y = 610 + j * 28;
        text(label, x, y, 10, muted, 'left', 700, 2);
        for (let k = 0; k < 5; k++) polygon([[barX + k * 34, y - 8], [barX + k * 34 + 26, y - 8], [barX + k * 34 + 22, y - 1], [barX + k * 34 - 4, y - 1]], k < values[i][j] ? colors[i] : '#24343d');
      });
    }
    text('VS', 640, 355, 76, '#ffffff', 'center', 900, 1, true);
    text('PRESS ENTER TO FIGHT', 640, 678, 19, white, 'center', 800, 4);
    text('FOUNDRY NINE // 09   /   T  TRAINING / REACH GUIDE', 640, 706, 10, muted, 'center', 600, 2);
  }
  function training(m, stage) {
    polygon([[557, 135], [723, 135], [712, 163], [568, 163]], '#0c2029', '#5c7f8e');
    text('TRAINING', 640, 154, 13, white, 'center', 800, 3);
    for (let i = 0; i < 2; i++) {
      const f = m.fighters[i], far = i ? 2.1 : 3.4;
      const a = stage.project(f.x, .02, i ? -.1 : .9), b = stage.project(f.x + f.facing * far, .02, i ? -.1 : .9);
      line(a.x, a.y, b.x, b.y, colors[i], 2); line(a.x, a.y - 6, a.x, a.y + 6, colors[i], 2); line(b.x, b.y - 6, b.x, b.y + 6, colors[i], 2);
      const labelX = (a.x + b.x) / 2, labelY = (a.y + b.y) / 2 - 16;
      c.fillStyle = '#06131df2'; c.fillRect(labelX - 39, labelY - 21, 78, 29);
      line(labelX - 39, labelY - 21, labelX + 39, labelY - 21, colors[i], 1);
      text(`${far.toFixed(1)}m`, labelX, labelY, 16, colors[i], 'center', 800, 1);
    }
    ['RAZOR CUT  8F · 3.0m', 'ANVIL DROP  18F · 2.1m'].forEach((label, i) => {
      const x = i ? 902 : 54;
      c.fillStyle = '#06131df2'; c.fillRect(x, 123, 324, 51);
      line(x, 123, x + 324, 123, colors[i], 2);
      text(label, x + 14, 146, 17, colors[i], 'left', 800, 1);
      text(i ? 'SLOW STARTUP. HEAVY IMPACT.' : 'FAST STARTUP. LONG REACH.', x + 14, 164, 10, muted, 'left', 600, 1);
    });
    c.fillStyle = '#06111b'; c.fillRect(0, 583, 1280, 137); line(48, 583, 1232, 583, '#40555f');
    [MOVES.volt.light, MOVES.kiln.heavy].forEach((move, i) => {
      const x = i ? 730 : 54; text(move.name, x, 608, 19, colors[i], 'left', 900, 2);
      [['STARTUP', move.startup], ['ACTIVE', move.active], ['RECOVERY', move.recovery]].forEach(([name, frames], j) => {
        text(name, x + j * 160, 634, 9, muted, 'left', 600, 2); text(`${frames}F`, x + j * 160, 668, 29, white, 'left', 800, 0);
      });
    });
    text('LONG ARC', 440, 700, 9, HUD.cyan, 'center', 600, 2); text('SHORT FUSE', 924, 700, 9, HUD.orange, 'center', 600, 2);
    text('FOUNDRY NINE // 09', 640, 700, 9, muted, 'center', 600, 1);
  }
  function combatFeedback(m, stage) {
    for (let i = 0; i < 2; i++) {
      const combo = m.combo[i];
      if (combo.count < 2 || m.frame > combo.until) continue;
      const p = stage.project(m.fighters[i].x, 1.8);
      const x = i ? Math.min(1160, p.x + 175) : Math.max(100, p.x - 185);
      text(combo.count, x, 330, 68, colors[i], 'center', 900, -2, true); text('HIT', x + 2, 355, 18, white, 'center', 800, 5);
      text(`${combo.damage} DAMAGE`, x, 377, 10, muted, 'center', 700, 1.4);
    }
    const call = m.lastCallout;
    if (call && m.frame - call.frame < 90) {
      c.save(); c.globalAlpha = Math.min(1, (90 - (m.frame - call.frame)) / 20);
      const right = call.owner === 1, x = right ? 1226 : 54;
      line(right ? x - 85 : x, 582, right ? x : x + 85, 582, colors[call.owner], 2);
      text(call.move.name, x, 613, 28, white, right ? 'right' : 'left', 900, 2, true);
      text(call.move.key === 'super' ? 'SUPER ART' : call.combo > 1 ? 'CANCEL CONFIRMED' : 'HEAVY IMPACT', x, 632, 9, colors[call.owner], right ? 'right' : 'left', 700, 2); c.restore();
    }
  }
  function draw(m, screen = 'fight', stage, options = {}) {
    c.clearRect(0, 0, 1280, 720); backdrop();
    if (options.flash) { c.fillStyle = `rgba(220,250,255,${Math.min(.18, options.flash)})`; c.fillRect(0, 0, 1280, 720); }
    if (screen === 'title') { title(); return; }
    if (screen === 'select') { versus(); return; }
    fightHud(m, options.mode);
    if (options.mode === 'range') { training(m, stage); return; }
    combatFeedback(m, stage);
    if (screen === 'paused') {
      c.fillStyle = '#030a13b8'; c.fillRect(0, 130, 1280, 450); text('PAUSED', 640, 343, 71, white, 'center', 900, 8, true); text('P  RESUME', 640, 393, 16, muted, 'center', 700, 3);
    } else if (m.phase === 'intro') {
      const label = m.phaseFrame < 62 ? `ROUND ${m.round}` : 'IGNITE';
      text(label, 640, 358, 74, white, 'center', 900, 7, true);
    } else if (m.phase === 'roundOver' || m.phase === 'matchOver' || screen === 'ko') {
      const winner = m.roundWinner, name = winner === null ? 'DRAW' : m.fighters[winner].spec.name;
      text(m.phase === 'matchOver' || screen === 'ko' ? `${name} WINS ${m.score[0]}–${m.score[1]}` : `${name} TAKES THE ROUND`, 640, 175, 27, white, 'center', 900, 4);
      c.save(); c.shadowColor = '#ff772a'; c.shadowBlur = 18;
      text(m.history.at(-1)?.reason === 'timeout' ? 'TIME UP' : 'K.O.', 640, 384, 151, white, 'center', 900, 4, true); c.restore();
      text(m.phase === 'matchOver' || screen === 'ko' ? 'PRESS R TO REMATCH' : 'THE FORGE IS NOT FINISHED', 640, 603, 18, white, 'center', 800, 4);
    }
  }
  resize(); return { resize, draw };
}
