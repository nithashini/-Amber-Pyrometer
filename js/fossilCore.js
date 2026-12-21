export const CoreStatus = Object.freeze({
  STABLE: "stable",
  UNSTABLE: "unstable",
  OVERHEATED: "overheated",
  MELTED: "melted",
  PROTECTED: "protected",
});

/**
 * Creates a fragile fossil core connected to a kiln zone.
 */
export function createFossilCore({ id, x, y, kilnZoneId = "zone-1" }) {
  return {
    id,
    x,
    y,
    width: 44,
    height: 54,
    kilnZoneId,
    health: 100,
    maxHealth: 100,
    protectionProgress: 0,
    protectionTarget: 3.5, // seconds of regulated safe temperature to lock protection
    status: CoreStatus.STABLE,
  };
}

/**
 * Updates fossil core health, protection progress, and melting status
 * based on the connected kiln zone temperature and pyrometer regulation.
 */
export function updateFossilCore(core, temperature, isRegulated, dt) {
  if (core.status === CoreStatus.MELTED || core.status === CoreStatus.PROTECTED) {
    return;
  }

  if (temperature >= 95) {
    core.health = 0;
    core.status = CoreStatus.MELTED;
    return;
  }

  if (temperature >= 75) {
    core.status = CoreStatus.OVERHEATED;
    core.health = Math.max(0, core.health - 18 * dt);
    core.protectionProgress = Math.max(0, core.protectionProgress - 0.8 * dt);
  } else if (temperature >= 55 || temperature < 20) {
    core.status = CoreStatus.UNSTABLE;
    core.health = Math.max(0, core.health - 4 * dt);
    core.protectionProgress = Math.max(0, core.protectionProgress - 0.3 * dt);
  } else {
    core.status = CoreStatus.STABLE;
    if (isRegulated) {
      core.protectionProgress = Math.min(core.protectionTarget, core.protectionProgress + dt);
      if (core.protectionProgress >= core.protectionTarget) {
        core.status = CoreStatus.PROTECTED;
      }
    }
  }

  if (core.health <= 0) {
    core.health = 0;
    core.status = CoreStatus.MELTED;
  }
}

/**
 * Renders the fragile fossil core with status-specific visual effects.
 */
export function drawFossilCore(ctx, core, time) {
  const cx = core.x + core.width / 2;
  const cy = core.y + core.height / 2;

  let shakeX = 0;
  let shakeY = 0;
  if (core.status === CoreStatus.OVERHEATED) {
    shakeX = Math.sin(time * 45) * 2.5;
    shakeY = Math.cos(time * 38) * 1.5;
  } else if (core.status === CoreStatus.UNSTABLE) {
    shakeX = Math.sin(time * 18) * 1;
  }

  ctx.save();
  ctx.translate(cx + shakeX, cy + shakeY);

  // Status aura
  if (core.status === CoreStatus.PROTECTED) {
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 52);
    aura.addColorStop(0, "rgba(255, 224, 112, 0.55)");
    aura.addColorStop(1, "rgba(255, 200, 64, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
  } else if (core.status === CoreStatus.OVERHEATED) {
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
    aura.addColorStop(0, "rgba(255, 72, 48, 0.6)");
    aura.addColorStop(1, "rgba(255, 72, 48, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
  } else if (core.status === CoreStatus.UNSTABLE) {
    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 40);
    aura.addColorStop(0, "rgba(255, 184, 56, 0.4)");
    aura.addColorStop(1, "rgba(255, 184, 56, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
  }

  // Amber crystal casing
  ctx.fillStyle =
    core.status === CoreStatus.OVERHEATED
      ? "#ff6b4a"
      : core.status === CoreStatus.PROTECTED
        ? "#ffe699"
        : "#f0a830";
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(18, -10);
  ctx.lineTo(14, 22);
  ctx.lineTo(-14, 22);
  ctx.lineTo(-18, -10);
  ctx.closePath();
  ctx.fill();

  // Inner fossil silhouette
  ctx.fillStyle = "rgba(48, 22, 8, 0.78)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 11, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Damage cracks when health < 100
  if (core.health < 95) {
    ctx.strokeStyle = "#3a1208";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(2, -2);
    ctx.lineTo(-4, 8);
    if (core.health < 55) {
      ctx.moveTo(6, -14);
      ctx.lineTo(-2, 4);
      ctx.lineTo(8, 14);
    }
    ctx.stroke();
  }

  // Health bar above core
  const barW = 44;
  const barH = 5;
  ctx.fillStyle = "rgba(15, 8, 4, 0.85)";
  ctx.fillRect(-barW / 2, -38, barW, barH);
  ctx.fillStyle =
    core.health > 60 ? "#4ade80" : core.health > 30 ? "#facc15" : "#ef4444";
  ctx.fillRect(-barW / 2, -38, (core.health / core.maxHealth) * barW, barH);

  // Protection progress ring/label
  ctx.textAlign = "center";
  ctx.font = "600 11px 'Segoe UI', sans-serif";
  ctx.fillStyle =
    core.status === CoreStatus.PROTECTED
      ? "#ffe39f"
      : core.status === CoreStatus.OVERHEATED
        ? "#ff8a7a"
        : "#f6dca8";
  const label =
    core.status === CoreStatus.PROTECTED
      ? "CORE PROTECTED"
      : core.status === CoreStatus.OVERHEATED
        ? "OVERHEATING!"
        : `CORE ${Math.ceil(core.health)}%`;
  ctx.fillText(label, 0, -44);

  ctx.restore();
}
