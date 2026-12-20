import { createGameState, GameMode } from "./js/state.js";
import { createInputManager } from "./js/input.js";
import { createCavernRenderer } from "./js/cavern.js";
import { updatePlayer, drawPlayer, PlayerAnim } from "./js/player.js";
import {
  interactWithNode,
  getNodeAtPoint,
  getNearestNode,
  evaluatePyrometer,
  drawPyrometer,
} from "./js/pyrometer.js";
import { updateFossilCore, drawFossilCore, CoreStatus } from "./js/fossilCore.js";
import {
  reverseConnectedConveyors,
  updateConveyors,
  checkHazardCollision,
  drawConveyors,
  drawHazards,
} from "./js/conveyor.js";
import { updateResinSystem, drawResinSystem } from "./js/resin.js";
import { createUIController } from "./js/ui.js";
import {
  playActivateSound,
  playMatchSound,
  playWarningSound,
  playReverseSound,
  playHazardSound,
  playVictorySound,
  playDefeatSound,
} from "./js/audio.js";

const WORLD_WIDTH = 1280;
const WORLD_HEIGHT = 720;

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const gameState = createGameState(WORLD_WIDTH, WORLD_HEIGHT);
const input = createInputManager(canvas, WORLD_WIDTH, WORLD_HEIGHT);
const cavern = createCavernRenderer(WORLD_WIDTH, WORLD_HEIGHT);
const ui = createUIController(gameState);

let tempWarningCooldown = 0;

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

function handleNodeInteraction(state, node) {
  interactWithNode(node);
  state.lastSelectedColor = node.selectedColor;
  state.player.interactTimer = 0.25;
  state.activationCount += 1;

  const isMatch = node.selectedColor === node.targetColor;
  playMatchSound(isMatch);

  if (state.conveyors.length > 0) {
    const mod = state.activationCount % 3;
    if (mod === 0) {
      reverseConnectedConveyors(state.conveyors, node.pyrometerId);
      playReverseSound();
      return;
    }
    if (mod === 2) {
      playWarningSound();
    }
  }
}

function evaluateAllZones(pyrometer) {
  const zones = pyrometer.kilnZones;
  let allRegulated = true;
  let anyMismatch = false;

  for (const kz of zones) {
    const zoneNodes = pyrometer.nodes.filter((n) => n.zoneId === kz.id);
    const status = evaluatePyrometer(zoneNodes);
    if (!status.regulated) allRegulated = false;
    if (status.hasMismatch) anyMismatch = true;
  }

  return { regulated: allRegulated, hasMismatch: anyMismatch };
}

function updateMovingPlatforms(movingPlatforms, player, time, dt) {
  for (const mp of movingPlatforms) {
    const prevX = mp.x;
    const prevY = mp.y;
    mp.x = mp.baseX + Math.sin(time * mp.speed + mp.phase) * mp.rangeX;
    mp.y = mp.baseY + Math.sin(time * mp.speed + mp.phase) * mp.rangeY;

    const dx = mp.x - prevX;
    const dy = mp.y - prevY;

    const onTop =
      player.grounded &&
      player.x + player.width > prevX &&
      player.x < prevX + mp.width &&
      Math.abs(player.y + player.height - prevY) <= 4;

    if (onTop) {
      player.x += dx;
      player.y += dy;
    }
  }
}

function updateTimedDoors(timedDoors, dt) {
  for (const door of timedDoors) {
    if (door.open) {
      door.timer -= dt;
      if (door.timer <= 0) {
        door.open = false;
        door.timer = 0;
      }
    }
  }
}

function drawMovingPlatforms(ctx, movingPlatforms) {
  for (const mp of movingPlatforms) {
    ctx.save();
    ctx.fillStyle = "#4d3320";
    ctx.fillRect(mp.x, mp.y, mp.width, mp.height);
    ctx.strokeStyle = "#ffb84d";
    ctx.lineWidth = 2;
    ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);

    ctx.fillStyle = "#ffe39f";
    ctx.fillRect(mp.x + 8, mp.y + 4, mp.width - 16, 3);
    ctx.restore();
  }
}

