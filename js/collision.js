/**
 * Axis-Aligned Bounding Box (AABB) overlap check.
 */
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Point-in-rectangle check.
 */
export function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.width &&
    py >= rect.y &&
    py <= rect.y + rect.height
  );
}

/**
 * Circle-to-rectangle overlap check.
 */
export function circleRectOverlap(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Resolves entity collision against solid rectangular platforms.
 * Updates entity position, velocity, and grounded state.
 */
export function resolvePlatformCollisions(entity, platforms) {
  entity.grounded = false;

  for (const plat of platforms) {
    if (!aabbOverlap(entity, plat)) continue;

    const overlapLeft = entity.x + entity.width - plat.x;
    const overlapRight = plat.x + plat.width - entity.x;
    const overlapTop = entity.y + entity.height - plat.y;
    const overlapBottom = plat.y + plat.height - entity.y;

    const minOverlapX = Math.min(overlapLeft, overlapRight);
    const minOverlapY = Math.min(overlapTop, overlapBottom);

    if (minOverlapY <= minOverlapX) {
      if (overlapTop < overlapBottom && entity.vy >= 0) {
        entity.y = plat.y - entity.height;
        entity.vy = 0;
        entity.grounded = true;
      } else if (overlapBottom < overlapTop && entity.vy < 0) {
        entity.y = plat.y + plat.height;
        entity.vy = 0;
      }
    } else {
      if (overlapLeft < overlapRight) {
        entity.x = plat.x - entity.width;
      } else {
        entity.x = plat.x + plat.width;
      }
      entity.vx = 0;
    }
  }
}
