import { resolvePlatformCollisions } from "./collision.js";

export const PlayerAnim = Object.freeze({
  IDLE: "idle",
  WALK: "walk",
  JUMP: "jump",
  FALL: "fall",
});

/**
 * Updates player physics, collisions, boundaries, and animation state.
 */
export function updatePlayer(player, input, world, platforms, dt) {
  let moveDir = 0;
  if (input.isDown("KeyA") || input.isDown("ArrowLeft")) moveDir -= 1;
  if (input.isDown("KeyD") || input.isDown("ArrowRight")) moveDir += 1;

  // Smooth horizontal acceleration / deceleration
  const targetVx = moveDir * player.speed;
  const accel = player.grounded ? 18 : 11;
  player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
  if (Math.abs(player.vx) < 4 && moveDir === 0) {
    player.vx = 0;
  }

  if (moveDir !== 0) {
    player.facing = moveDir;
  }

  // Jump (Space)
  if (input.wasPressed("Space") && player.grounded) {
    player.vy = -player.jumpForce;
    player.grounded = false;
  }

  // Gravity & integration
  player.vy += world.gravity * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Horizontal world boundaries
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.width > world.width) {
    player.x = world.width - player.width;
    player.vx = 0;
  }

  // Ground & platform collisions
  resolvePlatformCollisions(player, platforms);

  // Prevent falling below world bottom
  if (player.y + player.height > world.height) {
    player.y = world.height - player.height;
    player.vy = 0;
    player.grounded = true;
  }

  // Animation state machine
  if (!player.grounded) {
    player.anim = player.vy < 0 ? PlayerAnim.JUMP : PlayerAnim.FALL;
  } else if (Math.abs(player.vx) > 20) {
    player.anim = PlayerAnim.WALK;
  } else {
    player.anim = PlayerAnim.IDLE;
  }

  player.animTime += dt;
}

/**
 * Draws the small explorer character with idle, walk, jump, and fall animations.
 */
export function drawPlayer(ctx, player, mouse) {
  const cx = player.x + player.width / 2;
  const bottomY = player.y + player.height;
  const t = player.animTime;

  let bobY = 0;
  let legSwing = 0;
  let armSwing = 0;
  let bodyTilt = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (player.anim === PlayerAnim.IDLE) {
    bobY = Math.sin(t * 3.2) * 1.5;
  } else if (player.anim === PlayerAnim.WALK) {
    bobY = Math.abs(Math.sin(t * 11)) * -3;
    legSwing = Math.sin(t * 11) * 7;
    armSwing = -Math.sin(t * 11) * 5;
    bodyTilt = 0.06;
  } else if (player.anim === PlayerAnim.JUMP) {
    scaleX = 0.92;
    scaleY = 1.08;
    legSwing = 4;
    armSwing = -6;
    bodyTilt = -0.05;
  } else if (player.anim === PlayerAnim.FALL) {
    scaleX = 1.05;
    scaleY = 0.95;
    legSwing = -3;
    armSwing = 6;
    bodyTilt = 0.06;
  }

  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(player.facing * scaleX, scaleY);
  ctx.rotate(bodyTilt);

  // Subtle ground shadow when grounded
  if (player.grounded) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, bobY);

  // Back leg
  ctx.fillStyle = "#5c3b24";
  ctx.fillRect(-5 - legSwing * 0.5, -15, 6, 15);

  // Front leg
  ctx.fillStyle = "#7a4f30";
  ctx.fillRect(0 + legSwing * 0.5, -15, 6, 15);

  // Pyrometer backpack tank
  ctx.fillStyle = "#8a5620";
  ctx.fillRect(-13, -34, 7, 16);
  ctx.fillStyle = "#ffb84d";
  ctx.fillRect(-11, -31, 3, 9);

  // Torso / explorer coat
  ctx.fillStyle = "#c9853b";
  ctx.fillRect(-8, -36, 16, 22);

  // Brass belt
  ctx.fillStyle = "#4a2c16";
  ctx.fillRect(-8, -20, 16, 3);

  // Front arm
  ctx.fillStyle = "#e09f53";
  ctx.save();
  ctx.translate(2, -32);
  ctx.rotate(armSwing * 0.08);
  ctx.fillRect(-2, 0, 5, 13);
  ctx.restore();

  // Brass helmet
  ctx.fillStyle = "#d99b52";
  ctx.beginPath();
  ctx.arc(0, -43, 10, 0, Math.PI * 2);
  ctx.fill();

  // Glowing amber visor
  ctx.fillStyle = "#ffe699";
  ctx.fillRect(2, -46, 7, 6);

  ctx.restore();

  // Pyrometer aim line toward mouse
  if (mouse) {
    const originX = cx;
    const originY = player.y + player.height * 0.45;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 196, 84, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(mouse.x, mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}
