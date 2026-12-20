import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { setLens } from './cameras'

export interface TourTrainPose {
  t: number
  x: number
  z: number
  yaw: number
  roll: number
  speed: number
  s?: number
  stationCode?: string
  stationName?: string
}

const _quat = new Quaternion()
const _eulerY = new Vector3(0, 1, 0)
const _localEye = new Vector3()
const _localLook = new Vector3()
const _targetEye = new Vector3()
const _targetAim = new Vector3()

// Transform a point from the train's centerline local frame:
// local -X = forward along track, local +Z = inland/platform side, local -Z = sea side.
function trainPoint(out: Vector3, pose: TourTrainPose, lx: number, ly: number, lz: number) {
  _quat.setFromAxisAngle(_eulerY, pose.yaw)
  out.set(lx, ly, lz).applyQuaternion(_quat)
  out.x += pose.x
  out.z += pose.z
  return out
}

// Keep orbit-follow camera cleanly above the sea surface and clear of major island hills.
function enforceClearance(pos: Vector3, trainX: number, trainZ: number) {
  if (pos.y < 1.6) pos.y = 1.6
  // Keep camera above main Enoshima peninsula terrain dome
  if (pos.x > -106 && pos.x < 70 && pos.z > 10 && pos.z < 126) {
    const cx = -18, cz = 68
    const nx = (pos.x - cx) / 88, nz = (pos.z - cz) / 58
    const dome = Math.max(0, 1 - Math.hypot(nx, nz))
    const minH = 2.6 + dome * 28
    if (pos.y < minH) pos.y = minH
  }
  // Keep camera clear of SK04 Hanamigaoka flower hill (local +Z inside loop, world center ~[-22, 162])
  const dx4 = pos.x - (-22), dz4 = pos.z - 162
  const d4 = Math.hypot(dx4, dz4)
  if (d4 < 34) {
    const minH = 2.8 + (1 - d4 / 34) * 19.5
    if (pos.y < minH) pos.y = minH
  }
  // Keep minimum radial distance from train centerline
  const tx = pos.x - trainX, tz = pos.z - trainZ
  const td = Math.hypot(tx, tz)
  if (td < 4.2 && pos.y < 4.2) {
    const scale = 4.2 / Math.max(0.01, td)
    pos.x = trainX + tx * scale
    pos.z = trainZ + tz * scale
  }
}

