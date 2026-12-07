export const PLAYER_STATE = Object.freeze({ IDLE: 'idle', RUN: 'run', JUMP: 'jump', FALL: 'fall', SHOOT: 'shoot', HURT: 'hurt' })

export function createMetalSlugRig() {
  return { vx: 0, vy: 0, state: PLAYER_STATE.IDLE, coyoteUntil: 0, jumpQueued: false, jumpQueuedAt: 0, hurtUntil: 0, shotRecoil: 0, legPhase: 0, landSquash: 0, dashUntil: 0, dashDirection: 1, dashCooldownUntil: 0 }
}

/** Delta-time physics on one continuous floor, with a horizontal camera deadzone. */
export function stepMetalSlugRig(game, dt, now, cameraScale = 0, cameraRange = 960) {
  const rig = game.rig || (game.rig = createMetalSlugRig())
  const worldWidth = game.worldWidth || 960
  const playerWidth = game.playerWidth || 72
  const playerHeight = game.playerHeight || 88
  const axis = Number(Boolean(game.input.right)) - Number(Boolean(game.input.left))
  const acceleration = 1750
  const maxSpeed = 260
  if (axis) game.facing = axis
  if (now < rig.dashUntil) rig.vx = rig.dashDirection * 620
  else {
    if (axis) rig.vx += axis * acceleration * dt
    else rig.vx += (0 - rig.vx) * Math.min(1, 12 * dt)
    rig.vx = Math.max(-maxSpeed, Math.min(maxSpeed, rig.vx))
    if (Math.abs(rig.vx) < 7 && !axis) rig.vx = 0
  }

  let scrollDelta = 0
  game.x += rig.vx * dt
  const cameraEnabled = cameraScale > 0 && cameraRange > 0
  const maxCameraOffset = Math.max(0, worldWidth - cameraRange)
  const currentOffset = Math.max(0, Math.min(maxCameraOffset, game.worldDistance || 0))
  const deadzoneRight = cameraEnabled
    ? currentOffset < maxCameraOffset ? Math.min(cameraRange - playerWidth - 24, Math.round(cameraRange * .62)) : cameraRange - playerWidth - 24
    : worldWidth - playerWidth - 24
  const deadzoneLeft = cameraEnabled ? Math.round(cameraRange * .34) : 24
  if (cameraEnabled && game.x > deadzoneRight && currentOffset < maxCameraOffset) {
    scrollDelta = Math.min(game.x - deadzoneRight, maxCameraOffset - currentOffset)
    game.x -= scrollDelta
  } else if (cameraEnabled && game.x < deadzoneLeft && currentOffset > 0) {
    scrollDelta = Math.max(-currentOffset, game.x - deadzoneLeft)
    game.x -= scrollDelta
  }
  const screenRight = cameraEnabled ? Math.min(cameraRange, worldWidth - currentOffset) : worldWidth
  game.x = Math.max(24, Math.min(screenRight - playerWidth - 12, game.x))

  const nextDistance = Math.max(0, Math.min(maxCameraOffset, currentOffset + scrollDelta))
  const cameraOffset = cameraEnabled ? nextDistance * cameraScale : 0

  if (game.onGround) rig.coyoteUntil = now + 115
  if (rig.jumpQueued && now - rig.jumpQueuedAt > 145) rig.jumpQueued = false
  if (rig.jumpQueued && now <= rig.coyoteUntil && !game.done) {
    game.vy = -650
    game.onGround = false
    rig.jumpQueued = false
    rig.landSquash = 0
  }
  if (!game.onGround) {
    game.vy += (game.vy > 0 ? 2580 : 1850) * dt
    game.vy = Math.min(game.vy, 1050)
    game.y += game.vy * dt
    if (game.y >= 470 - playerHeight) {
      game.y = 470 - playerHeight
      game.vy = 0
      game.onGround = true
      rig.landSquash = .12
    }
  }
  rig.landSquash *= Math.max(0, 1 - dt * 8)
  rig.legPhase += Math.abs(rig.vx) / maxSpeed * dt * 15
  rig.shotRecoil += (0 - rig.shotRecoil) * Math.min(1, dt * 10)
  if (now < rig.hurtUntil) rig.state = PLAYER_STATE.HURT
  else if (!game.onGround) rig.state = game.vy < 0 ? PLAYER_STATE.JUMP : PLAYER_STATE.FALL
  else if (game.input.fire) rig.state = PLAYER_STATE.SHOOT
  else if (Math.abs(rig.vx) > 18) rig.state = PLAYER_STATE.RUN
  else rig.state = PLAYER_STATE.IDLE
  return { scrollDelta, state: rig.state, speed: rig.vx }
}
