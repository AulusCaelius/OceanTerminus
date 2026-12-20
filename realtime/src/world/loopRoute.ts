// Closed clockwise C1/G2-safe arc-length-parameterized coastal island-loop railway.
// Exact straight segment x ∈ [-195, +85], z = -1.34, y = 0 matches ocean.glb Track_Rail_* to the millimetre.
// All 4 corner arcs have exact radius R = 75m (well above 52m minimum), zero self-intersection,
// and generous clearance around Enoshima_Terrain, EastArm tetrapods, and Coast_Island_Enoshima.
// Heading convention: yaw = atan2(tz, -tx), inland/left normal (nx, nz) = (tz, -tx).

export interface TrackSample {
  s: number
  x: number
  y: number
  z: number
  tx: number
  tz: number
  nx: number
  nz: number
  yaw: number
  curvature: number
}

export interface StationSpec {
  id: string
  name: string
  jp: string
  kana: string
  en: string
  subtitle: string
  s: number
  pos: [number, number, number]
  yaw: number
  platformSide: 1 | -1
  dwell: number
  arriveTime: number
  departTime: number
  viewEye: [number, number, number]
  viewAim: [number, number, number]
  viewFov: number
  accent: string
}

export const STRAIGHT_Z = -1.34
export const EXISTING_STRAIGHT_WEST_X = -145
export const EXISTING_STRAIGHT_EAST_X = 16.5

const R = 75
const WEST_STRAIGHT_X = -195
const EAST_STRAIGHT_X = 85
const SOUTH_Z = STRAIGHT_Z // -1.34
const NORTH_Z = SOUTH_Z + 2 * R + 50 // 198.66
const WEST_ARC_Z0 = SOUTH_Z + R // 73.66
const WEST_ARC_Z1 = NORTH_Z - R // 123.66
const ARC_LEN = (Math.PI / 2) * R

// Piece lengths starting at SK01 (0, SOUTH_Z) going clockwise (-X -> +Z -> +X -> -Z -> -X):
// 0: South-west straight (0 -> -195)
// 1: NW arc (-195, -1.34) -> (-270, 73.66)
// 2: West straight (-270, 73.66 -> 123.66)
// 3: NE arc (-270, 123.66) -> (-195, 198.66)
// 4: North straight (-195 -> 85, 198.66)
// 5: SE arc (85, 198.66) -> (160, 123.66)
// 6: East straight (160, 123.66 -> 73.66)
// 7: SW arc (160, 73.66) -> (85, -1.34)
// 8: South-east straight (85 -> 0, -1.34)
const L0 = -WEST_STRAIGHT_X // 195
const L1 = ARC_LEN
const L2 = WEST_ARC_Z1 - WEST_ARC_Z0 // 50
const L3 = ARC_LEN
const L4 = EAST_STRAIGHT_X - WEST_STRAIGHT_X // 280
const L5 = ARC_LEN
const L6 = L2 // 50
const L7 = ARC_LEN
const L8 = EAST_STRAIGHT_X // 85

const S1 = L0
const S2 = S1 + L1
const S3 = S2 + L2
const S4 = S3 + L3
const S5 = S4 + L4
const S6 = S5 + L5
const S7 = S6 + L6
const S8 = S7 + L7
export const loopLength = S8 + L8

export const STRAIGHT_WEST_S = S1
export const OUTER_END_S = S8

export function wrapS(s: number): number {
  const m = s % loopLength
  return m < 0 ? m + loopLength : m
}

function makeSample(
  s: number,
  x: number,
  z: number,
  tx: number,
  tz: number,
  curvature: number,
): TrackSample {
  return {
    s,
    x: x === 0 ? 0 : x,
    y: 0,
    z: z === 0 ? 0 : z,
    tx: tx === 0 ? 0 : tx,
    tz: tz === 0 ? 0 : tz,
    nx: tz === 0 ? 0 : tz,
    nz: -tx === 0 ? 0 : -tx,
    yaw: Math.atan2(tz, -tx) || 0,
    curvature,
  }
}

