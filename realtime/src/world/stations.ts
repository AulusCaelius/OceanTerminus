import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  type BufferAttribute,
  type BufferGeometry,
  type Scene,
  type Texture,
  type Vector3,
} from 'three'
import { applySeasonalSurface, makeWorldPatinaMaterial } from './coastalMaterials'
import { joinery } from './kit'
import { buildFramedSign, type PosterId, type SignStyle } from './posterLibrary'
import { stations, type StationSpec } from './loopRoute'
import { paper } from './paper'

export interface LoopStationsController {
  update(elapsed: number, hour: number, daylight: number, cameraPos: Vector3): void
  dispose(): void
}

interface ClockRig {
  hour: Mesh
  minute: Mesh
  dialMat?: MeshStandardMaterial
}

interface LampState {
  bulbMat: MeshStandardMaterial
  halo?: Sprite
  baseIntensity: number
  baseScale: number
}

interface BobbingBoat {
  group: Group
  baseY: number
  phase: number
}

interface WindChime {
  group: Group
  phase: number
}

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
  texs: Texture[]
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

// ---------------------------------------------------------------------------
// Procedural canvas textures
// ---------------------------------------------------------------------------

function makeHaloTexture(): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,252,235,1)')
  grad.addColorStop(0.09, 'rgba(255,232,168,0.74)')
  grad.addColorStop(0.22, 'rgba(255,196,102,0.38)')
  grad.addColorStop(0.45, 'rgba(255,168,72,0.14)')
  grad.addColorStop(0.72, 'rgba(255,148,54,0.04)')
  grad.addColorStop(1, 'rgba(255,140,48,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  return tex
}

function makeCedarGrainTexture(): CanvasTexture {
  const w = 512
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  let seed = 35353
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  ctx.fillStyle = '#e7d9c7'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 280; i++) {
    const y = h * rand()
    const dy = (rand() - 0.5) * 8
    ctx.lineWidth = 0.4 + rand() * 1.9
    ctx.strokeStyle = i % 3 ? 'rgba(98,64,34,0.18)' : 'rgba(252,246,232,0.45)'
    ctx.beginPath()
    ctx.moveTo(-2, y)
    ctx.bezierCurveTo(116, y - dy, 250, y + 2.5 * dy, 392, y)
    ctx.lineTo(w + 2, y)
    ctx.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
  return tex
}

function makeClockFaceTexture(): CanvasTexture {
  const size = 384
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.translate(192, 192)
  ctx.fillStyle = '#fff2c4'
  ctx.beginPath()
  ctx.arc(0, 0, 184, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#334650'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(0, 0, 178, 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 5 === 0 ? '#1d2f3a' : '#58666a'
    ctx.fillRect(i % 5 === 0 ? -4 : -2, -172, i % 5 === 0 ? 8 : 4, i % 5 === 0 ? 24 : 10)
    ctx.rotate(Math.PI / 30)
  }
  ctx.fillStyle = '#1b2c35'
  ctx.font = 'bold 28px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [n, x, y] of [
    ['12', 0, -124],
    ['3', 124, 2],
    ['6', 0, 126],
    ['9', -124, 2],
  ] as const) {
    ctx.fillText(n, x, y)
  }
  ctx.fillStyle = '#b83419'
  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.fill()
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeEnamelSignTexture(
  title: string,
  kana: string,
  en: string,
  accentHex: string,
  waveStyle = false,
): CanvasTexture {
  const w = 1024
  const h = 384
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#fffae2'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#16495d'
  ctx.fillRect(0, 276, w, h - 276)
  ctx.fillStyle = accentHex
  ctx.fillRect(0, 264, w, 14)

  ctx.strokeStyle = 'rgba(22,73,93,0.18)'
  ctx.lineWidth = 6
  ctx.strokeRect(14, 14, w - 28, h - 28)

  if (waveStyle) {
    ctx.strokeStyle = '#367589'
    ctx.lineWidth = 9
    for (const k of [0, 1]) {
      for (const i of [48, 784]) {
        const v = 148 + 26 * k
        ctx.beginPath()
        ctx.moveTo(i, v)
        ctx.bezierCurveTo(i + 56, v - 62, i + 92, v + 42, i + 190, v - 14)
        ctx.stroke()
      }
    }
    ctx.strokeStyle = accentHex
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(512, 134, 118, Math.PI * 1.12, Math.PI * 1.88)
    ctx.stroke()
  } else {
    ctx.fillStyle = accentHex
    ctx.beginPath()
    ctx.arc(76, 138, 12, 0, Math.PI * 2)
    ctx.arc(w - 76, 138, 12, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#133749'
  const titleSize = title.replace(/\s+/g, '').length >= 6 ? 98 : title.replace(/\s+/g, '').length >= 5 ? 114 : 148
  ctx.font = `bold ${titleSize}px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","Songti SC",serif`
  ctx.fillText(title, w / 2, 142, w - 150)

  ctx.font = 'bold 40px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
  ctx.fillText(kana, w / 2, 232, w - 120)

  ctx.fillStyle = '#fff5d9'
  ctx.font = 'bold 40px Georgia, serif'
  ctx.fillText(en, w / 2, 334, w - 80)

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeTimetableTexture(name: string, subtitle = '時刻表'): CanvasTexture {
  const w = 256
  const h = 384
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fcf4df'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#144c5c'
  ctx.fillRect(0, 0, w, 58)
  ctx.fillStyle = '#fff4d4'
  ctx.font = 'bold 26px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(subtitle, w / 2, 38)
  ctx.fillStyle = '#253944'
  ctx.font = '600 17px sans-serif'
  ctx.fillText(name, w / 2, 86, w - 24)
  ctx.strokeStyle = '#9aa8aa'
  ctx.lineWidth = 2
  for (let i = 0; i < 8; i++) {
    const y = 116 + i * 30
    ctx.beginPath()
    ctx.moveTo(18, y)
    ctx.lineTo(w - 18, y)
    ctx.stroke()
    ctx.fillStyle = '#1c4f5f'
    ctx.font = 'bold 16px monospace'
    ctx.textAlign = 'left'
    ctx.fillText(`${String(6 + i * 2).padStart(2, '0')}`, 24, y - 8)
    ctx.fillStyle = '#334852'
    ctx.fillText('05  25  45', 66, y - 8)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeTideGaugeTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#f5ecd2'
  g.fillRect(0, 0, 64, 512)
  g.fillStyle = '#1d4c5c'
  for (let i = 0; i < 16; i++) {
    const y = i * 32
    g.fillRect(0, y, i % 2 === 0 ? 34 : 20, 4)
    if (i % 2 === 0) {
      g.font = 'bold 18px monospace'
      g.textAlign = 'right'
      g.textBaseline = 'middle'
      g.fillText(`${(16 - i) * 20}`, 60, y + 16)
    }
  }
  g.fillStyle = '#c8452c'
  g.fillRect(0, 288, 64, 8)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeRoutePostTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const g = c.getContext('2d')!
  g.fillStyle = '#16495d'
  g.fillRect(0, 0, 512, 192)
  g.strokeStyle = '#e7c98f'
  g.lineWidth = 5
  g.strokeRect(8, 8, 496, 176)
  g.fillStyle = '#fff6dc'
  g.font = 'bold 42px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('← 白砂松湾  •  浮波海境 →', 256, 72, 460)
  g.fillStyle = '#f0be43'
  g.font = 'bold 28px Georgia, serif'
  g.fillText('SHIRASUNA BAY   /   UKINAMI', 256, 134, 460)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

const C = {
  cedar: 0x9b653c,
  cedarDark: 0x5c3e2f,
  cedarLight: 0xc28955,
  plankA: 0xa67858,
  plankB: 0xba865f,
  plankC: 0x96704e,
  plankD: 0xb78560,
  tar: 0x24363b,
  copper: 0x5d8276,
  copperBright: 0x9b6e49,
  brass: 0xd89850,
  steel: 0x345562,
  iron: 0x25353e,
  roofTeal: 0x3f737f,
  roofRim: 0x6f949a,
  roofSlate: 0x323e46,
  stoneA: 0xbac0bc,
  stoneB: 0x9ea5a0,
  stoneDark: 0x68706e,
  tactile: 0xf0be43,
  edgeStripe: 0xf7e6be,
  cream: 0xf6ecd6,
  red: 0xc8452c,
  ivory: 0xf0daba,
  deckCap: 0x80604a,
  pineDark: 0x2d543a,
  pineMid: 0x3f6e49,
  pineLit: 0x5a8c57,
  hydrangeaBlue: 0x6d92d4,
  hydrangeaPink: 0xdc93b4,
  hydrangeaLeaf: 0x3f6e3f,
}

// ---------------------------------------------------------------------------
// Shared geometry helpers
// ---------------------------------------------------------------------------

function makeClock(
  parent: Group,
  x: number,
  y: number,
  z: number,
  yaw: number,
  radius: number,
  clockTex: CanvasTexture,
  handMat: MeshBasicMaterial,
  d: Disposables,
  backlit = false,
): ClockRig {
  const mount = new Group()
  mount.position.set(x, y, z)
  mount.rotation.y = yaw
  parent.add(mount)

  const faceGeo = trackGeo(d, new CircleGeometry(radius, 36))
  let face: Mesh
  let dialMat: MeshStandardMaterial | undefined
  if (backlit) {
    dialMat = trackMat(
      d,
      new MeshStandardMaterial({
        map: clockTex,
        emissiveMap: clockTex,
        emissive: 0xffdf99,
        emissiveIntensity: 0.14,
        roughness: 0.35,
      }),
    )
    face = new Mesh(faceGeo, dialMat)
  } else {
    const m = trackMat(d, new MeshBasicMaterial({ map: clockTex }))
    face = new Mesh(faceGeo, m)
  }
  face.position.z = 0.008
  mount.add(face)

  const hGeo = trackGeo(d, new BoxGeometry(radius * 0.08, radius * 0.52, 0.012))
  hGeo.translate(0, radius * 0.24, 0.018)
  const mGeo = trackGeo(d, new BoxGeometry(radius * 0.055, radius * 0.74, 0.012))
  mGeo.translate(0, radius * 0.34, 0.028)

  const hour = new Mesh(hGeo, handMat)
  const minute = new Mesh(mGeo, handMat)
  mount.add(hour, minute)
  return { hour, minute, dialMat }
}

function addPendantLamp(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yTop: number,
  z: number,
  cordLen: number,
  haloMat: SpriteMaterial,
  lamps: LampState[],
  d: Disposables,
  haloScale = 3.4,
) {
  const shadeY = yTop - cordLen
  j.rod([x, yTop, z], [x, shadeY + 0.14, z], 0.022, C.iron)
  j.rod([x, shadeY + 0.16, z], [x, shadeY + 0.06, z], 0.085, C.brass)
  const shadeGeo = trackGeo(d, new CylinderGeometry(0.11, 0.32, 0.14, 16))
  const shadeMat = trackMat(
    d,
    new MeshStandardMaterial({ color: C.steel, roughness: 0.38, metalness: 0.58 }),
  )
  const shadeMesh = new Mesh(shadeGeo, shadeMat)
  shadeMesh.position.set(x, shadeY + 0.02, z)
  parent.add(shadeMesh)

  j.rod([x, shadeY - 0.055, z], [x, shadeY - 0.03, z], 0.325, C.brass)

  const bulbGeo = trackGeo(d, new CylinderGeometry(0.088, 0.115, 0.13, 12))
  const bulbMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff5d8,
      emissive: 0xffb95a,
      emissiveIntensity: 0.15,
      roughness: 0.22,
    }),
  )
  const bulb = new Mesh(bulbGeo, bulbMat)
  bulb.position.set(x, shadeY - 0.09, z)
  parent.add(bulb)

  const halo = new Sprite(haloMat)
  halo.position.set(x, shadeY - 0.12, z)
  halo.scale.set(haloScale, haloScale, 1)
  halo.renderOrder = 7
  parent.add(halo)

  lamps.push({ bulbMat, halo, baseIntensity: 2.3, baseScale: haloScale })
}

function addLanternPost(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yBase: number,
  z: number,
  height: number,
  haloMat: SpriteMaterial,
  lamps: LampState[],
  d: Disposables,
  haloScale = 3.2,
  copper = false,
) {
  const poleCol = copper ? C.copperBright : C.iron
  j.rod([x, yBase, z], [x, yBase + height, z], 0.055, poleCol)
  j.box([x, yBase + 0.16, z], 0.19, 0.32, 0.19, 0, poleCol)
  j.box([x, yBase + height, z], 0.44, 0.08, 0.44, 0, C.roofSlate)
  j.box([x, yBase + height + 0.07, z], 0.26, 0.07, 0.26, 0, C.roofSlate)
  j.box([x, yBase + height - 0.28, z], 0.29, 0.05, 0.29, 0, poleCol)

  const glassGeo = trackGeo(d, new BoxGeometry(0.24, 0.28, 0.24))
  const bulbMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffb14d,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    }),
  )
  const lantern = new Mesh(glassGeo, bulbMat)
  lantern.position.set(x, yBase + height - 0.14, z)
  parent.add(lantern)

  const halo = new Sprite(haloMat)
  halo.position.set(x, yBase + height - 0.12, z)
  halo.scale.set(haloScale, haloScale, 1)
  halo.renderOrder = 7
  parent.add(halo)

  lamps.push({ bulbMat, halo, baseIntensity: 2.0, baseScale: haloScale })
}

