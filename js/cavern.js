/**
 * Renders the fossilized amber cavern environment:
 * layered cavern walls, glowing golden crystals, stone platforms,
 * floating amber embers, and atmospheric lighting.
 */
export function createCavernRenderer(worldWidth, worldHeight) {
  const dustParticles = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 173) % worldWidth),
    y: ((i * 97) % worldHeight),
    radius: 1.2 + (i % 3) * 0.9,
    speedY: -10 - (i % 5) * 4,
    drift: 0.4 + (i % 4) * 0.25,
    phase: i * 0.7,
  }));

  function drawBackground(ctx, time) {
    // Deep cavern gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, worldHeight);
    bgGrad.addColorStop(0, "#120905");
    bgGrad.addColorStop(0.55, "#1f1108");
    bgGrad.addColorStop(1, "#0d0704");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, worldWidth, worldHeight);

    // Distant fossilized amber arches / silhouettes
    ctx.fillStyle = "#170c06";
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.quadraticCurveTo(220, 120, 440, 240);
    ctx.quadraticCurveTo(690, 90, 930, 230);
    ctx.quadraticCurveTo(1120, 140, worldWidth, 250);
    ctx.lineTo(worldWidth, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle warm cavern glow in the center-back
    const ambientPulse = 0.08 + Math.sin(time * 0.9) * 0.02;
    const centerGlow = ctx.createRadialGradient(
      worldWidth * 0.52,
      worldHeight * 0.42,
      40,
      worldWidth * 0.52,
      worldHeight * 0.42,
      540
    );
    centerGlow.addColorStop(0, `rgba(255, 165, 45, ${ambientPulse})`);
    centerGlow.addColorStop(1, "rgba(255, 165, 45, 0)");
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, worldWidth, worldHeight);
  }

  function drawCrystals(ctx, crystals, time) {
    for (const c of crystals) {
      const pulse = 0.78 + Math.sin(time * 2.2 + c.phase) * 0.22;
      const h = 58 * c.scale;
      const w = 22 * c.scale;

      // Crystal aura
      const aura = ctx.createRadialGradient(c.x, c.y - h * 0.45, 4, c.x, c.y - h * 0.45, 85 * c.scale);
      aura.addColorStop(0, `rgba(255, 196, 64, ${0.32 * pulse})`);
      aura.addColorStop(0.5, `rgba(245, 130, 24, ${0.12 * pulse})`);
      aura.addColorStop(1, "rgba(245, 130, 24, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(c.x, c.y - h * 0.45, 85 * c.scale, 0, Math.PI * 2);
      ctx.fill();

      // Main crystal shard
      ctx.save();
      ctx.translate(c.x, c.y);

      const shardGrad = ctx.createLinearGradient(0, -h, 0, 0);
      shardGrad.addColorStop(0, "#fff0a8");
      shardGrad.addColorStop(0.45, "#ffb432");
      shardGrad.addColorStop(1, "#a84a0c");

      ctx.fillStyle = shardGrad;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(w * 0.55, -h * 0.35);
      ctx.lineTo(w * 0.4, 0);
      ctx.lineTo(-w * 0.4, 0);
      ctx.lineTo(-w * 0.55, -h * 0.35);
      ctx.closePath();
      ctx.fill();

      // Secondary side shard
      ctx.fillStyle = "rgba(255, 190, 72, 0.75)";
      ctx.beginPath();
      ctx.moveTo(w * 0.65, -h * 0.58);
      ctx.lineTo(w * 0.95, -h * 0.22);
      ctx.lineTo(w * 0.75, 0);
      ctx.lineTo(w * 0.35, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawPlatforms(ctx, platforms) {
    for (const plat of platforms) {
      const grad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
      grad.addColorStop(0, "#4b3526");
      grad.addColorStop(0.25, "#332318");
      grad.addColorStop(1, "#1c120c");

      ctx.fillStyle = grad;
      ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

      // Top stone rim highlight
      ctx.fillStyle = "rgba(255, 195, 110, 0.22)";
      ctx.fillRect(plat.x, plat.y, plat.width, 3);

      // Fossilized amber vein accent
      ctx.strokeStyle = "rgba(255, 168, 48, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plat.x + 14, plat.y + plat.height * 0.45);
      ctx.lineTo(plat.x + plat.width * 0.45, plat.y + plat.height * 0.55);
      ctx.lineTo(plat.x + plat.width - 18, plat.y + plat.height * 0.4);
      ctx.stroke();
    }
  }

  function updateAndDrawDust(ctx, dt, time) {
    for (const p of dustParticles) {
      p.y += p.speedY * dt;
      p.x += Math.sin(time * p.drift + p.phase) * 14 * dt;

      if (p.y < -10) {
        p.y = worldHeight + 10;
        p.x = (p.x + 97) % worldWidth;
      }

      const alpha = 0.28 + Math.sin(time * 2 + p.phase) * 0.18;
      ctx.fillStyle = `rgba(255, 206, 105, ${Math.max(0.08, alpha)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMachinery(ctx, machinery, player, time) {
    for (const m of machinery) {
      const cx = m.x + m.width / 2;
      const cy = m.y + m.height / 2;

      // Base housing
      ctx.fillStyle = "#3c281b";
      ctx.fillRect(m.x, m.y, m.width, m.height);
      ctx.strokeStyle = m.activated ? "#ffd269" : "#8c5b32";
      ctx.lineWidth = 2;
      ctx.strokeRect(m.x, m.y, m.width, m.height);

      // Core gauge / valve wheel
      const pulse = m.activated ? 0.8 + Math.sin(time * 5) * 0.2 : 0.3;
      ctx.fillStyle = m.activated
        ? `rgba(255, 196, 64, ${pulse})`
        : "rgba(180, 105, 40, 0.55)";
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();

      // Interaction prompt when player is nearby
      const px = player.x + player.width / 2;
      const py = player.y + player.height / 2;
      const dist = Math.hypot(px - cx, py - cy);
      if (dist < 76) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "600 13px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#ffe39f";
        const text = m.activated ? `${m.label} (Active)` : `[E] ${m.label}`;
        ctx.fillText(text, cx, m.y - 12);
        ctx.restore();
      }
    }
  }

  function drawVignette(ctx) {
    const vignette = ctx.createRadialGradient(
      worldWidth / 2,
      worldHeight / 2,
      worldHeight * 0.32,
      worldWidth / 2,
      worldHeight / 2,
      worldWidth * 0.72
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(6, 3, 2, 0.68)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, worldWidth, worldHeight);
  }

  return {
    render(ctx, state, dt) {
      const time = state.elapsedTime;
      drawBackground(ctx, time);
      drawCrystals(ctx, state.crystals, time);
      drawPlatforms(ctx, state.platforms);
      drawMachinery(ctx, state.machinery, state.player, time);
      updateAndDrawDust(ctx, dt, time);
      drawVignette(ctx);
    },
  };
}
