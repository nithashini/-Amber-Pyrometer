import { createGameState, GameMode } from "./js/state.js";
import { createInputManager } from "./js/input.js";
import { createCavernRenderer } from "./js/cavern.js";
import { updatePlayer, drawPlayer } from "./js/player.js";
import {
  interactWithNode,
  getNodeAtPoint,
  getNearestNode,
  evaluatePyrometer,
  drawPyrometer,
} from "./js/pyrometer.js";
import { updateFossilCore, drawFossilCore, CoreStatus } from "./js/fossilCore.js";

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 720;

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const gameState = createGameState(WORLD_WIDTH, WORLD_HEIGHT);
const input = createInputManager(canvas, WORLD_WIDTH, WORLD_HEIGHT);
const cavern = createCavernRenderer(WORLD_WIDTH, WORLD_HEIGHT);

function resizeCanvas() {
  const aspect = WORLD_WIDTH / WORLD_HEIGHT;
  const maxWidth = window.innerWidth;
  const maxHeight = window.innerHeight;

  let displayWidth = maxWidth;
  let displayHeight = displayWidth / aspect;

  if (displayHeight > maxHeight) {
    displayHeight = maxHeight;
    displayWidth = displayHeight * aspect;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${Math.floor(displayWidth)}px`;
  canvas.style.height = `${Math.floor(displayHeight)}px`;
  canvas.width = Math.floor(WORLD_WIDTH * dpr);
  canvas.height = Math.floor(WORLD_HEIGHT * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function update(dt) {
  const state = gameState.get();
  state.elapsedTime += dt;

  if (input.wasPressed("Escape") || input.wasPressed("KeyP")) {
    gameState.togglePause();
  }

  if (state.mode === GameMode.TITLE) {
    if (input.wasPressed("Enter") || input.wasPressed("Space") || input.getMouse().wasPressed) {
      gameState.setMode(GameMode.PLAYING);
    }
    return;
  }

  if (state.mode === GameMode.LOST || state.mode === GameMode.WON) {
    if (input.wasPressed("KeyR") || input.wasPressed("Enter") || input.getMouse().wasPressed) {
      gameState.restartLevel();
    }
    return;
  }

  if (state.mode !== GameMode.PLAYING) {
    return;
  }

  const { player, world, platforms, machinery, pyrometer } = state;

  if (input.wasPressed("KeyR")) {
    gameState.restartLevel();
    return;
  }

  const mouse = input.getMouse();
  if (mouse.wasPressed) {
    const clickedNode = getNodeAtPoint(pyrometer.nodes, mouse.x, mouse.y);
    if (clickedNode) {
      interactWithNode(clickedNode);
    }
  }

  if (input.wasPressed("KeyE")) {
    const nearestNode = getNearestNode(pyrometer.nodes, player);
    if (nearestNode) {
      interactWithNode(nearestNode);
    } else {
      const px = player.x + player.width / 2;
      const py = player.y + player.height / 2;
      for (const m of machinery) {
        const mx = m.x + m.width / 2;
        const my = m.y + m.height / 2;
        if (Math.hypot(px - mx, py - my) < 76 && !m.activated) {
          m.activated = true;
          pyrometer.temperature = Math.min(pyrometer.maxTemperature, pyrometer.temperature + 150);
        }
      }
    }
  }

  const pyrometerStatus = evaluatePyrometer(pyrometer.nodes);
  const prevTemp = pyrometer.temperature;

  if (pyrometerStatus.regulated) {
    // Regulate smoothly toward safe target range (50)
    const diff = pyrometer.safeTarget - pyrometer.temperature;
    pyrometer.temperature += diff * Math.min(1, 2.5 * dt);
  } else if (pyrometerStatus.hasMismatch) {
    // Dangerous temperature surge on incorrect filament match
    pyrometer.temperature += 14 * dt;
  } else {
    // Gradual ambient heat buildup
    pyrometer.temperature += 2.2 * dt;
  }

  pyrometer.temperature = Math.max(0, Math.min(pyrometer.maxTemperature, pyrometer.temperature));
  pyrometer.tempDelta = pyrometer.temperature - prevTemp;

  if (pyrometer.temperature >= pyrometer.meltLimit) {
    gameState.setMode(GameMode.LOST);
    return;
  }

  for (const core of state.fossilCores) {
    updateFossilCore(core, pyrometer.temperature, pyrometerStatus.regulated, dt);
  }

  if (state.fossilCores.some((c) => c.status === CoreStatus.MELTED)) {
    gameState.setMode(GameMode.LOST);
    return;
  }
  if (state.fossilCores.length > 0 && state.fossilCores.every((c) => c.status === CoreStatus.PROTECTED)) {
    gameState.setMode(GameMode.WON);
    return;
  }

  updatePlayer(player, input, world, platforms, dt);
}

function drawHUD(ctx, state) {
  const { pyrometer } = state;
  const temp = pyrometer.temperature;
  const barX = 34;
  const barY = 72;
  const barW = 230;
  const barH = 12;

  ctx.save();
  ctx.fillStyle = "rgba(18, 10, 5, 0.78)";
  ctx.fillRect(20, 18, 260, 82);
  ctx.strokeStyle = temp >= 75 ? "rgba(255, 92, 77, 0.7)" : "rgba(255, 185, 72, 0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 18, 260, 82);

  ctx.fillStyle = "#f6dca8";
  ctx.font = "600 14px 'Segoe UI', sans-serif";
  ctx.fillText("LEVEL 1: AMBER AWAKENING", 34, 40);

  const trend = pyrometer.tempDelta > 0.01 ? "▲" : pyrometer.tempDelta < -0.01 ? "▼" : "●";
  ctx.fillStyle = temp >= 75 ? "#ff7a6b" : "#ffb84d";
  ctx.font = "13px 'Segoe UI', sans-serif";
  ctx.fillText(`Kiln Temp: ${temp.toFixed(1)} / 100  ${trend}  (Safe: 20-55)`, 34, 60);

  // 5-zone temperature gauge: blue (0-20), green (20-55), yellow (55-75), orange (75-90), red (90-100)
  const zones = [
    { start: 0, end: 0.2, color: "#3b82f6" },
    { start: 0.2, end: 0.55, color: "#22c55e" },
    { start: 0.55, end: 0.75, color: "#eab308" },
    { start: 0.75, end: 0.9, color: "#f97316" },
    { start: 0.9, end: 1.0, color: "#ef4444" },
  ];
  for (const z of zones) {
    ctx.fillStyle = z.color;
    ctx.fillRect(barX + z.start * barW, barY, (z.end - z.start) * barW, barH);
  }

  // Current temperature marker
  const markerX = barX + (temp / pyrometer.maxTemperature) * barW;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(markerX - 2, barY - 3, 4, barH + 6);
  ctx.restore();
}

function drawTutorial(ctx, state) {
  if (state.mode !== GameMode.PLAYING) return;

  const { nodes } = state.pyrometer;
  const status = evaluatePyrometer(nodes);
  const anyActive = nodes.some((n) => n.activated);

  let tip = "";
  if (!anyActive) {
    tip = "TUTORIAL: Move (A/D) & Jump (SPACE) to the Pyrometer Nodes. Press E or Click to activate.";
  } else if (!status.regulated) {
    tip = "TUTORIAL: Press E or Click each Node to match its top gem color (Red / Blue / Yellow).";
  } else {
    tip = "TUTORIAL: Kiln regulated! Keep Temp in the GREEN safe range (20-55) to protect the Fossil Core.";
  }

  ctx.save();
  ctx.fillStyle = "rgba(18, 10, 5, 0.82)";
  ctx.fillRect(310, 18, 660, 38);
  ctx.strokeStyle = "rgba(255, 195, 90, 0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(310, 18, 660, 38);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe39f";
  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.fillText(tip, 640, 42);
  ctx.restore();
}

function drawOverlay(ctx, title, subtitle) {
  ctx.save();
  ctx.fillStyle = "rgba(8, 4, 2, 0.62)";
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd685";
  ctx.font = "700 44px 'Segoe UI', sans-serif";
  ctx.fillText(title, WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 18);

  ctx.fillStyle = "#e8c589";
  ctx.font = "18px 'Segoe UI', sans-serif";
  ctx.fillText(subtitle, WORLD_WIDTH / 2, WORLD_HEIGHT / 2 + 24);
  ctx.restore();
}

function render(dt) {
  const state = gameState.get();

  cavern.render(ctx, state, dt);
  drawPyrometer(ctx, state.pyrometer, state.player, state.elapsedTime);
  for (const core of state.fossilCores) {
    drawFossilCore(ctx, core, state.elapsedTime);
  }
  drawPlayer(ctx, state.player, input.getMouse());
  drawHUD(ctx, state);
  drawTutorial(ctx, state);

  if (state.mode === GameMode.TITLE) {
    drawOverlay(ctx, "G1520: AMBER PYROMETER", "Press SPACE, ENTER, or Click to Enter the Cavern");
  } else if (state.mode === GameMode.PAUSED) {
    drawOverlay(ctx, "PAUSED", "Press ESC or P to Resume");
  } else if (state.mode === GameMode.LOST) {
    drawOverlay(ctx, "FOSSIL CORE MELTED", "Kiln exceeded safe temperature! Press R or Click to Retry");
  } else if (state.mode === GameMode.WON) {
    drawOverlay(ctx, "LEVEL 1 COMPLETE: AMBER AWAKENING", "Fossil Core Protected! Press R or Click to Replay");
  }
}

let lastTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(rawDt, 0.05);

  update(dt);
  render(dt);
  input.endFrame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