function addFootlight(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yBase: number,
  z: number,
  lamps: LampState[],
  d: Disposables,
  haloMat?: SpriteMaterial,
  intensity = 1.45,
  haloScale = 0,
) {
  j.box([x, yBase + 0.14, z], 0.12, 0.28, 0.12, 0, C.iron)
  j.box([x, yBase + 0.30, z], 0.16, 0.04, 0.16, 0, C.brass)
  const geo = trackGeo(d, new BoxGeometry(0.09, 0.10, 0.09))
  const bulbMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff1c9,
      emissive: 0xffb452,
      emissiveIntensity: 0.18,
      roughness: 0.25,
    }),
  )
  const m = new Mesh(geo, bulbMat)
  m.position.set(x, yBase + 0.21, z)
  parent.add(m)
  let halo: Sprite | undefined
  if (haloMat && haloScale > 0) {
    halo = new Sprite(haloMat)
    halo.position.set(x, yBase + 0.22, z)
    halo.scale.set(haloScale, haloScale, 1)
    halo.renderOrder = 7
    parent.add(halo)
  }
  lamps.push({ bulbMat, halo, baseIntensity: intensity, baseScale: haloScale })
}

function addPerchedGull(
  j: ReturnType<typeof joinery>,
  x: number,
  y: number,
  z: number,
  yaw = 0,
) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c - lz * s,
    y + ly,
    z + lx * s + lz * c,
  ]
  // Legs
  j.rod(pt(-0.04, 0, 0), pt(-0.04, 0.11, 0), 0.012, 0xd8a846)
  j.rod(pt(0.04, 0, 0), pt(0.04, 0.11, 0), 0.012, 0xd8a846)
  // Body & folded slate wings
  j.box(pt(0, 0.17, 0), 0.15, 0.12, 0.28, yaw, 0xf5f5f0)
  j.box(pt(-0.075, 0.18, -0.02), 0.035, 0.09, 0.24, yaw, 0x8d9aa4)
  j.box(pt(0.075, 0.18, -0.02), 0.035, 0.09, 0.24, yaw, 0x8d9aa4)
  // Tail with dark sub-terminal band (black-tailed gull / ウミネコ)
  j.box(pt(0, 0.16, -0.18), 0.09, 0.04, 0.12, yaw, 0x26323a)
  // Head & yellow beak with red tip
  j.box(pt(0, 0.27, 0.10), 0.10, 0.10, 0.11, yaw, 0xfafaf6)
  j.rod(pt(0, 0.26, 0.15), pt(0, 0.25, 0.23), 0.018, 0xe8b53a)
  j.rod(pt(0, 0.25, 0.21), pt(0, 0.245, 0.25), 0.014, 0xc8452c)
}

function addMooringBuoy(
  parent: Group,
  x: number,
  z: number,
  phase: number,
  d: Disposables,
): BobbingBoat {
  const buoy = new Group()
  buoy.position.set(x, 0.02, z)
  const bj = joinery()
  bj.rod([0, -0.22, 0], [0, 0.04, 0], 0.24, C.red)
  bj.rod([0, 0.04, 0], [0, 0.20, 0], 0.22, C.ivory)
  bj.rod([0, 0.20, 0], [0, 0.36, 0], 0.14, C.red)
  bj.rod([0, 0.36, 0], [0, 0.48, 0], 0.03, C.iron)
  const mesh = bj.build(buoy, 'MooringBuoy')
  trackGeo(d, mesh.geometry)
  if (mesh.material instanceof Material) trackMat(d, mesh.material)
  parent.add(buoy)
  return { group: buoy, baseY: 0.02, phase }
}

function addSlattedBench(
  j: ReturnType<typeof joinery>,
  cx: number,
  yFloor: number,
  cz: number,
  length: number,
  withBackrest = true,
) {
  const legCount = length >= 4.2 ? 3 : 2
  for (let i = 0; i < legCount; i++) {
    const lx = cx - length * 0.42 + (i / (legCount - 1)) * length * 0.84
    j.box([lx, yFloor + 0.21, cz - 0.18], 0.08, 0.42, 0.09, 0, C.steel)
    j.box([lx, yFloor + 0.21, cz + 0.18], 0.08, 0.42, 0.09, 0, C.steel)
    j.box([lx, yFloor + 0.40, cz], 0.08, 0.06, 0.56, 0, C.steel)
    if (withBackrest) {
      j.rod([lx, yFloor + 0.34, cz + 0.24], [lx, yFloor + 0.96, cz + 0.36], 0.036, C.steel)
    }
  }
  const tones = [C.plankA, C.cedarLight, C.plankC, C.plankD, C.cedar]
  for (let s = 0; s < 4; s++) {
    const sz = cz - 0.21 + s * 0.14
    j.box([cx, yFloor + 0.46, sz], length, 0.065, 0.12, 0, tones[(s * 3) % tones.length])
  }
  if (withBackrest) {
    for (let s = 0; s < 3; s++) {
      j.box(
        [cx, yFloor + 0.62 + s * 0.14, cz + 0.28 + s * 0.025],
        length,
        0.11,
        0.055,
        0,
        tones[(s + 1) % tones.length],
      )
    }
  }
}

function addLifebuoy(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  y: number,
  z: number,
  rotY: number,
  d: Disposables,
) {
  const ringGeo = trackGeo(d, new TorusGeometry(0.38, 0.095, 10, 32))
  const ringMat = trackMat(d, new MeshStandardMaterial({ color: C.red, roughness: 0.48, metalness: 0.05 }))
  const ring = new Mesh(ringGeo, ringMat)
  ring.position.set(x, y, z)
  ring.rotation.y = rotY
  ring.castShadow = true
  parent.add(ring)

  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const dx = Math.cos(a) * 0.38 * Math.cos(rotY)
    const dz = -Math.cos(a) * 0.38 * Math.sin(rotY)
    const dy = Math.sin(a) * 0.38
    j.box([x + dx, y + dy, z + dz], 0.19, 0.19, 0.21, rotY, C.ivory)
  }
}

function addBicycle(j: ReturnType<typeof joinery>, x: number, y: number, z: number, yaw = 0) {
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * cos - lz * sin,
    y + ly,
    z + lx * sin + lz * cos,
  ]
  const frameCol = 0x2f6d7d
  for (const wx of [-0.52, 0.52]) {
    j.rod(pt(wx, 0.34, -0.025), pt(wx, 0.34, 0.025), 0.34, 0x242d33)
    j.rod(pt(wx, 0.34, -0.03), pt(wx, 0.34, 0.03), 0.27, 0xd9dee0)
  }
  j.rod(pt(-0.52, 0.34, 0), pt(-0.08, 0.34, 0), 0.022, frameCol)
  j.rod(pt(-0.08, 0.34, 0), pt(0.36, 0.72, 0), 0.024, frameCol)
  j.rod(pt(-0.52, 0.34, 0), pt(-0.18, 0.76, 0), 0.02, frameCol)
  j.rod(pt(0.52, 0.34, 0), pt(0.34, 0.94, 0), 0.022, frameCol)
  j.rod(pt(0.34, 0.94, -0.22), pt(0.34, 0.94, 0.22), 0.02, 0xccd3d6)
  j.box(pt(-0.2, 0.80, 0), 0.24, 0.06, 0.14, yaw, 0x5c3e2f)
  j.box(pt(0.46, 0.76, 0), 0.24, 0.22, 0.30, yaw, 0xc9a06c)
}

