// Keyboard and mouse input for Lantern Vale: WASD / arrows to travel,
// SHIFT to sprint, E to talk, board and light, SPACE to swing the staff,
// M for the full map, mouse click sets a walk-to marker on the ground.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys,
    walkTarget: null,
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    sprinting() {
      return keys.has('shift');
    },
    consume(key) {
      if (!pressed.has(key)) return false;
      pressed.delete(key);
      return true;
    },
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key === ' ' ? 'space' : key);
    keys.add(key);
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      input.walkTarget = null;
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.walkTarget = {
      screenX: ((event.clientX - rect.left) / rect.width) * canvas.width,
      screenY: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  return input;
}
