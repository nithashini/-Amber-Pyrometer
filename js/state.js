import { createPyrometerNode } from "./pyrometer.js";
import { createFossilCore, CoreStatus } from "./fossilCore.js";

export const GameMode = Object.freeze({
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LOST: "LOST",
  WON: "WON",
});

/**
 * Centralized game state manager for G1520: Amber Pyrometer.
 */
export function createGameState(worldWidth = 1280, worldHeight = 720) {
  const state = {
    mode: GameMode.TITLE,
    elapsedTime: 0,
    world: {
      width: worldWidth,
      height: worldHeight,
      gravity: 1400,
    },
    pyrometer: {
      temperature: 50,
      maxTemperature: 100,
      safeTarget: 50,
      meltLimit: 95,
      tempDelta: 0,
      stability: 1.0,
      kilnZone: { x: 455, y: 245 },
      nodes: [
        createPyrometerNode({ id: "node-1", x: 510, y: 387, targetColor: "yellow", initialColor: "red" }),
        createPyrometerNode({ id: "node-2", x: 610, y: 387, targetColor: "blue", initialColor: "red" }),
      ],
    },
    player: {
      x: 180,
      y: 470,
      width: 32,
      height: 52,
      vx: 0,
      vy: 0,
      speed: 280,
      jumpForce: 580,
      grounded: false,
      facing: 1,
      anim: "idle",
      animTime: 0,
    },
    fossilCores: [
      createFossilCore({ id: "core-1", x: 560, y: 576, kilnZoneId: "zone-1" }),
    ],
    machinery: [
      {
        id: "amber-valve-1",
        label: "Amber Pressure Valve",
        x: 865,
        y: 317,
        width: 44,
        height: 48,
        activated: false,
      },
    ],
    platforms: [
      { x: 0, y: 630, width: 1280, height: 90, type: "bedrock" },
      { x: 110, y: 525, width: 230, height: 28, type: "stone" },
      { x: 430, y: 445, width: 260, height: 28, type: "stone" },
      { x: 770, y: 365, width: 240, height: 28, type: "stone" },
      { x: 980, y: 495, width: 210, height: 28, type: "stone" },
    ],
    crystals: [
      { x: 220, y: 525, scale: 1.0, phase: 0.2 },
      { x: 520, y: 445, scale: 1.25, phase: 1.5 },
      { x: 880, y: 365, scale: 1.15, phase: 2.8 },
      { x: 1090, y: 495, scale: 0.95, phase: 4.1 },
      { x: 660, y: 630, scale: 1.4, phase: 5.0 },
    ],
  };

  return {
    get() {
      return state;
    },
    setMode(nextMode) {
      if (Object.values(GameMode).includes(nextMode)) {
        state.mode = nextMode;
      }
    },
    togglePause() {
      if (state.mode === GameMode.PLAYING) {
        state.mode = GameMode.PAUSED;
      } else if (state.mode === GameMode.PAUSED) {
        state.mode = GameMode.PLAYING;
      }
    },
    resetPlayer() {
      state.player.x = 180;
      state.player.y = 470;
      state.player.vx = 0;
      state.player.vy = 0;
      state.player.grounded = false;
      state.player.facing = 1;
      state.player.anim = "idle";
      state.player.animTime = 0;
    },
    restartLevel() {
      this.resetPlayer();
      state.pyrometer.temperature = 50;
      state.pyrometer.tempDelta = 0;
      state.mode = GameMode.PLAYING;
      for (const machine of state.machinery) {
        machine.activated = false;
      }
      for (const node of state.pyrometer.nodes) {
        node.activated = false;
        node.selectedColor = "red";
      }
      for (const core of state.fossilCores) {
        core.health = core.maxHealth;
        core.protectionProgress = 0;
        core.status = CoreStatus.STABLE;
      }
    },
  };
}