function addHydrangeaPlanter(j: ReturnType<typeof joinery>, x: number, y: number, z: number, pink = false) {
  j.box([x, y + 0.22, z], 1.15, 0.44, 0.62, 0, C.cedarDark)
  j.box([x, y + 0.44, z], 1.22, 0.06, 0.68, 0, C.cedarLight)
  j.box([x, y + 0.54, z], 0.98, 0.22, 0.46, 0, C.hydrangeaLeaf)
  const colA = pink ? C.hydrangeaPink : C.hydrangeaBlue
  const colB = pink ? 0xeab0ca : 0x8fb2eb
  for (const [dx, dz, r, c] of [
    [-0.3, -0.05, 0.18, colA],
    [0.02, 0.06, 0.21, colB],
    [0.32, -0.04, 0.17, colA],
    [-0.12, 0.10, 0.15, colB],
  ] as const) {
    j.rod([x + dx, y + 0.56, z + dz], [x + dx, y + 0.76, z + dz], r, c)
  }
}

function addSignboard(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yCenter: number,
  z: number,
  yaw: number,
  width: number,
  height: number,
  tex: CanvasTexture,
  haloMat: SpriteMaterial,
  lamps: LampState[],
  d: Disposables,
  hoodedLamp = true,
) {
  trackTex(d, tex)
  const g = new Group()
  g.position.set(x, 0, z)
  g.rotation.y = yaw
  parent.add(g)

  const postHalf = width * 0.42
  j.rod(
    [x - postHalf * Math.cos(yaw), 0.60, z + postHalf * Math.sin(yaw)],
    [x - postHalf * Math.cos(yaw), yCenter + height * 0.55, z + postHalf * Math.sin(yaw)],
    0.062,
    C.steel,
  )
  j.rod(
    [x + postHalf * Math.cos(yaw), 0.60, z - postHalf * Math.sin(yaw)],
    [x + postHalf * Math.cos(yaw), yCenter + height * 0.55, z - postHalf * Math.sin(yaw)],
    0.062,
    C.steel,
  )
  j.box([x, yCenter, z], width + 0.16, height + 0.14, 0.14, yaw, C.steel)

  const faceGeo = trackGeo(d, new PlaneGeometry(width, height))
  const faceMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.14,
      roughness: 0.32,
      metalness: 0.08,
    }),
  )

  const front = new Mesh(faceGeo, faceMat)
  front.position.set(0, yCenter, -0.075)
  front.rotation.y = Math.PI
  g.add(front)

  const back = new Mesh(faceGeo, faceMat)
  back.position.set(0, yCenter, 0.075)
  g.add(back)

  if (hoodedLamp) {
    const hoodY = yCenter + height * 0.5 + 0.16
    const nX = -Math.sin(yaw)
    const nZ = -Math.cos(yaw)
    j.box([x + nX * 0.18, hoodY, z + nZ * 0.18], width * 0.62, 0.10, 0.22, yaw, C.steel)
    const bulbGeo = trackGeo(d, new BoxGeometry(width * 0.56, 0.04, 0.12))
    const bulbMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffd088,
        emissiveIntensity: 0.2,
        roughness: 0.2,
      }),
    )
    const bulb = new Mesh(bulbGeo, bulbMat)
    bulb.position.set(0, hoodY - 0.06, -0.22)
    g.add(bulb)

    const halo = new Sprite(haloMat)
    halo.position.set(x + nX * 0.28, hoodY - 0.08, z + nZ * 0.28)
    halo.scale.set(2.2, 1.4, 1)
    halo.renderOrder = 7
    parent.add(halo)
    lamps.push({ bulbMat, halo, baseIntensity: 1.5, baseScale: 2.2 })
  }

  return faceMat
}

function addWoodenBoat(
  parent: Group,
  x: number,
  z: number,
  yaw: number,
  d: Disposables,
  haloMat?: SpriteMaterial,
  lamps?: LampState[],
  withSternLantern = false,
): BobbingBoat {
  const boat = new Group()
  boat.position.set(x, 0.05, z)
  boat.rotation.y = yaw
  const bj = joinery()
  bj.box([0, 0.16, 0], 3.3, 0.16, 1.32, 0, C.cedarDark)
  bj.box([0, 0.34, 0.62], 3.4, 0.36, 0.12, 0, C.cedarLight)
  bj.box([0, 0.34, -0.62], 3.4, 0.36, 0.12, 0, C.cedarLight)
  bj.box([1.68, 0.34, 0], 0.14, 0.38, 1.28, 0, C.cedar)
  bj.box([-1.72, 0.38, 0], 0.38, 0.40, 0.90, 0, C.cedar)
  bj.box([-1.98, 0.44, 0], 0.30, 0.44, 0.44, 0, C.cedarDark)
  bj.box([0, 0.52, 0.65], 3.44, 0.07, 0.08, 0, 0x2f6d82)
  bj.box([0, 0.52, -0.65], 3.44, 0.07, 0.08, 0, 0x2f6d82)
  bj.box([0.55, 0.36, 0], 0.32, 0.05, 1.18, 0, C.plankB)
  bj.box([-0.55, 0.36, 0], 0.32, 0.05, 1.18, 0, C.plankB)
  bj.rod([-0.9, 0.42, 0.22], [1.2, 0.46, 0.26], 0.028, C.ivory)
  bj.box([1.22, 0.46, 0.26], 0.48, 0.03, 0.13, 0.05, C.ivory)

  if (withSternLantern && haloMat && lamps) {
    bj.rod([1.68, 0.52, 0], [1.82, 1.28, 0], 0.032, C.iron)
    bj.rod([1.82, 1.28, 0], [1.98, 1.22, 0], 0.024, C.iron)
    const bulbGeo = trackGeo(d, new CylinderGeometry(0.09, 0.11, 0.22, 10))
    const bulbMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xfff5d4,
        emissive: 0xffaa44,
        emissiveIntensity: 0.28,
        roughness: 0.2,
      }),
    )
    const lantern = new Mesh(bulbGeo, bulbMat)
    lantern.position.set(1.98, 1.06, 0)
    boat.add(lantern)

    const halo = new Sprite(haloMat)
    halo.position.set(1.98, 1.06, 0)
    halo.scale.set(2.4, 2.4, 1)
    halo.renderOrder = 7
    boat.add(halo)
    lamps.push({ bulbMat, halo, baseIntensity: 2.4, baseScale: 2.4 })
  }

  const mesh = bj.build(boat, 'WoodenBoat')
  trackGeo(d, mesh.geometry)
  if (mesh.material instanceof Material) trackMat(d, mesh.material)
  parent.add(boat)
  return { group: boat, baseY: 0.04, phase: Math.random() * Math.PI * 2 }
}

function addOrganicRockPine(
  parent: Group,
  x: number,
  z: number,
  d: Disposables,
) {
  const g = new Group()
  g.position.set(x, 0, z)
  parent.add(g)

  // Faceted coastal granite outcrop rising from seabed
  const rockGeo = trackGeo(d, new DodecahedronGeometry(1, 1))
  const rPos = rockGeo.attributes.position as BufferAttribute
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i)
    const vy = rPos.getY(i)
    const vz = rPos.getZ(i)
    const n = 0.8 + 0.26 * Math.sin(vx * 3.5 + vy * 2.8 + vz * 4.2)
    rPos.setXYZ(i, vx * n, vy * n * 0.65, vz * n)
  }
  rockGeo.computeVertexNormals()
  const rockMat = trackMat(d, new MeshStandardMaterial({ color: 0x6c726f, roughness: 0.94, flatShading: true }))
  for (const [rx, ry, rz, sx, sy, sz] of [
    [0, 0.35, 0, 3.6, 2.4, 3.1],
    [-2.4, -0.2, 1.1, 2.1, 1.5, 2.0],
    [2.3, -0.1, -0.9, 1.9, 1.4, 1.8],
  ] as const) {
    const r = new Mesh(rockGeo, rockMat)
    r.position.set(rx, ry, rz)
    r.scale.set(sx, sy, sz)
    r.rotation.y = rx * 0.5
    r.castShadow = r.receiveShadow = true
    g.add(r)
  }

  // Gnarled windswept pine trunk leaning seaward (+Z)
  const j = joinery()
  j.rod([0, 1.1, -0.2], [0.4, 2.8, 0.6], 0.34, 0x4f3829)
  j.rod([0.4, 2.8, 0.6], [1.2, 4.3, 1.3], 0.26, 0x593f2e)
  j.rod([1.2, 4.3, 1.3], [0.8, 5.4, 1.9], 0.18, 0x593f2e)
  j.rod([0.6, 3.2, 0.8], [-1.4, 4.1, 0.2], 0.15, 0x593f2e)
  j.rod([1.0, 4.0, 1.2], [2.4, 4.5, 1.8], 0.14, 0x593f2e)
  const trunk = j.build(g, 'WindsweptPine_Trunk')
  trackGeo(d, trunk.geometry)
  if (trunk.material instanceof Material) trackMat(d, trunk.material)

  // Sculpted organic pine foliage pads (NOT cubes!)
  const lobeGeo = trackGeo(d, new DodecahedronGeometry(1, 1))
  const lp = lobeGeo.attributes.position as BufferAttribute
  for (let i = 0; i < lp.count; i++) {
    const vx = lp.getX(i)
    const vy = lp.getY(i)
    const vz = lp.getZ(i)
    const n = 0.82 + 0.24 * Math.sin(vx * 4.1 - vz * 3.7 + vy * 2.2)
    lp.setXYZ(i, vx * n, vy * n * 0.44, vz * n)
  }
  lobeGeo.computeVertexNormals()
  const matDark = trackMat(d, new MeshStandardMaterial({ color: C.pineDark, roughness: 0.9, flatShading: true }))
  const matMid = trackMat(d, new MeshStandardMaterial({ color: C.pineMid, roughness: 0.88, flatShading: true }))
  const matLit = trackMat(d, new MeshStandardMaterial({ color: C.pineLit, roughness: 0.86, flatShading: true }))
  const pads: [number, number, number, number, number, MeshStandardMaterial][] = [
    [-1.4, 4.15, 0.2, 1.65, 1.2, matDark],
    [-0.9, 4.45, 0.4, 1.25, 0.95, matMid],
    [2.4, 4.6, 1.8, 1.85, 1.25, matDark],
    [2.1, 4.88, 1.7, 1.4, 1.0, matLit],
    [0.8, 5.45, 1.9, 2.15, 1.45, matMid],
    [0.45, 5.78, 1.8, 1.55, 1.05, matLit],
    [1.4, 5.58, 2.3, 1.35, 0.95, matLit],
    [0.2, 4.85, 1.1, 1.3, 0.95, matDark],
  ]
  for (const [px, py, pz, rx, rz, mat] of pads) {
    const m = new Mesh(lobeGeo, mat)
    m.position.set(px, py, pz)
    m.scale.set(rx, 0.88, rz)
    m.rotation.y = px * 0.9 + pz
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
}

