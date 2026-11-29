// Shared units: metres, seconds, integer simulation frames. Rendering never changes rules.
export const STEP = 1 / 60;
export { MOVES, MOVES as MOVE, MOVE_KEYS } from './moves.js';
export const STAGE = { name: 'FOUNDRY NINE', width: 10.4, floor: 0, edge: 5.2,
  camera: { fov: 34, x: 0, y: 2.65, z: 7.65, targetY: 1.5 } };
export const MATCH = { rounds: 3, wins: 2, timer: 60, hitstop: 7, intro: 100, intermission: 160 };
export const FIGHTERS = {
  volt: { name: 'VOLT', role: 'ARC DUELIST', health: 100, walk: 3.6, jumpApex: 1.05,
    height: 2.35, radius: 0.34, palette: { main: '#39e8ff', dark: '#0b6f8a', core: '#dcffff' } },
  kiln: { name: 'KILN', role: 'FURNACE BRUISER', health: 110, walk: 2.6, jumpApex: 1.25,
    height: 2.18, radius: 0.46, palette: { main: '#ff7a2a', dark: '#7a1f0c', core: '#fff0bc' } },
};
export const HUD = { width: 1280, height: 720, margin: 48, barY: 62, barW: 480, barH: 24,
  font: '"Arial", "Helvetica Neue", sans-serif', white: '#eff8fa', muted: '#81929f', cyan: '#39e8ff', orange: '#ff7a2a' };