function drawTimedDoors(ctx, timedDoors) {
  for (const door of timedDoors) {
    if (door.open) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 210, 105, 0.45)";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(door.x, door.y, door.width, door.height);
      ctx.textAlign = "center";
      ctx.font = "600 11px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#ffe39f";
      ctx.fillText(`OPEN ${door.timer.toFixed(1)}s`, door.x + door.width / 2, door.y - 8);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = "#3a2214";
      ctx.fillRect(door.x, door.y, door.width, door.height);
      ctx.strokeStyle = "#ff854d";
      ctx.lineWidth = 2;
      ctx.strokeRect(door.x, door.y, door.width, door.height);
      ctx.textAlign = "center";
      ctx.font = "600 11px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#ff9f8e";
      ctx.fillText("TIMED GATE", door.x + door.width / 2, door.y - 8);
      ctx.restore();
    }
  }
}

function damagePlayer(state, amount, reason) {
  const { player } = state;
  if (player.invulnTimer > 0 || amount <= 0) return;
  player.health = Math.max(0, player.health - amount);
  player.invulnTimer = 1.0;
  playHazardSound();

  if (player.health <= 0) {
    player.anim = PlayerAnim.DEFEAT;
    state.lossReason = reason;
    gameState.setMode(GameMode.LOST);
    playDefeatSound();
    ui.sync();
  }
}