function addPlatformSafetyMarkings(
  printAtlas: ReturnType<typeof paper>,
  length: number,
  frontZ: number,
  yTop: number,
) {
  const board = printAtlas.draw(512, 192, ({ rect, text, path }) => {
    rect(0, 0, 400, 600, '#16495d')
    rect(12, 20, 376, 560, '#fff5d9')
    rect(24, 34, 352, 220, '#006453')
    text('乗車口', 200, 146, 128, '#fff5d9', 340, 700)
    text('BOARD HERE', 200, 338, 48, '#16495d', 340, 700, 'Georgia')
    path('#c8452c', [165, 420, 235, 420, 235, 490, 285, 490, 200, 560, 115, 490, 165, 490])
  }, 0.25)

  for (const dx of [-length * 0.30, 0, length * 0.30]) {
    board(dx, yTop + 0.012, frontZ + 0.56, 1.05, 0.52, Math.PI, -Math.PI / 2)
  }
}

// ---------------------------------------------------------------------------
// SK01 Eastern Platform-End Polish (x≈+14.2, z≈1.6..2.6, clear of walk.ts!)
// ---------------------------------------------------------------------------

function buildSK01EasternPolish(shared: SharedStationAssets): Group {
  const g = new Group()
  g.name = 'Station_SK01_EasternPolish'
  const j = joinery()
  const yTop = 0.60

  // Hydrangea planters framing the eastern platform end
  addHydrangeaPlanter(j, 13.7, yTop, 2.75, false)
  addHydrangeaPlanter(j, 14.55, yTop, 3.05, true)

  // Warm wooden station-end lantern post
  addLanternPost(g, j, 14.45, yTop, 1.55, 2.85, shared.haloMat, shared.lamps, shared.disposables, 3.1, true)

  // Wooden coastal route signpost
  const postX = 14.15
  const postZ = 2.2
  j.rod([postX, yTop, postZ], [postX, yTop + 2.38, postZ], 0.075, C.cedarDark)
  j.box([postX, yTop + 2.02, postZ], 1.72, 0.68, 0.10, 0, C.cedarDark)
  const routeTex = trackTex(shared.disposables, makeRoutePostTexture())
  const faceGeo = trackGeo(shared.disposables, new PlaneGeometry(1.62, 0.58))
  const faceMat = trackMat(
    shared.disposables,
    new MeshStandardMaterial({
      map: routeTex,
      emissiveMap: routeTex,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.12,
      roughness: 0.4,
    }),
  )
  shared.signMats.push(faceMat)
  const fA = new Mesh(faceGeo, faceMat)
  fA.position.set(postX, yTop + 2.02, postZ - 0.056)
  fA.rotation.y = Math.PI
  const fB = new Mesh(faceGeo, faceMat)
  fB.position.set(postX, yTop + 2.02, postZ + 0.056)
  g.add(fA, fB)

  const mesh = j.build(g, 'SK01_EasternPolish_Structure', shared.cedarMat)
  trackGeo(shared.disposables, mesh.geometry)
  return g
}

// ---------------------------------------------------------------------------
// SK02 白砂松湾駅 (28m overhaul)
// ---------------------------------------------------------------------------

function hangSign(
  parent: Group,
  shared: { signs: ReturnType<typeof buildFramedSign>[] },
  id: PosterId,
  style: SignStyle,
  width: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
) {
  const s = buildFramedSign({ id, width, style })
  s.group.position.set(x, y, z)
  s.group.rotation.y = rotY
  parent.add(s.group)
  shared.signs.push(s)
}