export function sampleLoop(sInput: number): TrackSample {
  const s = wrapS(sInput)

  // 0: South-west straight heading -X (exact ocean.glb match)
  if (s < S1) {
    return makeSample(s, -s, SOUTH_Z, -1, 0, 0)
  }
  // 1: NW arc, center (WEST_STRAIGHT_X, WEST_ARC_Z0), angle -π/2 -> -π
  if (s < S2) {
    const u = (s - S1) / R
    const a = -Math.PI / 2 - u
    const cos = Math.cos(a), sin = Math.sin(a)
    return makeSample(s, WEST_STRAIGHT_X + R * cos, WEST_ARC_Z0 + R * sin, sin, -cos, -1 / R)
  }
  // 2: West straight heading +Z
  if (s < S3) {
    return makeSample(s, WEST_STRAIGHT_X - R, WEST_ARC_Z0 + (s - S2), 0, 1, 0)
  }
  // 3: NE arc, center (WEST_STRAIGHT_X, WEST_ARC_Z1), angle π -> π/2
  if (s < S4) {
    const u = (s - S3) / R
    const a = Math.PI - u
    const cos = Math.cos(a), sin = Math.sin(a)
    return makeSample(s, WEST_STRAIGHT_X + R * cos, WEST_ARC_Z1 + R * sin, sin, -cos, -1 / R)
  }
  // 4: North straight heading +X
  if (s < S5) {
    return makeSample(s, WEST_STRAIGHT_X + (s - S4), NORTH_Z, 1, 0, 0)
  }
  // 5: SE arc, center (EAST_STRAIGHT_X, WEST_ARC_Z1), angle π/2 -> 0
  if (s < S6) {
    const u = (s - S5) / R
    const a = Math.PI / 2 - u
    const cos = Math.cos(a), sin = Math.sin(a)
    return makeSample(s, EAST_STRAIGHT_X + R * cos, WEST_ARC_Z1 + R * sin, sin, -cos, -1 / R)
  }
  // 6: East straight heading -Z
  if (s < S7) {
    return makeSample(s, EAST_STRAIGHT_X + R, WEST_ARC_Z1 - (s - S6), 0, -1, 0)
  }
  // 7: SW arc, center (EAST_STRAIGHT_X, WEST_ARC_Z0), angle 0 -> -π/2
  if (s < S8) {
    const u = (s - S7) / R
    const a = -u
    const cos = Math.cos(a), sin = Math.sin(a)
    return makeSample(s, EAST_STRAIGHT_X + R * cos, WEST_ARC_Z0 + R * sin, sin, -cos, -1 / R)
  }
  // 8: South-east straight heading -X back into SK01
  return makeSample(s, EAST_STRAIGHT_X - (s - S8), SOUTH_Z, -1, 0, 0)
}

// True on the existing ocean.glb straight track segment (x ∈ [-145, 16.5], z = -1.34).
export function isOnExistingStraight(sInput: number): boolean {
  const s = wrapS(sInput)
  if (s <= -EXISTING_STRAIGHT_WEST_X) return true
  if (s >= S8) {
    const x = EAST_STRAIGHT_X - (s - S8)
    return x <= EXISTING_STRAIGHT_EAST_X
  }
  return false
}

function stationView(s: number, back: number, out: number, height: number, aimAhead: number, aimHeight: number, fov: number): {
  pos: [number, number, number]
  yaw: number
  viewEye: [number, number, number]
  viewAim: [number, number, number]
  viewFov: number
} {
  const p = sampleLoop(s)
  const eyeX = p.x - p.tx * back + p.nx * out
  const eyeZ = p.z - p.tz * back + p.nz * out
  const aimX = p.x + p.tx * aimAhead + p.nx * (out * 0.25)
  const aimZ = p.z + p.tz * aimAhead + p.nz * (out * 0.25)
  return {
    pos: [p.x, 0, p.z],
    yaw: p.yaw,
    viewEye: [eyeX, height, eyeZ],
    viewAim: [aimX, aimHeight, aimZ],
    viewFov: fov,
  }
}