function update(dt) {
  const state = gameState.get();
  state.elapsedTime += dt;

  if (input.wasPressed("Escape") || input.wasPressed("KeyP")) {
    if (state.mode === GameMode.PLAYING || state.mode === GameMode.PAUSED) {
      gameState.togglePause();
      ui.sync();
    }
  }

  if (state.mode !== GameMode.PLAYING) {
    return;
  }

  state.levelTimer += dt;
  if (tempWarningCooldown > 0) tempWarningCooldown -= dt;

  const {
    player,
    world,
    platforms,
    conveyors,
    movingPlatforms,
    timedDoors,
    hazards,
    machinery,
    pyrometer,
    camera,
  } = state;

  if (input.wasPressed("KeyR")) {
    gameState.restartLevel();
    ui.sync();
    return;
  }

  const mouse = input.getMouse();
  const mouseWorldX = mouse.x + camera.x;
  const mouseWorldY = mouse.y + camera.y;

  if (mouse.wasPressed) {
    const clickedNode = getNodeAtPoint(pyrometer.nodes, mouseWorldX, mouseWorldY);
    if (clickedNode) {
      handleNodeInteraction(state, clickedNode);
    }
  }

  if (input.wasPressed("KeyE")) {
    const nearestNode = getNearestNode(pyrometer.nodes, player);
    if (nearestNode) {
      handleNodeInteraction(state, nearestNode);
    } else {
      const px = player.x + player.width / 2;
      const py = player.y + player.height / 2;
      for (const m of machinery) {
        const mx = m.x + m.width / 2;
        const my = m.y + m.height / 2;
        if (Math.hypot(px - mx, py - my) < 76) {
          player.interactTimer = 0.25;
          if (m.opensDoor) {
            const door = timedDoors.find((d) => d.id === m.opensDoor);
            if (door) {
              door.open = true;
              door.timer = door.duration;
              playActivateSound();
            }
          } else if (!m.activated) {
            m.activated = true;
            pyrometer.temperature = Math.max(20, pyrometer.temperature - 14);
            playActivateSound();
          }
        }
      }
    }
  }

  const zoneStatus = evaluateAllZones(pyrometer);
  const prevTemp = pyrometer.temperature;

  if (zoneStatus.regulated) {
    const diff = pyrometer.safeTarget - pyrometer.temperature;
    pyrometer.temperature += diff * Math.min(1, 2.5 * dt);
  } else if (zoneStatus.hasMismatch) {
    pyrometer.temperature += (11 + state.level * 1.5) * dt;
  } else {
    pyrometer.temperature += (1.8 + state.level * 0.4) * dt;
  }

  pyrometer.temperature = Math.max(0, Math.min(pyrometer.maxTemperature, pyrometer.temperature));
  pyrometer.tempDelta = pyrometer.temperature - prevTemp;

  if (pyrometer.temperature >= 75 && tempWarningCooldown <= 0) {
    playWarningSound();
    tempWarningCooldown = 2.5;
  }

  if (pyrometer.temperature >= pyrometer.meltLimit) {
    player.anim = PlayerAnim.DEFEAT;
    state.lossReason = "Kiln exceeded safe temperature!";
    gameState.setMode(GameMode.LOST);
    playDefeatSound();
    ui.sync();
    return;
  }

  for (const core of state.fossilCores) {
    updateFossilCore(core, pyrometer.temperature, zoneStatus.regulated, dt);
  }

  if (state.fossilCores.some((c) => c.status === CoreStatus.MELTED)) {
    player.anim = PlayerAnim.DEFEAT;
    state.lossReason = "A fragile fossil core melted!";
    gameState.setMode(GameMode.LOST);
    playDefeatSound();
    ui.sync();
    return;
  }

  if (state.fossilCores.length > 0 && state.fossilCores.every((c) => c.status === CoreStatus.PROTECTED)) {
    player.anim = PlayerAnim.VICTORY;
    playVictorySound();
    if (state.level >= 5) {
      gameState.setMode(GameMode.VICTORY);
    } else {
      gameState.unlockNextLevel();
      gameState.setMode(GameMode.WON);
    }
    ui.sync();
    return;
  }

  updateMovingPlatforms(movingPlatforms, player, state.elapsedTime, dt);
  updateTimedDoors(timedDoors, dt);

  const closedDoors = timedDoors.filter((d) => !d.open);
  const solidSurfaces = [...platforms, ...conveyors, ...movingPlatforms, ...closedDoors];

  updatePlayer(player, input, world, solidSurfaces, dt);
  updateConveyors(conveyors, player, world.width, dt);

  const resinDamage = updateResinSystem(state.resin, solidSurfaces, player, dt);
  if (resinDamage > 0) {
    damagePlayer(state, resinDamage, "Overwhelmed by molten amber resin!");
    if (state.mode !== GameMode.PLAYING) return;
  }

  if (checkHazardCollision(player, hazards)) {
    damagePlayer(state, 35, "Explorer hit a heated amber vent!");
    if (state.mode !== GameMode.PLAYING) return;
  }

  const maxCamX = Math.max(0, world.width - WORLD_WIDTH);
  const targetCamX = Math.max(0, Math.min(maxCamX, player.x + player.width / 2 - WORLD_WIDTH / 2));
  camera.x += (targetCamX - camera.x) * Math.min(1, 8 * dt);
}

