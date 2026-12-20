import { type Vector3 } from 'three'
import { type buildGround } from './ground.ts'

export interface TrainPose {
  x: number
  z: number
  yaw: number
}

// Shiokaze 307/357. The motor, door thresholds and seat targets share
// untranslated train coordinates, even on the return trip or around the 360° loop.
export const doors = [-9.45, -1.55, 1.55, 9.45] as const
export const aisleZ = -1.34
export const trainFloor = 1.10
export const eyeHeight = 1.56
const edge = .23, sill = -.13, vestibule = -.42
const bridgeHalf = .55, freeHalf = .32, aisleHalf = .375
const benchStart = 2.18, benchEnd = 8.82, seatCount = 14
const step = (n: number) => { const u = Math.min(1, Math.max(0, n)); return u * u * (3 - 2 * u) }

function wrapAngle(a: number) {
  let r = (a + Math.PI) % (2 * Math.PI)
  if (r < 0) r += 2 * Math.PI
  return r - Math.PI
}

function worldToLocal(wx: number, wz: number, cx: number, cz: number, yaw: number) {
  const ox = wx - cx, oz = wz - cz
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  return {
    lx: ox * cos - oz * sin,
    lz: aisleZ + ox * sin + oz * cos,
  }
}

function localToWorld(lx: number, lz: number, cx: number, cz: number, yaw: number) {
  const relZ = lz - aisleZ
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  return {
    x: cx + lx * cos + relZ * sin,
    z: cz - lx * sin + relZ * cos,
  }
}

function atDoor(x: number) {
  for (const centre of doors) if (Math.abs(x - centre) <= .29) return true
  return false
}

function inside(x: number, z: number) {
  const ax = Math.abs(x), lateral = Math.abs(z - aisleZ)
  if (ax > 10.07 || lateral > .92 + 1e-8) return false
  if (ax <= bridgeHalf) return lateral <= freeHalf + 1e-8
  // Stand clear of bench end rails and moving straps at head height.
  if (ax >= benchStart - .27 && ax <= benchEnd + .27) return lateral <= aisleHalf + 1e-8
  return true
}

// For continuous benches, use 14 equally spaced cushion-width stations.
// Resolve the row from gaze; when looking straight down the aisle, prefer
// the closer side. Never snap through an armrest from the window-side corner.
export function seatTarget(x: number, z: number, yaw: number) {
  const ax = Math.abs(x)
  if (Math.abs(z - aisleZ) > .55) return
  const pitch = (benchEnd - benchStart) / seatCount
  const index = Math.max(0, Math.min(seatCount - 1, Math.floor((ax - benchStart) / pitch)))
  const center = benchStart + (index + .5) * pitch
  if (Math.abs(center - ax) > 1.04) return
  const facing = Math.cos(yaw)
  const seaSide = Math.abs(facing) < .15 ? z < aisleZ : facing > 0
  return { x: Math.sign(x) * center, z: aisleZ + (seaSide ? -.905 : .905), yaw: seaSide ? Math.PI : 0 }
}

// Ease shoulders towards the circular gangway opening only on longitudinal
// approaches. Sideways steps are resolved against the actual jamb instead.
function guidedSide(x: number, z: number, dx: number, dz: number) {
  if (!dx || Math.abs(dz) > .60 * Math.abs(dx) || Math.abs(z - aisleZ) > aisleHalf + .01) return dz
  const distance = Math.abs(x + dx)
  if (distance > .96 || (distance > bridgeHalf && distance > Math.abs(x))) return dz
  const half = freeHalf + (aisleHalf - freeHalf) * step((distance - bridgeHalf) / .20)
  const next = Math.min(aisleZ + half, Math.max(aisleZ - half, z + dz))
  const limit = .66 * Math.abs(dx)
  return Math.min(limit, Math.max(-limit, next - z))
}

// Ease from the 60 cm platform via the retractable step to the 110 cm deck.
function boardingEyeBase(z: number) {
  return .6 + .25 * step((edge - z) / .32) + (trainFloor - .85) * step((-.09 - z) / .33)
}

