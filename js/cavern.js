/**
 * Renders the detailed 2D fossilized amber cavern environment:
 * - Parallax layered cave backgrounds
 * - Golden amber walls with fossilized insects
 * - Glowing crystal clusters
 * - Stone platforms & safe exploration ledges
 * - Underground brass machinery & pipes
 * - Hanging lanterns, floating amber dust, and atmospheric lighting
 */
export function createCavernRenderer(worldWidth, worldHeight) {
  const dustParticles = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 173) % worldWidth,
    y: (i * 97) % worldHeight,
    radius: 1.2 + (i % 3) * 0.9,
    speedY: -10 - (i % 5) * 4,
    drift: 0.4 + (i % 4) * 0.25,
    phase: i * 0.7,
  }));

  const fossilInsects = [
    { x: 165, y: 155, scale: 1.0, angle: -0.25, type: "dragonfly" },
    { x: 745, y: 135, scale: 0.9, angle: 0.3, type: "beetle" },
    { x: 1095, y: 185, scale: 1.1, angle: -0.15, type: "dragonfly" },
  ];

  const lanterns = [
    { x: 230, y: 92 },
    { x: 640, y: 74 },
    { x: 1020, y: 98 },
  ];

  function drawParallaxBackdrop(ctx, playerX, time) {
    const camOffset = (playerX - worldWidth / 2) * 0.08;

    // Deep cavern gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, worldHeight);
    bgGrad.addColorStop(0, "#100804");
    bgGrad.addColorStop(0.5, "#1f1108");
    bgGrad.addColorStop(1, "#0b0503");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, worldWidth, worldHeight);

    // Far parallax rock ridges
    ctx.save();
    ctx.translate(-camOffset * 0.6, 0);
    ctx.fillStyle = "#160b05";
    ctx.beginPath();
    ctx.moveTo(-80, worldHeight);
    ctx.lineTo(-80, 320);
    ctx.lineTo(140, 210);
    ctx.lineTo(360, 290);
    ctx.lineTo(590, 175);
    ctx.lineTo(840, 270);
    ctx.lineTo(1080, 195);
    ctx.lineTo(worldWidth + 80, 285);
    ctx.lineTo(worldWidth + 80, worldHeight);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Midground golden amber wall pockets (parallax)
    ctx.save();
    ctx.translate(-camOffset * 1.4, 0);
    const amberPockets = [
      { x: 160, y: 160, r: 95 },
      { x: 740, y: 140, r: 110 },
      { x: 1090, y: 185, r: 90 },
    ];
    for (const p of amberPockets) {
      const grad = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
      grad.addColorStop(0, "rgba(255, 176, 48, 0.24)");
      grad.addColorStop(0.6, "rgba(184, 88, 16, 0.14)");
      grad.addColorStop(1, "rgba(20, 10, 5, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fossilized insects preserved in the amber walls
    for (const f of fossilInsects) {
      drawFossilInsect(ctx, f.x, f.y, f.scale, f.angle, f.type);
    }
    ctx.restore();

    // Upper cavern ceiling & stalactites
    ctx.fillStyle = "#140a05";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(worldWidth, 0);
    ctx.lineTo(worldWidth, 110);
    ctx.lineTo(1160, 72);
    ctx.lineTo(1020, 128);
    ctx.lineTo(860, 68);
    ctx.lineTo(690, 115);
    ctx.lineTo(520, 62);
    ctx.lineTo(350, 120);
    ctx.lineTo(180, 74);
    ctx.lineTo(0, 112);
    ctx.closePath();
    ctx.fill();

    // Ambient warm center glow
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

  function drawFossilInsect(ctx, x, y, scale, angle, type) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(42, 18, 6, 0.78)";
    ctx.strokeStyle = "rgba(64, 28, 10, 0.7)";
    ctx.lineWidth = 1.2;

    if (type === "dragonfly") {
      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wings
      ctx.beginPath();
      ctx.ellipse(-2, -9, 10, 3.5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(-2, 9, 10, 3.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Beetle shell & legs
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, -7);
        ctx.lineTo(i * 7, -13);
        ctx.moveTo(i * 5, 7);
        ctx.lineTo(i * 7, 13);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawUndergroundPipes(ctx) {
    ctx.save();
    ctx.strokeStyle = "#5c3b22";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(60, 630);
    ctx.lineTo(60, 480);
    ctx.lineTo(140, 480);
    ctx.moveTo(910, 365);
    ctx.lineTo(910, 630);
    ctx.stroke();

    // Brass pipe joints
    ctx.fillStyle = "#9c6835";
    ctx.fillRect(54, 474, 12, 12);
    ctx.fillRect(904, 490, 12, 12);
    ctx.restore();
  }

  function drawLanterns(ctx, time) {
    for (const l of lanterns) {
      const sway = Math.sin(time * 1.4 + l.x * 0.01) * 3;
      ctx.save();
      ctx.strokeStyle = "#4f3422";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.x, 0);
      ctx.lineTo(l.x + sway, l.y);
      ctx.stroke();

      const lx = l.x + sway;
      const ly = l.y;

      const glow = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, 52);
      glow.addColorStop(0, "rgba(255, 210, 105, 0.38)");
      glow.addColorStop(1, "rgba(255, 160, 40, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly + 8, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#7a4e2a";
      ctx.fillRect(lx - 6, ly, 12, 16);
      ctx.fillStyle = "#ffe28a";
      ctx.fillRect(lx - 4, ly + 3, 8, 10);
      ctx.restore();
    }
  }

  function drawCrystals(ctx, crystals, time) {
    for (const c of crystals) {
      const pulse = 0.78 + Math.sin(time * 2.2 + c.phase) * 0.22;
      const h = 58 * c.scale;
      const w = 22 * c.scale;

      const aura = ctx.createRadialGradient(c.x, c.y - h * 0.45, 4, c.x, c.y - h * 0.45, 85 * c.scale);
      aura.addColorStop(0, `rgba(255, 196, 64, ${0.32 * pulse})`);
      aura.addColorStop(0.5, `rgba(245, 130, 24, ${0.12 * pulse})`);
      aura.addColorStop(1, "rgba(245, 130, 24, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(c.x, c.y - h * 0.45, 85 * c.scale, 0, Math.PI * 2);
      ctx.fill();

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
      ctx.fillStyle = "rgba(255, 195, 110, 0.24)";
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

  function drawMachinery(ctx, machinery, player, time) {
    for (const m of machinery) {
      const cx = m.x + m.width / 2;
      const cy = m.y + m.height / 2;

      ctx.fillStyle = "#3c281b";
      ctx.fillRect(m.x, m.y, m.width, m.height);
      ctx.strokeStyle = m.activated ? "#ffd269" : "#8c5b32";
      ctx.lineWidth = 2;
      ctx.strokeRect(m.x, m.y, m.width, m.height);

      const pulse = m.activated ? 0.8 + Math.sin(time * 5) * 0.2 : 0.3;
      ctx.fillStyle = m.activated
        ? `rgba(255, 196, 64, ${pulse})`
        : "rgba(180, 105, 40, 0.55)";
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();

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
      drawParallaxBackdrop(ctx, state.player.x, time);
      drawUndergroundPipes(ctx);
      drawLanterns(ctx, time);
      drawCrystals(ctx, state.crystals, time);
      drawPlatforms(ctx, state.platforms);
      drawMachinery(ctx, state.machinery, state.player, time);
      updateAndDrawDust(ctx, dt, time);
      drawVignette(ctx);
    },
  };
}
