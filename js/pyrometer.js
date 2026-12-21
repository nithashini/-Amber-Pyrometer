import { pointInRect } from "./collision.js";

export const FILAMENT_COLORS = ["red", "blue", "yellow"];

const COLOR_PALETTE = {
  red: { core: "#ff5c4d", glow: "rgba(255, 92, 77, 0.55)" },
  blue: { core: "#4db8ff", glow: "rgba(77, 184, 255, 0.55)" },
  yellow: { core: "#ffd24d", glow: "rgba(255, 210, 77, 0.55)" },
};

/**
 * Creates a reusable pyrometer node.
 */
export function createPyrometerNode({ id, x, y, targetColor, initialColor = "red" }) {
  return {
    id,
    x,
    y,
    width: 48,
    height: 58,
    targetColor,
    selectedColor: initialColor,
    activated: false,
  };
}

/**
 * Cycles a node's filament color and activates it.
 */
export function interactWithNode(node) {
  if (!node.activated) {
    node.activated = true;
  } else {
    const idx = FILAMENT_COLORS.indexOf(node.selectedColor);
    node.selectedColor = FILAMENT_COLORS[(idx + 1) % FILAMENT_COLORS.length];
  }
}

/**
 * Evaluates whether all nodes in a pyrometer are activated and match their target colors.
 */
export function evaluatePyrometer(nodes) {
  const allActive = nodes.length > 0 && nodes.every((n) => n.activated);
  const allMatched = allActive && nodes.every((n) => n.selectedColor === n.targetColor);
  const hasMismatch = allActive && !allMatched;

  return {
    allActive,
    regulated: allMatched,
    hasMismatch,
    matchedCount: nodes.filter((n) => n.activated && n.selectedColor === n.targetColor).length,
  };
}

/**
 * Finds the node under the mouse cursor, if any.
 */
export function getNodeAtPoint(nodes, px, py) {
  return nodes.find((node) => pointInRect(px, py, node)) || null;
}

/**
 * Finds the nearest node within interaction range of the player.
 */
export function getNearestNode(nodes, player, maxDistance = 80) {
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  let nearest = null;
  let bestDist = maxDistance;

  for (const node of nodes) {
    const nx = node.x + node.width / 2;
    const ny = node.y + node.height / 2;
    const dist = Math.hypot(px - nx, py - ny);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = node;
    }
  }
  return nearest;
}

/**
 * Renders the pyrometer nodes, target kiln-zone indicator, and visual feedback.
 */
export function drawPyrometer(ctx, pyrometerState, player, time) {
  const { nodes, kilnZone } = pyrometerState;
  const status = evaluatePyrometer(nodes);
  const nearest = getNearestNode(nodes, player);

  // Draw connected kiln zone conduit & status banner
  ctx.save();
  ctx.strokeStyle = status.regulated
    ? "rgba(255, 205, 84, 0.75)"
    : status.hasMismatch
      ? "rgba(255, 82, 64, 0.6)"
      : "rgba(160, 110, 65, 0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i++) {
    const nx = nodes[i].x + nodes[i].width / 2;
    const ny = nodes[i].y + nodes[i].height / 2;
    if (i === 0) ctx.moveTo(nx, ny);
    else ctx.lineTo(nx, ny);
  }
  ctx.stroke();

  // Kiln zone status pill
  const kzX = kilnZone.x;
  const kzY = kilnZone.y;
  ctx.fillStyle = "rgba(20, 11, 6, 0.82)";
  ctx.fillRect(kzX, kzY, 210, 44);
  ctx.strokeStyle = status.regulated ? "#ffd269" : status.hasMismatch ? "#ff5c4d" : "#7a5230";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(kzX, kzY, 210, 44);

  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.fillStyle = status.regulated ? "#ffe39f" : status.hasMismatch ? "#ff8a7a" : "#d9b88c";
  const statusText = status.regulated
    ? "KILN ZONE: REGULATED"
    : status.hasMismatch
      ? "KILN ZONE: MISMATCH"
      : `KILN ZONE: ${status.matchedCount}/${nodes.length} MATCHED`;
  ctx.fillText(statusText, kzX + 12, kzY + 27);
  ctx.restore();

  // Draw each pyrometer node
  for (const node of nodes) {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    const palette = COLOR_PALETTE[node.selectedColor];
    const isMatch = node.activated && node.selectedColor === node.targetColor;
    const isMismatch = node.activated && node.selectedColor !== node.targetColor;

    ctx.save();

    // Node aura when active
    if (node.activated) {
      const pulse = 0.75 + Math.sin(time * 4) * 0.25;
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
      aura.addColorStop(0, palette.glow);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.globalAlpha = pulse;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Brass housing
    ctx.fillStyle = node.activated ? "#3d291a" : "#24170f";
    ctx.fillRect(node.x, node.y, node.width, node.height);
    ctx.strokeStyle = isMatch ? "#ffd269" : isMismatch ? "#ff5c4d" : "#785030";
    ctx.lineWidth = 2;
    ctx.strokeRect(node.x, node.y, node.width, node.height);

    // Target color hint gem at top of node
    ctx.fillStyle = COLOR_PALETTE[node.targetColor].core;
    ctx.fillRect(cx - 8, node.y + 5, 16, 5);

    // Filament core
    ctx.fillStyle = node.activated ? palette.core : "#4a382b";
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 12, 0, Math.PI * 2);
    ctx.fill();

    // Interaction prompt if nearest
    if (nearest === node) {
      ctx.textAlign = "center";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.fillStyle = "#ffe39f";
      const label = node.activated
        ? `[E / Click] ${node.selectedColor.toUpperCase()}`
        : "[E / Click] Activate";
      ctx.fillText(label, cx, node.y - 10);
    }

    ctx.restore();
  }
}
