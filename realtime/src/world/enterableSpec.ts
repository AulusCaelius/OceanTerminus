import { MathUtils } from 'three'

export interface EnterableRoom {
  readonly index: number
  readonly name: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly halfW: number
  readonly halfD: number
  readonly yaw: number
  readonly cos: number
  readonly sin: number
  readonly floorY: number
  readonly streetY: number
  readonly doorHalfW: number
  readonly doorHeight: number
  readonly side: -1 | 1
  readonly tall: boolean
  readonly raisedTatamiZ?: number
  readonly raisedTatamiY?: number
}

const pi = Math.PI
const half = pi / 2
const row = [20.2, 25.8, 31.4, 37.2, 43.2, 49.2, 55.4, 61.6]
const part = (z: number) => MathUtils.clamp((z - 12.8) / 55.2, 0, 1)
const centre = (z: number) => {
  const t = part(z)
  return 1.3 - 3.2 * Math.sin(pi * t) - 5.5 * t ** 1.35
}
const slope = (z: number) => 0.6 + 13 * part(z) ** 1.25
const tangent = (z: number) => Math.atan2(centre(z - 1) - centre(z + 1), 2)

const ROOM_NAMES: Record<number, string> = {
  0: '汐見茶屋',
  1: '波音珈琲',
  2: '浜の食堂',
  3: '古民家・菓匠 椿',
}

function makeRoom(i: number): EnterableRoom {
  const j = i >> 1
  const side: -1 | 1 = i % 2 ? 1 : -1
  const z = row[j]
  const a = tangent(z)
  const yaw = a + side * half
  const w = 4.6 + 0.5 * ((j + (i % 2)) % 2)
  const d = 4.8 + 0.6 * Number(j % 3 === 0)
  const tall = (j + (i % 2)) % 3 !== 0
  const off = 3.21 + d / 2 + (i === 1 ? 0.45 : 0)
  const x = centre(z) + side * off * Math.cos(a)
  const sz = z - side * off * Math.sin(a)
  const streetY = slope(z)
  const y = streetY + 0.12
  return {
    index: i,
    name: ROOM_NAMES[i] || `町屋 ${i}`,
    x,
    y,
    z: sz,
    w,
    d,
    halfW: w * 0.5,
    halfD: d * 0.5,
    yaw,
    cos: Math.cos(yaw),
    sin: Math.sin(yaw),
    floorY: y,
    streetY,
    doorHalfW: 0.74,
    doorHeight: 2.15,
    side,
    tall,
    ...(i === 3 ? { raisedTatamiZ: -0.2, raisedTatamiY: y + 0.18 } : {}),
  }
}

export const ENTERABLE_ROOMS: readonly EnterableRoom[] = [0, 1, 2, 3].map(makeRoom)

export function isEnterableShop(index: number): boolean {
  return index >= 0 && index < 4
}

export function worldToRoomLocal(room: EnterableRoom, wx: number, wy: number, wz: number) {
  const dx = wx - room.x
  const dz = wz - room.z
  return {
    u: room.cos * dx - room.sin * dz,
    v: wy - room.y,
    d: -room.sin * dx - room.cos * dz,
  }
}

export function roomLocalToWorld(room: EnterableRoom, u: number, v: number, d: number): [number, number, number] {
  return [
    room.x + room.cos * u - room.sin * d,
    room.y + v,
    room.z - room.sin * u - room.cos * d,
  ]
}

export function inRoomFootprint(wx: number, wz: number, margin = 0): boolean {
  for (const room of ENTERABLE_ROOMS) {
    const { u, d } = worldToRoomLocal(room, wx, room.y, wz)
    if (Math.abs(u) <= room.halfW + margin && Math.abs(d) <= room.halfD + margin) return true
  }
  return false
}

export function inRoomShellCutout(wx: number, wy: number, wz: number): boolean {
  for (const room of ENTERABLE_ROOMS) {
    const { u, v, d } = worldToRoomLocal(room, wx, wy, wz)
    if (v >= -0.15 && v <= 2.55 && Math.abs(u) < room.halfW + 0.14 && Math.abs(d) < room.halfD + 0.2) {
      return true
    }
    if (v >= -0.15 && v <= 2.48 && d >= room.halfD - 0.35 && d <= room.halfD + 0.35 && Math.abs(u) < room.halfW - 0.15) {
      return true
    }
  }
  return false
}