function buildSK02(spec: StationSpec, shared: SharedStationAssets): Group {
  const g = new Group()
  g.name = 'Station_SK02_ShirasunaBay'
  const j = joinery()
  const print = paper(1024)
  const len = 28.0
  const depth = 4.6
  const frontZ = 1.34
  const backZ = frontZ + depth
  const midZ = frontZ + depth * 0.5
  const yTop = 0.60

  // Timber piling substructure + stone riprap abutment
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.68
    for (const z of [frontZ + 0.45, midZ, backZ - 0.35]) {
      j.rod([x, -2.2, z], [x, yTop - 0.16, z], 0.19, C.cedarDark)
      j.rod([x, -0.5, z], [x, 0.25, z], 0.205, C.tar)
      j.rod([x, 0.28, z], [x, 0.36, z], 0.215, C.copper)
    }
    if (i < 5) {
      j.rod([x, 0.35, backZ - 0.35], [x + 2.68, -0.45, backZ - 0.35], 0.095, C.cedar)
      j.rod([x, -0.45, frontZ + 0.45], [x + 2.68, 0.35, frontZ + 0.45], 0.085, C.cedar)
    }
    j.box([x, yTop - 0.18, midZ], 0.22, 0.22, depth + 0.12, 0, C.cedarDark)
  }
  // Stone riprap abutment under mid-shelter
  j.box([0, -1.0, backZ + 0.9], 10.5, 2.2, 2.4, 0, C.stoneB)

  // Longitudinal joists & individually toned weathered cedar planks
  for (const z of [frontZ + 0.2, frontZ + 1.4, frontZ + 2.8, backZ - 0.2]) {
    j.box([0, yTop - 0.09, z], len, 0.16, 0.16, 0, C.deckCap)
  }
  const plankCount = 84
  const plankW = len / plankCount
  const tones = [C.plankA, C.plankB, C.plankC, C.plankD]
  for (let i = 0; i < plankCount; i++) {
    const px = -len / 2 + plankW * (i + 0.5)
    j.box([px, yTop - 0.035, midZ], plankW - 0.014, 0.07, depth, 0, tones[(i * 7 + (i % 3)) % tones.length])
  }
  j.box([0, yTop + 0.008, frontZ + 0.32], len - 0.6, 0.016, 0.26, 0, C.tactile)
  j.box([0, yTop - 0.04, frontZ + 0.02], len, 0.16, 0.06, 0, C.cedarDark)
  j.box([0, yTop - 0.04, backZ - 0.02], len, 0.16, 0.06, 0, C.cedarDark)

  // Sea-side railing + deck-edge warm footlights + coin-operated binocular telescope
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const rx = sx * (5.6 + i * 2.4)
      j.rod([rx, yTop, backZ - 0.18], [rx, yTop + 0.96, backZ - 0.18], 0.055, C.cedarDark)
      addFootlight(g, j, rx, yTop, frontZ + 0.85, shared.lamps, shared.disposables)
    }
    j.box([sx * 9.2, yTop + 0.94, backZ - 0.18], 7.4, 0.07, 0.09, 0, C.cedarLight)
    j.box([sx * 9.2, yTop + 0.50, backZ - 0.18], 7.4, 0.05, 0.06, 0, C.cedar)
    j.rod([sx * 12.6, yTop, backZ - 0.55], [sx * 12.6, yTop + 0.6, backZ - 0.55], 0.15, C.iron)
    j.rod([sx * 12.6, yTop + 0.58, backZ - 0.55], [sx * 12.6, yTop + 0.65, backZ - 0.55], 0.18, C.iron)
  }
  // Seaside binocular telescope on railing
  j.rod([-6.4, yTop, backZ - 0.42], [-6.4, yTop + 1.28, backZ - 0.42], 0.06, C.steel)
  j.box([-6.4, yTop + 1.32, backZ - 0.42], 0.24, 0.16, 0.42, 0.12, 0x3b7a8a)

  // Pitched kawara-tile roof waiting shelter with framed mullioned glass windbreaks
  const shW = 9.4
  const shZ = backZ - 1.45
  for (const px of [-shW / 2 + 0.28, -1.6, 1.6, shW / 2 - 0.28]) {
    j.box([px, yTop + 1.5, backZ - 0.35], 0.17, 3.0, 0.17, 0, C.cedar)
    j.box([px, yTop + 1.42, shZ - 1.08], 0.16, 2.84, 0.16, 0, C.cedar)
    j.box([px, yTop + 0.18, backZ - 0.35], 0.22, 0.36, 0.22, 0, C.steel)
  }
  // Wainscot + glass windbreak panels
  j.box([0, yTop + 0.55, backZ - 0.35], shW - 0.25, 1.1, 0.12, 0, C.cedarLight)
  const glassMat = trackMat(
    shared.disposables,
    new MeshStandardMaterial({ color: 0x9ec6d4, transparent: true, opacity: 0.34, roughness: 0.12, metalness: 0.2 }),
  )
  const glassGeo = trackGeo(shared.disposables, new BoxGeometry(shW - 0.6, 1.28, 0.04))
  const windGlass = new Mesh(glassGeo, glassMat)
  windGlass.position.set(0, yTop + 1.75, backZ - 0.35)
  g.add(windGlass)
  for (let i = -3; i <= 3; i++) {
    j.box([i * 1.25, yTop + 1.75, backZ - 0.35], 0.06, 1.32, 0.08, 0, C.cedarDark)
  }
  // Pitched kawara roof slopes
  const roofMat = trackMat(shared.disposables, applySeasonalSurface(new MeshStandardMaterial({ color: C.roofSlate, roughness: 0.56, metalness: 0.15 }), 'solid'))
  const slopeGeo = trackGeo(shared.disposables, new BoxGeometry(shW + 1.1, 0.13, 2.15))
  for (const side of [-1, 1]) {
    const s = new Mesh(slopeGeo, roofMat)
    s.position.set(0, yTop + 3.24, shZ + side * 0.94)
    s.rotation.x = side * 0.31
    s.castShadow = s.receiveShadow = true
    g.add(s)
  }
  j.box([0, yTop + 3.56, shZ], shW + 1.18, 0.16, 0.24, 0, C.roofRim)

  // Slatted cedar benches
  addSlattedBench(j, -2.2, yTop, backZ - 0.85, 3.8, true)
  addSlattedBench(j, 2.2, yTop, backZ - 0.85, 3.8, true)

  // Live station clock under eaves
  j.box([0, yTop + 2.86, shZ - 1.18], 0.72, 0.72, 0.14, 0, C.steel)
  shared.clocks.push(
    makeClock(g, 0, yTop + 2.86, shZ - 1.26, Math.PI, 0.29, shared.clockTex, shared.handMat, shared.disposables, true),
  )

  // Brass pendant lamps under shelter
  addPendantLamp(g, j, -2.8, yTop + 2.94, shZ - 0.25, 0.3, shared.haloMat, shared.lamps, shared.disposables)
  addPendantLamp(g, j, 2.8, yTop + 2.94, shZ - 0.25, 0.3, shared.haloMat, shared.lamps, shared.disposables)

  // Wooden bicycle shelter + 2 bicycles on west end
  j.box([-9.8, yTop + 2.15, backZ - 1.2], 4.2, 0.10, 1.9, 0, C.roofTeal)
  for (const bx of [-11.7, -7.9]) {
    j.rod([bx, yTop, backZ - 0.45], [bx, yTop + 2.15, backZ - 0.45], 0.06, C.cedarDark)
    j.rod([bx, yTop, backZ - 1.95], [bx, yTop + 2.02, backZ - 1.95], 0.06, C.cedarDark)
  }
  addBicycle(j, -10.5, yTop, backZ - 1.2, 0.18)
  addBicycle(j, -9.1, yTop, backZ - 1.2, -0.1)

  // Illuminated enamel signboard
  const signTex = makeEnamelSignTexture('白砂松湾', 'しらすなまつわん', 'S H I R A S U N A  B A Y', '#2c8fa3', true)
  const signMat = addSignboard(
    g,
    j,
    7.8,
    yTop + 2.08,
    frontZ + 2.15,
    0,
    3.2,
    1.08,
    signTex,
    shared.haloMat,
    shared.lamps,
    shared.disposables,
  )
  shared.signMats.push(signMat)

  // Floating wooden jetty + 2 moored wooden rowboats + lobster traps, pier lantern, buoys & perched gull
  j.box([9.2, 0.18, backZ + 2.6], 7.6, 0.24, 2.3, 0, C.plankB)
  j.box([9.2, 0.02, backZ + 2.6], 7.5, 0.26, 2.2, 0, C.tar)
  j.rod([6.2, -1.6, backZ + 3.55], [6.2, 1.05, backZ + 3.55], 0.16, C.cedarDark)
  j.rod([12.2, -1.6, backZ + 3.55], [12.2, 1.05, backZ + 3.55], 0.16, C.cedarDark)
  // Stacked lobster traps & floats on jetty
  j.box([6.9, 0.48, backZ + 2.2], 0.85, 0.42, 0.62, 0.14, 0x3b6f7a)
  j.box([7.0, 0.90, backZ + 2.22], 0.78, 0.40, 0.58, -0.08, 0x4b7f8a)
  j.rod([8.0, 0.32, backZ + 2.0], [8.0, 0.62, backZ + 2.0], 0.16, C.red)
  j.rod([8.35, 0.32, backZ + 2.15], [8.35, 0.58, backZ + 2.15], 0.14, 0xf2bf43)

  // Wooden pier lantern on jetty edge + perched white coastal gull on piling
  addLanternPost(g, j, 12.2, 0.30, backZ + 2.15, 2.15, shared.haloMat, shared.lamps, shared.disposables, 2.6, false)
  addPerchedGull(j, 6.2, 1.05, backZ + 3.55, 0.55)

  // Swaying red-white mooring buoys
  shared.boats.push(addMooringBuoy(g, 7.6, backZ + 6.3, 0.8, shared.disposables))
  shared.boats.push(addMooringBuoy(g, 12.8, backZ + 5.7, 2.6, shared.disposables))

  shared.boats.push(addWoodenBoat(g, 9.8, backZ + 4.9, 0.08, shared.disposables))
  shared.boats.push(addWoodenBoat(g, 5.2, backZ + 5.2, -0.22, shared.disposables))

  // Faceted coastal rock outcrop crowned by an organic gnarled windswept pine tree + companion tide-rock & coastal grass tufts
  addOrganicRockPine(g, -14.2, backZ + 2.8, shared.disposables)
  j.rod([-10.6, -0.8, backZ + 4.2], [-10.6, 0.55, backZ + 4.2], 1.45, C.stoneDark)
  j.rod([-10.1, 0.1, backZ + 4.0], [-10.1, 0.82, backZ + 4.0], 0.85, C.stoneB)
  // Coastal grass tufts on rock ledge
  for (const [gx, gz] of [
    [-12.8, backZ + 2.1],
    [-13.4, backZ + 3.4],
    [-10.4, backZ + 4.1],
  ] as const) {
    j.rod([gx, 0.45, gz], [gx - 0.12, 1.05, gz + 0.08], 0.04, C.pineLit)
    j.rod([gx, 0.45, gz], [gx + 0.14, 0.98, gz - 0.06], 0.038, C.pineMid)
    j.rod([gx, 0.45, gz], [gx + 0.04, 1.12, gz + 0.12], 0.036, C.pineDark)
  }

  addPlatformSafetyMarkings(print, len, frontZ, yTop)
  const builtPrint = print.install(g, 'SK02_Print')
  trackGeo(shared.disposables, builtPrint.mesh.geometry)
  trackMat(shared.disposables, builtPrint.material)
  trackTex(shared.disposables, builtPrint.map)

  // Wave 9: backlit glass case + enamel yellow-line plate on the shelter back wall (viewers face -Z)
  hangSign(g, shared, 'poster-island-loop', 'glassCase', 0.85, -3.2, yTop + 1.45, backZ - 0.44, Math.PI)
  hangSign(g, shared, 'safety-yellow-line', 'enamel', 0.72, 3.2, yTop + 1.3, backZ - 0.44, Math.PI)

  const mesh = j.build(g, 'SK02_Structure', shared.cedarMat)
  trackGeo(shared.disposables, mesh.geometry)
  void spec
  return g
}

// ---------------------------------------------------------------------------
// SK03 望海灯台港駅
// ---------------------------------------------------------------------------

function buildSK03(spec: StationSpec, shared: SharedStationAssets): Group {
  const g = new Group()
  g.name = 'Station_SK03_BokaiPort'
  const j = joinery()
  const print = paper(1024)
  const len = 24.0
  const depth = 5.4
  const frontZ = 1.34
  const backZ = frontZ + depth
  const midZ = frontZ + depth * 0.5
  const yTop = 0.60

  // Stone-coped harbor platform plinth
  j.box([0, -0.82, midZ], len, 2.74, depth, 0, C.stoneB)
  j.box([0, -0.25, frontZ + 0.04], len + 0.08, 0.72, 0.18, 0, C.stoneDark)
  j.box([0, yTop - 0.06, midZ], len + 0.18, 0.12, depth + 0.18, 0, C.stoneA)
  j.box([0, yTop + 0.008, frontZ + 0.34], len - 0.6, 0.016, 0.28, 0, C.tactile)

  // Hipped tiled cedar pavilion with wooden lattice transoms
  const pavW = 9.8
  const pavD = 3.5
  const pavZ = backZ - 1.9
  for (const px of [-pavW / 2 + 0.3, -1.7, 1.7, pavW / 2 - 0.3]) {
    for (const pz of [pavZ - pavD / 2 + 0.25, pavZ + pavD / 2 - 0.25]) {
      j.box([px, yTop + 1.55, pz], 0.19, 3.1, 0.19, 0, C.cedar)
      j.box([px, yTop + 0.22, pz], 0.26, 0.44, 0.26, 0, C.stoneDark)
    }
  }
  j.box([0, yTop + 0.58, pavZ + pavD / 2 - 0.22], pavW - 0.4, 1.16, 0.18, 0, C.stoneA)
  j.box([0, yTop + 1.82, pavZ + pavD / 2 - 0.22], pavW - 0.4, 1.24, 0.10, 0, C.cedarLight)
  // Lattice transom frieze
  for (let i = -9; i <= 9; i++) {
    j.box([i * 0.46, yTop + 2.78, pavZ - pavD / 2 + 0.25], 0.04, 0.42, 0.05, 0, C.cedarDark)
  }
  j.box([0, yTop + 3.14, pavZ], pavW + 1.2, 0.18, pavD + 1.2, 0, C.cedarDark)
  j.box([0, yTop + 3.40, pavZ], pavW + 0.4, 0.36, pavD + 0.4, 0, C.roofSlate)
  j.box([0, yTop + 3.74, pavZ], pavW - 1.5, 0.34, pavD - 1.1, 0, C.roofSlate)
  j.box([0, yTop + 4.00, pavZ], pavW - 3.8, 0.18, 0.45, 0, C.roofRim)

  addSlattedBench(j, -2.2, yTop, pavZ + 0.65, 3.6, true)
  addSlattedBench(j, 2.2, yTop, pavZ + 0.65, 3.6, true)

  // Vintage luggage trolley on east side
  j.box([6.1, yTop + 0.26, midZ + 0.3], 1.15, 0.10, 0.72, 0.16, C.copperBright)
  j.rod([6.6, yTop + 0.26, midZ + 0.22], [6.6, yTop + 1.05, midZ + 0.22], 0.032, C.iron)
  j.rod([6.6, yTop + 0.26, midZ + 0.38], [6.6, yTop + 1.05, midZ + 0.38], 0.032, C.iron)
  j.box([5.95, yTop + 0.56, midZ + 0.28], 0.62, 0.48, 0.34, 0.12, 0x6f472d)
  j.box([6.05, yTop + 0.90, midZ + 0.26], 0.46, 0.24, 0.28, -0.06, 0x2d5c6c)

  // Working station clock
  j.box([0, yTop + 2.86, pavZ - pavD / 2 - 0.12], 0.74, 0.74, 0.16, 0, C.steel)
  shared.clocks.push(
    makeClock(g, 0, yTop + 2.86, pavZ - pavD / 2 - 0.21, Math.PI, 0.30, shared.clockTex, shared.handMat, shared.disposables, true),
  )

  addPendantLamp(g, j, -3.0, yTop + 3.04, pavZ - 0.2, 0.32, shared.haloMat, shared.lamps, shared.disposables)
  addPendantLamp(g, j, 3.0, yTop + 3.04, pavZ - 0.2, 0.32, shared.haloMat, shared.lamps, shared.disposables)
  addLanternPost(g, j, -9.8, yTop, midZ + 0.6, 3.25, shared.haloMat, shared.lamps, shared.disposables, 3.4, true)
  addLanternPost(g, j, 9.8, yTop, midZ + 0.6, 3.25, shared.haloMat, shared.lamps, shared.disposables, 3.4, true)

  // Wide stone stairs with iron handrails descending onto portDistrict quay
  for (let i = 0; i < 4; i++) {
    j.box([0, yTop - 0.12 - i * 0.12, backZ + 0.35 + i * 0.48], 5.2, 0.16, 0.50, 0, i % 2 ? C.stoneA : C.stoneB)
  }
  for (const sx of [-2.55, 2.55]) {
    j.rod([sx, yTop + 0.9, backZ + 0.1], [sx, yTop + 0.42, backZ + 1.9], 0.042, C.iron)
    j.rod([sx, yTop, backZ + 0.1], [sx, yTop + 0.9, backZ + 0.1], 0.045, C.iron)
    j.rod([sx, 0.1, backZ + 1.9], [sx, yTop + 0.42, backZ + 1.9], 0.045, C.iron)
  }

  // Enamel signboard
  const signTex = makeEnamelSignTexture('望海灯台港', 'ぼうかいとうだいこう', 'B O K A I  P O R T', '#d45a3a')
  const signMat = addSignboard(
    g,
    j,
    -7.4,
    yTop + 2.1,
    frontZ + 2.2,
    0,
    3.3,
    1.08,
    signTex,
    shared.haloMat,
    shared.lamps,
    shared.disposables,
  )
  shared.signMats.push(signMat)

  // Ferry departure timetable board
  const ttTex = trackTex(shared.disposables, makeTimetableTexture('碧風丸 定期航路', '航路時刻表'))
  const ttGeo = trackGeo(shared.disposables, new PlaneGeometry(0.68, 0.98))
  const ttMat = trackMat(shared.disposables, new MeshStandardMaterial({ map: ttTex, roughness: 0.45 }))
  const tt = new Mesh(ttGeo, ttMat)
  tt.position.set(0, yTop + 1.72, pavZ + pavD / 2 - 0.30)
  tt.rotation.y = Math.PI
  g.add(tt)

  addPlatformSafetyMarkings(print, len, frontZ, yTop)
  const builtPrint = print.install(g, 'SK03_Print')
  trackGeo(shared.disposables, builtPrint.mesh.geometry)
  trackMat(shared.disposables, builtPrint.material)
  trackTex(shared.disposables, builtPrint.map)

  const mesh = j.build(g, 'SK03_Structure', shared.cedarMat)
  trackGeo(shared.disposables, mesh.geometry)
  void spec
  return g
}