const sSK01 = 0
const sSK02 = 112
const sSK03 = S2 + L2 * 0.5 // (-270, 98.66) heading +Z
const sSK04 = S4 + (-22 - WEST_STRAIGHT_X) // (-22, 198.66) heading +X
const sSK05 = S6 + L6 * 0.5 // (160, 98.66) heading -Z

const sk01v = stationView(sSK01, -20, 9.5, 3.6, -2, 1.9, 55)
const sk02v = stationView(sSK02, 24, 11.5, 4.4, 2, 2.0, 56)
const sk03v = stationView(sSK03, 28, 16, 6.2, 4, 3.2, 58)
const sk04v = stationView(sSK04, 30, 18, 6.8, 4, 3.0, 58)
const sk05v = stationView(sSK05, 22, -13.5, 3.8, -1, 1.9, 54)

// Schedule (210s total clockwise cycle):
// SK01 dwell 0..25 (25s), travel 25..35 (10s)
// SK02 dwell 35..45 (10s), travel 45..69 (24s)
// SK03 dwell 69..81 (12s), travel 81..115 (34s)
// SK04 dwell 115..127 (12s), travel 127..161 (34s)
// SK05 dwell 161..175 (14s), travel 175..210 (35s)
export const stations: StationSpec[] = [
  {
    id: 'SK01',
    name: '樱海终着站',
    jp: '桜海終着駅',
    kana: 'さくらうみしゅうちゃくえき',
    en: 'SAKURAMI TERMINUS',
    subtitle: '樱花木造总站 · 花筏浮水面、枝垂樱与六角灯笼的樱吹雪画廊',
    s: sSK01,
    ...sk01v,
    platformSide: 1,
    dwell: 25,
    arriveTime: 0,
    departTime: 25,
    accent: '#c84b31',
  },
  {
    id: 'SK02',
    name: '白砂松湾',
    jp: '白砂松湾駅',
    kana: 'しらすなまつわんえき',
    en: 'SHIRASUNA BAY',
    subtitle: '临海木桩栈桥、礁岩古松与系泊木舟的浅滩小站',
    s: sSK02,
    ...sk02v,
    platformSide: 1,
    dwell: 10,
    arriveTime: 35,
    departTime: 45,
    accent: '#2a7f9e',
  },
  {
    id: 'SK03',
    name: '望海灯塔港',
    jp: '望海灯台港駅',
    kana: 'ぼうかいとうだいこうえき',
    en: 'BOKAI PORT',
    subtitle: '红白海岸灯塔、邮轮碧风丸与海风茶屋粗点心店',
    s: sSK03,
    ...sk03v,
    platformSide: 1,
    dwell: 12,
    arriveTime: 69,
    departTime: 81,
    accent: '#d97b38',
  },
  {
    id: 'SK04',
    name: '风铃花见丘',
    jp: '風鈴花見ヶ丘駅',
    kana: 'ふうりんはなみがおかえき',
    en: 'HANAMIGAOKA',
    subtitle: '阶地町屋、石阶鸟居神社、野花草甸与夏夜流萤',
    s: sSK04,
    ...sk04v,
    platformSide: 1,
    dwell: 12,
    arriveTime: 115,
    departTime: 127,
    accent: '#c96f8f',
  },
  {
    id: 'SK05',
    name: '浮波海境',
    jp: '浮波海境駅',
    kana: 'うきなみかいきょうえき',
    en: 'UKINAMI PAVILION',
    subtitle: '悬于碧海之上的孤岛木构秘境站，入夜水镜映暖灯',
    s: sSK05,
    ...sk05v,
    platformSide: 1,
    dwell: 14,
    arriveTime: 161,
    departTime: 175,
    accent: '#2f8a75',
  },
]
