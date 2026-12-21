/**
 * Keyboard and mouse input manager with per-frame edge detection.
 */
export function createInputManager(canvas, worldWidth, worldHeight) {
  const keysDown = new Set();
  const keysPressed = new Set();

  const mouse = {
    x: worldWidth / 2,
    y: worldHeight / 2,
    isDown: false,
    wasPressed: false,
    wasReleased: false,
  };

  function updateMouseCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    mouse.x = ((clientX - rect.left) / rect.width) * worldWidth;
    mouse.y = ((clientY - rect.top) / rect.height) * worldHeight;
  }

  function onKeyDown(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!keysDown.has(e.code)) {
      keysPressed.add(e.code);
    }
    keysDown.add(e.code);
  }

  function onKeyUp(e) {
    keysDown.delete(e.code);
  }

  function onMouseMove(e) {
    updateMouseCoords(e.clientX, e.clientY);
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    updateMouseCoords(e.clientX, e.clientY);
    mouse.isDown = true;
    mouse.wasPressed = true;
  }

  function onMouseUp(e) {
    if (e.button !== 0) return;
    updateMouseCoords(e.clientX, e.clientY);
    mouse.isDown = false;
    mouse.wasReleased = true;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);

  return {
    isDown(code) {
      return keysDown.has(code);
    },
    wasPressed(code) {
      return keysPressed.has(code);
    },
    getMouse() {
      return mouse;
    },
    endFrame() {
      keysPressed.clear();
      mouse.wasPressed = false;
      mouse.wasReleased = false;
    },
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
    },
  };
}