// ---------------------------------------------------------------------------
// SK04 風鈴花見ヶ丘駅 (with swaying glass wind-chimes 風鈴)
// ---------------------------------------------------------------------------

function buildSK04(spec: StationSpec, shared: SharedStationAssets): Group {
  const g = new Group()
  g.name = 'Station_SK04_Hanamigaoka'
  const j = joinery()
  const print = paper(1024)
  const len = 22.0
  const depth = 4.8
  const frontZ = 1.34
  const backZ = frontZ + depth
  const midZ = frontZ + depth * 0.5
  const yTop = 0.60

  j.box([0, -0.82, midZ], len, 2.74, depth, 0, C.stoneB)
  j.box([0, yTop - 0.08, frontZ + 0.32], len, 0.16, 0.64, 0, C.stoneA)
  const plankCount = 58
  const plankW = len / plankCount
  const tones = [C.plankA, C.plankB, C.plankC, C.plankD]
  for (let i = 0; i < plankCount; i++) {
    const px = -len / 2 + plankW * (i + 0.5)
    j.box([px, yTop - 0.03, frontZ + 0.64 + (depth - 0.64) * 0.5], plankW - 0.015, 0.06, depth - 0.64, 0, tones[i % tones.length])
  }
  j.box([0, yTop + 0.008, frontZ + 0.32], len - 0.6, 0.016, 0.26, 0, C.tactile)

  // Wooden balustrade with central opening for flowerHill staircase bridge
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const rx = sx * (2.6 + i * 2.55)
      j.rod([rx, yTop, backZ - 0.16], [rx, yTop + 1.0, backZ - 0.16], 0.06, C.cedarDark)
    }
    j.box([sx * 6.4, yTop + 0.96, backZ - 0.16], 7.8, 0.08, 0.11, 0, C.cedarLight)
    j.box([sx * 6.4, yTop + 0.48, backZ - 0.16], 7.8, 0.05, 0.07, 0, C.cedar)
  }

  // Pitched tiled roof shelter
  const shW = 9.0
  const shZ = backZ - 1.55
  for (const px of [-shW / 2 + 0.3, shW / 2 - 0.3]) {
    j.box([px, yTop + 1.48, shZ + 1.1], 0.17, 2.96, 0.17, 0, C.cedar)
    j.box([px, yTop + 1.42, shZ - 1.05], 0.17, 2.84, 0.17, 0, C.cedar)
    j.rod([px, yTop + 2.25, shZ + 1.1], [px, yTop + 2.92, shZ + 0.4], 0.08, C.cedarDark)
    j.rod([px, yTop + 2.25, shZ - 1.05], [px, yTop + 2.92, shZ - 0.35], 0.08, C.cedarDark)
  }
  const roofGeo = trackGeo(shared.disposables, new BoxGeometry(shW + 1.0, 0.11, 2.15))
  const roofMat = trackMat(shared.disposables, applySeasonalSurface(new MeshStandardMaterial({ color: C.roofSlate, roughness: 0.62 }), 'solid'))
  for (const side of [-1, 1]) {
    const r = new Mesh(roofGeo, roofMat)
    r.position.set(0, yTop + 3.16, shZ + side * 0.92)
    r.rotation.x = side * 0.28
    r.castShadow = r.receiveShadow = true
    g.add(r)
  }
  j.box([0, yTop + 3.45, shZ], shW + 1.08, 0.14, 0.24, 0, C.roofRim)

  // Hanging glass wind-chimes (風鈴) with painted tanzaku paper strips swaying in the breeze!
  const bellGeo = trackGeo(shared.disposables, new CylinderGeometry(0.055, 0.085, 0.11, 10))
  const stripGeo = trackGeo(shared.disposables, new PlaneGeometry(0.085, 0.34))
  const glassChimeMat = trackMat(
    shared.disposables,
    new MeshStandardMaterial({
      color: 0xb6e8f2,
      emissive: 0x99d8f0,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
    }),
  )
  const tanzakuCols = [0xf26f63, 0x4ca6d1, 0xf2c94c, 0x89c78d, 0xd88ac2]
  for (let i = 0; i < 7; i++) {
    const cx = -3.3 + i * 1.1
    const pivot = new Group()
    pivot.position.set(cx, yTop + 2.86, shZ - 1.16)
    const bell = new Mesh(bellGeo, glassChimeMat)
    bell.position.y = -0.14
    const stripMat = trackMat(
      shared.disposables,
      new MeshStandardMaterial({
        color: tanzakuCols[i % tanzakuCols.length],
        side: DoubleSide,
        roughness: 0.85,
      }),
    )
    const strip = new Mesh(stripGeo, stripMat)
    strip.position.y = -0.44
    pivot.add(bell, strip)
    g.add(pivot)
    shared.chimes.push({ group: pivot, phase: i * 0.9 })
  }

  addSlattedBench(j, 0, yTop, shZ + 0.65, 5.2, true)
  j.box([0, yTop + 2.84, shZ - 1.18], 0.70, 0.70, 0.14, 0, C.steel)
  shared.clocks.push(
    makeClock(g, 0, yTop + 2.84, shZ - 1.26, Math.PI, 0.29, shared.clockTex, shared.handMat, shared.disposables, true),
  )

  addPendantLamp(g, j, -2.9, yTop + 2.94, shZ - 0.2, 0.26, shared.haloMat, shared.lamps, shared.disposables)
  addPendantLamp(g, j, 2.9, yTop + 2.94, shZ - 0.2, 0.26, shared.haloMat, shared.lamps, shared.disposables)

  // Seaside drinks vending machine
  j.box([6.9, yTop + 0.95, backZ - 0.95], 1.02, 1.90, 0.74, 0, 0xf2f0e6)
  j.box([6.9, yTop + 1.25, backZ - 1.32], 0.86, 0.94, 0.05, 0, 0x2f7e9c)
  j.box([6.9, yTop + 0.35, backZ - 1.32], 0.78, 0.38, 0.06, 0, C.iron)

  // Hydrangea planters flanking the bridge landing
  addHydrangeaPlanter(j, -2.35, yTop, backZ - 0.52, false)
  addHydrangeaPlanter(j, 2.35, yTop, backZ - 0.52, true)

  // Timber-and-stone bridge landing meeting flowerHill's continuous stone staircase
  for (let i = 0; i < 6; i++) {
    j.box([0, yTop - 0.05, backZ + 0.32 + i * 0.50], 3.4, 0.10, 0.46, 0, i % 2 ? C.stoneA : C.plankB)
  }

  // Enamel signboard
  const signTex = makeEnamelSignTexture('風鈴花見ヶ丘', 'ふうりんはなみがおか', 'H A N A M I G A O K A', '#d16b92')
  const signMat = addSignboard(
    g,
    j,
    -7.4,
    yTop + 2.02,
    frontZ + 2.1,
    0,
    3.2,
    1.05,
    signTex,
    shared.haloMat,
    shared.lamps,
    shared.disposables,
  )
  shared.signMats.push(signMat)

  addPlatformSafetyMarkings(print, len, frontZ, yTop)
  const builtPrint = print.install(g, 'SK04_Print')
  trackGeo(shared.disposables, builtPrint.mesh.geometry)
  trackMat(shared.disposables, builtPrint.material)
  trackTex(shared.disposables, builtPrint.map)

  const mesh = j.build(g, 'SK04_Structure', shared.cedarMat)
  trackGeo(shared.disposables, mesh.geometry)
  void spec
  return g
}

