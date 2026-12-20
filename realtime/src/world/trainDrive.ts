import { loopLength, sampleLoop, stations, wrapS } from './loopRoute.ts'
import type { Service } from './rail.ts'

export type Reverser = -1 | 0 | 1
export type HeadlightMode = 'auto' | 'dim' | 'bright' | 'off'

export interface CabState {
  manual: boolean
  cabEnd: 1 | -1           // 1 = lead 357 (-X), -1 = rear conductor 307 (+X)
  reverser: Reverser       // 1 = F, 0 = N, -1 = R
  notch: number            // 0..4 (P0..P4)
  brake: number            // 0..6 (0=緩, 1..5=B1..B5, 6=EB)
  speed: number            // signed m/s along loop (positive forward)
  speedKmh: number         // Math.abs(speed)*3.6
  speedLimitKmh: number    // 28 on curves, 45 on straights
  distanceS: number        // loop arc length s
  door: number             // 0..1
  doorTarget: 0 | 1
  headlight: HeadlightMode
  headlightIntensity: number // resolved 0..1 (auto follows daylight)
  wiperOn: boolean
  wiperAngle: number       // radians oscillation
  hornActive: boolean
  bcKpa: number            // Brake Cylinder 0..480 kPa
  mrKpa: number            // Main Reservoir 680..850 kPa
  motorAmps: number        // 0..420 A
  lineVoltage: number      // 560..625 V
  atsAlert: boolean        // true if overspeeding > limit+3
  pilotDoorsClosed: boolean
  pilotPowered: boolean
  pilotEmergency: boolean
  nextStationCode: string
  nextStationName: string
  nextStationDistM: number // signed distance to upcoming stop target (<= 30 shows alignment bar)
  stopGrade: string        // '' | '完美停靠' | '精准停靠' | '良好停靠' | '停车偏移'
}

export interface TrainDriveEvents {
  onNotch?: (notch: number, up: boolean) => void
  onBrake?: (brake: number, up: boolean, hissIntensity: number) => void
  onDoor?: (opening: boolean) => void
  onHorn?: (down: boolean) => void
  onBell?: () => void
  onStationStop?: (stationName: string, offsetM: number, grade: string) => void
}

export const MAX_SPEED = 14.5 // m/s (52.2 km/h)
export const POWER_ACCEL = [0, 0.36, 0.72, 1.08, 1.48] as const
export const BRAKE_DECEL = [0, 0.35, 0.75, 1.22, 1.78, 2.35, 3.60] as const
const BC_TARGET = [0, 82, 165, 250, 338, 415, 480] as const

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

function resolveHeadlight(mode: HeadlightMode, daylight: number): number {
  if (mode === 'off') return 0
  if (mode === 'dim') return 0.45
  if (mode === 'bright') return 1.0
  // auto follows daylight smoothly
  return clamp((0.88 - daylight) / 0.52, 0.12, 1.0)
}

function signedLoopDelta(fromS: number, toS: number): number {
  let d = wrapS(toS - fromS)
  if (d > loopLength * 0.5) d -= loopLength
  return d
}

function gradeStop(offsetM: number): string {
  const a = Math.abs(offsetM)
  if (a <= 1.2) return '完美停靠'
  if (a <= 3.5) return '精准停靠'
  if (a <= 8.0) return '良好停靠'
  if (a <= 18.0) return '停车偏移'
  return ''
}

function nearestStationInfo(s: number, dir: Reverser | number) {
  let nearestIdx = 0
  let nearestDelta = Infinity
  for (let i = 0; i < stations.length; i++) {
    const d = signedLoopDelta(s, stations[i].s)
    if (Math.abs(d) < Math.abs(nearestDelta)) {
      nearestDelta = d
      nearestIdx = i
    }
  }
  // Pick upcoming station in the direction of travel when not right beside one.
  let nextIdx = nearestIdx
  let nextDist = nearestDelta
  if (Math.abs(nearestDelta) > 18) {
    let bestAhead = Infinity
    const sign = dir < 0 ? -1 : 1
    for (let i = 0; i < stations.length; i++) {
      let forward = wrapS((stations[i].s - s) * sign)
      if (forward < 0.01) forward = loopLength
      if (forward < bestAhead) {
        bestAhead = forward
        nextIdx = i
        nextDist = forward * sign
      }
    }
  }
  return { nearestIdx, nearestDelta, nextIdx, nextDist }
}