export function createWalk(ground: ReturnType<typeof buildGround>, pos: Vector3) {
  let footY = .6
  let riding = false
  let previousX = 0, previousZ = aisleZ, previousYaw = 0
  let lastDeltaYaw = 0

  function place() {
    riding = false
    lastDeltaYaw = 0
    // Resolve an invalid film/fly position once, never skip through walls during movement.
    const x = pos.x, z = pos.z
    for (let i = 0; i <= 24; i++) {
      const count = Math.max(1, i * 6)
      for (let k = 0; k < count; k++) {
        const angle = k * 2 * Math.PI / count
        const nx = x + i * .25 * Math.cos(angle), nz = z + i * .25 * Math.sin(angle)
        const floor = ground.stand(nx, nz)
        if (Number.isFinite(floor)) {
          pos.set(nx, floor + eyeHeight, nz)
          footY = floor
          return
        }
      }
    }
    footY = .6
    pos.set(2.4, footY + eyeHeight, 1.55)
  }

  function advance(x: number, z: number, trainX: number, open: boolean, pose?: TrainPose) {
    if (pose && (riding || Math.abs(pose.yaw) > 1e-4)) {
      const local = worldToLocal(x, z, pose.x, pose.z, pose.yaw)
      if (local.lz >= edge) {
        const floor = ground.stand(x, z, footY)
        if (!Number.isFinite(floor)) return false
        footY = floor
      } else {
        if (local.lz > vestibule ? !(open && atDoor(local.lx)) : !inside(local.lx, local.lz)) return false
        footY = boardingEyeBase(local.lz)
      }
      pos.x = x
      pos.z = z
      riding = local.lz < sill
      return true
    }

    if (z >= edge) {
      const floor = ground.stand(x, z, footY)
      if (!Number.isFinite(floor)) return false
      footY = floor
    } else {
      const local = x - trainX
      if (z > vestibule ? !(open && atDoor(local)) : !inside(local, z)) return false
      footY = boardingEyeBase(z)
    }
    pos.x = x
    pos.z = z
    riding = z < sill
    return true
  }

  function move(dt: number, dx: number, dz: number, trainX: number, doorOpen: number, trainPose?: TrainPose) {
    const cx = trainPose ? trainPose.x : trainX
    const cz = trainPose ? trainPose.z : aisleZ
    const cyaw = trainPose ? trainPose.yaw : 0
    lastDeltaYaw = 0

    if (riding) {
      if (trainPose) {
        const local = worldToLocal(pos.x, pos.z, previousX, previousZ, previousYaw)
        const nextW = localToWorld(local.lx, local.lz, cx, cz, cyaw)
        pos.x = nextW.x
        pos.z = nextW.z
        lastDeltaYaw = wrapAngle(cyaw - previousYaw)
      } else {
        pos.x += cx - previousX
      }
    }
    previousX = cx
    previousZ = cz
    previousYaw = cyaw

    const isAtSK01 = Math.abs(cx) < .01 && Math.abs(cz - aisleZ) < .05
    const open = doorOpen >= .95 && (trainPose ? isAtSK01 : Math.abs(trainX) < .01)
    let travel = 0

    const checkLocalZ = trainPose && (riding || Math.abs(cyaw) > 1e-4)
      ? worldToLocal(pos.x, pos.z, cx, cz, cyaw).lz
      : pos.z

    if (!open && checkLocalZ < edge && checkLocalZ > vestibule) {
      // Don't leave the eye inside a closing leaf, even after a timeline seek.
      const target = riding ? vestibule - .02 : .25
      const nudge = doorOpen < .75 ? 1 : 1 - Math.exp(-dt * 30)
      if (trainPose && (riding || Math.abs(cyaw) > 1e-4)) {
        const local = worldToLocal(pos.x, pos.z, cx, cz, cyaw)
        local.lz += (target - local.lz) * nudge
        const w = localToWorld(local.lx, local.lz, cx, cz, cyaw)
        pos.x = w.x
        pos.z = w.z
        footY = boardingEyeBase(local.lz)
      } else {
        pos.z += (target - pos.z) * nudge
        footY = boardingEyeBase(pos.z)
      }
    } else if (dx || dz) {
      const startX = pos.x, startZ = pos.z
      // Bound travel per collision test even at 10 FPS. Resolve the free axis
      // separately at a collision to let diagonal movement slide along walls.
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (riding ? .044 : .055)))
      const sx = dx / n, sz = dz / n
      for (let i = 0; i < n; i++) {
        if (riding && trainPose && Math.abs(cyaw) > 1e-4) {
          const curL = worldToLocal(pos.x, pos.z, cx, cz, cyaw)
          const cos = Math.cos(cyaw), sin = Math.sin(cyaw)
          const ldx = sx * cos - sz * sin
          const ldz = sx * sin + sz * cos
          const guidedLz = guidedSide(curL.lx, curL.lz, ldx, ldz)
          const wx = ldx * cos + guidedLz * sin
          const wz = -ldx * sin + guidedLz * cos
          if (advance(pos.x + wx, pos.z + wz, trainX, open, trainPose)) continue
          if (sx && advance(pos.x + sx, pos.z, trainX, open, trainPose)) continue
          if (sz) advance(pos.x, pos.z + sz, trainX, open, trainPose)
        } else {
          const side = riding ? guidedSide(pos.x - trainX, pos.z, sx, sz) : sz
          if (advance(pos.x + sx, pos.z + side, trainX, open, trainPose)) continue
          if (sx && advance(pos.x + sx, pos.z, trainX, open, trainPose)) continue
          if (side) advance(pos.x, pos.z + side, trainX, open, trainPose)
        }
      }
      travel = Math.hypot(pos.x - startX, pos.z - startZ)
    }
    pos.y += (footY + eyeHeight - pos.y) * (1 - Math.exp(-dt * 15))
    return travel
  }

  function startRide(trainX: number, trainPose?: TrainPose) {
    riding = true
    previousX = trainPose ? trainPose.x : trainX
    previousZ = trainPose ? trainPose.z : aisleZ
    previousYaw = trainPose ? trainPose.yaw : 0
    lastDeltaYaw = 0
    footY = trainFloor
    const w = localToWorld(5.72, aisleZ, previousX, previousZ, previousYaw)
    pos.set(w.x, trainFloor + eyeHeight, w.z)
  }

  return {
    place,
    move,
    startRide,
    get boarded() { return riding },
    get deltaYaw() { return lastDeltaYaw },
  }
}
