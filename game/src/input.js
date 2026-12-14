// Keyboard + mouse input. Clicks are reported in logical 1280x720 coordinates; keys are
// one-shot actions. The canvas scales to the window, so clicks are scaled back.
import { W, H } from './config.js';

export function createInput(canvas, onClick, onKey) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  }
  canvas.addEventListener('pointerdown', (event) => onClick(toLogical(event)));
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) onKey(event.code);
  });
  return {};
}