export function createTrainDrive(events: TrainDriveEvents = {}) {
  let manual = false
  let cabEnd: 1 | -1 = 1
  let reverser: Reverser = 1
  let notch = 0
  let brake = 0
  let speed = 0
  let distanceS = 0
  let door = 0
  let doorTarget: 0 | 1 = 0
  let headlight: HeadlightMode = 'auto'
  let headlightIntensity = 0.12
  let wiperOn = false
  let wiperAngle = 0
  let wiperPhase = 0
  let hornActive = false
  let bcKpa = 0
  let mrKpa = 815
  let motorAmps = 0
  let lineVoltage = 605
  let stopGrade = ''
  let wasMoving = false
  let lastGradedStation = -1
  let lastTime = 0

  function setNotch(n: number) {
    const target = clamp(Math.round(n), 0, 4)
    // Door interlock & neutral reverser interlock: force notch 0
    if (door > 0.02 || doorTarget === 1 || reverser === 0) {
      if (notch !== 0) {
        notch = 0
        events.onNotch?.(0, false)
      }
      return
    }
    if (target === notch) return
    const up = target > notch
    notch = target
    if (notch > 0 && brake > 0) {
      // Auto-release service brake only if not in emergency brake (EB must be explicitly released)
      if (brake === 6) {
        notch = 0
        return
      }
      brake = 0
      events.onBrake?.(0, false, 0.35)
    }
    events.onNotch?.(notch, up)
  }

  function notchUp() { setNotch(notch + 1) }
  function notchDown() { setNotch(notch - 1) }

  function setBrake(b: number) {
    const target = clamp(Math.round(b), 0, 6)
    if (target === brake) return
    const up = target > brake
    const prev = brake
    brake = target
    if (brake > 0 && notch > 0) {
      notch = 0
      events.onNotch?.(0, false)
    }
    const hiss = clamp(Math.abs(brake - prev) / 4, 0.18, 1.0)
    events.onBrake?.(brake, up, hiss)
  }

  function brakeUp() { setBrake(brake + 1) }
  function brakeDown() { setBrake(brake - 1) }

  function emergencyBrake() {
    if (notch !== 0) {
      notch = 0
      events.onNotch?.(0, false)
    }
    if (brake !== 6) {
      brake = 6
      events.onBrake?.(6, true, 1.0)
    }
  }

  function setReverser(r: Reverser) {
    // Only allow reverser change when practically stopped
    if (Math.abs(speed) >= 0.25) return
    if (r === reverser) return
    reverser = r
    if (reverser === 0 && notch !== 0) {
      notch = 0
      events.onNotch?.(0, false)
    }
  }

  function cycleReverser() {
    if (Math.abs(speed) >= 0.25) return
    const order: Reverser[] = [1, 0, -1]
    const next = order[(order.indexOf(reverser) + 1) % order.length]
    setReverser(next)
  }

  function toggleDoors() {
    if (doorTarget === 0) {
      // Safety interlock: forbid opening doors while moving
      if (Math.abs(speed) >= 0.15) return
      doorTarget = 1
      if (notch !== 0) {
        notch = 0
        events.onNotch?.(0, false)
      }
      events.onDoor?.(true)
    } else {
      doorTarget = 0
      events.onDoor?.(false)
    }
  }

  function cycleHeadlight() {
    const order: HeadlightMode[] = ['auto', 'dim', 'bright', 'off']
    headlight = order[(order.indexOf(headlight) + 1) % order.length]
  }

  function toggleWiper() { wiperOn = !wiperOn }
  function pressHorn(down: boolean) {
    if (hornActive === down) return
    hornActive = down
    events.onHorn?.(down)
  }
  function ringBell() { events.onBell?.() }
  function toggleCabEnd() { cabEnd = cabEnd === 1 ? -1 : 1 }

  function setManual(on: boolean, fromService?: Service) {
    if (manual === on) return
    manual = on
    if (on && fromService) {
      distanceS = wrapS(fromService.s)
      speed = fromService.speed
      door = clamp(fromService.door, 0, 1)
      doorTarget = door > 0.5 ? 1 : 0
      reverser = 1
      notch = 0
      brake = Math.abs(speed) < 0.1 ? 2 : 0
      bcKpa = BC_TARGET[brake]
      stopGrade = ''
      wasMoving = Math.abs(speed) >= 0.15
      lastGradedStation = -1
    } else if (!on) {
      stopGrade = ''
      wasMoving = false
    }
  }

  function getState(): CabState {
    const sample = sampleLoop(distanceS)
    const speedLimitKmh = Math.abs(sample.curvature) > 1e-4 ? 28 : 45
    const speedKmh = Math.abs(speed) * 3.6
    const info = nearestStationInfo(distanceS, reverser)
    const nextSt = stations[info.nextIdx]
    return {
      manual,
      cabEnd,
      reverser,
      notch,
      brake,
      speed,
      speedKmh,
      speedLimitKmh,
      distanceS,
      door,
      doorTarget,
      headlight,
      headlightIntensity,
      wiperOn,
      wiperAngle,
      hornActive,
      bcKpa,
      mrKpa,
      motorAmps,
      lineVoltage,
      atsAlert: speedKmh > speedLimitKmh + 3,
      pilotDoorsClosed: door <= 0.02 && doorTarget === 0,
      pilotPowered: notch > 0 && brake === 0 && reverser !== 0 && door <= 0.02,
      pilotEmergency: brake === 6,
      nextStationCode: nextSt.id,
      nextStationName: nextSt.name,
      nextStationDistM: info.nextDist,
      stopGrade,
    }
  }

  function step(dtRaw: number, autoService: Service, daylight: number): Service {
    const dt = clamp(dtRaw, 0, 0.12)
    lastTime += dt
    headlightIntensity = resolveHeadlight(headlight, daylight)

    // Smooth wiper oscillation
    if (wiperOn) {
      wiperPhase += dt * 4.4
      wiperAngle = Math.sin(wiperPhase) * 0.72
    } else {
      wiperAngle += (0 - wiperAngle) * (1 - Math.exp(-dt * 8))
    }

    if (!manual) {
      // Mirror autopilot state smoothly into cab instruments/levers
      distanceS = wrapS(autoService.s)
      speed = autoService.speed
      door = autoService.door
      doorTarget = door > 0.5 ? 1 : 0
      reverser = 1
      if (Math.abs(speed) < 0.05) {
        notch = 0
        brake = 2
      } else if (speed < 4.0) {
        notch = 2
        brake = 0
      } else if (speed < 7.5) {
        notch = 3
        brake = 0
      } else {
        notch = 1
        brake = 0
      }
      const bcGoal = BC_TARGET[brake]
      bcKpa += (bcGoal - bcKpa) * (1 - Math.exp(-dt * 6))
      mrKpa += (815 - mrKpa) * (1 - Math.exp(-dt * 1.5))
      const ampGoal = notch > 0 ? 90 + notch * 68 : 0
      motorAmps += (ampGoal - motorAmps) * (1 - Math.exp(-dt * 6))
      lineVoltage += ((612 - motorAmps * 0.085) - lineVoltage) * (1 - Math.exp(-dt * 5))
      return autoService
    }

    // Manual physics step
    // Door movement (approx 1.35s open/close)
    const doorStep = dt / 1.35
    if (door < doorTarget) door = Math.min(doorTarget, door + doorStep)
    else if (door > doorTarget) door = Math.max(doorTarget, door - doorStep)

    // Enforce door interlock on traction
    if (door > 0.02 || doorTarget === 1 || reverser === 0) notch = 0

    // Acceleration along track
    let accel = 0
    if (notch > 0 && brake === 0 && reverser !== 0) {
      accel += POWER_ACCEL[notch] * reverser
    }
    // Quadratic + rolling resistance
    const drag = 0.032 * Math.sign(speed) + 0.0018 * speed * Math.abs(speed)
    if (Math.abs(speed) > 1e-4) {
      accel -= drag
    }
    // Pneumatic / emergency braking always opposes motion
    if (brake > 0 && Math.abs(speed) > 1e-4) {
      accel -= BRAKE_DECEL[brake] * Math.sign(speed)
    }

    const prevSpeed = speed
    speed += accel * dt
    // Prevent braking/drag from reversing direction across zero
    if (notch === 0 && prevSpeed !== 0 && Math.sign(speed) !== Math.sign(prevSpeed)) {
      speed = 0
    }
    if (brake > 0 && Math.abs(speed) < 0.04 && notch === 0) {
      speed = 0
    }
    speed = clamp(speed, -MAX_SPEED * 0.6, MAX_SPEED)

    distanceS = wrapS(distanceS + speed * dt)

    // Pneumatic & electrical gauges inertia
    const bcGoal = BC_TARGET[brake]
    bcKpa += (bcGoal - bcKpa) * (1 - Math.exp(-dt * (brake === 6 ? 12 : 5.5)))
    bcKpa = clamp(bcKpa, 0, 480)
    const mrDrain = brake > 0 && Math.abs(bcGoal - bcKpa) > 12 ? 48 * dt : 0
    mrKpa = clamp(mrKpa - mrDrain + (mrKpa < 820 ? 18 * dt : 0), 680, 850)

    const targetAmps = notch > 0 ? clamp(85 + notch * 78 + (1 - Math.abs(speed) / MAX_SPEED) * 38, 0, 420) : 0
    motorAmps += (targetAmps - motorAmps) * (1 - Math.exp(-dt * 7))
    const targetVolt = clamp(618 - motorAmps * 0.11, 560, 625)
    lineVoltage += (targetVolt - lineVoltage) * (1 - Math.exp(-dt * 6))

    // Station stop grading when bringing train to a halt near a station
    const info = nearestStationInfo(distanceS, reverser)
    if (Math.abs(speed) >= 0.25) {
      wasMoving = true
      if (Math.abs(info.nearestDelta) > 22) {
        stopGrade = ''
        lastGradedStation = -1
      }
    } else if (wasMoving && Math.abs(speed) < 0.02) {
      wasMoving = false
      if (Math.abs(info.nearestDelta) <= 18 && lastGradedStation !== info.nearestIdx) {
        const g = gradeStop(info.nearestDelta)
        if (g) {
          stopGrade = g
          lastGradedStation = info.nearestIdx
          events.onStationStop?.(stations[info.nearestIdx].name, info.nearestDelta, g)
        }
      }
    }

    const sample = sampleLoop(distanceS)
    const roll = clamp(sample.curvature * speed * speed * 0.008, -0.032, 0.032)
    const curStation = stations[info.nearestIdx]
    const nextStation = stations[info.nextIdx]
    const atStop = Math.abs(speed) < 0.05 && Math.abs(info.nearestDelta) <= 18
    const stateLabel =
      brake === 6 ? '非常制动' :
      door > 0.05 && doorTarget === 1 ? '开门' :
      door > 0.95 ? '可上车' :
      door > 0.05 && doorTarget === 0 ? '关门' :
      atStop ? '停靠' :
      notch > 0 ? '手动加速' :
      brake > 0 ? '制动中' : '惰行'

    return {
      t: lastTime % 210,
      x: sample.x,
      z: sample.z,
      s: sample.s,
      yaw: sample.yaw,
      roll,
      speed,
      door,
      state: stateLabel,
      next: Math.max(0, Math.round(Math.abs(info.nextDist) / Math.max(1, Math.abs(speed)))),
      inbound: false,
      out: false,
      stationIndex: info.nearestIdx,
      stationName: curStation.name,
      stationCode: curStation.id,
      nextStation: nextStation.name,
      progress: clamp(1 - Math.abs(info.nextDist) / 220, 0, 1),
    }
  }

  return {
    step,
    setManual,
    notchUp,
    notchDown,
    setNotch,
    brakeUp,
    brakeDown,
    setBrake,
    emergencyBrake,
    cycleReverser,
    setReverser,
    toggleDoors,
    cycleHeadlight,
    toggleWiper,
    pressHorn,
    ringBell,
    toggleCabEnd,
    getState,
  }
}
