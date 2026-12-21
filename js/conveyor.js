import { aabbOverlap } from "./collision.js";

/**
 * Creates a moving conveyor belt platform.
 */
export function createConveyor({ id, x, y, width, height = 24, speed = 110, dir = 1 }) {
  return {
    id,
    x,
    y,
    width,
    height,
    speed,
    dir, // 1 = right, -1 = left
    beltOffset: 0,
    type: "conveyor",
  };
}

/**
 * Reverses the direction of all conveyors.
 */
export function reverseConveyors(conveyors) {
  for (const c of conveyors) {
    c.dir *= -1;
  }
}

/**
 * Updates conveyor belt animations and carries the player if standing on one.
 */
export function updateConveyors(conveyors, player, dt) {
  for (const c of conveyors) {
    c.beltOffset = (c.beltOffset + c.dir * c.speed * dt) % 24;

    // Check if player is standing on top of this conveyor
    const onTop =
      player.grounded &&
      player.x + player.width > c.x &&
      player.x < c.x + c.width &&
      Math.abs(player.y + player.height - c.y) <= 2;

    if (onTop) {
      player.x += c.dir * c.speed * dt;
    }
  }
}

/**
 * Checks if player touches any environmental hazard obstacle.
 */
export function checkHazardCollision(player, hazards) {
  for (const h of hazards) {
    if (aabbOverlap(player, h)) {
      return true;
    }
  }
  return false;
}

/**
 * Renders animated conveyor belts with directional indicators.
 */
export function drawConveyors(ctx, conveyors) {
  for (const c of conveyors) {
    ctx.save();

    // Belt housing
    ctx.fillStyle = "#2b1d14";
    ctx.fillRect(c.x, c.y, c.width, c.height);
    ctx.strokeStyle = "#b87333";
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.width, c.height);

    // Animated tread chevrons
    ctx.beginPath();
    ctx.rect(c.x + 2, c.y + 2, c.width - 4, c.height - 4);
    ctx.clip();

    ctx.strokeStyle = "#ffb84d";
    ctx.lineWidth = 2;
    const step = 24;
    const startX = c.x - step + ((c.beltOffset % step) + step) % step;
    for (let x = startX; x < c.x + c.width + step; x += step) {
      const midY = c.y + c.height / 2;
      ctx.beginPath();
      if (c.dir > 0) {
        ctx.moveTo(x - 5, c.y + 5);
        ctx.lineTo(x + 4, midY);
        ctx.lineTo(x - 5, c.y + c.height - 5);
      } else {
        ctx.moveTo(x + 5, c.y + 5);
        ctx.lineTo(x - 4, midY);
        ctx.lineTo(x + 5, c.y + c.height - 5);
      }
      ctx.stroke();
    }

    ctx.restore();

    // Directional indicator above belt
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.fillStyle = "#ffd269";
    ctx.fillText(c.dir > 0 ? ">>>" : "<<<", c.x + c.width / 2, c.y - 6);
    ctx.restore();
  }
}

/**
 * Renders environmental hazard obstacles (heated amber vents).
 */
export function drawHazards(ctx, hazards, time) {
  for (const h of hazards) {
    const pulse = 0.7 + Math.sin(time * 6) * 0.3;
    ctx.save();
    ctx.fillStyle = `rgba(255, 78, 42, ${pulse})`;
    ctx.fillRect(h.x, h.y, h.width, h.height);
    ctx.strokeStyle = "#ffd269";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(h.x, h.y, h.width, h.height);
    ctx.restore();
  }
}