export function createTour(camera: PerspectiveCamera, canvas: HTMLCanvasElement) {
  const events = new AbortController()
  const signal = events.signal

  let activeMode: 'follow' | 'window' | 'drive' | 'off' = 'off'
  let initialized = false

  // Follow orbit controls (relative to train heading)
  let orbitAzimuth = 0.58 // radians around train from seaward 3/4 side
  let orbitPitch = 0.24
  let zoom = 1.0
  let followFov = 40

  // Window interior gaze controls
  let lookYaw = 0.0 // 0 = looking out seaward window (-Z) slightly forward
  let lookPitch = -0.02
  let windowFov = 62

  // Driver cab first-person controls
  let driveYaw = 0.0 // 0 = straight ahead down the track
  let drivePitch = -0.11 // slight downward tilt framing foreground console & gauges
  let driveFov = 60

  // Smooth follow state
  const smoothEye = new Vector3()
  const smoothAim = new Vector3()
  const smoothLook = new Vector3()

  // Pointer drag / pinch state
  const pointers = new Map<number, { x: number; y: number }>()
  let lastPinchDist = 0

  function resetFraming() {
    if (activeMode === 'window') {
      lookYaw = 0.0
      lookPitch = -0.02
      windowFov = 62
    } else if (activeMode === 'drive') {
      driveYaw = 0.0
      drivePitch = -0.11
      driveFov = 60
    } else {
      orbitAzimuth = 0.58
      orbitPitch = 0.24
      zoom = 1.0
      followFov = 40
    }
  }

  function setActive(mode: 'follow' | 'window' | 'drive' | 'off') {
    if (activeMode === mode) return
    activeMode = mode
    initialized = false
    pointers.clear()
    lastPinchDist = 0
  }

  canvas.addEventListener('pointerdown', e => {
    if (activeMode === 'off') return
    if (e.button !== 0 && e.pointerType === 'mouse') return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y)
    }
    canvas.setPointerCapture?.(e.pointerId)
  }, { signal })

  canvas.addEventListener('pointermove', e => {
    if (activeMode === 'off' || !pointers.has(e.pointerId)) return
    const prev = pointers.get(e.pointerId)!
    const dx = e.clientX - prev.x
    const dy = e.clientY - prev.y
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.size === 2 && activeMode === 'follow') {
      const [a, b] = [...pointers.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      if (lastPinchDist > 4) {
        const ratio = lastPinchDist / Math.max(4, dist)
        zoom = MathUtils.clamp(zoom * ratio, 0.55, 2.4)
      }
      lastPinchDist = dist
      return
    }

    if (activeMode === 'follow') {
      orbitAzimuth -= dx * 0.0065
      orbitPitch = MathUtils.clamp(orbitPitch + dy * 0.0045, 0.04, 1.05)
    } else if (activeMode === 'window') {
      lookYaw = MathUtils.clamp(lookYaw - dx * 0.005, -1.85, 1.85)
      lookPitch = MathUtils.clamp(lookPitch - dy * 0.004, -0.52, 0.52)
    } else if (activeMode === 'drive') {
      driveYaw = MathUtils.clamp(driveYaw - dx * 0.0048, -1.75, 1.75)
      drivePitch = MathUtils.clamp(drivePitch - dy * 0.004, -0.62, 0.35)
    }
  }, { signal })

  const endPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    if (pointers.size < 2) lastPinchDist = 0
  }
  canvas.addEventListener('pointerup', endPointer, { signal })
  canvas.addEventListener('pointercancel', endPointer, { signal })

  canvas.addEventListener('wheel', e => {
    if (activeMode === 'off') return
    e.preventDefault()
    if (activeMode === 'follow') {
      zoom = MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.0012), 0.55, 2.4)
    } else if (activeMode === 'window') {
      windowFov = MathUtils.clamp(windowFov + e.deltaY * 0.045, 34, 78)
    } else if (activeMode === 'drive') {
      driveFov = MathUtils.clamp(driveFov + e.deltaY * 0.04, 38, 74)
    }
  }, { signal, passive: false })

  canvas.addEventListener('dblclick', () => {
    if (activeMode === 'off') return
    resetFraming()
  }, { signal })

  function follow(dt: number, pose: TourTrainPose, reduced = false) {
    const dist = 17.5 * zoom
    const cosP = Math.cos(orbitPitch)
    const sinP = Math.sin(orbitPitch)
    // Default orbit sits on the seaward 3/4 side (-Z in local frame, slightly ahead/beside)
    const localX = -Math.sin(orbitAzimuth) * cosP * dist - 1.5
    const localZ = -Math.cos(orbitAzimuth) * cosP * dist
    const localY = Math.max(1.8, 2.2 + sinP * dist)

    trainPoint(_targetEye, pose, localX, localY, localZ)
    enforceClearance(_targetEye, pose.x, pose.z)
    trainPoint(_targetAim, pose, 0.5, 2.0, 0)

    if (!initialized || dt <= 0 || reduced) {
      smoothEye.copy(_targetEye)
      smoothAim.copy(_targetAim)
      initialized = true
    } else {
      const alpha = 1 - Math.exp(-Math.min(dt, 0.1) * 5.2)
      smoothEye.lerp(_targetEye, alpha)
      smoothAim.lerp(_targetAim, alpha)
    }
    enforceClearance(smoothEye, pose.x, pose.z)
    camera.position.copy(smoothEye)
    camera.lookAt(smoothAim)
    setLens(camera, followFov)
  }

  function windowRide(dt: number, pose: TourTrainPose, elapsed: number, reduced = false) {
    // Subtle organic rail sway inside the moving cabin
    const moving = Math.min(1, Math.abs(pose.speed) / 4.5)
    const sway = reduced ? 0 : moving
    const swayY = Math.sin(elapsed * 5.8) * 0.011 * sway + Math.sin(elapsed * 2.1) * 0.004 * sway
    const swayZ = Math.sin(elapsed * 2.6 + 0.7) * 0.009 * sway

    // Seated inside rear-east car looking across aisle out the seaward window
    _localEye.set(5.4, 2.34 + swayY, 0.34 + swayZ)
    // Gaze base: seaward (-Z) angled slightly forward (-X)
    const baseYaw = -0.32 + lookYaw
    const cosY = Math.cos(baseYaw), sinY = Math.sin(baseYaw)
    const cosP = Math.cos(lookPitch), sinP = Math.sin(lookPitch)
    // Forward direction in local frame when baseYaw=0 is roughly (-0.31, 0, -0.95)
    const dirX = -sinY * cosP
    const dirZ = -cosY * cosP
    const dirY = sinP
    _localLook.set(_localEye.x + dirX * 14, _localEye.y + dirY * 14, _localEye.z + dirZ * 14)

    _quat.setFromAxisAngle(_eulerY, pose.yaw)
    _targetEye.copy(_localEye).applyQuaternion(_quat)
    _targetEye.x += pose.x
    _targetEye.z += pose.z
    _targetAim.copy(_localLook).applyQuaternion(_quat)
    _targetAim.x += pose.x
    _targetAim.z += pose.z

    if (!initialized || dt <= 0 || reduced) {
      smoothEye.copy(_targetEye)
      smoothLook.copy(_targetAim)
      initialized = true
    } else {
      const alpha = 1 - Math.exp(-Math.min(dt, 0.1) * 14)
      smoothEye.lerp(_targetEye, alpha)
      smoothLook.lerp(_targetAim, alpha)
    }

    camera.position.copy(smoothEye)
    // Apply subtle track superelevation roll around view axis
    camera.up.set(Math.sin(pose.roll * 0.65) * 0.3, Math.cos(pose.roll * 0.65), 0).normalize()
    camera.lookAt(smoothLook)
    camera.up.set(0, 1, 0)
    setLens(camera, windowFov)
  }

  function drive(dt: number, pose: TourTrainPose, elapsed: number, cabEnd: 1 | -1 = 1, reduced = false) {
    const moving = Math.min(1, Math.abs(pose.speed) / 5.5)
    const sway = reduced ? 0 : moving
    const swayY = Math.sin(elapsed * 6.4) * 0.009 * sway + Math.sin(elapsed * 2.3) * 0.003 * sway
    const swayZ = Math.sin(elapsed * 2.8 + 0.5) * 0.007 * sway

    // Driver eye in train centerline local frame:
    // cabEnd = 1 (357 lead cab facing -X), cabEnd = -1 (307 rear cab facing +X).
    _localEye.set(-10.56 * cabEnd, 2.30 + swayY, -0.18 * cabEnd + swayZ)
    const cosY = Math.cos(driveYaw), sinY = Math.sin(driveYaw)
    const cosP = Math.cos(drivePitch), sinP = Math.sin(drivePitch)
    // At driveYaw = 0: look straight along -X (cabEnd=1) or +X (cabEnd=-1).
    const dirX = -cabEnd * cosY * cosP
    const dirZ = cabEnd * sinY * cosP
    const dirY = sinP
    _localLook.set(_localEye.x + dirX * 16, _localEye.y + dirY * 16, _localEye.z + dirZ * 16)

    _quat.setFromAxisAngle(_eulerY, pose.yaw)
    _targetEye.copy(_localEye).applyQuaternion(_quat)
    _targetEye.x += pose.x
    _targetEye.z += pose.z
    _targetAim.copy(_localLook).applyQuaternion(_quat)
    _targetAim.x += pose.x
    _targetAim.z += pose.z

    if (!initialized || dt <= 0 || reduced) {
      smoothEye.copy(_targetEye)
      smoothLook.copy(_targetAim)
      initialized = true
    } else {
      const alpha = 1 - Math.exp(-Math.min(dt, 0.1) * 18)
      smoothEye.lerp(_targetEye, alpha)
      smoothLook.lerp(_targetAim, alpha)
    }

    camera.position.copy(smoothEye)
    const rollAngle = reduced ? 0 : pose.roll * 0.55 * cabEnd
    camera.up.set(Math.sin(rollAngle) * 0.25, Math.cos(rollAngle), 0).normalize()
    camera.lookAt(smoothLook)
    camera.up.set(0, 1, 0)
    setLens(camera, driveFov)
  }

  return {
    follow,
    window: windowRide,
    drive,
    setActive,
    get activeMode() { return activeMode },
    resetFraming,
    dispose() {
      events.abort()
    },
  }
}
