// Keyboard edges enter a two-frame fighter buffer. Movement, crouch and guard remain held states.
export const INPUT_BUFFER_FRAMES = 2;
export const KEY_MAPS = [
  { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], crouch: ['KeyS'], light: ['KeyF'], heavy: ['KeyG'], super: ['KeyH'], guard: ['ShiftLeft'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], crouch: ['ArrowDown'], light: ['Numpad1', 'KeyJ'], heavy: ['Numpad2', 'KeyK'], super: ['Numpad3', 'KeyL'], guard: ['Numpad0', 'Comma'] },
];
export const neutralInput = () => ({ move: 0, crouch: false, guard: false, jump: false, light: false, heavy: false, super: false });
export function createInput(onFirstKey) {
  const held = new Set(), edges = new Set(), menu = new Set();
  const bound = new Set(KEY_MAPS.flatMap(map => Object.values(map).flat()).concat(['Enter', 'KeyR', 'KeyP', 'KeyT', 'Escape']));
  let started = false;
  addEventListener('keydown', e => {
    if (!started) { started = true; onFirstKey?.(); }
    if (!bound.has(e.code)) return;
    e.preventDefault();
    if (!held.has(e.code) && !e.repeat) { edges.add(e.code); menu.add(e.code); }
    held.add(e.code);
  });
  addEventListener('keyup', e => { held.delete(e.code); });
  addEventListener('blur', () => { held.clear(); edges.clear(); menu.clear(); });
  function sample() {
    const frames = KEY_MAPS.map(map => {
      const has = action => map[action].some(code => held.has(code));
      const pressed = action => map[action].some(code => edges.has(code));
      return { move: Number(has('right')) - Number(has('left')), crouch: has('crouch'), guard: has('guard'),
        jump: pressed('jump'), light: pressed('light'), heavy: pressed('heavy'), super: pressed('super') };
    });
    edges.clear(); return frames;
  }
  function takeMenu() { const result = new Set(menu); menu.clear(); return result; }
  return { sample, takeMenu, clear: () => { edges.clear(); menu.clear(); } };
}
