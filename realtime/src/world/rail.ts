import { BoxGeometry, CylinderGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'
import { loopLength, sampleLoop, stations } from './loopRoute.ts'

export const cycleLength = 210
export const duration = stations[0].dwell // 25s at SK01

// Quintic smoothstep: velocity and acceleration both zero at every station stop.
function emerge(p: number) { return p * p * p * (10 + p * (-15 + 6 * p)) }
function emergeDeriv(p: number) { return 30 * p * p * (1 - p) * (1 - p) }

export function service(time: number) {
  const t = MathUtils.euclideanModulo(time, cycleLength)

  let stationIndex = 0
  let nextIndex = 1
  let s = 0
  let speed = 0
  let door = 0
  let state = '行驶中'
  let next = 0
  let out = false
  let inbound = false
  let progress = 0

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i]
    const nxt = stations[(i + 1) % stations.length]
    const nextArrive = i === stations.length - 1 ? cycleLength : nxt.arriveTime
    const sStart = st.s
    const sEnd = i === stations.length - 1 ? loopLength : nxt.s

    if (t >= st.arriveTime && t < st.departTime) {
      // Parked at station i
      stationIndex = i
      nextIndex = (i + 1) % stations.length
      s = sStart
      speed = 0
      progress = 0
      const lt = t - st.arriveTime
      const d = st.dwell
      next = Math.ceil(st.departTime - t)
      if (i === 0) {
        door = Math.min(MathUtils.smoothstep(lt, 1, 2.7), 1 - MathUtils.smoothstep(lt, 21.2, 23.1))
        state = lt < 1 ? '停靠' : lt < 2.7 ? '开门' : lt < 21.2 ? '可上车' : lt < 23.1 ? '关门' : '即将发车'
      } else {
        door = Math.min(MathUtils.smoothstep(lt, 0.8, 2.2), 1 - MathUtils.smoothstep(lt, d - 2.6, d - 1.0))
        state = lt < 0.8 ? '停靠' : lt < 2.2 ? '开门' : lt < d - 2.6 ? '可上车' : lt < d - 1.0 ? '关门' : '即将发车'
      }
      break
    }

    if (t >= st.departTime && t < nextArrive) {
      // Travelling from station i to station i+1
      stationIndex = i
      nextIndex = (i + 1) % stations.length
      const legTime = nextArrive - st.departTime
      const p = (t - st.departTime) / legTime
      const dist = sEnd - sStart
      s = sStart + dist * emerge(p)
      speed = (dist / legTime) * emergeDeriv(p)
      progress = p
      door = 0
      next = Math.ceil(nextArrive - t)
      out = i === 0
      inbound = i === stations.length - 1
      state = out ? '离站' : inbound ? '进站' : '行驶中'
      break
    }
  }

  const sample = sampleLoop(s)
  const roll = MathUtils.clamp(sample.curvature * speed * speed * 0.008, -0.032, 0.032)
  const currentStation = stations[stationIndex]
  const upcomingStation = stations[nextIndex]

  return {
    t,
    x: sample.x,
    z: sample.z,
    s: sample.s,
    yaw: sample.yaw,
    roll,
    speed,
    door,
    state,
    next,
    inbound,
    out,
    stationIndex,
    stationName: currentStation.name,
    stationCode: currentStation.id,
    nextStation: upcomingStation.name,
    progress,
  }
}

export type Service = ReturnType<typeof service>

export function createRail() {
  const root = new Group(), left = new Group(), right = new Group(), steps = Array.from({ length: 4 }, () => new Group())
  root.name = '汐風電鉄 • 307 / 357'
  left.name = 'Sliding leaves west'
  right.name = 'Sliding leaves east'
  root.add(left, right, ...steps)

  const signal = new Group()
  const steel = new MeshStandardMaterial({ color: 0x394456, roughness: .48, metalness: .6 })
  const black = new MeshStandardMaterial({ color: 0x1e232b, roughness: .7 })
  const red = new MeshStandardMaterial({ color: 0x571318, emissive: 0xff311b })
  const green = new MeshStandardMaterial({ color: 0x135844, emissive: 0x00ff8e })
  const pole = new Mesh(new CylinderGeometry(.046, .074, 3.27, 12), steel)
  pole.position.y = 1.635
  const casing = new Mesh(new BoxGeometry(.21, .7, .33), black)
  casing.position.y = 3.06
  signal.add(pole, casing)
  for (const [i, mat] of [green, red].entries()) {
    const lens = new Mesh(new SphereGeometry(.095, 14, 10), mat)
    lens.scale.x = .55
    lens.position.set(.11, 3.198 - .285 * i, 0)
    const hood = new Mesh(new CylinderGeometry(.115, .115, .20, 16, 1, true, 0, Math.PI), steel)
    hood.rotation.set(0, 0, -Math.PI / 2)
    hood.position.set(.19, lens.position.y, 0)
    signal.add(lens, hood)
  }
  const base = new Mesh(new BoxGeometry(.38, .85, .38), new MeshStandardMaterial({ color: 0xaaa9a2 }))
  base.position.y = .19
  signal.add(base)
  signal.traverse(o => { o.castShadow = true; o.receiveShadow = true })
  signal.position.set(-16.88, 0, .34)

  const wheels = new Map<string, Group>()
  function parent(name: string) {
    if (name.startsWith('Train_Step_')) return steps[Number(name.slice(-1))]
    if (name.startsWith('Train_Door_')) return name.endsWith('_L') ? left : right
    const axle = name.match(/^Train_Wheel_(?:Flange|Tread)_B([1-4])_A([12])_/)
    if (axle) {
      const id = axle[1] + axle[2]
      if (!wheels.has(id)) {
        const wheel = new Group()
        wheel.name = 'Axle ' + id
        wheels.set(id, wheel)
        root.add(wheel)
      }
      return wheels.get(id)!
    }
    return root
  }

  function update(s: Service) {
    // Pivot compensation: shiokaze.glb local centerline is z = -1.34.
    // Rotating around Y by yaw and translating by (+1.34 sin yaw, 0, +1.34 cos yaw)
    // keeps the train centerline pinned strictly to (s.x, 0, s.z).
    root.rotation.set(0, s.yaw, s.roll)
    root.position.set(s.x + 1.34 * Math.sin(s.yaw), 0, s.z + 1.34 * Math.cos(s.yaw))

    steps.forEach((step, i) => { step.position.z = .29 * i / 3 * MathUtils.smoothstep(s.door, 0, .62) })
    left.position.z = right.position.z = .082 * MathUtils.smoothstep(s.door, 0, .25)
    right.position.x = .5 * MathUtils.smoothstep(s.door, .18, 1)
    left.position.x = -right.position.x

    const go = s.t > 23.4 && s.t < 33
    red.emissiveIntensity = go ? .025 : 2.1
    green.emissiveIntensity = go ? 2.2 : .025
    for (const wheel of wheels.values()) wheel.rotation.z = s.s / .32
  }

  return { root, signal, parent, update, wheels }
}