function drawHUD(ctx, state) {
  if (state.mode !== GameMode.PLAYING && state.mode !== GameMode.PAUSED) return;

  const { pyrometer, player, fossilCores, conveyors } = state;
  const temp = pyrometer.temperature;
  const protectedCount = fossilCores.filter((c) => c.status === CoreStatus.PROTECTED).length;
  const avgCoreHealth =
    fossilCores.length > 0
      ? Math.round(fossilCores.reduce((sum, c) => sum + c.health, 0) / fossilCores.length)
      : 100;

  ctx.save();

  // Left HUD panel: Level, Player Health, Core Health, Kiln Temp Gauge
  ctx.fillStyle = "rgba(18, 10, 5, 0.84)";
  ctx.fillRect(18, 16, 315, 118);
  ctx.strokeStyle = temp >= 75 ? "rgba(255, 92, 77, 0.75)" : "rgba(255, 185, 72, 0.38)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(18, 16, 315, 118);

  ctx.fillStyle = "#ffe39f";
  ctx.font = "700 13px 'Segoe UI', sans-serif";
  ctx.fillText(`${state.levelTitle}   (${state.levelTimer.toFixed(1)}s)`, 30, 36);

  // Player Health & Core Health
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  ctx.fillStyle = player.health <= 35 ? "#ff7a6b" : "#9ce8a8";
  ctx.fillText(`Explorer HP: ${player.health}%`, 30, 56);

  ctx.fillStyle = avgCoreHealth <= 40 ? "#ff7a6b" : "#ffd269";
  ctx.fillText(`Cores: ${protectedCount}/${fossilCores.length} (${avgCoreHealth}% HP)`, 160, 56);

  // Kiln Temp & Filament info
  const trend = pyrometer.tempDelta > 0.01 ? "▲" : pyrometer.tempDelta < -0.01 ? "▼" : "●";
  ctx.fillStyle = temp >= 75 ? "#ff7a6b" : "#ffb84d";
  ctx.fillText(`Kiln Temp: ${temp.toFixed(1)}/100 ${trend} (Safe 20-55)`, 30, 76);

  // 5-zone gauge
  const barX = 30;
  const barY = 84;
  const barW = 285;
  const barH = 11;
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
  const markerX = barX + (temp / pyrometer.maxTemperature) * barW;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(markerX - 2, barY - 3, 4, barH + 6);

  ctx.fillStyle = "#d9b88c";
  ctx.font = "600 11px 'Segoe UI', sans-serif";
  ctx.fillText(`Filament: ${state.lastSelectedColor.toUpperCase()}  |  Activations: ${state.activationCount}`, 30, 118);

  // Right HUD panel (Conveyor status when present)
  if (conveyors.length > 0) {
    const remaining = 3 - (state.activationCount % 3);
    const warning = remaining === 1;
    const dirLabel = conveyors[0].dir > 0 ? "RIGHT >>>" : "<<< LEFT";

    ctx.fillStyle = "rgba(18, 10, 5, 0.84)";
    ctx.fillRect(885, 16, 275, 58);
    ctx.strokeStyle = warning ? "#ff6b4a" : "rgba(255, 185, 72, 0.38)";
    ctx.lineWidth = warning ? 2 : 1.2;
    ctx.strokeRect(885, 16, 275, 58);

    ctx.fillStyle = "#f6dca8";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.fillText(`Belts: ${dirLabel}`, 898, 38);

    ctx.fillStyle = warning ? "#ff7a59" : "#ffd269";
    ctx.fillText(
      warning ? "! WARNING: Next activation reverses !" : `Belt reversal in ${remaining} activations`,
      898,
      58
    );
  }

  ctx.restore();
}

function drawTutorial(ctx, state) {
  if (state.mode !== GameMode.PLAYING || state.level !== 1) return;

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
  ctx.fillRect(350, 16, 580, 36);
  ctx.strokeStyle = "rgba(255, 195, 90, 0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(350, 16, 580, 36);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe39f";
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  ctx.fillText(tip, 640, 38);
  ctx.restore();
}

function render(dt) {
  const state = gameState.get();
  const mouse = input.getMouse();
  const mouseWorld = { x: mouse.x + state.camera.x, y: mouse.y + state.camera.y };
  const warningActive = state.conveyors.length > 0 && state.activationCount % 3 === 2;

  cavern.renderBackdrop(ctx, state);

  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);
  cavern.renderWorld(ctx, state);
  drawMovingPlatforms(ctx, state.movingPlatforms);
  drawTimedDoors(ctx, state.timedDoors);
  drawConveyors(ctx, state.conveyors, warningActive, state.elapsedTime);
  drawHazards(ctx, state.hazards, state.elapsedTime);
  drawResinSystem(ctx, state.resin, state.elapsedTime);
  drawPyrometer(ctx, state.pyrometer, state.player, state.elapsedTime);
  for (const core of state.fossilCores) {
    drawFossilCore(ctx, core, state.elapsedTime);
  }
  drawPlayer(ctx, state.player, state.mode === GameMode.PLAYING ? mouseWorld : null);
  ctx.restore();

  cavern.renderForeground(ctx, state, dt);
  drawHUD(ctx, state);
  drawTutorial(ctx, state);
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
