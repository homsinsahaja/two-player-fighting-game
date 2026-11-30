// Keyboard input for two players on one keyboard, plus the menu keys.
// Each frame the game asks for the two fighters' current inputs; an attack
// key counts only on the frame it goes down, so holding it does not mash.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};

const EMPTY = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };

function readPlayer(down, pressed, keys) {
  return {
    left: !!down[keys.left],
    right: !!down[keys.right],
    jump: !!pressed[keys.jump],
    block: !!down[keys.block],
    punch: !!pressed[keys.punch],
    kick: !!pressed[keys.kick],
    special: !!pressed[keys.special],
  };
}

export function createInput() {
  const down = Object.create(null);
  const pressed = Object.create(null);
  let confirm = false;
  let pause = false;

  function onDown(event) {
    if (event.repeat) return;
    down[event.code] = true;
    pressed[event.code] = true;
    if (event.code === 'Enter' || event.code === 'Space') confirm = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pause = true;
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }

  function onUp(event) {
    down[event.code] = false;
  }

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', () => {
    for (const code of Object.keys(down)) down[code] = false;
  });

  return {
    // The fighters' inputs this frame; edge flags are spent by reading.
    poll() {
      const out = { p1: readPlayer(down, pressed, P1_KEYS), p2: readPlayer(down, pressed, P2_KEYS) };
      for (const code of Object.keys(pressed)) pressed[code] = false;
      return out;
    },
    // One-shot menu keys, spent by reading.
    takeConfirm() {
      const value = confirm;
      confirm = false;
      return value;
    },
    takePause() {
      const value = pause;
      pause = false;
      return value;
    },
    // For scripted scenes: a fake input object with every key released.
    idle() {
      return { p1: { ...EMPTY }, p2: { ...EMPTY } };
    },
  };
}
