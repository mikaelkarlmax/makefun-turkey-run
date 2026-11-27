// input.js — keyboard + mouse input for PARDON DENIED.
// Arrow keys / A D run, Space / W / Up jumps, P / Esc pauses, Space / Enter
// starts and restarts, a click on the canvas jumps (and starts the game).
export function createInput(canvas, callbacks) {
  const state = {
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    pausePressed: false,
    confirmPressed: false,
    pointerX: 0,
    pointerY: 0,
  };

  function onKeyDown(e) {
    if (e.repeat) {
      if (e.code === 'Space') e.preventDefault();
      return;
    }
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        state.left = true; e.preventDefault(); break;
      case 'ArrowRight':
      case 'KeyD':
        state.right = true; e.preventDefault(); break;
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        state.jump = true;
        state.jumpPressed = true;
        e.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        state.pausePressed = true; break;
      case 'Enter':
        state.confirmPressed = true; break;
      default:
        break;
    }
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        state.left = false; break;
      case 'ArrowRight':
      case 'KeyD':
        state.right = false; break;
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        state.jump = false; break;
      default:
        break;
    }
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = (e.clientX - rect.left) / rect.width;
    state.pointerY = (e.clientY - rect.top) / rect.height;
    state.jump = true;
    state.jumpPressed = true;
    if (callbacks && callbacks.onPointerDown) callbacks.onPointerDown(state.pointerX, state.pointerY);
  }

  function onPointerUp() {
    state.jump = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  // Edge-triggered flags are consumed once per frame by main.js.
  state.consume = function consume() {
    const out = {
      jumpPressed: state.jumpPressed,
      pausePressed: state.pausePressed,
      confirmPressed: state.confirmPressed,
    };
    state.jumpPressed = false;
    state.pausePressed = false;
    state.confirmPressed = false;
    return out;
  };

  return state;
}
