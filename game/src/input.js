// Keyboard, mouse and touch: held directions, click-to-walk, swipe and pad.

const KEY_DIRS = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowRight: "right",
  KeyD: "right",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
};

export function createInput(handlers) {
  const held = [];
  let touchStart = null;

  function heldDir() {
    return held.length > 0 ? held[held.length - 1] : null;
  }

  window.addEventListener("keydown", (event) => {
    if (event.repeat && KEY_DIRS[event.code]) {
      event.preventDefault();
      return;
    }
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      handlers.onDirection(dir);
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      handlers.onCrumb();
    } else if (event.code === "KeyB" || event.code === "KeyX") handlers.onSmash();
    else if (event.code === "KeyR") handlers.onRestart();
    else if (event.code === "KeyP" || event.code === "Escape") handlers.onPause();
    else if (event.code === "KeyM") handlers.onMute();
    else if (event.code === "Enter") handlers.onConfirm();
  });

  window.addEventListener("keyup", (event) => {
    const dir = KEY_DIRS[event.code];
    if (!dir) return;
    const index = held.indexOf(dir);
    if (index >= 0) held.splice(index, 1);
  });

  window.addEventListener("blur", () => {
    held.length = 0;
  });

  function bindCanvas(canvas, toCell) {
    canvas.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      const cell = toCell(event.clientX - rect.left, event.clientY - rect.top, rect);
      handlers.onHover(cell);
    });
    canvas.addEventListener("mouseleave", () => handlers.onHover(null));
    canvas.addEventListener("click", (event) => {
      const rect = canvas.getBoundingClientRect();
      const cell = toCell(event.clientX - rect.left, event.clientY - rect.top, rect);
      if (cell) handlers.onCellClick(cell);
    });
    canvas.addEventListener("touchstart", (event) => {
      const touch = event.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY, time: performance.now() };
    }, { passive: true });
    canvas.addEventListener("touchend", (event) => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.hypot(dx, dy) < 24) {
        const rect = canvas.getBoundingClientRect();
        const cell = toCell(touch.clientX - rect.left, touch.clientY - rect.top, rect);
        if (cell) handlers.onCellClick(cell);
        return;
      }
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      handlers.onSwipe(dir);
    }, { passive: true });
  }

  function bindPad(buttons) {
    for (const button of buttons) {
      const dir = button.dataset.dir;
      const press = (event) => {
        event.preventDefault();
        if (!held.includes(dir)) held.push(dir);
        handlers.onDirection(dir);
      };
      const release = () => {
        const index = held.indexOf(dir);
        if (index >= 0) held.splice(index, 1);
      };
      button.addEventListener("pointerdown", press);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointerleave", release);
      button.addEventListener("pointercancel", release);
    }
  }

  return { heldDir, bindCanvas, bindPad };
}