// ---------------------------------------------------------------------------
// SK05 浮波海境駅 — HERO OVER-WATER PAVILION (32m perfection)
// ---------------------------------------------------------------------------

function buildSK05Hero(spec: StationSpec, shared: SharedStationAssets): Group {
  const g = new Group()
  g.name = 'Station_SK05_Ukinami_Hero'
  const j = joinery()
  const print = paper(1024)
  const len = 32.0
  const depth = 4.6
  const frontZ = 1.34
  const backZ = frontZ + depth
  const midZ = frontZ + depth * 0.5
  const yTop = 0.60

  // Cross-braced weathered cedar trestle with tarred waterline bands & copper piling collars
  for (let i = -6; i <= 6; i++) {
    const x = i * 2.58
    for (const z of [frontZ + 0.42, backZ - 0.42]) {
      j.rod([x, -2.3, z], [x, yTop - 0.18, z], 0.21, C.cedarDark)
      j.rod([x, -0.58, z], [x, 0.24, z], 0.222, C.tar)
      j.rod([x, 0.26, z], [x, 0.36, z], 0.23, C.copper)
      if (i < 6) {
        j.rod([x, 0.42, z], [x + 2.58, -0.55, z], 0.115, C.deckCap)
      }
    }
    j.box([x, yTop - 0.22, midZ], 0.19, 0.21, depth - 0.18, 0, C.cedarDark)
  }

  // Longitudinal stringers & individually toned cedar deck planks
  for (const z of [frontZ + 0.18, frontZ + 1.25, midZ, backZ - 1.25, backZ - 0.18]) {
    j.box([0, yTop - 0.13, z], len + 0.1, 0.22, 0.16, 0, C.deckCap)
  }
  const plankCount = 120
  const plankW = len / plankCount
  const tones = [C.plankA, C.plankB, 0xa87854, C.plankC, C.plankD]
  for (let i = 0; i < plankCount; i++) {
    const px = -len / 2 + plankW * (i + 0.5)
    j.box([px, yTop - 0.035, midZ], plankW - 0.008, 0.07, depth, 0, tones[(i * 17 + (i % 3)) % tones.length])
  }
  j.box([0, yTop + 0.008, frontZ + 0.19], len - 0.2, 0.014, 0.14, 0, C.edgeStripe)
  j.box([0, yTop + 0.008, frontZ + 0.48], len - 0.6, 0.014, 0.22, 0, C.tactile)

  // Deck trim caps + warm deck-edge footing lanterns
  for (const side of [frontZ, backZ]) {
    j.box([0, yTop - 0.06, side], len + 0.12, 0.22, 0.09, 0, C.deckCap)
  }
  for (let fx = -13.5; fx <= 13.5; fx += 4.5) {
    addFootlight(g, j, fx, yTop, frontZ + 0.92, shared.lamps, shared.disposables, shared.haloMat, 2.55, 1.35)
    if (Math.abs(fx) > 5.0) {
      addFootlight(g, j, fx, yTop, backZ - 0.42, shared.lamps, shared.disposables, shared.haloMat, 2.55, 1.35)
    }
  }

  // Water-side railing sections & mooring piles (+ perched gull on east seaward piling)
  for (const sx of [-1, 1]) {
    const px = sx * (len / 2 + 0.4)
    j.rod([px, -2.1, frontZ + 1.0], [px, yTop + 1.38, frontZ + 1.0], 0.20, C.deckCap)
    j.rod([px, -0.58, frontZ + 1.0], [px, 0.30, frontZ + 1.0], 0.21, C.tar)
    j.rod([px, yTop + 0.72, frontZ + 1.0], [px, yTop + 0.82, frontZ + 1.0], 0.22, C.steel)
    j.rod([px, yTop + 1.18, frontZ + 1.0], [px, yTop + 1.26, frontZ + 1.0], 0.22, C.steel)
    if (sx > 0) addPerchedGull(j, px, yTop + 1.38, frontZ + 1.0, -0.85)
    for (let i = 0; i < 4; i++) {
      const rx = sx * (7.2 + i * 2.55)
      j.rod([rx, yTop, backZ - 0.28], [rx, yTop + 1.04, backZ - 0.28], 0.072, C.steel)
    }
    for (const ry of [0.56, 1.02]) {
      j.rod([sx * 7.2, yTop + ry, backZ - 0.28], [sx * 14.85, yTop + ry, backZ - 0.28], 0.04, C.roofRim)
    }
  }

  // Projecting seaward wooden viewing deck with water-level tide steps (亲水台阶) down to y=0.05!
  const deckX = 8.4
  j.box([deckX, yTop - 0.08, backZ + 1.45], 5.6, 0.16, 2.9, 0, C.plankB)
  j.rod([deckX - 2.4, -2.2, backZ + 2.6], [deckX - 2.4, yTop - 0.1, backZ + 2.6], 0.18, C.cedarDark)
  j.rod([deckX + 2.4, -2.2, backZ + 2.6], [deckX + 2.4, yTop - 0.1, backZ + 2.6], 0.18, C.cedarDark)
  for (let s = 0; s < 4; s++) {
    const sy = yTop - 0.14 - s * 0.135
    const sz = backZ + 3.12 + s * 0.44
    j.box([deckX, sy, sz], 3.2, 0.12, 0.42, 0, s % 2 ? C.plankA : C.plankC)
  }

  // Glowing wooden tide-gauge staff (潮位標) standing in the shallow sea
  const tgX = 12.2
  const tgZ = backZ + 4.35
  j.rod([tgX, -2.0, tgZ], [tgX, 2.35, tgZ], 0.07, C.cedarDark)
  const tgTex = trackTex(shared.disposables, makeTideGaugeTexture())
  const tgGeo = trackGeo(shared.disposables, new PlaneGeometry(0.28, 2.15))
  const tgMat = trackMat(
    shared.disposables,
    new MeshStandardMaterial({
      map: tgTex,
      emissiveMap: tgTex,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.14,
      side: DoubleSide,
    }),
  )
  shared.signMats.push(tgMat)
  const tgMesh = new Mesh(tgGeo, tgMat)
  tgMesh.position.set(tgX, 1.12, tgZ)
  g.add(tgMesh)

  // Open-frame mortise-and-tenon timber shelter with diagonal knee braces & lookout window
  const centerX = 0.0
  const shHalf = 4.6
  const shFrontZ = frontZ + 1.24
  const shBackZ = backZ - 0.56
  const shMidZ = (shFrontZ + shBackZ) * 0.5

  // Louvered cedar wind-screen with framed coastal lookout window opening in center
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const lx = centerX + sx * (1.72 + i * 0.195)
      j.box([lx, yTop + 0.65, shBackZ], 0.165, 1.24, 0.11, 0, i % 3 ? C.cedar : C.deckCap)
    }
    for (let k = 0; k < 5; k++) {
      j.box([centerX + sx * (1.9 + k * 0.58), yTop + 1.98, shBackZ], 0.056, 1.32, 0.075, 0, C.deckCap)
    }
  }
  // Framed coastal lookout window sill/lintel
  j.box([centerX, yTop + 0.65, shBackZ], 3.1, 1.24, 0.11, 0, C.cedar)
  j.box([centerX, yTop + 1.28, shBackZ], 3.35, 0.14, 0.22, 0, C.cedarLight)
  j.box([centerX, yTop + 2.66, shBackZ], shHalf * 2 + 0.25, 0.14, 0.18, 0, C.cedarLight)

  // Corner & intermediate posts with steel base shoes, brass capitals, knee braces
  for (const px of [centerX - shHalf, centerX - 1.55, centerX + 1.55, centerX + shHalf]) {
    for (const pz of [shFrontZ, shBackZ]) {
      j.box([px, yTop + 1.48, pz], 0.175, 2.96, 0.175, 0, C.cedar)
      j.box([px, yTop + 0.17, pz], 0.215, 0.34, 0.215, 0, C.steel)
      j.box([px, yTop + 2.82, pz], 0.235, 0.16, 0.235, 0, C.brass)
      if (Math.abs(px - centerX) > 2) {
        j.rod([px, yTop + 2.20, pz], [px + (px > centerX ? -0.75 : 0.75), yTop + 2.92, pz], 0.068, C.deckCap)
        j.rod([px, yTop + 2.30, pz], [px, yTop + 2.94, shMidZ], 0.064, C.deckCap)
      }
    }
    j.box([px, yTop + 2.92, shMidZ], 0.18, 0.20, 3.68, 0, C.cedarDark)
    j.rod([px, yTop + 2.94, shMidZ], [px, yTop + 3.68, shMidZ], 0.088, C.cedarLight)
  }

  // Glazed standing-seam metal gable roof with copper gutters, downspouts & ridge finials
  const roofMat = trackMat(shared.disposables, applySeasonalSurface(new MeshStandardMaterial({ color: C.roofTeal, roughness: 0.32, metalness: 0.48 }), 'solid'))
  const roofSlopeGeo = trackGeo(shared.disposables, new BoxGeometry(shHalf * 2 + 1.65, 0.11, 2.32))
  const angle = 0.34
  for (const side of [-1, 1]) {
    const slope = new Mesh(roofSlopeGeo, roofMat)
    slope.position.set(centerX, yTop + 3.36, shMidZ + side * 1.06)
    slope.rotation.x = side * angle
    slope.castShadow = slope.receiveShadow = true
    g.add(slope)
    j.box([centerX, yTop + 2.94, shMidZ + side * 2.12], shHalf * 2 + 1.75, 0.18, 0.09, 0, C.steel)
    // Copper rain gutter
    j.box([centerX, yTop + 2.86, shMidZ + side * 2.22], shHalf * 2 + 1.8, 0.09, 0.12, 0, C.copperBright)
    for (let i = -10; i <= 10; i++) {
      j.box([centerX + i * 0.50, yTop + 3.43, shMidZ + side * 1.06], 0.042, 0.04, 2.28, 0, C.roofRim)
    }
  }
  // Copper downspouts on end posts
  j.rod([centerX - shHalf - 0.14, yTop + 0.1, shBackZ + 0.1], [centerX - shHalf - 0.14, yTop + 2.86, shBackZ + 0.1], 0.04, C.copperBright)
  j.rod([centerX + shHalf + 0.14, yTop + 0.1, shBackZ + 0.1], [centerX + shHalf + 0.14, yTop + 2.86, shBackZ + 0.1], 0.04, C.copperBright)
  j.box([centerX, yTop + 3.78, shMidZ], shHalf * 2 + 1.82, 0.12, 0.25, 0, C.roofRim)
  // Ridge finials
  for (const sx of [-1, 1]) {
    j.rod([centerX + sx * (shHalf + 0.9), yTop + 3.78, shMidZ], [centerX + sx * (shHalf + 0.9), yTop + 4.08, shMidZ], 0.06, C.copperBright)
  }

  // Storytelling slatted cedar bench: forgotten woven straw hat, vintage leather satchel, folded red umbrella
  addSlattedBench(j, centerX, yTop, shBackZ - 0.56, 6.2, true)
  // Straw hat
  j.rod([-1.65, yTop + 0.50, shBackZ - 0.58], [-1.65, yTop + 0.54, shBackZ - 0.58], 0.25, 0xe8c982)
  j.rod([-1.65, yTop + 0.54, shBackZ - 0.58], [-1.65, yTop + 0.67, shBackZ - 0.58], 0.14, 0xe8c982)
  j.rod([-1.65, yTop + 0.55, shBackZ - 0.58], [-1.65, yTop + 0.59, shBackZ - 0.58], 0.15, 0x154b62)
  // Vintage leather satchel
  j.box([0.35, yTop + 0.68, shBackZ - 0.52], 0.44, 0.34, 0.18, 0.12, 0x734124)
  j.box([0.35, yTop + 0.72, shBackZ - 0.62], 0.10, 0.10, 0.04, 0.12, C.brass)
  // Folded red umbrella leaning beside bench
  j.rod([2.0, yTop + 0.05, shBackZ - 0.44], [1.85, yTop + 0.88, shBackZ - 0.56], 0.036, C.red)
  j.rod([1.85, yTop + 0.88, shBackZ - 0.56], [1.82, yTop + 0.99, shBackZ - 0.58], 0.022, C.cedarDark)

  // Three brass-shaded opal pendant lamps + additive halos
  for (const lx of [-2.95, 0, 2.95]) {
    j.box([lx, yTop + 3.08, shMidZ], 0.12, 0.12, 2.86, 0, C.cedarDark)
    addPendantLamp(g, j, lx, yTop + 3.02, shMidZ - 0.55, 0.38, shared.haloMat, shared.lamps, shared.disposables, 4.4)
  }

  // Vintage round eaves clock with warm backlit night dial
  j.rod([centerX, yTop + 2.58, shFrontZ - 0.10], [centerX, yTop + 2.58, shFrontZ - 0.26], 0.35, C.steel)
  j.box([centerX, yTop + 2.92, shFrontZ - 0.14], 0.08, 0.17, 0.08, 0, C.steel)
  shared.clocks.push(
    makeClock(g, centerX, yTop + 2.58, shFrontZ - 0.27, Math.PI, 0.31, shared.clockTex, shared.handMat, shared.disposables, true),
  )

  // Large illuminated enamel wave signboard (浮波海境 / うきなみかいきょう / UKINAMI) with hooded lamp
  const signTex = makeEnamelSignTexture('浮波海境', 'うきなみかいきょう', 'U K I N A M I', '#d56639', true)
  const signMat = addSignboard(
    g,
    j,
    -8.4,
    yTop + 2.06,
    frontZ + 1.48,
    0,
    3.3,
    1.15,
    signTex,
    shared.haloMat,
    shared.lamps,
    shared.disposables,
    true,
  )
  shared.signMats.push(signMat)

  // Red-and-white lifebuoy + coiled hemp rope
  addLifebuoy(g, j, 10.6, yTop + 0.68, backZ - 0.28, 0, shared.disposables)
  j.rod([11.8, yTop + 0.06, backZ - 0.62], [11.8, yTop + 0.14, backZ - 0.62], 0.34, 0xc9ab76)

  // Moored wooden lantern-skiff with warm glowing stern lantern gently bobbing beside tide steps
  shared.boats.push(addWoodenBoat(g, deckX + 0.2, backZ + 5.95, 0.12, shared.disposables, shared.haloMat, shared.lamps, true))

  addPlatformSafetyMarkings(print, len, frontZ, yTop)
  const builtPrint = print.install(g, 'SK05_Print')
  trackGeo(shared.disposables, builtPrint.mesh.geometry)
  trackMat(shared.disposables, builtPrint.material)
  trackTex(shared.disposables, builtPrint.map)

  // Wave 9: backlit glass case + enamel yellow-line plate on the louvered back wall (viewers face -Z)
  hangSign(g, shared, 'enamel-railway-pass', 'glassCase', 0.95, -3.0, yTop + 1.5, shBackZ - 0.1, Math.PI)
  hangSign(g, shared, 'safety-yellow-line', 'enamel', 0.72, 3.0, yTop + 1.5, shBackZ - 0.1, Math.PI)

  const mesh = j.build(g, 'SK05_Structure', shared.cedarMat)
  trackGeo(shared.disposables, mesh.geometry)
  void spec
  return g
}

