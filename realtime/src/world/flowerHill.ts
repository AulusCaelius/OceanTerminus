import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Texture,
} from 'three'
import type { Quality } from '../atmosphere'
import {
  applySeasonalSurface,
  getIshigakiStoneMaps,
  getKawaraRoofMaps,
  getPineNeedleCardMap,
  getSakuraBlossomMap,
  getWashiPaperMap,
  getWoodPlankMaps,
  makeWorldPatinaMaterial,
} from './coastalMaterials'
import { joinery } from './kit'
import { stations } from './loopRoute'
import { buildFramedSign, type PosterId } from './posterLibrary'

type FramedSign = ReturnType<typeof buildFramedSign>

// ---------------------------------------------------------------------------
// Disposable tracking & deterministic helpers
// ---------------------------------------------------------------------------

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
  texs: Texture[]
}

function createDisposables(): Disposables {
  return { geos: [], mats: [], texs: [] }
}

function trackGeo<T extends BufferGeometry>(d: Disposables, g: T): T {
  d.geos.push(g)
  return g
}

function trackMat<T extends Material>(d: Disposables, m: T): T {
  d.mats.push(m)
  return m
}

function trackTex<T extends Texture>(d: Disposables, t: T): T {
  d.texs.push(t)
  return t
}

function disposeAll(d: Disposables) {
  for (const g of d.geos) g.dispose()
  for (const m of d.mats) m.dispose()
  for (const t of d.texs) t.dispose()
  d.geos.length = 0
  d.mats.length = 0
  d.texs.length = 0
}

function seededRand(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm2(x: number, z: number, octaves = 4): number {
  let sum = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise(x * freq, z * freq) * 2 - 1)
    freq *= 2.04
    amp *= 0.5
  }
  return sum
}

function ridgedFbm(x: number, z: number, octaves = 3): number {
  let sum = 0
  let amp = 0.55
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise(x * freq, z * freq) * 2 - 1)
    sum += amp * n * n
    freq *= 2.08
    amp *= 0.48
  }
  return sum
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

// ---------------------------------------------------------------------------
// Procedural CanvasTextures (kawara roof tiles, shoji, noren, sakura spray, shrine plaque)
// ---------------------------------------------------------------------------

function makeKawaraTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#2c3742'
  g.fillRect(0, 0, 256, 256)

  const cols = 8
  const rows = 8
  const cw = 256 / cols
  const rh = 256 / rows
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw
      const y = r * rh
      const grad = g.createLinearGradient(x, y, x + cw, y)
      grad.addColorStop(0, '#1e2730')
      grad.addColorStop(0.28, '#3d4c59')
      grad.addColorStop(0.65, '#34414d')
      grad.addColorStop(1, '#1a222a')
      g.fillStyle = grad
      g.fillRect(x, y, cw, rh)
      // Tile course overlap shadow
      g.fillStyle = 'rgba(12,16,22,0.55)'
      g.fillRect(x, y + rh - 5, cw, 5)
      // Subtle ceramic highlight
      g.fillStyle = 'rgba(180,200,218,0.12)'
      g.fillRect(x + cw * 0.22, y + 3, cw * 0.16, rh - 10)
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeShojiTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  const bg = g.createRadialGradient(128, 128, 18, 128, 128, 165)
  bg.addColorStop(0, '#fff4d4')
  bg.addColorStop(0.65, '#f2d9a2')
  bg.addColorStop(1, '#d8b477')
  g.fillStyle = bg
  g.fillRect(0, 0, 256, 256)

  g.strokeStyle = '#563925'
  g.lineWidth = 8
  for (let i = 0; i <= 4; i++) {
    const p = i * 64
    g.beginPath()
    g.moveTo(p, 0)
    g.lineTo(p, 256)
    g.stroke()
    g.beginPath()
    g.moveTo(0, p)
    g.lineTo(256, p)
    g.stroke()
  }
  g.lineWidth = 14
  g.strokeRect(7, 7, 242, 242)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeNorenTexture(bgHex: string, accentHex: string, glyph: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = bgHex
  g.fillRect(0, 0, 256, 128)
  // 3 split curtain panels
  g.fillStyle = 'rgba(0,0,0,0.45)'
  g.fillRect(83, 18, 5, 110)
  g.fillRect(168, 18, 5, 110)
  // Subtle cloth weave
  g.fillStyle = 'rgba(255,255,255,0.05)'
  for (let y = 0; y < 128; y += 6) g.fillRect(0, y, 256, 1)
  // Cream emblem & kanji
  g.strokeStyle = accentHex
  g.lineWidth = 4
  g.beginPath()
  g.arc(128, 66, 30, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = accentHex
  g.font = 'bold 34px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(glyph, 128, 68)
  // Wave band
  g.fillRect(12, 108, 62, 3)
  g.fillRect(182, 108, 62, 3)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeSakuraSprayTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, 256, 256)
  const rand = seededRand(19427)
  const colors = ['#fff0f5', '#ffd7e5', '#f6b8cd', '#eaa0ba']

  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 82
    const cx = 128 + Math.cos(a) * r
    const cy = 128 + Math.sin(a) * r
    const size = 13 + rand() * 14
    const col = colors[Math.floor(rand() * colors.length)]
    g.save()
    g.translate(cx, cy)
    g.rotate(rand() * Math.PI * 2)
    g.fillStyle = col
    for (let p = 0; p < 5; p++) {
      g.save()
      g.rotate((p / 5) * Math.PI * 2)
      g.beginPath()
      g.ellipse(0, -size * 0.56, size * 0.36, size * 0.56, 0, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
    g.fillStyle = '#e56f92'
    g.beginPath()
    g.arc(0, 0, size * 0.16, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeShrinePlaqueTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#181e24'
  g.fillRect(0, 0, 128, 256)
  g.strokeStyle = '#d4aa48'
  g.lineWidth = 10
  g.strokeRect(8, 8, 112, 240)
  g.fillStyle = '#f2ce6b'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 42px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  const chars = ['花', '見', '海', '神', '社']
  for (let i = 0; i < chars.length; i++) {
    g.fillText(chars[i], 64, 42 + i * 43)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeBusStopSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#f8f6ee'
  g.beginPath()
  g.arc(128, 128, 124, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#1f5e8c'
  g.lineWidth = 14
  g.stroke()
  g.fillStyle = '#1f5e8c'
  g.fillRect(16, 108, 224, 44)
  g.fillStyle = '#fff9eb'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 34px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
  g.fillText('花見ヶ丘', 128, 130)
  g.fillStyle = '#d4482e'
  g.font = 'bold 28px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('バス停', 128, 72)
  g.fillStyle = '#2b475e'
  g.font = 'bold 18px sans-serif'
  g.fillText('HANAMIGAOKA', 128, 186)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeScenicPlaqueTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 192
  const g = c.getContext('2d')!
  g.fillStyle = '#2a3c4a'
  g.fillRect(0, 0, 320, 192)
  g.strokeStyle = '#e5cfa0'
  g.lineWidth = 6
  g.strokeRect(8, 8, 304, 176)
  // Soft coastal sunset band
  const sky = g.createLinearGradient(0, 20, 0, 118)
  sky.addColorStop(0, '#5a94b8')
  sky.addColorStop(1, '#f4d3a4')
  g.fillStyle = sky
  g.fillRect(20, 20, 280, 96)
  g.fillStyle = '#256c84'
  g.fillRect(20, 106, 280, 22)
  // Stylized hill silhouette
  g.fillStyle = '#385d3c'
  g.beginPath()
  g.moveTo(20, 106)
  g.quadraticCurveTo(95, 48, 165, 106)
  g.quadraticCurveTo(230, 74, 300, 106)
  g.closePath()
  g.fill()
  g.fillStyle = '#fff5dc'
  g.textAlign = 'center'
  g.font = 'bold 24px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.fillText('風鈴花見ヶ丘 · 展望案内', 160, 158)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeTeaMenuTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 192
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#3d281a'
  g.fillRect(0, 0, 192, 256)
  g.strokeStyle = '#d4b47c'
  g.lineWidth = 6
  g.strokeRect(10, 10, 172, 236)
  g.fillStyle = '#fff3d6'
  g.textAlign = 'center'
  g.font = 'bold 28px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.fillText('花見茶屋', 96, 56)
  g.fillStyle = '#e892a8'
  g.fillRect(36, 72, 120, 3)
  g.fillStyle = '#fff0c8'
  g.font = 'bold 24px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('抹 茶', 96, 118)
  g.fillText('三色団子', 96, 160)
  g.fillStyle = '#f2c866'
  g.font = 'bold 20px sans-serif'
  g.fillText('¥500', 96, 204)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

// ---------------------------------------------------------------------------
// Organic multi-octave coastal hill heightfield & terrace layout
// ---------------------------------------------------------------------------

// Island center inside SK04 local coords (SK04 is at world [-22, 0, 198.66], yaw = Math.PI).
// Island center in world coords: (-22, 0, 162.16).
// Terrain mesh sizeZ = 56 => island-local lz ∈ [-28, +28] => world z ∈ [134.16, 190.16],
// cleanly clearing Enoshima_Terrain (z ≤ 128) and the SK04 viaduct (z = 198.66).
const ISLAND_LOCAL_Z = 36.5

interface TerracePad {
  x: number
  z: number
  y: number
  rx: number
  rz: number
  rot: number
}

const HOUSE_SPECS: {
  x: number
  z: number
  rot: number
  stories: 1 | 2
  w: number
  d: number
  norenBg: string
  norenGlyph: string
}[] = [
  { x: -15.5, z: -10.5, rot: 0.24, stories: 2, w: 5.8, d: 4.5, norenBg: '#1e3e5c', norenGlyph: '花' },
  { x: -8.8, z: -4.2, rot: -0.1, stories: 1, w: 5.2, d: 4.2, norenBg: '#9d4332', norenGlyph: '茶' },
  { x: 13.8, z: -9.5, rot: -0.26, stories: 2, w: 6.0, d: 4.6, norenBg: '#234a54', norenGlyph: '汐' },
]

const PADS: TerracePad[] = [
  { x: -15.5, z: -10.5, y: 7.4, rx: 4.4, rz: 3.6, rot: 0.24 },
  { x: -8.8, z: -4.2, y: 10.6, rx: 4.0, rz: 3.4, rot: -0.1 },
  { x: 13.8, z: -9.5, y: 8.1, rx: 4.6, rz: 3.7, rot: -0.26 },
  // Summit shrine plateau (花見海神社)
  { x: 0.0, z: 5.8, y: 17.8, rx: 6.8, rz: 6.2, rot: 0 },
  // Small Torii entrance landing apron
  { x: 0.0, z: 0.8, y: 17.4, rx: 3.6, rz: 2.2, rot: 0 },
]

function hillHeightRaw(x: number, z: number): number {
  const theta = Math.atan2(z, x)
  // Asymmetric organic coastal headland radius modulation
  const warp =
    1 +
    0.13 * Math.cos(2 * theta + 0.45) +
    0.09 * Math.sin(3 * theta - 0.7) +
    0.05 * Math.cos(5 * theta + 1.2)
  // Slight offset summit toward north (+z in island-local) for dramatic sea-facing slope
  const sx = (x - 1.2) / (36.5 * warp)
  const sz = (z - 2.2) / (23.2 * warp)
  const q = sx * sx + sz * sz

  // Keep hard edge well inside world z ∈ [134, 192]
  const northEdgeFade = smoothstep(-27.2, -23.0, z)
  const southEdgeFade = 1 - smoothstep(22.5, 27.4, z)
  const edgeFade = northEdgeFade * southEdgeFade

  if (q >= 1.18 || edgeFade <= 0.001) return -2.4

  const falloff = Math.max(0, 1 - q / 1.12)
  const baseDome = Math.pow(falloff, 0.78) * 20.6
  const ridged = ridgedFbm(x * 0.055 + 4.1, z * 0.055 - 2.3, 3) * 4.2 * Math.pow(falloff, 0.65)
  const detail = fbm2(x * 0.11 - 1.7, z * 0.11 + 5.2, 3) * 1.45 * falloff
  // Slight coastal cliff terrace shoulder mid-slope
  const shoulder = 1.6 * Math.exp(-(((q - 0.42) / 0.14) ** 2)) * (0.6 + 0.4 * Math.cos(theta - 0.8))

  const raw = -2.4 + (baseDome + ridged + detail + shoulder) * edgeFade
  return Math.max(-2.4, Math.min(20.6, raw))
}

function hillHeight(x: number, z: number): number {
  let h = hillHeightRaw(x, z)
  for (const pad of PADS) {
    const dx = x - pad.x
    const dz = z - pad.z
    const c = Math.cos(-pad.rot)
    const s = Math.sin(-pad.rot)
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    const d = Math.hypot(lx / pad.rx, lz / pad.rz)
    if (d < 1.55) {
      const w = 1 - smoothstep(0.88, 1.55, d)
      h = lerp(h, pad.y, w)
    }
  }
  return h
}

// Staircase centerline (smooth winding S-curve from SK04 boardwalk edge up to Torii apron)
function stairPoint(t: number): Vector3 {
  // t=0: SK04 boardwalk landing at island-local (0, 0.60, -26.8) -> SK04-local z ≈ 9.7
  // t=1: Torii plaza at island-local (0, 17.55, 0.8)
  const lz = lerp(-26.8, 0.8, t)
  const lx = Math.sin(t * Math.PI * 1.35) * 3.8 * Math.sin(t * Math.PI)
  const groundY = Math.max(0.55, hillHeight(lx, lz))
  // Smooth monotonically rising profile that hugs the slope closely
  const curveY = lerp(0.62, 17.58, Math.pow(t, 0.92))
  return new Vector3(lx, Math.max(curveY, groundY + 0.14), lz)
}

function distToStairXZ(x: number, z: number): number {
  let minD = 999
  for (let i = 0; i <= 24; i++) {
    const p = stairPoint(i / 24)
    const d = Math.hypot(x - p.x, z - p.z)
    if (d < minD) minD = d
  }
  return minD
}

function isOnHousePad(x: number, z: number, margin = 0.7): boolean {
  for (const h of HOUSE_SPECS) {
    const dx = x - h.x
    const dz = z - h.z
    const c = Math.cos(-h.rot)
    const s = Math.sin(-h.rot)
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    if (Math.abs(lx) < h.w * 0.5 + margin && Math.abs(lz) < h.d * 0.5 + margin) return true
  }
  // Summit shrine footprint
  if (Math.abs(x) < 4.8 && z > 1.2 && z < 10.6) return true
  return false
}

// ---------------------------------------------------------------------------
// Displaced faceted rock & organic foliage cluster geometries
// ---------------------------------------------------------------------------

function makeDisplacedRockGeo(d: Disposables, seed: number, detail = 1, squashY = 0.72): BufferGeometry {
  const geo = trackGeo(d, new DodecahedronGeometry(1, detail))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.78 +
      0.24 * Math.sin(vx * 3.4 + seed + vy * 2.6 + vz * 3.9) +
      0.13 * Math.cos(vz * 5.2 - vx * 4.4 + seed * 0.7)
    pos.setXYZ(i, vx * n, vy * n * squashY, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeSoftSakuraPuffGeo(d: Disposables, seed: number, squashY = 0.72): BufferGeometry {
  // Indexed SphereGeometry keeps shared vertices so computeVertexNormals() is silky smooth (ZERO flat facets!)
  const geo = trackGeo(d, new SphereGeometry(1, 14, 10))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.9 +
      0.11 * Math.sin(vx * 3.6 + vy * 2.8 + seed) +
      0.07 * Math.cos(vz * 4.4 - vx * 3.1 + seed * 1.4)
    const yMul = vy < 0 ? squashY * 0.85 : squashY * 1.06
    pos.setXYZ(i, vx * n, vy * n * yMul, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeOrganicLobeGeo(d: Disposables, seed: number, squashY = 0.68): BufferGeometry {
  const geo = trackGeo(d, new IcosahedronGeometry(1, 2))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.86 +
      0.18 * Math.sin(vx * 4.1 + vy * 3.3 + seed) +
      0.11 * Math.cos(vz * 5.5 - vx * 3.7 + seed * 1.3)
    // Slightly fuller top, flatter underside like real blossom/pine clouds
    const yMul = vy < 0 ? squashY * 0.82 : squashY * 1.08
    pos.setXYZ(i, vx * n, vy * n * yMul, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeCurvedGrassBladeGeo(d: Disposables): BufferGeometry {
  const geo = new BufferGeometry()
  // Tapered gently arched grass blade (4 segments high)
  const verts: number[] = []
  const indices: number[] = []
  const segs = 4
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const w = 0.085 * (1 - t * 0.92)
    const y = t * 0.78
    const zCurve = t * t * 0.22
    verts.push(-w, y, zCurve, w, y, zCurve)
    if (i < segs) {
      const b = i * 2
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
    }
  }
  geo.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return trackGeo(d, geo)
}

function makeWildflowerGeo(d: Disposables): BufferGeometry {
  // 5-petal radial daisy/aster blossom sitting flat-ish facing sky
  const verts: number[] = [0, 0.03, 0]
  const indices: number[] = []
  const petals = 5
  const rOuter = 0.165
  const rInner = 0.055
  for (let i = 0; i < petals * 2; i++) {
    const a = (i / (petals * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? rOuter : rInner
    const y = i % 2 === 0 ? 0.05 : 0.015
    verts.push(Math.cos(a) * r, y, Math.sin(a) * r)
  }
  for (let i = 0; i < petals * 2; i++) {
    const next = (i + 1) % (petals * 2)
    indices.push(0, next + 1, i + 1)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return trackGeo(d, geo)
}

// ---------------------------------------------------------------------------
// Organic Multi-Clump Sakura & Windswept Coastal Pine builders
// ---------------------------------------------------------------------------

interface TreeCanopyBatch {
  matrices: Matrix4[]
  colors: Color[]
}

function addSakuraTree(
  j: ReturnType<typeof joinery>,
  batch: TreeCanopyBatch,
  sprayMatrices: Matrix4[],
  tx: number,
  ty: number,
  tz: number,
  scale: number,
  rand: () => number,
) {
  const bark = 0x4b3329
  const barkLight = 0x5f4235
  const h = (3.4 + rand() * 1.4) * scale
  const leanX = (rand() - 0.5) * 0.9 * scale
  const leanZ = (rand() - 0.5) * 0.8 * scale

  // Crooked multi-segment trunk rooted solidly into terrain
  const p0: [number, number, number] = [tx, ty - 0.55, tz]
  const p1: [number, number, number] = [tx + leanX * 0.4, ty + h * 0.42, tz + leanZ * 0.4]
  const p2: [number, number, number] = [tx + leanX, ty + h * 0.82, tz + leanZ]
  j.rod(p0, p1, 0.25 * scale, bark)
  j.rod(p1, p2, 0.17 * scale, barkLight)

  // Exposed surface roots hugging slope
  for (let r = 0; r < 3; r++) {
    const a = (r / 3) * Math.PI * 2 + rand() * 0.6
    j.rod(
      [tx, ty + 0.25 * scale, tz],
      [tx + Math.cos(a) * 0.72 * scale, ty - 0.45, tz + Math.sin(a) * 0.72 * scale],
      0.095 * scale,
      bark,
    )
  }

  // 4 diverging crooked limbs supporting 14-18 organic blossom lobes
  const palette = [0xd98fa8, 0xf2b5c9, 0xffd2e0, 0xfff0f4] // shadow -> blush -> sunlit cream
  const q = new Quaternion()
  const eTmp = new Euler()
  const vPos = new Vector3()
  const vScale = new Vector3()
  const limbs = 4
  for (let b = 0; b < limbs; b++) {
    const a = (b / limbs) * Math.PI * 2 + rand() * 0.55
    const reach = (1.55 + rand() * 1.15) * scale
    const bx = p2[0] + Math.cos(a) * reach
    const by = p2[1] + (0.75 + rand() * 0.75) * scale
    const bz = p2[2] + Math.sin(a) * reach
    j.rod(p2, [bx, by, bz], 0.085 * scale, bark)

    // 3-4 sculpted blossom clouds per limb
    const lobes = 3 + (rand() > 0.45 ? 1 : 0)
    for (let l = 0; l < lobes; l++) {
      const la = rand() * Math.PI * 2
      const lr = rand() * 1.05 * scale
      const lx = bx + Math.cos(la) * lr
      const ly = by + (l === 0 ? -0.15 : 0.22 + rand() * 0.55) * scale
      const lz = bz + Math.sin(la) * lr
      const sc = (0.75 + rand() * 0.68) * scale
      const m = new Matrix4()
      q.setFromEuler(eTmp.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35))
      m.compose(vPos.set(lx, ly, lz), q, vScale.set(sc * 1.18, sc * 0.78, sc * 1.12))
      batch.matrices.push(m)
      // Shade lower/inner lobes cooler rose, upper/outer lobes sunlit blush-cream
      const heightFactor = Math.max(0, Math.min(1, (ly - p2[1]) / (1.8 * scale)))
      const cIdx = Math.min(3, Math.floor(heightFactor * 3.4 + rand() * 0.6))
      batch.colors.push(new Color(palette[cIdx]))
    }

    // Airy alpha-cutout sakura spray billboard at limb tips
    const sm = new Matrix4()
    q.setFromAxisAngle(new Vector3(0, 1, 0), rand() * Math.PI * 2)
    sm.compose(
      vPos.set(bx, by + 0.35 * scale, bz),
      q,
      vScale.set(2.45 * scale, 2.25 * scale, 1),
    )
    sprayMatrices.push(sm)
  }

  // Crown apex blossom cap (2-3 clusters)
  for (let i = 0; i < 3; i++) {
    const sc = (0.85 + rand() * 0.45) * scale
    const m = new Matrix4()
    m.makeScale(sc * 1.22, sc * 0.8, sc * 1.15)
    m.setPosition(
      p2[0] + (rand() - 0.5) * 1.1 * scale,
      p2[1] + (1.15 + rand() * 0.65) * scale,
      p2[2] + (rand() - 0.5) * 1.1 * scale,
    )
    batch.matrices.push(m)
    batch.colors.push(new Color(palette[i === 0 ? 2 : 3]))
  }
}

function addCoastalPine(
  j: ReturnType<typeof joinery>,
  batch: TreeCanopyBatch,
  tx: number,
  ty: number,
  tz: number,
  scale: number,
  windYaw: number,
  rand: () => number,
) {
  const bark = 0x4e3930
  const barkDark = 0x3b2b25
  const h = (4.1 + rand() * 1.8) * scale
  const wx = Math.cos(windYaw)
  const wz = Math.sin(windYaw)

  // Gnarled leaning trunk
  const p0: [number, number, number] = [tx, ty - 0.65, tz]
  const p1: [number, number, number] = [tx + wx * 0.55 * scale, ty + h * 0.38, tz + wz * 0.55 * scale]
  const p2: [number, number, number] = [
    tx + wx * 1.15 * scale + (rand() - 0.5) * 0.35 * scale,
    ty + h * 0.72,
    tz + wz * 1.15 * scale,
  ]
  const p3: [number, number, number] = [tx + wx * 1.45 * scale, ty + h, tz + wz * 1.45 * scale]
  j.rod(p0, p1, 0.24 * scale, barkDark)
  j.rod(p1, p2, 0.165 * scale, bark)
  j.rod(p2, p3, 0.1 * scale, bark)

  // 4 layered Japanese cloud-pruned horizontal pine pads (12-16 sculpted clusters total)
  const palette = [0x224030, 0x2f593b, 0x467346, 0x68914f]
  const tiers = [
    { origin: p1, reach: 1.85, yOff: 0.45 },
    { origin: p2, reach: 2.05, yOff: 0.15 },
    { origin: p2, reach: 1.55, yOff: 0.68 },
    { origin: p3, reach: 1.15, yOff: 0.25 },
  ]
  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t]
    const bAngle = windYaw + (t % 2 === 0 ? 0.85 : -0.95) + (rand() - 0.5) * 0.7
    const reach = tier.reach * scale * (0.85 + rand() * 0.35)
    const bx = tier.origin[0] + Math.cos(bAngle) * reach
    const by = tier.origin[1] + tier.yOff * scale
    const bz = tier.origin[2] + Math.sin(bAngle) * reach
    j.rod(tier.origin, [bx, by, bz], 0.072 * scale, barkDark)

    // Flattened layered cloud pad (3-4 clusters)
    const lobes = 3 + (rand() > 0.4 ? 1 : 0)
    for (let l = 0; l < lobes; l++) {
      const sc = (0.72 + rand() * 0.58) * scale * (1 - t * 0.09)
      const lx = bx + (rand() - 0.5) * 1.15 * scale
      const ly = by + (l === 0 ? 0 : 0.18 + rand() * 0.24) * scale
      const lz = bz + (rand() - 0.5) * 1.0 * scale
      const m = new Matrix4()
      m.makeRotationY(rand() * Math.PI * 2)
      m.scale(new Vector3(sc * 1.52, sc * 0.46, sc * 1.24))
      m.setPosition(lx, ly, lz)
      batch.matrices.push(m)
      const cIdx = Math.min(3, Math.floor((t / 3.5) * 2.4 + (l > 0 ? 0.9 : 0) + rand() * 0.5))
      batch.colors.push(new Color(palette[cIdx]))
    }
  }
}

// ---------------------------------------------------------------------------
// Carved Japanese Stone Lantern (石灯籠)
// ---------------------------------------------------------------------------

function addStoneLantern(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yBase: number,
  z: number,
  haloMat: SpriteMaterial,
  fireboxMat: MeshStandardMaterial,
  lanternHalos: Sprite[],
  d: Disposables,
  scale = 1,
) {
  const s = scale
  const stoneLight = 0xb4b6ae
  const stoneMid = 0x93968e
  const stoneDark = 0x71746d
  // Grounded plinth down into slope
  j.box([x, yBase - 0.35 * s, z], 0.72 * s, 0.9 * s, 0.72 * s, 0, stoneDark)
  j.box([x, yBase + 0.16 * s, z], 0.62 * s, 0.16 * s, 0.62 * s, 0, stoneMid)
  // Tapered shaft (竿)
  j.rod([x, yBase + 0.22 * s, z], [x, yBase + 0.98 * s, z], 0.145 * s, stoneLight)
  // Middle platform (中台)
  j.box([x, yBase + 1.06 * s, z], 0.58 * s, 0.14 * s, 0.58 * s, Math.PI * 0.25, stoneMid)
  // Firebox corner posts (火袋)
  for (const dx of [-0.17, 0.17]) {
    for (const dz of [-0.17, 0.17]) {
      j.rod([x + dx * s, yBase + 1.12 * s, z + dz * s], [x + dx * s, yBase + 1.48 * s, z + dz * s], 0.036 * s, stoneDark)
    }
  }
  // Glowing paper firebox core
  const coreGeo = trackGeo(d, new BoxGeometry(0.28 * s, 0.32 * s, 0.28 * s))
  const core = new Mesh(coreGeo, fireboxMat)
  core.position.set(x, yBase + 1.3 * s, z)
  parent.add(core)

  // Pyramidal curved roof (笠) + lotus finial (宝珠)
  j.box([x, yBase + 1.54 * s, z], 0.78 * s, 0.11 * s, 0.78 * s, 0, stoneMid)
  j.box([x, yBase + 1.65 * s, z], 0.52 * s, 0.12 * s, 0.52 * s, 0, stoneLight)
  j.box([x, yBase + 1.75 * s, z], 0.28 * s, 0.09 * s, 0.28 * s, 0, stoneMid)
  j.rod([x, yBase + 1.78 * s, z], [x, yBase + 1.94 * s, z], 0.068 * s, stoneLight)

  const halo = new Sprite(haloMat)
  halo.position.set(x, yBase + 1.32 * s, z)
  halo.scale.set(2.4 * s, 2.4 * s, 1)
  halo.renderOrder = 7
  parent.add(halo)
  lanternHalos.push(halo)
}

// ---------------------------------------------------------------------------
// Authentic Japanese Machiya Cottage with solid 石垣 stone retaining terrace
// ---------------------------------------------------------------------------

function buildMachiyaCottage(
  parent: Group,
  j: ReturnType<typeof joinery>,
  spec: (typeof HOUSE_SPECS)[number],
  terraceY: number,
  kawaraMat: MeshStandardMaterial,
  shojiMat: MeshStandardMaterial,
  warmLanternMat: MeshStandardMaterial,
  haloMat: SpriteMaterial,
  lanternHalos: Sprite[],
  d: Disposables,
  rand: () => number,
  signs: FramedSign[],
  frontSign: PosterId,
  sideSign: PosterId,
) {
  const { x: hx, z: hz, rot, stories, w, d: depth, norenBg, norenGlyph } = spec
  const house = new Group()
  house.name = `Machiya_${norenGlyph}`
  house.position.set(hx, terraceY, hz)
  house.rotation.y = rot
  parent.add(house)

  // Weathered Showa enamel signs mounted on dark yakisugi walls (front faces local -Z downhill toward station)
  {
    const fs = buildFramedSign({ id: frontSign, width: 0.68, style: 'enamel' })
    fs.group.position.set(-1.95, 0.44 + 1.62, -depth * 0.5 - 0.07)
    fs.group.rotation.y = Math.PI
    house.add(fs.group)
    signs.push(fs)
    const ss = buildFramedSign({ id: sideSign, width: 0.68, style: 'enamel' })
    ss.group.position.set(w * 0.5 + 0.07, 0.44 + 1.62, 0.1)
    ss.group.rotation.y = Math.PI / 2
    house.add(ss.group)
    signs.push(ss)
  }

  const hj = joinery()
  const cedar = 0x5c3e2b
  const cedarDark = 0x3b281d
  const cedarWarm = 0x7c5337
  const plaster = 0xf2ead6
  const plasterWarm = 0xe8dcc2
  const stoneA = 0x9aa09a
  const stoneB = 0x828781
  const stoneDark = 0x676b66
  const roofTrim = 0x4b5964

  // Solid 石垣 stone retaining terrace extending deep below the downhill hillside!
  const terrW = w + 2.2
  const terrD = depth + 2.1
  let minGround = terraceY
  for (const cx of [-terrW * 0.5, 0, terrW * 0.5]) {
    for (const cz of [-terrD * 0.5, 0, terrD * 0.5]) {
      const wx = hx + cx * Math.cos(rot) + cz * Math.sin(rot)
      const wz = hz - cx * Math.sin(rot) + cz * Math.cos(rot)
      minGround = Math.min(minGround, hillHeight(wx, wz))
    }
  }
  const baseDepth = Math.max(3.6, terraceY - minGround + 2.4)
  hj.box([0, -baseDepth * 0.5, 0], terrW, baseDepth, terrD, 0, stoneB)
  // Dressed granite coping rim around terrace top
  hj.box([0, -0.06, 0], terrW + 0.18, 0.18, terrD + 0.18, 0, stoneA)

  // Individual staggered ashlar boulders on downhill face (-Z faces SK04/ocean) for authentic 石垣 look
  const courses = Math.min(7, Math.floor(baseDepth / 0.56))
  for (let row = 0; row < courses; row++) {
    const ry = -0.36 - row * 0.56
    const offset = row % 2 === 0 ? 0.35 : -0.15
    for (let sx = -terrW * 0.44 + offset; sx < terrW * 0.46; sx += 0.96) {
      const bw = 0.78 + rand() * 0.16
      const bd = 0.24 + rand() * 0.12
      const col = rand() > 0.55 ? stoneA : rand() > 0.25 ? stoneB : stoneDark
      hj.box([sx, ry, -terrD * 0.5 - bd * 0.32], bw, 0.48, bd, (rand() - 0.5) * 0.04, col)
    }
    for (const side of [-1, 1]) {
      for (let sz = -terrD * 0.42; sz < terrD * 0.44; sz += 1.05) {
        hj.box(
          [side * (terrW * 0.5 + 0.09), ry, sz],
          0.22,
          0.48,
          0.84,
          (rand() - 0.5) * 0.04,
          rand() > 0.5 ? stoneB : stoneDark,
        )
      }
    }
  }

  // Timber & stone threshold foundation
  hj.box([0, 0.22, 0], w + 0.2, 0.44, depth + 0.2, 0, stoneDark)
  hj.box([0, 0.22, -depth * 0.5 - 0.38], 1.65, 0.26, 0.65, 0, stoneA)

  const h1 = 2.65
  const h2 = stories === 2 ? 2.45 : 0
  const totalH = h1 + h2

  // Ground floor: dark vertical cedar wainscoting (腰板) + warm plaster upper wall
  hj.box([0, 0.44 + h1 * 0.5, 0], w, h1, depth, 0, plaster)
  hj.box([0, 0.44 + 0.58, 0], w + 0.08, 1.16, depth + 0.08, 0, cedar)
  // Vertical cedar board battens along front/back wainscoting
  for (let bx = -w * 0.47; bx <= w * 0.47; bx += 0.34) {
    hj.box([bx, 0.44 + 0.58, -depth * 0.5 - 0.055], 0.04, 1.14, 0.03, 0, cedarDark)
  }
  // Timber corner posts & tie beams
  for (const cx of [-w * 0.5, w * 0.5]) {
    for (const cz of [-depth * 0.5, depth * 0.5]) {
      hj.box([cx, 0.44 + totalH * 0.5, cz], 0.19, totalH, 0.19, 0, cedarDark)
    }
  }
  hj.box([0, 0.44 + h1, 0], w + 0.14, 0.16, depth + 0.14, 0, cedarDark)

  // Timber-grid sliding entrance door (格子戸) facing downhill/sea (-Z)
  const doorX = -0.35
  hj.box([doorX, 0.44 + 1.05, -depth * 0.5 - 0.06], 1.65, 2.1, 0.1, 0, cedarDark)
  const doorShoji = new Mesh(trackGeo(d, new BoxGeometry(1.42, 1.88, 0.06)), shojiMat)
  doorShoji.position.set(doorX, 0.44 + 1.06, -depth * 0.5 - 0.08)
  house.add(doorShoji)
  // Fine vertical 格子 kumiko lattice bars across entrance
  for (let lx = -0.58; lx <= 0.58; lx += 0.16) {
    hj.box([doorX + lx, 0.44 + 1.06, -depth * 0.5 - 0.12], 0.024, 1.88, 0.03, 0, cedarDark)
  }

  // Lower projecting entrance eaves + indigo/terracotta noren curtain
  hj.box([0, 0.44 + 2.38, -depth * 0.5 - 0.52], w + 0.65, 0.12, 1.15, 0, cedarDark)
  for (let rx = -w * 0.46; rx <= w * 0.46; rx += 0.55) {
    hj.rod([rx, 0.44 + 2.34, -depth * 0.5], [rx, 0.44 + 2.18, -depth * 0.5 - 1.02], 0.035, cedarWarm)
  }
  const norenTex = trackTex(d, makeNorenTexture(norenBg, '#f4ead2', norenGlyph))
  const norenGeo = trackGeo(d, new PlaneGeometry(1.62, 0.72))
  const norenMat = trackMat(d, new MeshStandardMaterial({ map: norenTex, side: DoubleSide, roughness: 0.9 }))
  const noren = new Mesh(norenGeo, norenMat)
  noren.position.set(doorX, 0.44 + 1.86, -depth * 0.5 - 0.88)
  house.add(noren)
  hj.rod([doorX - 0.86, 0.44 + 2.22, -depth * 0.5 - 0.88], [doorX + 0.86, 0.44 + 2.22, -depth * 0.5 - 0.88], 0.022, 0xcab082)

  // Glowing warm paper entrance lantern (軒提灯)
  const lantGeo = trackGeo(d, new CylinderGeometry(0.11, 0.12, 0.34, 10))
  const lant = new Mesh(lantGeo, warmLanternMat)
  lant.position.set(doorX + 1.08, 0.44 + 1.98, -depth * 0.5 - 0.72)
  house.add(lant)
  hj.rod([doorX + 1.08, 0.44 + 2.36, -depth * 0.5 - 0.72], [doorX + 1.08, 0.44 + 2.15, -depth * 0.5 - 0.72], 0.015, cedarDark)
  const lHalo = new Sprite(haloMat)
  lHalo.position.set(doorX + 1.08, 0.44 + 1.98, -depth * 0.5 - 0.72)
  lHalo.scale.set(2.2, 2.2, 1)
  lHalo.renderOrder = 7
  house.add(lHalo)
  lanternHalos.push(lHalo)

  // Recessed side window + wooden shutters (雨戸)
  const win1 = new Mesh(trackGeo(d, new BoxGeometry(1.25, 0.98, 0.06)), shojiMat)
  win1.position.set(1.65, 0.44 + 1.56, -depth * 0.5 - 0.04)
  house.add(win1)
  hj.box([1.65, 0.44 + 2.09, -depth * 0.5 - 0.08], 1.44, 0.09, 0.14, 0, cedarDark)
  hj.box([1.65, 0.44 + 1.03, -depth * 0.5 - 0.08], 1.44, 0.09, 0.14, 0, cedarDark)
  hj.box([2.44, 0.44 + 1.56, -depth * 0.5 - 0.08], 0.24, 1.02, 0.08, 0, cedarWarm)

  // Potted coastal plant on terrace beside doorway
  hj.rod([-doorX - 1.45, 0.0, -depth * 0.5 - 0.55], [-doorX - 1.45, 0.36, -depth * 0.5 - 0.55], 0.22, 0xa85f42)
  const bushGeo = trackGeo(d, new DodecahedronGeometry(0.32, 0))
  const bush = new Mesh(bushGeo, trackMat(d, new MeshStandardMaterial({ color: 0x3b6f40, roughness: 0.9, flatShading: true })))
  bush.position.set(-doorX - 1.45, 0.56, -depth * 0.5 - 0.55)
  house.add(bush)

  // Optional 2nd floor with warm wooden balcony (縁側)
  if (stories === 2) {
    const y2 = 0.44 + h1
    hj.box([0, y2 + h2 * 0.5, 0], w - 0.12, h2, depth - 0.12, 0, plasterWarm)
    hj.box([0, y2 + 0.42, 0], w - 0.02, 0.84, depth - 0.02, 0, cedar)
    // Projecting wooden balcony facing ocean (-Z)
    hj.box([0, y2 + 0.06, -depth * 0.5 - 0.42], w * 0.82, 0.1, 0.9, 0, cedarWarm)
    hj.box([0, y2 + 0.88, -depth * 0.5 - 0.82], w * 0.82, 0.08, 0.09, 0, cedarDark)
    for (let bx = -w * 0.38; bx <= w * 0.38; bx += 0.42) {
      hj.rod([bx, y2 + 0.1, -depth * 0.5 - 0.82], [bx, y2 + 0.88, -depth * 0.5 - 0.82], 0.028, cedar)
    }
    // 2nd floor glowing shoji windows
    for (const wx of [-1.45, 1.45]) {
      const w2 = new Mesh(trackGeo(d, new BoxGeometry(1.38, 1.12, 0.06)), shojiMat)
      w2.position.set(wx, y2 + 1.25, -depth * 0.5 + 0.03)
      house.add(w2)
      hj.box([wx, y2 + 1.84, -depth * 0.5 - 0.01], 1.56, 0.09, 0.12, 0, cedarDark)
      hj.box([wx, y2 + 0.66, -depth * 0.5 - 0.01], 1.56, 0.09, 0.12, 0, cedarDark)
    }
  }

  // Pitched dark-kawara gabled tiled roof with overhanging timber eaves & rafters
  const roofY = 0.44 + totalH
  const roofW = w + 1.15
  const slopeLen = depth * 0.66 + 0.45
  const pitch = 0.44
  const slopeGeo = trackGeo(d, new BoxGeometry(roofW, 0.14, slopeLen))
  for (const side of [-1, 1]) {
    const slab = new Mesh(slopeGeo, kawaraMat)
    slab.position.set(0, roofY + Math.sin(pitch) * slopeLen * 0.46, side * Math.cos(pitch) * slopeLen * 0.48)
    slab.rotation.x = side * pitch
    slab.castShadow = slab.receiveShadow = true
    house.add(slab)
  }
  // Gable wall infill triangles (stepped plaster + cedar bargeboards)
  for (const side of [-1, 1]) {
    hj.box([side * (w * 0.5 - 0.08), roofY + 0.45, 0], 0.14, 0.9, depth * 0.56, 0, plaster)
    hj.box([side * (w * 0.5 - 0.08), roofY + 0.98, 0], 0.14, 0.55, depth * 0.28, 0, plaster)
  }
  // Heavy kawara ridge beam + ornamental end caps (鬼瓦)
  const ridgeY = roofY + Math.sin(pitch) * slopeLen * 0.94
  hj.box([0, ridgeY + 0.12, 0], roofW + 0.12, 0.24, 0.42, 0, roofTrim)
  for (const side of [-1, 1]) {
    hj.box([side * (roofW * 0.5 + 0.06), ridgeY + 0.24, 0], 0.22, 0.46, 0.52, 0, cedarDark)
  }

  // Timber rafters peeking beneath eaves
  for (let rx = -roofW * 0.46; rx <= roofW * 0.46; rx += 0.68) {
    for (const side of [-1, 1]) {
      hj.rod(
        [rx, roofY + 0.2, side * depth * 0.35],
        [rx, roofY - 0.05, side * (depth * 0.5 + 0.65)],
        0.036,
        cedarDark,
      )
    }
  }

  const built = hj.build(house, `Machiya_Struct_${norenGlyph}`)
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  // Suppress unused param lint warning (we keep j passed for easy shared calls)
  void j
}

// ---------------------------------------------------------------------------
// Summit Coastal Shrine (花見海神社): Myojin Torii + Wooden Haiden Worship Hall
// ---------------------------------------------------------------------------

function buildSummitShrine(
  island: Group,
  j: ReturnType<typeof joinery>,
  kawaraMat: MeshStandardMaterial,
  shojiMat: MeshStandardMaterial,
  warmLanternMat: MeshStandardMaterial,
  haloMat: SpriteMaterial,
  lanternHalos: Sprite[],
  d: Disposables,
) {
  const shrine = new Group()
  shrine.name = 'Hanamigami_Shrine'
  island.add(shrine)

  const vermilion = 0xc93b28
  const vermilionDark = 0xa02a1b
  const charcoal = 0x1d2328
  const cedar = 0x7b5034
  const cedarDark = 0x4b3120
  const cedarLight = 0xa6744c
  const plaster = 0xf2ead6
  const stoneA = 0xb2b5ad
  const stoneDark = 0x626763
  const straw = 0xc8ab6e
  const paper = 0xf9f7f0
  const brass = 0xd6aa4c

  // 1. Curved Vermilion Myojin Torii at (0, 17.55, 1.2)
  const ty = 17.52
  const tz = 1.2
  const pillarHalf = 2.35
  // Dark stone base plinths (根巻き)
  for (const s of [-1, 1]) {
    j.rod([s * pillarHalf, ty - 0.85, tz], [s * pillarHalf, ty + 0.72, tz], 0.34, charcoal)
    j.rod([s * pillarHalf, ty + 0.72, tz], [s * pillarHalf, ty + 5.65, tz], 0.26, vermilion)
    // Slight inward collar
    j.rod([s * pillarHalf, ty + 4.95, tz], [s * pillarHalf, ty + 5.45, tz], 0.285, vermilionDark)
  }
  // Nuki lower crossbeam with black wedges (楔)
  j.box([0, ty + 4.48, tz], 6.2, 0.3, 0.24, 0, vermilion)
  for (const s of [-1, 1]) {
    j.box([s * pillarHalf, ty + 4.48, tz], 0.62, 0.38, 0.32, 0, charcoal)
  }
  // Swept curved kasagi (top beam) & shimaki (under beam) built from 9 arched segments
  const segs = 9
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1) - 0.5 // -0.5 .. +0.5
    const cx = t * 7.1
    const curve = t * t * 1.42 // upward wing tips
    const tilt = Math.atan2(t * 2 * 1.42, 7.1)
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tilt)
    const boxGeo = trackGeo(d, new BoxGeometry(0.92, 0.26, 0.44))
    const shimaki = new Mesh(
      boxGeo,
      trackMat(d, new MeshStandardMaterial({ color: vermilion, roughness: 0.44 })),
    )
    shimaki.position.set(cx, ty + 5.54 + curve, tz)
    shimaki.quaternion.copy(q)
    shimaki.castShadow = true
    shrine.add(shimaki)

    const capGeo = trackGeo(d, new BoxGeometry(0.98, 0.2, 0.56))
    const kasagiCap = new Mesh(
      capGeo,
      trackMat(d, new MeshStandardMaterial({ color: charcoal, roughness: 0.55 })),
    )
    kasagiCap.position.set(cx, ty + 5.76 + curve, tz)
    kasagiCap.quaternion.copy(q)
    kasagiCap.castShadow = true
    shrine.add(kasagiCap)
  }
  // Central shrine plaque (神額): 花見海神社
  const plaqueTex = trackTex(d, makeShrinePlaqueTexture())
  const plaqueGeo = trackGeo(d, new BoxGeometry(0.66, 1.02, 0.14))
  const plaqueMat = trackMat(d, new MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 }))
  const plaque = new Mesh(plaqueGeo, plaqueMat)
  plaque.position.set(0, ty + 5.05, tz - 0.12)
  shrine.add(plaque)

  // Shimenawa straw rope + 4 white folded shide paper zigzags under nuki
  for (let i = 0; i < 10; i++) {
    const t0 = i / 10 - 0.5
    const t1 = (i + 1) / 10 - 0.5
    const x0 = t0 * (pillarHalf * 1.92)
    const x1 = t1 * (pillarHalf * 1.92)
    const sag0 = Math.cos(t0 * Math.PI) * 0.28
    const sag1 = Math.cos(t1 * Math.PI) * 0.28
    j.rod([x0, ty + 4.24 - sag0, tz - 0.14], [x1, ty + 4.24 - sag1, tz - 0.14], 0.068 - Math.abs(t0) * 0.04, straw)
  }
  for (const sx of [-1.25, -0.45, 0.45, 1.25]) {
    j.box([sx, ty + 3.88, tz - 0.16], 0.11, 0.2, 0.02, 0.18, paper)
    j.box([sx + 0.04, ty + 3.71, tz - 0.16], 0.09, 0.18, 0.02, -0.18, paper)
  }

  // 2. Miniature Wooden Haiden Worship Hall behind the Torii at (0, 17.8, 7.6)
  const hy = 17.8
  const hz = 7.6
  const hw = 6.2
  const hd = 4.6
  // Stone plinth grounded solidly into summit plateau
  j.box([0, hy - 0.55, hz], hw + 1.2, 1.85, hd + 1.6, 0, stoneDark)
  j.box([0, hy + 0.34, hz], hw + 1.32, 0.16, hd + 1.72, 0, stoneA)
  // Raised cedar veranda (縁側) + front wooden steps
  j.box([0, hy + 0.62, hz], hw + 0.9, 0.24, hd + 1.2, 0, cedarLight)
  for (let i = 0; i < 4; i++) {
    j.box([0, hy + 0.08 + i * 0.14, hz - hd * 0.5 - 1.2 + i * 0.26], 2.2, 0.16, 0.34, 0, cedar)
  }
  // Veranda posts & red/cedar balustrade
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const rx = s * (1.2 + i * 0.95)
      j.rod([rx, hy + 0.72, hz - hd * 0.5 - 0.5], [rx, hy + 1.38, hz - hd * 0.5 - 0.5], 0.052, cedarDark)
    }
    j.box([s * 2.15, hy + 1.36, hz - hd * 0.5 - 0.5], 2.1, 0.08, 0.1, 0, vermilion)
  }

  // Main wooden hall shell
  j.box([0, hy + 2.12, hz], hw, 2.8, hd, 0, plaster)
  j.box([0, hy + 1.15, hz], hw + 0.08, 0.88, hd + 0.08, 0, cedar)
  for (const cx of [-hw * 0.5, 0, hw * 0.5]) {
    j.box([cx, hy + 2.12, hz - hd * 0.5], 0.19, 2.84, 0.19, 0, cedarDark)
    j.box([cx, hy + 2.12, hz + hd * 0.5], 0.19, 2.84, 0.19, 0, cedarDark)
  }
  // Glowing shoji double sanctuary doors
  const doorMesh = new Mesh(trackGeo(d, new BoxGeometry(1.9, 1.92, 0.08)), shojiMat)
  doorMesh.position.set(0, hy + 1.72, hz - hd * 0.5 - 0.03)
  shrine.add(doorMesh)
  for (let lx = -0.82; lx <= 0.82; lx += 0.27) {
    j.box([lx, hy + 1.72, hz - hd * 0.5 - 0.08], 0.03, 1.92, 0.04, 0, cedarDark)
  }
  // Wooden slatted offering box (賽銭箱)
  j.box([0, hy + 1.06, hz - hd * 0.5 - 0.42], 1.35, 0.72, 0.62, 0, cedarDark)
  for (let sx = -0.55; sx <= 0.55; sx += 0.22) {
    j.box([sx, hy + 1.44, hz - hd * 0.5 - 0.42], 0.08, 0.05, 0.56, 0, cedarLight)
  }
  // Bell (本坪鈴) & braided rope (鈴緒)
  const bellGeo = trackGeo(d, new SphereGeometry(0.16, 10, 8))
  const bellMat = trackMat(d, new MeshStandardMaterial({ color: brass, roughness: 0.28, metalness: 0.72 }))
  const bell = new Mesh(bellGeo, bellMat)
  bell.position.set(0, hy + 2.95, hz - hd * 0.5 - 0.35)
  shrine.add(bell)
  j.rod([0, hy + 2.82, hz - hd * 0.5 - 0.35], [0, hy + 1.48, hz - hd * 0.5 - 0.4], 0.042, paper)

  // Eaves shimenawa & shide
  for (let i = 0; i < 8; i++) {
    const x0 = -1.9 + i * 0.475
    const x1 = x0 + 0.475
    const s0 = Math.cos(((i / 8) - 0.5) * Math.PI) * 0.2
    const s1 = Math.cos((((i + 1) / 8) - 0.5) * Math.PI) * 0.2
    j.rod([x0, hy + 3.22 - s0, hz - hd * 0.5 - 0.55], [x1, hy + 3.22 - s1, hz - hd * 0.5 - 0.55], 0.072, straw)
  }
  for (const sx of [-0.95, 0.95]) {
    j.box([sx, hy + 2.92, hz - hd * 0.5 - 0.58], 0.12, 0.2, 0.02, 0.2, paper)
    j.box([sx + 0.04, hy + 2.75, hz - hd * 0.5 - 0.58], 0.09, 0.18, 0.02, -0.2, paper)
  }

  // Two glowing warm shrine paper lanterns flanking entrance
  const lGeo = trackGeo(d, new CylinderGeometry(0.16, 0.16, 0.48, 12))
  for (const s of [-1, 1]) {
    const lx = s * 1.95
    const lz = hz - hd * 0.5 - 0.56
    const lm = new Mesh(lGeo, warmLanternMat)
    lm.position.set(lx, hy + 2.66, lz)
    shrine.add(lm)
    j.rod([lx, hy + 3.12, lz], [lx, hy + 2.9, lz], 0.018, charcoal)
    const lh = new Sprite(haloMat)
    lh.position.set(lx, hy + 2.66, lz)
    lh.scale.set(2.8, 2.8, 1)
    lh.renderOrder = 7
    shrine.add(lh)
    lanternHalos.push(lh)
  }

  // Swept gabled copper/kawara shrine roof with decorative ridge finials (鰹木)
  const rY = hy + 3.52
  const rW = hw + 1.9
  const sLen = hd * 0.72 + 0.85
  const pitch = 0.46
  const slabGeo = trackGeo(d, new BoxGeometry(rW, 0.16, sLen))
  for (const side of [-1, 1]) {
    const slab = new Mesh(slabGeo, kawaraMat)
    slab.position.set(0, rY + Math.sin(pitch) * sLen * 0.46, hz + side * Math.cos(pitch) * sLen * 0.46)
    slab.rotation.x = side * pitch
    slab.castShadow = slab.receiveShadow = true
    shrine.add(slab)
  }
  const ridgeY = rY + Math.sin(pitch) * sLen * 0.94
  j.box([0, ridgeY + 0.14, hz], rW + 0.18, 0.28, 0.46, 0, charcoal)
  for (const kx of [-2.0, -0.7, 0.7, 2.0]) {
    j.rod([kx, ridgeY + 0.34, hz - 0.32], [kx, ridgeY + 0.34, hz + 0.32], 0.085, brass)
  }
  // Crossed chigi gable finials at ridge ends
  for (const s of [-1, 1]) {
    j.rod([s * (rW * 0.46), ridgeY - 0.2, hz - 0.45], [s * (rW * 0.46), ridgeY + 0.88, hz + 0.45], 0.068, vermilion)
    j.rod([s * (rW * 0.46), ridgeY - 0.2, hz + 0.45], [s * (rW * 0.46), ridgeY + 0.88, hz - 0.45], 0.068, vermilion)
  }
}

// ---------------------------------------------------------------------------
// Public Export 1: buildFlowerHill
// ---------------------------------------------------------------------------

export function buildFlowerHill(haloMat: SpriteMaterial): {
  group: Group
  update(elapsed: number, daylight: number, cameraPos: Vector3, quality: Quality): void
  dispose(): void
} {
  const d = createDisposables()
  const st = stations.find((s) => s.id === 'SK04')
  const group = new Group()
  group.name = 'Archipelago_SK04_HanamigaokaHill'

  if (!st) {
    return { group, update: () => {}, dispose: () => disposeAll(d) }
  }

  group.position.set(st.pos[0], 0, st.pos[2])
  group.rotation.y = st.yaw

  const island = new Group()
  island.position.set(0, 0, ISLAND_LOCAL_Z)
  group.add(island)

  const rand = seededRand(849207)

  // Shared emissive & textured materials from coastalMaterials PBR library
  const kawaraMaps = getKawaraRoofMaps('charcoal')
  const kawaraMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        map: kawaraMaps.map,
        bumpMap: kawaraMaps.bumpMap,
        bumpScale: 0.08,
        roughnessMap: kawaraMaps.roughnessMap,
        roughness: 0.85,
        metalness: 0.14,
      }),
      'solid',
    ),
  )
  const washiMap = getWashiPaperMap()
  const shojiMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: washiMap,
      emissiveMap: washiMap,
      emissive: 0xffba5c,
      emissiveIntensity: 0.22,
      roughness: 0.52,
    }),
  )
  const ishigakiMaps = getIshigakiStoneMaps()
  const ishigakiMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: ishigakiMaps.map,
      bumpMap: ishigakiMaps.bumpMap,
      bumpScale: 0.12,
      roughnessMap: ishigakiMaps.roughnessMap,
      roughness: 0.92,
    }),
  )
  const warmCedarMaps = getWoodPlankMaps('warmCedar')
  const warmCedarMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: warmCedarMaps.map,
      bumpMap: warmCedarMaps.bumpMap,
      bumpScale: 0.06,
      roughnessMap: warmCedarMaps.roughnessMap,
      roughness: 0.86,
    }),
  )
  const warmLanternMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb24c,
      emissiveIntensity: 0.3,
      roughness: 0.35,
    }),
  )
  const lanternHalos: Sprite[] = []

  // 1. High-resolution sculpted organic coastal hill terrain
  const segX = 92
  const segZ = 64
  const sizeX = 88
  const sizeZ = 56
  const terrainGeo = trackGeo(d, new PlaneGeometry(sizeX, sizeZ, segX, segZ))
  terrainGeo.rotateX(-Math.PI / 2)
  const tPos = terrainGeo.attributes.position as BufferAttribute
  for (let i = 0; i < tPos.count; i++) {
    const lx = tPos.getX(i)
    const lz = tPos.getZ(i)
    tPos.setY(i, hillHeight(lx, lz))
  }
  terrainGeo.computeVertexNormals()
  const tNorm = terrainGeo.attributes.normal as BufferAttribute
  const tCol = new Float32Array(tPos.count * 3)
  const cTmp = new Color()
  const cWetRock = new Color(0x424a48)
  const cGranite = new Color(0x8a897d)
  const cCliff = new Color(0x76746b)
  const cMoss = new Color(0x3f6e37)
  const cMeadow = new Color(0x5b8f42)
  const cSunlit = new Color(0x7aa94e)

  for (let i = 0; i < tPos.count; i++) {
    const lx = tPos.getX(i)
    const ly = tPos.getY(i)
    const lz = tPos.getZ(i)
    const ny = tNorm.getY(i)
    const n = fbm2(lx * 0.14, lz * 0.14, 2) * 0.5 + 0.5

    if (ly < 0.7) {
      cTmp.copy(cWetRock).lerp(cGranite, smoothstep(-0.3, 0.7, ly))
    } else if (ly < 2.6) {
      cTmp.copy(cGranite).lerp(cMoss, smoothstep(1.2, 2.6, ly))
    } else if (ly < 12.5) {
      cTmp.copy(cMoss).lerp(cMeadow, smoothstep(3.2, 11.5, ly) * 0.75 + n * 0.25)
    } else {
      cTmp.copy(cMeadow).lerp(cSunlit, smoothstep(12.5, 19.2, ly) * 0.8 + n * 0.2)
    }
    // Blend exposed granite on steep cliff faces
    const cliffBlend = 1 - smoothstep(0.62, 0.82, ny)
    if (ly > 0.4) cTmp.lerp(cCliff, cliffBlend * 0.82)

    tCol[i * 3] = cTmp.r
    tCol[i * 3 + 1] = cTmp.g
    tCol[i * 3 + 2] = cTmp.b
  }
  terrainGeo.setAttribute('color', new BufferAttribute(tCol, 3))
  const terrainMat = trackMat(
    d,
    makeWorldPatinaMaterial('stone', 0xffffff, { roughness: 0.93, vertexColors: true, wetHeight: 0.55 }),
  )
  const terrain = new Mesh(terrainGeo, terrainMat)
  terrain.receiveShadow = true
  terrain.castShadow = true
  island.add(terrain)

  // Grounded faceted coastal granite rock clusters & reef ledges
  const rockGeo = makeDisplacedRockGeo(d, 3.1, 1, 0.68)
  const rockMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, flatShading: true }))
  const rockCount = 46
  const rockInst = new InstancedMesh(rockGeo, rockMat, rockCount)
  const m4 = new Matrix4()
  const v3 = new Vector3()
  const rCol = new Color()
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (rand() - 0.5) * 0.22
    const rx = 31 + rand() * 8
    const rz = 20.5 + rand() * 4.5
    let lx = Math.cos(a) * rx
    let lz = Math.sin(a) * rz
    // Keep front staircase boardwalk landing open
    if (Math.abs(lx) < 4.8 && lz < -18) lx += lx >= 0 ? 5.2 : -5.2
    lz = Math.max(-25.8, Math.min(25.2, lz))
    const hy = hillHeight(lx, lz)
    const sy = 0.85 + rand() * 1.55
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(1.55 + rand() * 2.5, sy, 1.35 + rand() * 2.1))
    m4.setPosition(lx, Math.max(-0.7, hy - sy * 0.55), lz)
    rockInst.setMatrixAt(i, m4)
    const isWet = hy < 0.7
    rCol.setHex(isWet ? 0x48504e : 0x767a73).offsetHSL(0, 0, (rand() - 0.5) * 0.09)
    rockInst.setColorAt(i, rCol)
  }
  rockInst.instanceMatrix.needsUpdate = true
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true
  rockInst.receiveShadow = true
  rockInst.castShadow = true
  island.add(rockInst)

  // 2. Continuous grounded stone staircase, cedar handrails, & stone lanterns (石灯籠)
  const j = joinery()
  // Solid landing pier connecting directly to SK04 boardwalk edge (SK04-local z ≈ 9.7 => island lz = -26.8)
  j.box([0, -0.95, -27.2], 4.2, 3.1, 2.8, 0, 0x7a7f79)
  j.box([0, 0.56, -27.2], 4.4, 0.16, 3.0, 0, 0xb6b8b0)

  const stepCount = 38
  let prevPostL: [number, number, number] | null = null
  let prevPostR: [number, number, number] | null = null
  for (let i = 0; i <= stepCount; i++) {
    const t = i / stepCount
    const p = stairPoint(t)
    const pNext = stairPoint(Math.min(1, t + 0.02))
    const yaw = Math.atan2(pNext.x - p.x, pNext.z - p.z)
    const gY = hillHeight(p.x, p.z)
    const baseDepth = Math.max(2.1, p.y - gY + 1.8)
    const stepW = t < 0.12 || t > 0.9 ? 3.5 : 3.0

    // Solid grounded riser extending deep into terrain (ZERO floating steps!)
    j.box([p.x, p.y - baseDepth * 0.5, p.z], stepW, baseDepth, 1.05, yaw, i % 2 ? 0x868a82 : 0x7c8078)
    // Bullnose dressed granite tread cap
    j.box([p.x, p.y + 0.04, p.z], stepW + 0.16, 0.14, 1.12, yaw, i % 2 ? 0xbabcb4 : 0xa8aca4)

    // Low flanking stone cheek kerbs
    const nx = Math.cos(yaw)
    const nz = -Math.sin(yaw)
    for (const s of [-1, 1]) {
      const kx = p.x + nx * s * (stepW * 0.5 + 0.16)
      const kz = p.z + nz * s * (stepW * 0.5 + 0.16)
      j.box([kx, p.y + 0.16, kz], 0.24, 0.42, 1.08, yaw, 0x70746c)
    }

    // Rustic cedar handrails along stair climb
    if (i % 4 === 0 && i >= 2 && i <= stepCount - 2) {
      const rOff = stepW * 0.5 + 0.16
      const postL: [number, number, number] = [p.x - nx * rOff, p.y + 0.96, p.z - nz * rOff]
      const postR: [number, number, number] = [p.x + nx * rOff, p.y + 0.96, p.z + nz * rOff]
      j.rod([postL[0], p.y + 0.2, postL[2]], postL, 0.052, 0x4f3524)
      j.rod([postR[0], p.y + 0.2, postR[2]], postR, 0.052, 0x4f3524)
      if (prevPostL && prevPostR) {
        j.rod(prevPostL, postL, 0.044, 0x7a5136)
        j.rod(prevPostR, postR, 0.044, 0x7a5136)
        // Warm handrail string-light bulbs along stair climb at dusk/night
        for (const [a, b] of [[prevPostL, postL], [prevPostR, postR]]) {
          const bulb = new Mesh(trackGeo(d, new SphereGeometry(0.068, 7, 6)), warmLanternMat)
          bulb.position.set((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 - 0.06, (a[2] + b[2]) * 0.5)
          island.add(bulb)
        }
      }
      prevPostL = postL
      prevPostR = postR
    }

    // Carved Japanese stone lanterns (石灯籠) flanking key stair intervals
    if (i === 1 || i === 12 || i === 23 || i === 33 || i === 38) {
      const lOff = stepW * 0.5 + 0.85
      for (const s of [-1, 1]) {
        const lx = p.x + nx * s * lOff
        const lz = p.z + nz * s * lOff
        const ly = Math.max(p.y - 0.1, hillHeight(lx, lz))
        addStoneLantern(island, j, lx, ly, lz, haloMat, warmLanternMat, lanternHalos, d, i === 38 ? 1.15 : 0.96)
      }
    }
  }

  // Stepping stone branch paths connecting each cottage terrace to the staircase
  for (const h of HOUSE_SPECS) {
    const start = new Vector3(h.x, hillHeight(h.x, h.z), h.z + (h.z < -8 ? 2.4 : 0))
    const end = stairPoint(h.x < -10 ? 0.55 : h.x < 0 ? 0.72 : 0.58)
    for (let s = 1; s <= 5; s++) {
      const t = s / 6
      const px = lerp(start.x, end.x, t)
      const pz = lerp(start.z, end.z, t)
      const py = Math.max(hillHeight(px, pz), lerp(start.y, end.y, t) - 0.15)
      j.box([px, py - 0.45, pz], 0.95, 1.0, 0.82, rand() * 0.4, 0x9fa39b)
    }
  }

  // 3. 3 Authentic Terraced Japanese Machiya Cottages with solid 石垣 retaining walls
  const signs: FramedSign[] = []
  HOUSE_SPECS.forEach((spec, hi) => {
    buildMachiyaCottage(
      island,
      j,
      spec,
      hillHeight(spec.x, spec.z),
      kawaraMat,
      shojiMat,
      warmLanternMat,
      haloMat,
      lanternHalos,
      d,
      rand,
      signs,
      hi % 2 === 0 ? 'enamel-local-miso' : 'enamel-ramune',
      hi % 2 === 0 ? 'enamel-ramune' : 'enamel-local-miso',
    )
  })

  // Backlit glass poster case beside lower staircase entrance (poster-hanami-hill)
  {
    const sp = stairPoint(0.07)
    const spn = stairPoint(0.09)
    const yaw = Math.atan2(spn.x - sp.x, spn.z - sp.z)
    const cx = sp.x + Math.cos(yaw) * 3.3
    const cz = sp.z - Math.sin(yaw) * 3.3
    const cy = Math.max(sp.y, hillHeight(cx, cz))
    for (const s of [-1, 1]) {
      j.rod([cx + s * 0.5, cy - 0.35, cz], [cx + s * 0.5, cy + 1.78, cz - 0.02], 0.045, 0x5c3c26)
    }
    const gc = buildFramedSign({ id: 'poster-hanami-hill', width: 0.88, style: 'glassCase', backlit: true })
    gc.group.position.set(cx, cy + 1.2, cz - 0.1)
    gc.group.rotation.y = Math.PI
    island.add(gc.group)
    signs.push(gc)
  }

  // Foot-of-hill platform-entrance safety post (safety-yellow-line) on SK04 landing
  {
    const sf = buildFramedSign({ id: 'safety-yellow-line', width: 0.78, style: 'safetyPost' })
    sf.group.position.set(2.05, 0.64, 8.3)
    sf.group.rotation.y = Math.PI
    group.add(sf.group)
    signs.push(sf)
  }

  // Matcha-dango A-frame beside the tea seats
  {
    const ax = -8.4
    const az = -19.2
    const af = buildFramedSign({ id: 'shop-matcha-dango', width: 0.64, style: 'shopAFrame' })
    af.group.position.set(ax, hillHeight(ax, az), az)
    af.group.rotation.y = Math.PI + 0.15
    island.add(af.group)
    signs.push(af)
  }

  // 4. Summit Coastal Shrine (花見海神社)
  buildSummitShrine(island, j, kawaraMat, shojiMat, warmLanternMat, haloMat, lanternHalos, d)

  // 4b. Wave 4 SK04 Surroundings: Wind-Chime Arched Pergola (風鈴回廊),
  //     Nebukawa Terraced Mikan Orchard (みかん段々畑), Seaward Reef Spit & Tide-Pool Cape,
  //     and Foot-of-Hill Retro Japanese Bus Stop (花見ヶ丘バス停)
  const chimePivots: { pivot: Group; phase: number }[] = []

  // --- Wind-Chime Arched Pergola Walk (風鈴回廊) spanning lower staircase entrance ---
  const chimeGeo = trackGeo(d, new SphereGeometry(0.165, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.74))
  const tanzakuGeo = trackGeo(d, new PlaneGeometry(0.13, 0.5))
  const stringBulbGeo = trackGeo(d, new SphereGeometry(0.085, 8, 6))
  const chimeColors = [0x38c6f4, 0xff5a5a, 0xff9ec2, 0x3ed992, 0xffbe2e, 0x9b7af5]
  const tanzakuColors = [0xf03c2e, 0x3aa6f0, 0xffcc2a, 0xfff8ec]
  const archCount = 5
  const archPts: { p: Vector3; nx: number; nz: number }[] = []
  for (let i = 0; i < archCount; i++) {
    const t = 0.03 + (i / (archCount - 1)) * 0.19
    const p = stairPoint(t)
    const pNext = stairPoint(Math.min(1, t + 0.02))
    const yaw = Math.atan2(pNext.x - p.x, pNext.z - p.z)
    const nx = Math.cos(yaw)
    const nz = -Math.sin(yaw)
    archPts.push({ p, nx, nz })
    const halfW = 1.92
    const postH = 2.95
    // Twin cedar posts grounded into stair kerbs
    for (const s of [-1, 1]) {
      const px = p.x + nx * s * halfW
      const pz = p.z + nz * s * halfW
      j.rod([px, p.y - 0.25, pz], [px, p.y + postH, pz], 0.085, 0x5a3b28)
      j.box([px, p.y + 0.15, pz], 0.26, 0.32, 0.26, yaw, 0x767a72)
    }
    // Curved cedar arch ribs & cross lintel
    const segs = 6
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI
      const a1 = ((k + 1) / segs) * Math.PI
      const x0 = p.x + nx * Math.cos(a0) * halfW
      const z0 = p.z + nz * Math.cos(a0) * halfW
      const y0 = p.y + postH + Math.sin(a0) * 0.72
      const x1 = p.x + nx * Math.cos(a1) * halfW
      const z1 = p.z + nz * Math.cos(a1) * halfW
      const y1 = p.y + postH + Math.sin(a1) * 0.72
      j.rod([x0, y0, z0], [x1, y1, z1], 0.068, 0x7c5337)
    }
    j.rod(
      [p.x - nx * (halfW + 0.2), p.y + postH, p.z - nz * (halfW + 0.2)],
      [p.x + nx * (halfW + 0.2), p.y + postH, p.z + nz * (halfW + 0.2)],
      0.058,
      0x4e3422,
    )
  }
  // Longitudinal pergola rails + 24 swaying glass wind-chimes + warm string lights
  let chimeIdx = 0
  for (let i = 0; i < archPts.length - 1; i++) {
    const a = archPts[i]
    const b = archPts[i + 1]
    for (const s of [-1, 0, 1]) {
      const off = s * 1.12
      const yOff = s === 0 ? 3.65 : 3.22
      j.rod(
        [a.p.x + a.nx * off, a.p.y + yOff, a.p.z + a.nz * off],
        [b.p.x + b.nx * off, b.p.y + yOff, b.p.z + b.nz * off],
        0.042,
        0x6e482e,
      )
      // 2 wind-chimes per longitudinal span (3 * 2 * 4 = 24 wind-chimes!)
      for (const f of [0.32, 0.72]) {
        const cx = lerp(a.p.x + a.nx * off, b.p.x + b.nx * off, f)
        const cz = lerp(a.p.z + a.nz * off, b.p.z + b.nz * off, f)
        const cy = lerp(a.p.y + yOff, b.p.y + yOff, f) - 0.14
        const pivot = new Group()
        pivot.position.set(cx, cy, cz)
        const glassMat = trackMat(
          d,
          new MeshStandardMaterial({
            color: chimeColors[chimeIdx % chimeColors.length],
            emissive: chimeColors[chimeIdx % chimeColors.length],
            emissiveIntensity: 0.28,
            transparent: true,
            opacity: 0.86,
            roughness: 0.12,
            metalness: 0.12,
          }),
        )
        const bell = new Mesh(chimeGeo, glassMat)
        bell.position.y = -0.2
        pivot.add(bell)
        const slipMat = trackMat(
          d,
          new MeshStandardMaterial({
            color: tanzakuColors[chimeIdx % tanzakuColors.length],
            emissive: tanzakuColors[chimeIdx % tanzakuColors.length],
            emissiveIntensity: 0.14,
            side: DoubleSide,
            roughness: 0.7,
          }),
        )
        const slip = new Mesh(tanzakuGeo, slipMat)
        slip.position.y = -0.58
        pivot.add(slip)
        island.add(pivot)
        chimePivots.push({ pivot, phase: chimeIdx * 0.73 })
        chimeIdx++
      }
      // Warm dusk/night string lights
      if (s !== 0) {
        const bx = lerp(a.p.x + a.nx * off, b.p.x + b.nx * off, 0.5)
        const bz = lerp(a.p.z + a.nz * off, b.p.z + b.nz * off, 0.5)
        const by = lerp(a.p.y + yOff, b.p.y + yOff, 0.5) - 0.12
        const bulb = new Mesh(stringBulbGeo, warmLanternMat)
        bulb.position.set(bx, by, bz)
        island.add(bulb)
      }
    }
  }

  // --- Nebukawa Terraced Citrus / Mikan Orchard (みかん段々畑) on eastern flank ---
  const mikanLeafBatch: TreeCanopyBatch = { matrices: [], colors: [] }
  const mikanFruitMatrices: Matrix4[] = []
  const m4Tmp = new Matrix4()
  const v3Tmp = new Vector3()
  // Low stone terrace retaining curbs
  for (let i = 0; i < 6; i++) {
    const cx = 16.5 + i * 1.9
    const cz1 = -13.5 + Math.sin(i * 0.45) * 0.8
    const cy1 = hillHeight(cx, cz1)
    j.box([cx, cy1 - 0.25, cz1], 2.0, 0.95, 0.48, 0.18, 0x868a82)
    const cz2 = -6.8 + Math.sin(i * 0.45) * 0.8
    const cy2 = hillHeight(cx, cz2)
    j.box([cx, cy2 - 0.25, cz2], 2.0, 0.95, 0.48, 0.15, 0x7d8179)
  }
  const mikanSpots: [number, number][] = [
    [17.5, -14.8], [20.5, -14.2], [23.5, -13.6], [26.2, -12.6],
    [17.2, -9.8], [20.2, -9.4], [23.2, -8.8], [25.8, -8.0],
    [19.2, -5.2], [22.6, -4.6],
  ]
  const mikanGreens = [0x2f5e2c, 0x3b7333, 0x4c873b]
  for (let i = 0; i < mikanSpots.length; i++) {
    const [mx, mz] = mikanSpots[i]
    const my = hillHeight(mx, mz)
    const sc = 0.82 + rand() * 0.28
    j.rod([mx, my - 0.4, mz], [mx, my + 1.5 * sc, mz], 0.13 * sc, 0x52392b)
    // Lush rounded leafy citrus crown (4 lobes)
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + rand() * 0.5
      const r = l === 0 ? 0 : 0.42 * sc
      const lx = mx + Math.cos(a) * r
      const ly = my + (1.75 + (l === 0 ? 0.35 : rand() * 0.18)) * sc
      const lz = mz + Math.sin(a) * r
      const m = new Matrix4()
      m.makeScale(0.95 * sc, 0.78 * sc, 0.92 * sc)
      m.setPosition(lx, ly, lz)
      mikanLeafBatch.matrices.push(m)
      mikanLeafBatch.colors.push(new Color(mikanGreens[(i + l) % mikanGreens.length]))
    }
    // Bright orange mikan fruits dotting canopy outer rim
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2 + rand() * 0.4
      const fr = (0.72 + rand() * 0.28) * sc
      m4Tmp.makeScale(1, 0.88, 1)
      m4Tmp.setPosition(
        mx + Math.cos(fa) * fr,
        my + (1.55 + rand() * 0.65) * sc,
        mz + Math.sin(fa) * fr,
      )
      mikanFruitMatrices.push(m4Tmp.clone())
    }
  }
  const mikanLeafGeo = makeOrganicLobeGeo(d, 11.3, 0.78)
  const mikanLeafMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }))
  const mikanLeafInst = new InstancedMesh(mikanLeafGeo, mikanLeafMat, mikanLeafBatch.matrices.length)
  for (let i = 0; i < mikanLeafBatch.matrices.length; i++) {
    mikanLeafInst.setMatrixAt(i, mikanLeafBatch.matrices[i])
    mikanLeafInst.setColorAt(i, mikanLeafBatch.colors[i])
  }
  mikanLeafInst.instanceMatrix.needsUpdate = true
  if (mikanLeafInst.instanceColor) mikanLeafInst.instanceColor.needsUpdate = true
  island.add(mikanLeafInst)

  const mikanFruitGeo = trackGeo(d, new SphereGeometry(0.11, 7, 6))
  const mikanFruitMat = trackMat(d, new MeshStandardMaterial({ color: 0xf47b1e, roughness: 0.48 }))
  const mikanFruitInst = new InstancedMesh(mikanFruitGeo, mikanFruitMat, mikanFruitMatrices.length)
  for (let i = 0; i < mikanFruitMatrices.length; i++) {
    mikanFruitInst.setMatrixAt(i, mikanFruitMatrices[i])
  }
  mikanFruitInst.instanceMatrix.needsUpdate = true
  island.add(mikanFruitInst)

  // Quaint wooden orchard tool shed & stacked wooden harvest crates
  const shedX = 25.0
  const shedZ = -10.8
  const shedY = hillHeight(shedX, shedZ)
  j.box([shedX, shedY - 0.5, shedZ], 2.8, 1.5, 2.4, -0.22, 0x7c8078)
  j.box([shedX, shedY + 1.15, shedZ], 2.4, 1.9, 2.0, -0.22, 0x855a3b)
  j.box([shedX, shedY + 2.22, shedZ], 2.9, 0.2, 2.5, -0.22, 0x36434e)
  j.box([shedX, shedY + 2.48, shedZ], 2.6, 0.34, 1.4, -0.22, 0x2c3740)
  for (const [cx, cz, cyOff] of [[23.2, -11.6, 0.2], [23.8, -11.4, 0.2], [23.4, -11.5, 0.58]]) {
    j.box([cx, hillHeight(cx, cz) + cyOff, cz], 0.52, 0.36, 0.44, 0.15, 0xb88958)
  }

  // --- Foot-of-Hill Retro Japanese Bus Stop (花見ヶ丘バス停) ---
  const bsX = 4.2
  const bsZ = -26.2
  const bsY = Math.max(0.56, hillHeight(bsX, bsZ))
  // Concrete plinth base
  j.box([bsX, bsY - 0.45, bsZ], 1.6, 1.1, 1.6, 0, 0x8c9088)
  // Round metal bus-stop pole + sign disc
  j.rod([bsX, bsY + 0.05, bsZ], [bsX, bsY + 2.45, bsZ], 0.048, 0x2f5f86)
  const busTex = trackTex(d, makeBusStopSignTexture())
  const busDiscGeo = trackGeo(d, new CylinderGeometry(0.36, 0.36, 0.06, 20))
  busDiscGeo.rotateX(Math.PI / 2)
  const busDisc = new Mesh(busDiscGeo, trackMat(d, new MeshStandardMaterial({ map: busTex, roughness: 0.4 })))
  busDisc.position.set(bsX, bsY + 2.45, bsZ)
  island.add(busDisc)
  // Tiny weathered timber waiting bench beside bus stop
  j.box([bsX + 1.15, bsY + 0.44, bsZ + 0.15], 1.55, 0.09, 0.46, 0, 0xb68658)
  j.box([bsX + 0.58, bsY + 0.2, bsZ + 0.15], 0.12, 0.44, 0.4, 0, 0x4b3120)
  j.box([bsX + 1.72, bsY + 0.2, bsZ + 0.15], 0.12, 0.44, 0.4, 0, 0x4b3120)
  // Seaside scenic panorama plaque
  const scX = -3.8
  const scZ = -25.8
  const scY = Math.max(0.56, hillHeight(scX, scZ))
  j.box([scX, scY - 0.45, scZ], 1.6, 1.1, 1.2, 0, 0x868a82)
  j.rod([scX - 0.52, scY + 0.05, scZ], [scX - 0.52, scY + 1.55, scZ], 0.048, 0x5c3e2b)
  j.rod([scX + 0.52, scY + 0.05, scZ], [scX + 0.52, scY + 1.55, scZ], 0.048, 0x5c3e2b)
  const scenicTex = trackTex(d, makeScenicPlaqueTexture())
  const scenicPanel = new Mesh(
    trackGeo(d, new BoxGeometry(1.38, 0.84, 0.08)),
    trackMat(d, new MeshStandardMaterial({ map: scenicTex, roughness: 0.45 })),
  )
  scenicPanel.position.set(scX, scY + 1.48, scZ)
  island.add(scenicPanel)

  // --- Seaward Reef Spit & Tide-Pool Viewing Cape across northern channel ---
  // Positioned in `group` local coords (SK04 origin [-22, 0, 198.66], yaw = Math.PI):
  // world x ∈ [-46, -6], z ∈ [208, 224] => SK04-local x ∈ [-16, +24], z ∈ [-25.34, -9.34]
  const cape = new Group()
  cape.name = 'SK04_SeawardReefCape'
  group.add(cape)
  const cj = joinery()
  const capeSakuraBatch: TreeCanopyBatch = { matrices: [], colors: [] }
  const capeSprays: Matrix4[] = []
  const capeRockGeo = makeDisplacedRockGeo(d, 15.2, 1, 0.68)
  const capeRockMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true }))
  const capeRockDefs: [number, number, number, number, number][] = [
    [-4.0, -16.5, 4.8, 2.2, 0x626864],
    [-9.5, -18.2, 3.6, 1.4, 0x4c5452],
    [2.5, -15.2, 3.4, 1.1, 0x49514f],
    [10.2, -17.8, 4.6, 2.4, 0x6b706a],
    [15.8, -19.5, 3.2, 1.3, 0x4c5452],
    [8.2, -13.2, 2.8, 0.95, 0x454d4b],
    [-1.2, -20.6, 2.9, 1.0, 0x474f4d],
    [12.5, -21.2, 3.4, 1.2, 0x565c58],
  ]
  const capeRockInst = new InstancedMesh(capeRockGeo, capeRockMat, capeRockDefs.length)
  const crCol = new Color()
  for (let i = 0; i < capeRockDefs.length; i++) {
    const [rx, rz, rad, h, hex] = capeRockDefs[i]
    m4Tmp.makeRotationY(rand() * Math.PI * 2)
    m4Tmp.scale(v3Tmp.set(rad, h, rad * 0.85))
    m4Tmp.setPosition(rx, h * 0.22 - 0.55, rz)
    capeRockInst.setMatrixAt(i, m4Tmp)
    capeRockInst.setColorAt(i, crCol.setHex(hex))
  }
  capeRockInst.instanceMatrix.needsUpdate = true
  if (capeRockInst.instanceColor) capeRockInst.instanceColor.needsUpdate = true
  capeRockInst.receiveShadow = capeRockInst.castShadow = true
  cape.add(capeRockInst)

  // Arched timber tide-pool footbridge connecting the two main reef outcrops
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const bx = lerp(-2.2, 9.2, t)
    const bz = lerp(-16.6, -17.5, t)
    const by = 0.95 + Math.sin(t * Math.PI) * 1.15
    cj.box([bx, by, bz], 0.88, 0.12, 1.85, 0.08, i % 2 ? 0x9b6d47 : 0x8a5f3d)
    if (i % 3 === 0) {
      cj.rod([bx, -1.6, bz - 0.78], [bx, by + 0.95, bz - 0.78], 0.058, 0x4b3120)
      cj.rod([bx, -1.6, bz + 0.78], [bx, by + 0.95, bz + 0.78], 0.058, 0x4b3120)
    }
    if (i > 0) {
      const pt = (i - 1) / 12
      const px = lerp(-2.2, 9.2, pt)
      const pz = lerp(-16.6, -17.5, pt)
      const py = 0.95 + Math.sin(pt * Math.PI) * 1.15
      cj.rod([px, py + 0.92, pz - 0.78], [bx, by + 0.92, bz - 0.78], 0.044, 0x764f33)
      cj.rod([px, py + 0.92, pz + 0.78], [bx, by + 0.92, bz + 0.78], 0.044, 0x764f33)
    }
  }
  // Small timber viewing deck on east reef outcrop
  cj.box([10.4, 1.12, -17.6], 3.8, 0.14, 3.4, 0.12, 0x986b45)
  cj.rod([10.4, -1.2, -17.6], [10.4, 1.1, -17.6], 0.2, 0x453227)

  // Solitary blooming cliff-sakura perched on west reef rock
  addSakuraTree(cj, capeSakuraBatch, capeSprays, -4.4, 1.25, -16.6, 0.92, rand)
  // Warm crimson coastal lantern post on east viewing deck
  cj.rod([11.8, 1.12, -18.8], [11.8, 3.85, -18.8], 0.072, 0xb83526)
  cj.box([11.8, 3.92, -18.8], 0.42, 0.1, 0.42, 0, 0x2a3136)
  const cLamp = new Mesh(trackGeo(d, new CylinderGeometry(0.14, 0.14, 0.34, 10)), warmLanternMat)
  cLamp.position.set(11.8, 3.66, -18.8)
  cape.add(cLamp)
  const cHalo = new Sprite(haloMat)
  cHalo.position.set(11.8, 3.66, -18.8)
  cHalo.scale.set(3.2, 3.2, 1)
  cHalo.renderOrder = 7
  cape.add(cHalo)
  lanternHalos.push(cHalo)

  const capeBuilt = cj.build(cape, 'SK04_ReefCape_Struct')
  trackGeo(d, capeBuilt.geometry)
  if (capeBuilt.material instanceof Material) trackMat(d, capeBuilt.material)

  const capeSakGeo = makeSoftSakuraPuffGeo(d, 3.7, 0.72)
  const capeSakMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({ color: 0xffffff, map: getSakuraBlossomMap(), roughness: 0.78, flatShading: false }),
      'sakura',
    ),
  )
  const capeSakInst = new InstancedMesh(capeSakGeo, capeSakMat, capeSakuraBatch.matrices.length)
  for (let i = 0; i < capeSakuraBatch.matrices.length; i++) {
    capeSakInst.setMatrixAt(i, capeSakuraBatch.matrices[i])
    capeSakInst.setColorAt(i, capeSakuraBatch.colors[i])
  }
  capeSakInst.instanceMatrix.needsUpdate = true
  if (capeSakInst.instanceColor) capeSakInst.instanceColor.needsUpdate = true
  capeSakInst.castShadow = capeSakInst.receiveShadow = true
  cape.add(capeSakInst)

  // Alpha-cutout painted sakura petal spray billboards for dreamy cliff-sakura edges
  const sharedSprayTex = trackTex(d, makeSakuraSprayTexture())
  const sharedSprayGeo = trackGeo(d, new PlaneGeometry(1, 1))
  const sharedSprayMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: sharedSprayTex,
      alphaTest: 0.32,
      side: DoubleSide,
      roughness: 0.76,
    }),
  )
  const capeSprayInst = new InstancedMesh(sharedSprayGeo, sharedSprayMat, capeSprays.length)
  for (let i = 0; i < capeSprays.length; i++) {
    capeSprayInst.setMatrixAt(i, capeSprays[i])
  }
  capeSprayInst.instanceMatrix.needsUpdate = true
  cape.add(capeSprayInst)

  // 5. Lush Organic Multi-Clump Sakura & Windswept Coastal Pines (ZERO Cubes!)
  const sakuraBatch: TreeCanopyBatch = { matrices: [], colors: [] }
  const pineBatch: TreeCanopyBatch = { matrices: [], colors: [] }
  const sprayMatrices: Matrix4[] = []

  const sakuraSpots: [number, number, number][] = [
    [-22.5, -14.5, 1.12],
    [-19.5, 3.8, 1.18],
    [-11.5, 11.8, 1.15],
    [-6.2, -16.8, 0.96],
    [7.8, -14.8, 1.08],
    [17.5, 2.2, 1.15],
    [11.2, 12.2, 1.08],
    [22.5, -8.5, 0.98],
    [-3.8, 14.5, 1.05],
    [4.6, 15.2, 1.02],
  ]
  for (const [tx, tz, sc] of sakuraSpots) {
    addSakuraTree(j, sakuraBatch, sprayMatrices, tx, hillHeight(tx, tz), tz, sc, rand)
  }

  const pineSpots: [number, number, number, number][] = [
    [-26.2, -4.5, 1.18, 0.3],
    [-24.8, 9.2, 1.05, 0.6],
    [-16.2, 15.4, 1.12, 0.8],
    [-13.5, -18.5, 0.92, -0.2],
    [-2.5, -19.2, 0.95, 0.2],
    [10.2, -18.8, 0.94, 2.6],
    [21.8, -15.5, 1.08, 2.9],
    [26.4, -3.5, 1.2, 3.1],
    [24.2, 8.6, 1.08, 2.7],
    [16.8, 15.2, 1.05, 2.3],
    [0.5, 18.8, 1.12, 1.8],
    [-9.5, 18.2, 0.96, 1.1],
  ]
  for (const [tx, tz, sc, wy] of pineSpots) {
    addCoastalPine(j, pineBatch, tx, hillHeight(tx, tz), tz, sc, wy, rand)
  }

  // 4c. Wave 6 SK04 Signature Vistas:
  //     1) 花见野点茶屋 (花見茶屋 · 野点席): 3 vermilion oiled-paper umbrellas, red-felt benches, matcha & dango
  //     2) 风铃花手水舍 (風鈴花手水舎): cedar pavilion, 12 swaying chimes, mossy stone basin, floating sakura & live spout
  //     3) 四季彩虹花田: 4 pastel InstancedMesh flower ribbons (菜の花 / ネモフィラ / ラベンダー / 波斯菊) + split-rail fences

  // --- 1) 花見茶屋 · 野点席 (3 vermilion 野点傘 + 毛氈床几 + matcha/dango + warm paper lantern) ---
  const umbrellaGeo = trackGeo(d, new ConeGeometry(1.52, 0.44, 22, 1, true))
  const umbrellaMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xc92c24, roughness: 0.62, side: DoubleSide }),
  )
  const feltMat = trackMat(d, new MeshStandardMaterial({ color: 0xb81f24, roughness: 0.92 }))
  const teaBowlGeo = trackGeo(d, new CylinderGeometry(0.11, 0.075, 0.1, 10))
  const teaBowlMat = trackMat(d, new MeshStandardMaterial({ color: 0x3b4a42, roughness: 0.35 }))
  const matchaGeo = trackGeo(d, new CylinderGeometry(0.095, 0.095, 0.015, 10))
  const matchaMat = trackMat(d, new MeshStandardMaterial({ color: 0x5c9c44, roughness: 0.5 }))
  const dangoGeo = trackGeo(d, new SphereGeometry(0.042, 8, 6))
  const dangoColors = [0xf7a6be, 0xfff8f0, 0x73b058]
  const dangoMats = dangoColors.map((hex) => trackMat(d, new MeshStandardMaterial({ color: hex, roughness: 0.55 })))

  const teaSpots: [number, number, number][] = [
    [-9.8, -16.8, 0.16],
    [-6.6, -15.4, -0.08],
    [-12.8, -14.8, 0.28],
  ]
  for (let i = 0; i < teaSpots.length; i++) {
    const [tx, tz, rot] = teaSpots[i]
    const ty = Math.max(2.0, hillHeight(tx, tz))
    const tg = new Group()
    tg.position.set(tx, ty, tz)
    tg.rotation.y = rot
    island.add(tg)

    // Grounded 石垣 stone masonry retaining wall + warm cedar framed tea deck
    const stoneBase = new Mesh(trackGeo(d, new BoxGeometry(3.55, 1.5, 2.55)), ishigakiMat)
    stoneBase.position.set(0, -0.74, 0)
    stoneBase.receiveShadow = stoneBase.castShadow = true
    tg.add(stoneBase)
    const cedarDeck = new Mesh(trackGeo(d, new BoxGeometry(3.68, 0.14, 2.68)), warmCedarMat)
    cedarDeck.position.set(0, 0.02, 0)
    cedarDeck.receiveShadow = cedarDeck.castShadow = true
    tg.add(cedarDeck)
    // Bamboo privacy fence (竹垣) along downhill side
    for (let f = -1.5; f <= 1.5; f += 0.35) {
      const bPost = new Mesh(
        trackGeo(d, new CylinderGeometry(0.028, 0.032, 0.72, 6)),
        trackMat(d, new MeshStandardMaterial({ color: 0x8ea352, roughness: 0.7 })),
      )
      bPost.position.set(f, 0.42, -1.24)
      tg.add(bPost)
    }
    // Curving 飛び石 stepping stones linking tea deck to main stone staircase
    for (let s = 1; s <= 3; s++) {
      const sx = lerp(tx, 1.2, s * 0.14)
      const sz = lerp(tz, -18.5, s * 0.18)
      const sy = Math.max(1.2, hillHeight(sx, sz))
      j.box([sx, sy - 0.12, sz], 0.65, 0.32, 0.56, rand() * 0.6, 0x9aa096)
    }

    // Tall bamboo umbrella pole + vermilion oiled-paper canopy (野点傘)
    j.rod([tx, ty + 0.02, tz - 0.22], [tx, ty + 2.55, tz - 0.22], 0.046, 0x9c7b42)
    j.rod([tx, ty + 2.52, tz - 0.22], [tx, ty + 2.66, tz - 0.22], 0.09, 0xd8b24c)
    const can = new Mesh(umbrellaGeo, umbrellaMat)
    can.position.set(0, 2.34, -0.22)
    can.castShadow = true
    tg.add(can)

    // Wooden bench (床几) draped with vivid crimson felt cloth (毛氈)
    j.box([tx, ty + 0.24, tz + 0.25], 1.75, 0.42, 0.56, rot, 0x5c3c26)
    const felt = new Mesh(trackGeo(d, new BoxGeometry(1.86, 0.12, 0.72)), feltMat)
    felt.position.set(0, 0.46, 0.25)
    felt.castShadow = true
    tg.add(felt)
    // Hanging side flaps of crimson felt
    for (const s of [-1, 1]) {
      const flap = new Mesh(trackGeo(d, new BoxGeometry(0.06, 0.36, 0.72)), feltMat)
      flap.position.set(s * 0.92, 0.26, 0.25)
      tg.add(flap)
    }

    // Lacquered tray with matcha bowl (茶碗) & three-color dango skewer (三色団子)
    j.box([tx, ty + 0.53, tz + 0.25], 0.62, 0.035, 0.38, rot, 0x2a1c19)
    const bowl = new Mesh(teaBowlGeo, teaBowlMat)
    bowl.position.set(-0.14, 0.59, 0.25)
    const tea = new Mesh(matchaGeo, matchaMat)
    tea.position.set(-0.14, 0.635, 0.25)
    tg.add(bowl, tea)
    for (let k = 0; k < 3; k++) {
      const dango = new Mesh(dangoGeo, dangoMats[k])
      dango.position.set(0.08 + k * 0.075, 0.585, 0.26)
      tg.add(dango)
    }

    // Warm small paper floor lantern (行灯) beside bench for dusk/night atmosphere
    const lX = tx + Math.cos(rot) * 1.18
    const lZ = tz - Math.sin(rot) * 1.18
    j.rod([lX, ty + 0.02, lZ], [lX, ty + 0.58, lZ], 0.04, 0x4b3120)
    const smallLantern = new Mesh(trackGeo(d, new CylinderGeometry(0.11, 0.11, 0.3, 8)), warmLanternMat)
    smallLantern.position.set(1.18, 0.44, 0)
    tg.add(smallLantern)
    const th = new Sprite(haloMat)
    th.position.set(1.18, 0.44, 0)
    th.scale.set(2.1, 2.1, 1)
    th.renderOrder = 7
    tg.add(th)
    lanternHalos.push(th)
  }

  // Wooden Tea Menu Stand (抹茶・三色団子) beside first tea terrace
  const menuTex = trackTex(d, makeTeaMenuTexture())
  const menuX = -7.8
  const menuZ = -17.6
  const menuY = Math.max(2.0, hillHeight(menuX, menuZ))
  j.rod([menuX - 0.32, menuY - 0.3, menuZ], [menuX - 0.32, menuY + 1.05, menuZ], 0.035, 0x4b3120)
  j.rod([menuX + 0.32, menuY - 0.3, menuZ], [menuX + 0.32, menuY + 1.05, menuZ], 0.035, 0x4b3120)
  const menuBoard = new Mesh(
    trackGeo(d, new BoxGeometry(0.66, 0.88, 0.05)),
    trackMat(d, new MeshStandardMaterial({ map: menuTex, roughness: 0.45 })),
  )
  menuBoard.position.set(menuX, menuY + 0.72, menuZ)
  island.add(menuBoard)

  // Light, airy green Bamboo Grove (竹林) tucked behind western machiya cottages
  const bambooMatGrove = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0x629648, roughness: 0.65 }), 'foliage'))
  const bambooLeafCardMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        color: 0xffffff,
        map: getPineNeedleCardMap(),
        alphaTest: 0.35,
        side: DoubleSide,
        roughness: 0.78,
      }),
      'foliage',
    ),
  )
  const bambooCulmGeo = trackGeo(d, new CylinderGeometry(0.056, 0.078, 6.2, 7))
  const bambooCardGeo = trackGeo(d, new PlaneGeometry(1.55, 1.15))
  const bCardMatrices: Matrix4[] = []
  const bCardColors: Color[] = []
  const bLeafPalette = [0x6e9e5e, 0x8ab86b, 0x5c8c4c, 0x7aad62]
  const bQ = new Quaternion()
  const bE = new Euler()
  const bPos = new Vector3()
  const bScale = new Vector3()
  for (let i = 0; i < 18; i++) {
    const bx = -20.2 + rand() * 6.8
    const bz = -4.5 + rand() * 5.6
    const by = hillHeight(bx, bz)
    const hScale = 0.68 + rand() * 0.68
    const tiltZ = (rand() - 0.5) * 0.11
    const tiltX = (rand() - 0.5) * 0.08
    const culm = new Mesh(bambooCulmGeo, bambooMatGrove)
    culm.scale.set(1, hScale, 1)
    culm.position.set(bx, by + 2.75 * hScale - 0.55, bz)
    culm.rotation.set(tiltX, 0, tiltZ)
    island.add(culm)
    // Layered diagonally splayed thin bamboo leaf fan cards (no lollipop discs!)
    const layers = 4
    for (let l = 0; l < layers; l++) {
      const frac = 0.68 + l * 0.1
      const ly = by + 5.8 * hScale * frac - 0.45
      for (let k = 0; k < 2; k++) {
        const yaw = rand() * Math.PI * 2
        bE.set(0.35 + (rand() - 0.5) * 0.35, yaw, (rand() - 0.5) * 0.4)
        bQ.setFromEuler(bE)
        const sc = 0.72 + rand() * 0.45
        const m = new Matrix4()
        m.compose(
          bPos.set(bx + Math.sin(yaw) * 0.25, ly, bz + Math.cos(yaw) * 0.25),
          bQ,
          bScale.set(sc, sc * 0.9, 1),
        )
        bCardMatrices.push(m)
        bCardColors.push(new Color(bLeafPalette[(i + l + k) % bLeafPalette.length]))
      }
    }
  }
  const bCardInst = new InstancedMesh(bambooCardGeo, bambooLeafCardMat, bCardMatrices.length)
  for (let i = 0; i < bCardMatrices.length; i++) {
    bCardInst.setMatrixAt(i, bCardMatrices[i])
    bCardInst.setColorAt(i, bCardColors[i])
  }
  bCardInst.instanceMatrix.needsUpdate = true
  if (bCardInst.instanceColor) bCardInst.instanceColor.needsUpdate = true
  island.add(bCardInst)

  // Lush East/Right-Side Slope Groundcover (grass tufts, small flower clusters & half-buried mossy boulders)
  const eastGrassGeo = makeCurvedGrassBladeGeo(d)
  const eastGrassMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: DoubleSide }))
  const eastGrassCount = 520
  const eastGrassInst = new InstancedMesh(eastGrassGeo, eastGrassMat, eastGrassCount)
  const egPal = [0x4c8238, 0x629b45, 0x76b04d, 0x86ba52]
  const egM = new Matrix4()
  const egC = new Color()
  let egPlaced = 0
  let egTries = 0
  while (egPlaced < eastGrassCount && egTries < 4000) {
    egTries++
    const ex = 2.8 + rand() * 19.2
    const ez = -21.8 + rand() * 18.2
    if (distToStairXZ(ex, ez) < 1.95 || isOnHousePad(ex, ez, 0.5)) continue
    const ey = hillHeight(ex, ez)
    if (ey < 1.2) continue
    const sc = 0.85 + rand() * 0.95
    egM.makeRotationY(rand() * Math.PI * 2)
    egM.scale(bScale.set(sc * 1.15, sc * (0.85 + rand() * 0.55), sc * 1.15))
    egM.setPosition(ex, ey - 0.06, ez)
    eastGrassInst.setMatrixAt(egPlaced, egM)
    egC.setHex(egPal[egPlaced % egPal.length])
    eastGrassInst.setColorAt(egPlaced, egC)
    egPlaced++
  }
  eastGrassInst.count = egPlaced
  eastGrassInst.instanceMatrix.needsUpdate = true
  if (eastGrassInst.instanceColor) eastGrassInst.instanceColor.needsUpdate = true
  island.add(eastGrassInst)

  const eastFlowerGeo = makeWildflowerGeo(d)
  const eastFlowerMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, side: DoubleSide }))
  const eastFlowerCount = 260
  const eastFlowerInst = new InstancedMesh(eastFlowerGeo, eastFlowerMat, eastFlowerCount)
  const efPal = [0xfffbf2, 0xf7d24b, 0xa88ee8, 0xf7aec4]
  let efPlaced = 0
  egTries = 0
  while (efPlaced < eastFlowerCount && egTries < 3000) {
    egTries++
    const ex = 3.2 + rand() * 18.2
    const ez = -21.0 + rand() * 16.5
    if (distToStairXZ(ex, ez) < 2.0 || isOnHousePad(ex, ez, 0.5)) continue
    const ey = hillHeight(ex, ez)
    if (ey < 1.4) continue
    const sc = 0.95 + rand() * 0.85
    egM.makeRotationY(rand() * Math.PI * 2)
    egM.scale(bScale.set(sc, sc, sc))
    egM.setPosition(ex, ey + 0.14 + rand() * 0.14, ez)
    eastFlowerInst.setMatrixAt(efPlaced, egM)
    egC.setHex(efPal[Math.floor(rand() * efPal.length)])
    eastFlowerInst.setColorAt(efPlaced, egC)
    efPlaced++
  }
  eastFlowerInst.count = efPlaced
  eastFlowerInst.instanceMatrix.needsUpdate = true
  if (eastFlowerInst.instanceColor) eastFlowerInst.instanceColor.needsUpdate = true
  island.add(eastFlowerInst)

  // Half-buried mossy boulders grounding the right-side hillside slope
  const mossBoulderGeo = makeDisplacedRockGeo(d, 21.4, 1, 0.62)
  const mossBoulderMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, flatShading: true }))
  const mbSpots: [number, number, number][] = [
    [5.8, -12.6, 1.05],
    [9.4, -10.8, 0.88],
    [12.8, -18.6, 1.15],
    [7.2, -7.2, 0.78],
    [15.6, -13.4, 0.92],
  ]
  const mbInst = new InstancedMesh(mossBoulderGeo, mossBoulderMat, mbSpots.length)
  for (let i = 0; i < mbSpots.length; i++) {
    const [mx, mz, sc] = mbSpots[i]
    const my = hillHeight(mx, mz)
    egM.makeRotationY(rand() * Math.PI * 2)
    egM.scale(bScale.set(sc * 1.25, sc * 0.68, sc * 1.08))
    egM.setPosition(mx, my - sc * 0.28, mz)
    mbInst.setMatrixAt(i, egM)
    mbInst.setColorAt(i, egC.setHex(i % 2 === 0 ? 0x62705c : 0x767c72))
  }
  mbInst.instanceMatrix.needsUpdate = true
  if (mbInst.instanceColor) mbInst.instanceColor.needsUpdate = true
  mbInst.receiveShadow = mbInst.castShadow = true
  island.add(mbInst)

  // Summit shrine 絵馬掛 (prayer plaque rack) & おみくじ結び所 (paper fortune rack)
  const emaX = -3.8
  const emaZ = 3.6
  const emaY = 17.55
  j.rod([emaX - 0.9, emaY - 0.3, emaZ], [emaX - 0.9, emaY + 1.85, emaZ], 0.065, 0x563925)
  j.rod([emaX + 0.9, emaY - 0.3, emaZ], [emaX + 0.9, emaY + 1.85, emaZ], 0.065, 0x563925)
  j.box([emaX, emaY + 1.92, emaZ], 2.15, 0.14, 0.62, 0, 0x35424e)
  for (let r = 0; r < 2; r++) {
    const ry = emaY + 1.05 + r * 0.36
    j.rod([emaX - 0.88, ry, emaZ], [emaX + 0.88, ry, emaZ], 0.018, 0x452f20)
    for (let k = 0; k < 7; k++) {
      j.box([emaX - 0.72 + k * 0.24, ry - 0.1, emaZ], 0.15, 0.12, 0.025, 0.08, k % 2 === 0 ? 0xe8cc84 : 0xdcb878)
    }
  }
  const omX = 3.8
  const omZ = 3.6
  j.rod([omX - 0.85, emaY - 0.3, omZ], [omX - 0.85, emaY + 1.55, omZ], 0.055, 0x4b3120)
  j.rod([omX + 0.85, emaY - 0.3, omZ], [omX + 0.85, emaY + 1.55, omZ], 0.055, 0x4b3120)
  for (let r = 0; r < 3; r++) {
    const ry = emaY + 0.8 + r * 0.28
    j.rod([omX - 0.85, ry, omZ], [omX + 0.85, ry, omZ], 0.016, 0x2a2420)
    for (let k = 0; k < 10; k++) {
      j.box([omX - 0.7 + k * 0.155, ry - 0.06, omZ], 0.045, 0.11, 0.02, (rand() - 0.5) * 0.3, 0xfaf7ef)
    }
  }

  // --- 2) 風鈴花手水舎 (Wind-Chime Flower Water Pavilion beside upper staircase) ---
  const cwX = 4.5
  const cwZ = -4.2
  const cwY = Math.max(8.5, hillHeight(cwX, cwZ))
  const cwG = new Group()
  cwG.name = 'Hanamigaoka_Chozuya'
  cwG.position.set(cwX, cwY, cwZ)
  cwG.rotation.y = -0.18
  island.add(cwG)

  // Solid 石垣 stone masonry foundation extending deep into slope
  const cwBase = new Mesh(trackGeo(d, new BoxGeometry(3.85, 2.6, 3.05)), ishigakiMat)
  cwBase.position.set(0, -1.25, 0)
  cwBase.receiveShadow = cwBase.castShadow = true
  cwG.add(cwBase)
  const cwCap = new Mesh(trackGeo(d, new BoxGeometry(4.0, 0.16, 3.2)), warmCedarMat)
  cwCap.position.set(0, 0.06, 0)
  cwCap.receiveShadow = true
  cwG.add(cwCap)

  // 4 cedar posts + tie beams + pitched dark-kawara gabled roof
  const cpW = 3.1
  const cpD = 2.3
  const cpH = 2.55
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * cpW * 0.46
      const pz = sz * cpD * 0.46
      const wx = cwX + px * Math.cos(-0.18) + pz * Math.sin(-0.18)
      const wz = cwZ - px * Math.sin(-0.18) + pz * Math.cos(-0.18)
      j.rod([wx, cwY + 0.1, wz], [wx, cwY + cpH, wz], 0.095, 0x563925)
    }
  }
  const cwRoofGeo = trackGeo(d, new BoxGeometry(cpW + 1.15, 0.12, cpD * 0.72 + 0.55))
  for (const side of [-1, 1]) {
    const slab = new Mesh(cwRoofGeo, kawaraMat)
    slab.position.set(0, cpH + 0.36, side * 0.68)
    slab.rotation.x = side * 0.44
    slab.castShadow = slab.receiveShadow = true
    cwG.add(slab)
  }
  const ridgeBeam = new Mesh(trackGeo(d, new BoxGeometry(cpW + 1.24, 0.2, 0.32)), kawaraMat)
  ridgeBeam.position.set(0, cpH + 0.88, 0)
  cwG.add(ridgeBeam)

  // 12 swaying translucent colored glass wind-chimes around all 4 eaves edges
  for (let i = 0; i < 12; i++) {
    const side = i < 4 ? 0 : i < 8 ? 1 : i < 10 ? 2 : 3
    let lx = 0
    let lz = 0
    if (side === 0) {
      lx = -1.3 + (i % 4) * 0.86
      lz = -1.25
    } else if (side === 1) {
      lx = -1.3 + (i % 4) * 0.86
      lz = 1.25
    } else if (side === 2) {
      lx = -1.65
      lz = i % 2 === 0 ? -0.5 : 0.5
    } else {
      lx = 1.65
      lz = i % 2 === 0 ? -0.5 : 0.5
    }
    const pivot = new Group()
    pivot.position.set(lx, cpH - 0.04, lz)
    const cMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: chimeColors[(i + 2) % chimeColors.length],
        emissive: chimeColors[(i + 2) % chimeColors.length],
        emissiveIntensity: 0.26,
        transparent: true,
        opacity: 0.84,
        roughness: 0.14,
      }),
    )
    const bMesh = new Mesh(chimeGeo, cMat)
    bMesh.scale.setScalar(0.86)
    bMesh.position.y = -0.18
    const sMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: tanzakuColors[(i + 1) % tanzakuColors.length],
        side: DoubleSide,
        roughness: 0.72,
      }),
    )
    const sMesh = new Mesh(tanzakuGeo, sMat)
    sMesh.scale.setScalar(0.84)
    sMesh.position.y = -0.5
    pivot.add(bMesh, sMesh)
    cwG.add(pivot)
    chimePivots.push({ pivot, phase: 4.1 + i * 0.65 })
  }

  // Mossy stone water basin (手水鉢) + turquoise water + floating sakura petals & glass orbs
  const basinOuter = new Mesh(
    trackGeo(d, new BoxGeometry(1.75, 0.78, 1.05)),
    trackMat(d, new MeshStandardMaterial({ color: 0x5c665a, roughness: 0.92 })),
  )
  basinOuter.position.set(0, 0.52, 0)
  cwG.add(basinOuter)
  const waterSurf = new Mesh(
    trackGeo(d, new PlaneGeometry(1.48, 0.78)),
    trackMat(d, new MeshStandardMaterial({ color: 0x5ebac2, roughness: 0.12, metalness: 0.18 })),
  )
  waterSurf.rotation.x = -Math.PI / 2
  waterSurf.position.set(0, 0.92, 0)
  cwG.add(waterSurf)
  // Floating sakura petals & pastel glass orbs (浮き玉)
  const petalFloatGeo = trackGeo(d, new SphereGeometry(0.055, 6, 5))
  const petalFloatMatA = trackMat(d, new MeshStandardMaterial({ color: 0xffd2e2, roughness: 0.6 }))
  const petalFloatMatB = trackMat(d, new MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.6 }))
  for (let p = 0; p < 10; p++) {
    const pm = new Mesh(petalFloatGeo, p % 2 === 0 ? petalFloatMatA : petalFloatMatB)
    pm.scale.set(1.2, 0.3, 1.1)
    pm.position.set((rand() - 0.5) * 1.2, 0.935, (rand() - 0.5) * 0.56)
    cwG.add(pm)
  }
  const orbGeo = trackGeo(d, new SphereGeometry(0.095, 10, 8))
  for (const [ox, oz, ohex] of [[-0.42, 0.12, 0x62d6e8], [0.18, -0.14, 0xf7a4c4], [0.46, 0.16, 0xffe485]] as [number, number, number][]) {
    const om = new Mesh(orbGeo, trackMat(d, new MeshStandardMaterial({ color: ohex, roughness: 0.1, metalness: 0.15 })))
    om.position.set(ox, 0.94, oz)
    cwG.add(om)
  }
  // Bamboo spout (筧), ladle (柄杓), & animated falling water stream
  const bambooMat = trackMat(d, new MeshStandardMaterial({ color: 0x8ea352, roughness: 0.6 }))
  const spoutPost = new Mesh(trackGeo(d, new CylinderGeometry(0.045, 0.05, 1.12, 8)), bambooMat)
  spoutPost.position.set(-0.92, 0.95, 0)
  const spoutPipe = new Mesh(trackGeo(d, new CylinderGeometry(0.036, 0.038, 0.62, 8)), bambooMat)
  spoutPipe.rotation.z = Math.PI / 2 - 0.14
  spoutPipe.position.set(-0.68, 1.44, 0)
  const ladleHandle = new Mesh(trackGeo(d, new CylinderGeometry(0.018, 0.018, 0.68, 6)), bambooMat)
  ladleHandle.rotation.z = Math.PI / 2
  ladleHandle.position.set(0.32, 0.95, 0.28)
  const waterStreamMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xbaf2f8,
      emissive: 0x8be2ec,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.78,
      roughness: 0.08,
    }),
  )
  const waterStream = new Mesh(trackGeo(d, new CylinderGeometry(0.022, 0.028, 0.5, 8)), waterStreamMat)
  waterStream.position.set(-0.38, 1.16, 0)
  cwG.add(spoutPost, spoutPipe, ladleHandle, waterStream)

  // --- 3) 四季彩虹花田 (4 Pastel InstancedMesh Flower Ribbons + Split-Rail Cedar Fences) ---
  const rainbowBands: { zMin: number; zMax: number; xMin: number; xMax: number; hex: number }[] = [
    { xMin: 5.5, xMax: 16.5, zMin: -19.5, zMax: -16.8, hex: 0xf7d02c }, // 菜の花 (Rapeseed Yellow)
    { xMin: 5.8, xMax: 17.0, zMin: -16.6, zMax: -14.0, hex: 0x4ea6f2 }, // ネモフィラ (Nemophila Sky Blue)
    { xMin: -25.0, xMax: -14.5, zMin: -18.5, zMax: -15.8, hex: 0xa882e8 }, // ラベンダー (Lavender Lupine)
    { xMin: -24.5, xMax: -15.0, zMin: -15.6, zMax: -13.0, hex: 0xf7a6c4 }, // 波斯菊 (Blush Cosmos)
  ]
  const rbGeo = makeWildflowerGeo(d)
  const rbMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: DoubleSide }), 'foliage'))
  const rbPerBand = 220
  const rbInst = new InstancedMesh(rbGeo, rbMat, rainbowBands.length * rbPerBand)
  const rbM = new Matrix4()
  const rbC = new Color()
  let rbIdx = 0
  for (const band of rainbowBands) {
    let added = 0
    let tries = 0
    while (added < rbPerBand && tries < 1000) {
      tries++
      const fx = lerp(band.xMin, band.xMax, rand())
      const fz = lerp(band.zMin, band.zMax, rand())
      if (distToStairXZ(fx, fz) < 2.1 || isOnHousePad(fx, fz, 0.5)) continue
      const fy = hillHeight(fx, fz)
      if (fy < 1.8) continue
      const sc = 1.05 + rand() * 0.72
      rbM.makeRotationY(rand() * Math.PI * 2)
      rbM.scale(v3Tmp.set(sc, sc * 1.1, sc))
      rbM.setPosition(fx, fy + 0.08 + rand() * 0.08, fz)
      rbInst.setMatrixAt(rbIdx, rbM)
      rbC.setHex(band.hex).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06)
      rbInst.setColorAt(rbIdx, rbC)
      rbIdx++
      added++
    }
    // Split-rail cedar fence edging front of each rainbow flower band
    const fzEdge = band.zMin - 0.25
    const posts = 4
    for (let p = 0; p < posts; p++) {
      const px = lerp(band.xMin, band.xMax, p / (posts - 1))
      const py = hillHeight(px, fzEdge)
      if (py < 1.5) continue
      j.rod([px, py - 0.2, fzEdge], [px, py + 0.68, fzEdge], 0.045, 0x6b462e)
      if (p > 0) {
        const prevX = lerp(band.xMin, band.xMax, (p - 1) / (posts - 1))
        const prevY = hillHeight(prevX, fzEdge)
        j.rod([prevX, prevY + 0.56, fzEdge], [px, py + 0.56, fzEdge], 0.032, 0x8f6241)
        j.rod([prevX, prevY + 0.3, fzEdge], [px, py + 0.3, fzEdge], 0.028, 0x8f6241)
      }
    }
  }
  rbInst.count = rbIdx
  rbInst.instanceMatrix.needsUpdate = true
  if (rbInst.instanceColor) rbInst.instanceColor.needsUpdate = true
  island.add(rbInst)

  // Bake all trunks, staircase, lanterns, shrine & retaining kerbs with world-space stone patina
  const structMat = trackMat(
    d,
    makeWorldPatinaMaterial('stone', 0xffffff, { roughness: 0.88, vertexColors: true, wetHeight: 0.48 }),
  )
  const structMesh = j.build(island, 'Hanamigaoka_Structures', structMat)
  trackGeo(d, structMesh.geometry)

  // Instanced smooth-shaded organic Sakura canopy clouds with watercolor blossom texture
  const sakuraBlossomMap = getSakuraBlossomMap()
  const sakuraLobeGeo = makeSoftSakuraPuffGeo(d, 2.3, 0.72)
  const sakuraLobeMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({ color: 0xffffff, map: sakuraBlossomMap, roughness: 0.78, flatShading: false }),
      'sakura',
    ),
  )
  const sakuraInst = new InstancedMesh(sakuraLobeGeo, sakuraLobeMat, sakuraBatch.matrices.length)
  for (let i = 0; i < sakuraBatch.matrices.length; i++) {
    sakuraInst.setMatrixAt(i, sakuraBatch.matrices[i])
    sakuraInst.setColorAt(i, sakuraBatch.colors[i])
  }
  sakuraInst.instanceMatrix.needsUpdate = true
  if (sakuraInst.instanceColor) sakuraInst.instanceColor.needsUpdate = true
  sakuraInst.castShadow = sakuraInst.receiveShadow = true
  island.add(sakuraInst)

  // Alpha-cutout painted sakura petal spray billboards for airy Ghibli crown edges
  const sprayInst = new InstancedMesh(sharedSprayGeo, sharedSprayMat, sprayMatrices.length)
  for (let i = 0; i < sprayMatrices.length; i++) {
    sprayInst.setMatrixAt(i, sprayMatrices[i])
  }
  sprayInst.instanceMatrix.needsUpdate = true
  island.add(sprayInst)

  // Instanced organic Coastal Pine cloud pads + alpha-cutout クロマツ needle fan cards
  const pineLobeGeo = makeOrganicLobeGeo(d, 7.9, 0.52)
  const pineLobeMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), 'foliage'))
  const pineInst = new InstancedMesh(pineLobeGeo, pineLobeMat, pineBatch.matrices.length)
  for (let i = 0; i < pineBatch.matrices.length; i++) {
    pineInst.setMatrixAt(i, pineBatch.matrices[i])
    pineInst.setColorAt(i, pineBatch.colors[i])
  }
  pineInst.instanceMatrix.needsUpdate = true
  if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true
  pineInst.castShadow = pineInst.receiveShadow = true
  island.add(pineInst)

  const pineNeedleMap = getPineNeedleCardMap()
  const pineCardMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({ map: pineNeedleMap, alphaTest: 0.35, side: DoubleSide, roughness: 0.82 }),
      'foliage',
    ),
  )
  const pineCardCount = Math.floor(pineBatch.matrices.length / 2)
  const pineCardInst = new InstancedMesh(sharedSprayGeo, pineCardMat, pineCardCount)
  const pcP = new Vector3()
  const pcQ = new Quaternion()
  const pcS = new Vector3()
  const pcM = new Matrix4()
  for (let i = 0; i < pineCardCount; i++) {
    pineBatch.matrices[i * 2].decompose(pcP, pcQ, pcS)
    pcQ.setFromAxisAngle(new Vector3(0, 1, 0), rand() * Math.PI * 2)
    pcM.compose(pcP, pcQ, new Vector3(pcS.x * 1.9, pcS.x * 1.5, 1))
    pineCardInst.setMatrixAt(i, pcM)
  }
  pineCardInst.instanceMatrix.needsUpdate = true
  island.add(pineCardInst)

  // 6. Painterly Wildflower Meadow, Hydrangea (紫陽花) bushes, Drifting Petals & Night Fireflies
  const swayUniforms = { uTime: { value: 0 } }
  const grassGeo = makeCurvedGrassBladeGeo(d)
  const grassMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: DoubleSide }),
  )
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = swayUniforms.uTime
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
      #include <begin_vertex>
      float gPhase = instanceMatrix[3][0] * 0.24 + instanceMatrix[3][2] * 0.21;
      float gSway = sin(uTime * 1.9 + gPhase) * 0.14 * clamp(position.y / 0.78, 0.0, 1.0);
      transformed.x += gSway;
      transformed.z += gSway * 0.55;
      `,
    )
  }

  const grassTarget = 2200
  const grassInst = new InstancedMesh(grassGeo, grassMat, grassTarget)
  const gCol = new Color()
  const grassPalette = [0x4c8238, 0x629b45, 0x76b04d, 0x3d7031]
  let placed = 0
  let guard = 0
  while (placed < grassTarget && guard < 12000) {
    guard++
    const lx = (rand() - 0.5) * 66
    const lz = (rand() - 0.5) * 44
    if (distToStairXZ(lx, lz) < 2.15 || isOnHousePad(lx, lz, 0.8)) continue
    const hy = hillHeight(lx, lz)
    if (hy < 2.1) continue
    const sc = 0.75 + rand() * 0.9
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(sc, sc * (0.8 + rand() * 0.55), sc))
    m4.setPosition(lx, hy - 0.05, lz)
    grassInst.setMatrixAt(placed, m4)
    gCol.setHex(grassPalette[placed % grassPalette.length])
    grassInst.setColorAt(placed, gCol)
    placed++
  }
  grassInst.count = placed
  grassInst.instanceMatrix.needsUpdate = true
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true
  island.add(grassInst)

  // 1,500+ multi-petal wildflower blooms (Hama-giku daisies, golden coreopsis, violet asters)
  const flowerGeo = makeWildflowerGeo(d)
  const flowerMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: DoubleSide }), 'foliage'))
  const flowerTarget = 1500
  const flowerInst = new InstancedMesh(flowerGeo, flowerMat, flowerTarget)
  const flowerPalette = [0xfffbf2, 0xfffbf2, 0xf6c945, 0x8b74d9, 0xf7aec4]
  placed = 0
  guard = 0
  while (placed < flowerTarget && guard < 10000) {
    guard++
    const lx = (rand() - 0.5) * 62
    const lz = (rand() - 0.5) * 42
    if (distToStairXZ(lx, lz) < 2.05 || isOnHousePad(lx, lz, 0.75)) continue
    const hy = hillHeight(lx, lz)
    if (hy < 2.3) continue
    const sc = 0.85 + rand() * 0.85
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(sc, sc, sc))
    m4.setPosition(lx, hy + 0.42 + rand() * 0.24, lz)
    flowerInst.setMatrixAt(placed, m4)
    gCol.setHex(flowerPalette[Math.floor(rand() * flowerPalette.length)])
    flowerInst.setColorAt(placed, gCol)
    placed++
  }
  flowerInst.count = placed
  flowerInst.instanceMatrix.needsUpdate = true
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true
  island.add(flowerInst)

  // Lush domed blue/violet Hydrangea (紫陽花) bushes lining the stone staircase & cottages
  const hydraLeafGeo = makeDisplacedRockGeo(d, 5.2, 1, 0.74)
  const hydraBloomGeo = trackGeo(d, new IcosahedronGeometry(0.24, 1))
  const hydraMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }), 'foliage'))
  const hydraLeafMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0x2d5833, roughness: 0.9 }), 'foliage'))
  const hydraSpots: Vector3[] = []
  for (let i = 0; i <= 14; i++) {
    const t = 0.08 + (i / 14) * 0.86
    const p = stairPoint(t)
    const pNext = stairPoint(Math.min(1, t + 0.02))
    const yaw = Math.atan2(pNext.x - p.x, pNext.z - p.z)
    const nx = Math.cos(yaw)
    const nz = -Math.sin(yaw)
    for (const s of [-1, 1]) {
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) continue
      const hx = p.x + nx * s * (2.25 + rand() * 0.65)
      const hz = p.z + nz * s * (2.25 + rand() * 0.65)
      hydraSpots.push(new Vector3(hx, hillHeight(hx, hz), hz))
    }
  }
  const hydraLeaves = new InstancedMesh(hydraLeafGeo, hydraLeafMat, hydraSpots.length)
  const bloomsPerBush = 6
  const hydraBlooms = new InstancedMesh(hydraBloomGeo, hydraMat, hydraSpots.length * bloomsPerBush)
  const hydraColors = [0x6fa4ea, 0x8d88e8, 0xb28ce2, 0x5d8fd9]
  let bIdx = 0
  for (let i = 0; i < hydraSpots.length; i++) {
    const p = hydraSpots[i]
    const sc = 0.68 + rand() * 0.42
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(sc * 1.15, sc * 0.85, sc * 1.08))
    m4.setPosition(p.x, p.y + sc * 0.28, p.z)
    hydraLeaves.setMatrixAt(i, m4)
    const bushCol = hydraColors[Math.floor(rand() * hydraColors.length)]
    for (let k = 0; k < bloomsPerBush; k++) {
      const a = (k / bloomsPerBush) * Math.PI * 2 + rand() * 0.5
      const r = (0.35 + rand() * 0.35) * sc
      m4.makeScale(sc * (0.85 + rand() * 0.35), sc * (0.8 + rand() * 0.3), sc * (0.85 + rand() * 0.35))
      m4.setPosition(p.x + Math.cos(a) * r, p.y + sc * (0.62 + rand() * 0.32), p.z + Math.sin(a) * r)
      hydraBlooms.setMatrixAt(bIdx, m4)
      gCol.setHex(bushCol).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06)
      hydraBlooms.setColorAt(bIdx, gCol)
      bIdx++
    }
  }
  hydraLeaves.instanceMatrix.needsUpdate = true
  hydraBlooms.instanceMatrix.needsUpdate = true
  if (hydraBlooms.instanceColor) hydraBlooms.instanceColor.needsUpdate = true
  island.add(hydraLeaves, hydraBlooms)

  // Gently drifting sakura petals in the coastal breeze
  const petalCount = 160
  const pPos = new Float32Array(petalCount * 3)
  const pSeed = new Float32Array(petalCount * 2)
  for (let i = 0; i < petalCount; i++) {
    const spot = sakuraSpots[i % sakuraSpots.length]
    pPos[i * 3] = spot[0] + (rand() - 0.5) * 14
    pPos[i * 3 + 1] = hillHeight(spot[0], spot[1]) + 2.0 + rand() * 7.5
    pPos[i * 3 + 2] = spot[1] + (rand() - 0.5) * 14
    pSeed[i * 2] = rand() * Math.PI * 20
    pSeed[i * 2 + 1] = 0.35 + rand() * 0.55
  }
  const petalGeo = trackGeo(d, new BufferGeometry())
  petalGeo.setAttribute('position', new BufferAttribute(pPos, 3))
  petalGeo.setAttribute('seed', new BufferAttribute(pSeed, 2))
  const petalMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uDay: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec2 seed;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          float t = uTime * seed.y + seed.x;
          vec3 p = position;
          p.y = position.y - mod(t * 0.65, 6.5) + 3.2;
          p.x += sin(t * 0.9) * 1.45;
          p.z += cos(t * 0.7) * 1.2;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(240.0 / dist, 2.5, 11.0);
          vAlpha = 0.8 * (1.0 - smoothstep(130.0, 240.0, dist));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDay;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          c.y *= 1.5;
          float d = dot(c, c);
          if (d > 0.22) discard;
          vec3 col = mix(vec3(0.85, 0.62, 0.72), vec3(1.0, 0.84, 0.9), uDay);
          gl_FragColor = vec4(col, vAlpha * (1.0 - d * 3.8));
        }
      `,
    }),
  )
  const petals = new Points(petalGeo, petalMat)
  petals.name = 'Hanamigaoka_SakuraPetals'
  island.add(petals)

  // 300 luminous golden-emerald night fireflies drifting over flowers & shrine steps
  const ffCount = 300
  const ffPos = new Float32Array(ffCount * 3)
  const ffCadence = new Float32Array(ffCount * 2)
  for (let i = 0; i < ffCount; i++) {
    const lx = (rand() - 0.5) * 56
    const lz = (rand() - 0.5) * 38
    const hy = Math.max(2.4, hillHeight(lx, lz))
    ffPos[i * 3] = lx
    ffPos[i * 3 + 1] = hy + 0.9 + Math.pow(rand(), 1.5) * 3.6
    ffPos[i * 3 + 2] = lz
    ffCadence[i * 2] = rand() * Math.PI * 20
    ffCadence[i * 2 + 1] = 0.7 + rand() * 0.95
  }
  const ffGeo = trackGeo(d, new BufferGeometry())
  ffGeo.setAttribute('position', new BufferAttribute(ffPos, 3))
  ffGeo.setAttribute('cadence', new BufferAttribute(ffCadence, 2))
  const ffMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 cadence;
        uniform float uTime, uNight;
        varying float vIntensity;
        varying float vHeat;
        void main() {
          float a = cadence.x + uTime * cadence.y;
          vec3 p = position + vec3(
            0.78 * cos(a * 0.62) + 0.16 * sin(a * 2.7),
            0.38 * sin(a * 1.12) + 0.14 * cos(a * 1.9),
            0.72 * sin(a * 0.55)
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(440.0 / dist, 5.0, 34.0);
          float pulse = 0.5 + 0.5 * sin(a * 1.85 + cos(a * 0.6));
          vIntensity = (0.3 + 0.7 * pow(pulse, 1.35)) * uNight * (1.0 - smoothstep(180.0, 320.0, dist));
          vHeat = fract(cadence.x * 0.173);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vIntensity;
        varying float vHeat;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = dot(c, c);
          if (d > 0.25) discard;
          vec3 col = mix(vec3(0.45, 1.0, 0.54), vec3(1.0, 0.85, 0.24), vHeat);
          float glow = (exp(-d * 95.0) * 2.4 + 0.55 * exp(-d * 18.0)) * vIntensity;
          gl_FragColor = vec4(col * glow, 1.0);
        }
      `,
    }),
  )
  const fireflies = new Points(ffGeo, ffMat)
  fireflies.name = 'Hanamigaoka_Fireflies'
  island.add(fireflies)

  const hillWorldPos = new Vector3()
  group.updateMatrixWorld(true)
  island.getWorldPosition(hillWorldPos)

  function update(elapsed: number, daylight: number, cameraPos: Vector3, _quality: Quality) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)

    for (const s of signs) s.updateDaylight(daylight)
    swayUniforms.uTime.value = elapsed
    petalMat.uniforms.uTime.value = elapsed
    petalMat.uniforms.uDay.value = daylight

    for (const c of chimePivots) {
      c.pivot.rotation.z = Math.sin(elapsed * 2.4 + c.phase) * 0.14 + Math.sin(elapsed * 5.1 + c.phase * 1.7) * 0.04
      c.pivot.rotation.x = Math.cos(elapsed * 1.9 + c.phase * 0.8) * 0.08
    }
    waterStreamMat.emissiveIntensity = 0.22 + 0.14 * Math.sin(elapsed * 6.5)
    waterStream.scale.set(0.92 + 0.12 * Math.sin(elapsed * 9.0), 1, 0.92 + 0.12 * Math.cos(elapsed * 8.2))

    shojiMat.emissiveIntensity = 0.14 + glow * 1.85
    warmLanternMat.emissiveIntensity = 0.22 + glow * 2.35
    for (const h of lanternHalos) {
      h.visible = night > 0.12
    }

    const showFireflies = daylight < 0.35 && cameraPos.distanceTo(hillWorldPos) < 260
    fireflies.visible = showFireflies
    if (showFireflies) {
      ffMat.uniforms.uTime.value = elapsed
      ffMat.uniforms.uNight.value = Math.min(1, (0.35 - daylight) / 0.35)
    }
  }

  return {
    group,
    update,
    dispose: () => {
      for (const s of signs) s.dispose()
      disposeAll(d)
    },
  }
}

// ---------------------------------------------------------------------------
// Public Export 2: buildStraitLandmarks (faceted sea stacks + bobbing buoys)
// ---------------------------------------------------------------------------

export function buildStraitLandmarks(haloMat: SpriteMaterial): {
  group: Group
  update(elapsed: number, daylight: number): void
  dispose(): void
} {
  const d = createDisposables()
  const group = new Group()
  group.name = 'Archipelago_StraitLandmarks'

  const rand = seededRand(51392)
  const j = joinery()
  const pineBatch: TreeCanopyBatch = { matrices: [], colors: [] }

  // Multi-tiered faceted coastal sea stacks safely clear of rail corridor & SK05 viaduct ([160, 98.66])
  const stackDefs: [number, number, number, number][] = [
    [172, -18, 9.2, 14.5],
    [186, 48, 7.2, 10.8],
    [168, 136, 7.8, 12.2],
    [-312, -26, 10.4, 13.8],
  ]

  const stackRockGeo = makeDisplacedRockGeo(d, 9.4, 1, 0.92)
  const stackMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true }))
  const tiersPerStack = 4
  const stackInst = new InstancedMesh(stackRockGeo, stackMat, stackDefs.length * tiersPerStack)
  const m4 = new Matrix4()
  const v3 = new Vector3()
  const rCol = new Color()
  let sIdx = 0

  for (const [rx, rz, rad, h] of stackDefs) {
    // Base wet dark reef tier
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(rad * 1.12, 3.2, rad * 0.96))
    m4.setPosition(rx, -0.4, rz)
    stackInst.setMatrixAt(sIdx, m4)
    stackInst.setColorAt(sIdx, rCol.setHex(0x3f4746))
    sIdx++

    // Mid cliff spire
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(rad * 0.72, h * 0.45, rad * 0.64))
    m4.setPosition(rx + rad * 0.08, h * 0.34, rz - rad * 0.06)
    stackInst.setMatrixAt(sIdx, m4)
    stackInst.setColorAt(sIdx, rCol.setHex(0x6e726d))
    sIdx++

    // Upper sunlit weathered cap
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(rad * 0.48, h * 0.3, rad * 0.42))
    m4.setPosition(rx - rad * 0.05, h * 0.72, rz + rad * 0.04)
    stackInst.setMatrixAt(sIdx, m4)
    stackInst.setColorAt(sIdx, rCol.setHex(0x8c8d84))
    sIdx++

    // Flanking lower reef boulder
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(rad * 0.56, h * 0.22, rad * 0.48))
    m4.setPosition(rx - rad * 0.68, h * 0.08, rz + rad * 0.42)
    stackInst.setMatrixAt(sIdx, m4)
    stackInst.setColorAt(sIdx, rCol.setHex(0x525856))
    sIdx++

    // Miniature windswept coastal pine perched atop each sea stack!
    addCoastalPine(j, pineBatch, rx - rad * 0.05, h * 0.94, rz + rad * 0.04, 0.72, rand() * Math.PI, rand)
  }
  stackInst.instanceMatrix.needsUpdate = true
  if (stackInst.instanceColor) stackInst.instanceColor.needsUpdate = true
  stackInst.castShadow = stackInst.receiveShadow = true
  group.add(stackInst)

  const trunks = j.build(group, 'Strait_StackPineTrunks')
  trackGeo(d, trunks.geometry)
  if (trunks.material instanceof Material) trackMat(d, trunks.material)

  const pineGeo = makeOrganicLobeGeo(d, 4.7, 0.52)
  const pineMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }))
  const pineInst = new InstancedMesh(pineGeo, pineMat, pineBatch.matrices.length)
  for (let i = 0; i < pineBatch.matrices.length; i++) {
    pineInst.setMatrixAt(i, pineBatch.matrices[i])
    pineInst.setColorAt(i, pineBatch.colors[i])
  }
  pineInst.instanceMatrix.needsUpdate = true
  if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true
  pineInst.castShadow = pineInst.receiveShadow = true
  group.add(pineInst)

  // 4 gently bobbing red/green navigation buoys with blinking night beacons
  const buoyDefs: [number, number, boolean][] = [
    [154, -46, true],
    [178, 80, false],
    [-212, -32, true],
    [-298, 124, false],
  ]
  const buoys: { group: Group; mat: MeshStandardMaterial; halo: Sprite; phase: number }[] = []
  const bodyGeo = trackGeo(d, new CylinderGeometry(0.68, 1.08, 1.4, 14))
  const cageGeo = trackGeo(d, new CylinderGeometry(0.18, 0.54, 1.9, 8))
  const ringGeo = trackGeo(d, new TorusGeometry(0.76, 0.06, 6, 16))
  const bulbGeo = trackGeo(d, new SphereGeometry(0.24, 10, 8))

  for (let i = 0; i < buoyDefs.length; i++) {
    const [bx, bz, isRed] = buoyDefs[i]
    const bg = new Group()
    bg.position.set(bx, 0, bz)
    const hullMat = trackMat(
      d,
      new MeshStandardMaterial({ color: isRed ? 0xc93f2e : 0x1e8a5c, roughness: 0.46, metalness: 0.22 }),
    )
    const body = new Mesh(bodyGeo, hullMat)
    body.position.y = 0.25
    const cage = new Mesh(cageGeo, hullMat)
    cage.position.y = 1.82
    const ring = new Mesh(ringGeo, hullMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.96

    const beaconMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: isRed ? 0xff927a : 0x7affc2,
        emissive: isRed ? 0xff3b22 : 0x22ff99,
        emissiveIntensity: 0.2,
        roughness: 0.15,
      }),
    )
    const bulb = new Mesh(bulbGeo, beaconMat)
    bulb.position.y = 2.9

    const halo = new Sprite(haloMat)
    halo.position.y = 2.9
    halo.scale.set(2.6, 2.6, 1)
    halo.renderOrder = 7

    bg.add(body, ring, cage, bulb, halo)
    group.add(bg)
    buoys.push({ group: bg, mat: beaconMat, halo, phase: i * 1.7 })
  }

  function update(elapsed: number, daylight: number) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)
    for (const b of buoys) {
      b.group.position.y = Math.sin(elapsed * 1.25 + b.phase) * 0.16
      b.group.rotation.z = Math.sin(elapsed * 0.9 + b.phase) * 0.06
      b.group.rotation.x = Math.cos(elapsed * 0.78 + b.phase) * 0.04
      const blink = Math.sin(elapsed * 3.1 + b.phase) > 0.35 ? 1 : 0.12
      b.mat.emissiveIntensity = (0.15 + glow * 2.5) * blink
      b.halo.visible = night > 0.15 && blink > 0.5
    }
  }

  return {
    group,
    update,
    dispose: () => disposeAll(d),
  }
}