interface SharedStationAssets {
  cedarMat: MeshStandardMaterial
  haloMat: SpriteMaterial
  clockTex: CanvasTexture
  handMat: MeshBasicMaterial
  clocks: ClockRig[]
  lamps: LampState[]
  signMats: MeshStandardMaterial[]
  boats: BobbingBoat[]
  chimes: WindChime[]
  signs: ReturnType<typeof buildFramedSign>[]
  disposables: Disposables
}

export function createLoopStations(scene: Scene): LoopStationsController {
  const root = new Group()
  root.name = 'LoopStations'
  scene.add(root)

  const d: Disposables = { geos: [], mats: [], texs: [] }
  const grainTex = trackTex(d, makeCedarGrainTexture())
  const haloTex = trackTex(d, makeHaloTexture())
  const clockTex = trackTex(d, makeClockFaceTexture())

  const cedarMat = trackMat(
    d,
    makeWorldPatinaMaterial('timber', 0xffffff, {
      roughness: 0.78,
      metalness: 0.04,
      vertexColors: true,
      wetHeight: 0.55,
    }),
  )
  void grainTex
  const haloMat = trackMat(
    d,
    new SpriteMaterial({
      map: haloTex,
      color: 0xffb24b,
      blending: AdditiveBlending,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    }),
  )
  const handMat = trackMat(d, new MeshBasicMaterial({ color: 0x1e2e38 }))

  const shared: SharedStationAssets = {
    cedarMat,
    haloMat,
    clockTex,
    handMat,
    clocks: [],
    lamps: [],
    signMats: [],
    boats: [],
    chimes: [],
    signs: [],
    disposables: d,
  }

  // SK01 eastern platform-end polish (world coords directly on straight z=-1.34)
  root.add(buildSK01EasternPolish(shared))

  const builders: Record<string, (spec: StationSpec, shared: SharedStationAssets) => Group> = {
    SK02: buildSK02,
    SK03: buildSK03,
    SK04: buildSK04,
    SK05: buildSK05Hero,
  }

  for (const spec of stations) {
    const fn = builders[spec.id]
    if (!fn) continue
    const stGroup = fn(spec, shared)
    stGroup.position.set(spec.pos[0], 0, spec.pos[2])
    stGroup.rotation.y = spec.yaw
    root.add(stGroup)
  }

  function update(elapsed: number, hour: number, daylight: number, _cameraPos: Vector3) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glowFactor = Math.pow(night, 1.32)

    // Synchronized station clocks + backlit dial emissive
    const minutes = (((hour % 24) + 24) % 24) * 60
    const hAngle = -(minutes * Math.PI) / 360
    const mAngle = -(minutes * Math.PI) / 30
    for (const c of shared.clocks) {
      c.hour.rotation.z = hAngle
      c.minute.rotation.z = mAngle
      if (c.dialMat) c.dialMat.emissiveIntensity = 0.08 + glowFactor * 0.72
    }

    // Smooth night lamp halos & bulb emissives
    haloMat.opacity = 0.04 + glowFactor * 0.74
    const bulbEmissive = 0.14 + glowFactor * 2.25
    for (const lamp of shared.lamps) {
      lamp.bulbMat.emissiveIntensity = bulbEmissive * (lamp.baseIntensity / 2.2)
      if (lamp.halo && lamp.baseScale > 0) {
        const pulse = 1 + 0.025 * Math.sin(elapsed * 2.1 + lamp.halo.position.x * 0.3)
        lamp.halo.scale.set(lamp.baseScale * pulse, lamp.baseScale * pulse, 1)
      }
    }

    // Illuminated enamel signboards & tide-gauge staff
    const signGlow = 0.08 + glowFactor * 0.88
    for (const mat of shared.signMats) {
      mat.emissiveIntensity = signGlow
    }

    // Gentle wave bobbing for SK02 rowboats & SK05 lantern-skiff
    for (const boat of shared.boats) {
      boat.group.position.y = boat.baseY + Math.sin(elapsed * 1.15 + boat.phase) * 0.055
      boat.group.rotation.z = Math.sin(elapsed * 0.85 + boat.phase) * 0.032
      boat.group.rotation.x = Math.cos(elapsed * 0.7 + boat.phase) * 0.018
    }

    // Swaying glass wind-chimes (風鈴) at SK04
    for (const sg of shared.signs) sg.updateDaylight(daylight)

    for (const ch of shared.chimes) {
      ch.group.rotation.z = Math.sin(elapsed * 1.9 + ch.phase) * 0.14 + Math.sin(elapsed * 3.7 + ch.phase) * 0.04
      ch.group.rotation.x = Math.cos(elapsed * 1.4 + ch.phase) * 0.06
    }
  }

  function dispose() {
    scene.remove(root)
    for (const sg of shared.signs) sg.dispose()
    for (const g of d.geos) g.dispose()
    for (const m of d.mats) m.dispose()
    for (const t of d.texs) t.dispose()
  }

  return { update, dispose }
}
