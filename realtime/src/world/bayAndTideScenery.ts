import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Scene,
  type Texture,
} from 'three'
import {
  applySeasonalSurface,
  applyWaterlineWetness,
  getBarkMaps,
  getBeachSandMaps,
  getCoastalRockMaps,
  getPineNeedleCardMap,
  getPlasterMaps,
  getWashiPaperMap,
  getWoodPlankMaps,
  makeWorldPatinaMaterial,
} from './coastalMaterials'
import { joinery } from './kit'
import { buildFramedSign, type PosterId, type SignStyle } from './posterLibrary'
import { stations } from './loopRoute'

export interface BayAndTideController {
  update(elapsed: number, daylight: number, cameraPos: Vector3): void
  dispose(): void
}

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
  texs: Texture[]
}

interface LampState {
  bulbMat: MeshStandardMaterial
  halo?: Sprite
  baseIntensity: number
  baseScale: number
}

interface ClothItem {
  mesh: Mesh
  phase: number
}

interface BobbingItem {
  group: Group
  baseY: number
  phase: number
}

interface SwingItem {
  group: Group
  phase: number
  amp: number
  speed: number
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

function makeHaloTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,252,235,1)')
  grad.addColorStop(0.14, 'rgba(255,232,168,0.75)')
  grad.addColorStop(0.36, 'rgba(255,192,98,0.28)')
  grad.addColorStop(0.7, 'rgba(255,158,64,0.06)')
  grad.addColorStop(1, 'rgba(255,140,48,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  return tex
}

function makeChalkboardTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#263834'
  g.fillRect(0, 0, 256, 384)
  g.strokeStyle = '#d6b47c'
  g.lineWidth = 10
  g.strokeRect(8, 8, 240, 368)
  g.fillStyle = '#fff5dc'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 34px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('海辺の珈琲', 128, 66)
  g.strokeStyle = '#e7c98f'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(38, 98)
  g.lineTo(218, 98)
  g.stroke()
  g.font = '24px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillStyle = '#f7e4b2'
  g.fillText('珈琲  ¥400', 128, 152)
  g.fillText('柚子ソーダ ¥380', 128, 204)
  g.fillText('塩バニラ  ¥450', 128, 256)
  g.fillStyle = '#9dd0c8'
  g.font = 'italic 22px Georgia, serif'
  g.fillText('Shirasuna Bay', 128, 326)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeWishSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#16495d'
  g.fillRect(0, 0, 384, 128)
  g.strokeStyle = '#f0be43'
  g.lineWidth = 6
  g.strokeRect(6, 6, 372, 116)
  g.fillStyle = '#fff5d9'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 38px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('幸せの願い札掛', 192, 52)
  g.fillStyle = '#f5d276'
  g.font = 'bold 20px Georgia, serif'
  g.fillText('UKINAMI SEA WISHES', 192, 92)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeRockGeo(d: Disposables, seed = 1, flatten = 0.62): BufferGeometry {
  const geo = trackGeo(d, new DodecahedronGeometry(1, 1))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n = 0.78 + 0.28 * Math.sin(vx * 3.7 + vy * 2.9 + vz * 4.1 + seed) + 0.12 * Math.cos(vx * 6.1 - vz * 4.9)
    pos.setXYZ(i, vx * n, vy * n * flatten, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function addOrganicBlackPine(
  parent: Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  leanX: number,
  d: Disposables,
) {
  const g = new Group()
  g.position.set(x, y, z)
  g.scale.setScalar(scale)
  parent.add(g)

  const j = joinery()
  j.rod([0, -0.3, 0], [leanX * 0.4, 1.5, 0.2], 0.26, 0x4b3426)
  j.rod([leanX * 0.4, 1.5, 0.2], [leanX * 1.1, 3.0, 0.45], 0.20, 0x553b2c)
  j.rod([leanX * 1.1, 3.0, 0.45], [leanX * 0.85, 4.1, 0.6], 0.14, 0x553b2c)
  j.rod([leanX * 0.6, 2.0, 0.25], [-0.9 + leanX * 0.2, 2.8, -0.25], 0.12, 0x553b2c)
  j.rod([leanX * 0.9, 2.7, 0.35], [1.4 + leanX * 0.5, 3.2, 0.7], 0.11, 0x553b2c)
  const trunk = j.build(g, 'BlackPine_Trunk')
  trackGeo(d, trunk.geometry)
  if (trunk.material instanceof Material) trackMat(d, trunk.material)

  const padGeo = makeRockGeo(d, x * 0.3 + z, 0.42)
  const mDark = trackMat(d, new MeshStandardMaterial({ color: 0x264b34, roughness: 0.9, flatShading: true }))
  const mMid = trackMat(d, new MeshStandardMaterial({ color: 0x356442, roughness: 0.88, flatShading: true }))
  const mLit = trackMat(d, new MeshStandardMaterial({ color: 0x4d804e, roughness: 0.86, flatShading: true }))
  const pads: [number, number, number, number, number, MeshStandardMaterial][] = [
    [-0.9 + leanX * 0.2, 2.85, -0.25, 1.48, 1.15, mDark],
    [-0.55 + leanX * 0.2, 3.12, -0.2, 1.12, 0.88, mMid],
    [1.4 + leanX * 0.5, 3.25, 0.7, 1.58, 1.2, mDark],
    [1.1 + leanX * 0.5, 3.55, 0.65, 1.22, 0.94, mLit],
    [leanX * 0.85, 4.15, 0.6, 1.88, 1.32, mMid],
    [leanX * 0.62, 4.44, 0.55, 1.38, 0.98, mLit],
    [leanX * 0.25, 3.65, 0.25, 1.18, 0.92, mDark],
  ]
  for (const [px, py, pz, rx, rz, mat] of pads) {
    const m = new Mesh(padGeo, mat)
    m.position.set(px, py, pz)
    m.scale.set(rx, 0.85, rz)
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
}

function addPerchedBird(j: ReturnType<typeof joinery>, x: number, y: number, z: number, yaw: number) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c - lz * s,
    y + ly,
    z + lx * s + lz * c,
  ]
  j.rod(pt(-0.04, 0, 0), pt(-0.04, 0.12, 0), 0.012, 0xd8a846)
  j.rod(pt(0.04, 0, 0), pt(0.04, 0.12, 0), 0.012, 0xd8a846)
  j.box(pt(0, 0.18, 0), 0.16, 0.13, 0.30, yaw, 0xf6f6f0)
  j.box(pt(-0.08, 0.19, -0.02), 0.036, 0.09, 0.24, yaw, 0x8b98a2)
  j.box(pt(0.08, 0.19, -0.02), 0.036, 0.09, 0.24, yaw, 0x8b98a2)
  j.box(pt(0, 0.17, -0.19), 0.10, 0.04, 0.12, yaw, 0x243139)
  j.box(pt(0, 0.28, 0.11), 0.10, 0.10, 0.11, yaw, 0xfafaf6)
  j.rod(pt(0, 0.27, 0.16), pt(0, 0.26, 0.24), 0.018, 0xe8b53a)
}

function addTetrapod(j: ReturnType<typeof joinery>, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const col = 0x8e9390
  for (let i = 0; i < 3; i++) {
    const a = yaw + (i * Math.PI * 2) / 3
    j.rod(
      [x, y + 0.38 * scale, z],
      [x + Math.cos(a) * 0.92 * scale, y - 0.35 * scale, z + Math.sin(a) * 0.92 * scale],
      0.32 * scale,
      col,
    )
  }
  j.rod([x, y + 0.32 * scale, z], [x, y + 1.15 * scale, z], 0.31 * scale, 0x999e9a)
}

// ---------------------------------------------------------------------------
// 1. SK02 白砂松湾 Surroundings (Shimonada + Amaharashi)
// ---------------------------------------------------------------------------

function makeBeachHouseMenuTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const g = c.getContext('2d')!
  g.fillStyle = '#fdf4db'
  g.fillRect(0, 0, 512, 192)
  g.strokeStyle = '#c8452c'
  g.lineWidth = 8
  g.strokeRect(8, 8, 496, 176)
  g.fillStyle = '#16495d'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 42px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('海の家 ・ 白砂亭', 256, 62)
  g.fillStyle = '#c8452c'
  g.font = 'bold 30px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('かき氷  •  ラムネ  •  焼きそば', 256, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeShavedIceFlagTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#fbfaf2'
  g.fillRect(0, 0, 256, 384)
  g.strokeStyle = '#1b88bd'
  g.lineWidth = 10
  g.beginPath()
  g.moveTo(0, 44)
  g.bezierCurveTo(64, 14, 192, 74, 256, 44)
  g.moveTo(0, 336)
  g.bezierCurveTo(64, 306, 192, 366, 256, 336)
  g.stroke()
  g.fillStyle = '#d93d2d'
  g.font = 'bold 172px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('氷', 128, 196)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeDirectionalSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#16495d'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#f0be43'
  g.lineWidth = 6
  g.strokeRect(6, 6, 500, 116)
  g.fillStyle = '#fff5d9'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 34px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('← 桜海終着  •  望海灯台港 →', 256, 64, 470)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeTideBoardTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 96
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#f5ecd2'
  g.fillRect(0, 0, 96, 384)
  g.fillStyle = '#16495d'
  for (let i = 0; i < 12; i++) {
    g.fillRect(0, i * 32, i % 2 === 0 ? 44 : 26, 4)
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 26px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillStyle = '#c8452c'
  g.fillText('満潮', 66, 64)
  g.fillStyle = '#1d6b80'
  g.fillText('干潮', 66, 312)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function addCoastalBicycle(j: ReturnType<typeof joinery>, x: number, y: number, z: number, yaw: number) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c - lz * s,
    y + ly,
    z + lx * s + lz * c,
  ]
  for (const wx of [-0.52, 0.52]) {
    j.rod(pt(wx, 0.34, -0.025), pt(wx, 0.34, 0.025), 0.34, 0x242d33)
    j.rod(pt(wx, 0.34, -0.03), pt(wx, 0.34, 0.03), 0.27, 0xd8dde0)
  }
  j.rod(pt(-0.52, 0.34, 0), pt(-0.08, 0.34, 0), 0.022, 0x2f7d85)
  j.rod(pt(-0.08, 0.34, 0), pt(0.36, 0.72, 0), 0.024, 0x2f7d85)
  j.rod(pt(-0.52, 0.34, 0), pt(-0.18, 0.76, 0), 0.02, 0x2f7d85)
  j.rod(pt(0.52, 0.34, 0), pt(0.34, 0.94, 0), 0.022, 0x2f7d85)
  j.rod(pt(0.34, 0.94, -0.22), pt(0.34, 0.94, 0.22), 0.02, 0xccd3d6)
  j.box(pt(-0.2, 0.80, 0), 0.24, 0.06, 0.14, yaw, 0x5c3e2f)
  j.box(pt(0.46, 0.76, 0), 0.24, 0.22, 0.30, yaw, 0xc9a06c)
}

function addSmoothBlackPine(
  parent: Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  leanX: number,
  d: Disposables,
) {
  const g = new Group()
  g.position.set(x, y, z)
  g.scale.setScalar(scale)
  parent.add(g)

  // Curved windswept bark-textured trunk & spreading limbs
  const barkMaps = getBarkMaps()
  const barkMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x6f5745,
      map: barkMaps.map,
      bumpMap: barkMaps.bumpMap,
      bumpScale: 0.06,
      roughnessMap: barkMaps.roughnessMap,
      roughness: 0.94,
    }),
  )
  const trunkCurve = new CatmullRomCurve3([
    new Vector3(0, -0.35, 0),
    new Vector3(leanX * 0.3, 1.55, 0.12),
    new Vector3(leanX * 0.88, 3.35, 0.36),
    new Vector3(leanX * 0.62, 4.75, 0.44),
  ])
  const trunkMesh = new Mesh(trackGeo(d, new TubeGeometry(trunkCurve, 14, 0.19, 8, false)), barkMat)
  trunkMesh.castShadow = true
  g.add(trunkMesh)

  const branchA = new CatmullRomCurve3([
    new Vector3(leanX * 0.45, 2.25, 0.2),
    new Vector3(-0.95 + leanX * 0.2, 3.05, -0.25),
  ])
  const branchB = new CatmullRomCurve3([
    new Vector3(leanX * 0.68, 3.05, 0.28),
    new Vector3(1.38 + leanX * 0.3, 3.68, 0.55),
  ])
  g.add(new Mesh(trackGeo(d, new TubeGeometry(branchA, 6, 0.09, 6, false)), barkMat))
  g.add(new Mesh(trackGeo(d, new TubeGeometry(branchB, 6, 0.085, 6, false)), barkMat))

  // Inner dark-green softening core + layered alpha-cutout クロマツ needle fan cards!
  const coreGeo = trackGeo(d, new SphereGeometry(1, 10, 8))
  const coreMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0x264b34, roughness: 0.9 }), 'foliage'))
  const needleMap = getPineNeedleCardMap()
  const cardGeo = trackGeo(d, new PlaneGeometry(2.35, 1.55))
  const cardMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        map: needleMap,
        alphaTest: 0.35,
        side: DoubleSide,
        roughness: 0.82,
      }),
      'foliage',
    ),
  )

  const clusters: [number, number, number, number][] = [
    [-1.0 + leanX * 0.2, 3.15, -0.25, 1.0],
    [1.35 + leanX * 0.3, 3.72, 0.55, 1.08],
    [leanX * 0.62, 4.72, 0.44, 1.28],
    [leanX * 0.28, 3.92, 0.12, 0.92],
  ]
  for (const [cx, cy, cz, sc] of clusters) {
    const core = new Mesh(coreGeo, coreMat)
    core.position.set(cx, cy, cz)
    core.scale.set(0.75 * sc, 0.34 * sc, 0.68 * sc)
    g.add(core)
    for (let k = 0; k < 4; k++) {
      const card = new Mesh(cardGeo, cardMat)
      card.position.set(cx + Math.cos(k * 1.57) * 0.35 * sc, cy + 0.12 * sc + (k % 2) * 0.14, cz + Math.sin(k * 1.57) * 0.32 * sc)
      card.rotation.set(-0.55 + (k % 2) * 0.25, (k * Math.PI) / 2 + 0.4, (k % 2 ? -1 : 1) * 0.16)
      card.scale.setScalar(sc * (0.95 + (k % 2) * 0.12))
      card.castShadow = true
      g.add(card)
    }
  }
}

type FramedSign = ReturnType<typeof buildFramedSign>

function placeSign(
  parent: Group,
  signs: FramedSign[],
  id: PosterId,
  style: SignStyle,
  width: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  extra: { postHeight?: number; backlit?: boolean } = {},
) {
  const s = buildFramedSign({ id, width, style, ...extra })
  s.group.position.set(x, y, z)
  s.group.rotation.y = rotY
  parent.add(s.group)
  signs.push(s)
  return s
}

// Mirrors the SK02 shoal terrain formula so signage can stand on the sand.
function shoalHeightAt(wx: number, wz: number): number {
  const lx = wx + 116.0
  const lz = wz - 12.2
  const q = (lx / 22.0) ** 2 + (lz / 9.2) ** 2
  const falloff = Math.max(0, 1 - q)
  const shelf = Math.pow(falloff, 0.62)
  const beachSlope = lz > 0 ? Math.max(0, 1 - lz / 9.5) : 1.0
  const noise = 0.14 * Math.sin(lx * 0.35 + lz * 0.42) + 0.08 * Math.cos(lx * 0.7 - lz * 0.55)
  return -1.8 + 2.75 * shelf * (0.48 + 0.52 * beachSlope) + noise * falloff
}

function buildSK02Surroundings(
  d: Disposables,
  haloMat: SpriteMaterial,
  lamps: LampState[],
  swings: SwingItem[],
  cloths: ClothItem[],
  signs: FramedSign[],
) {
  const sk02 = stations.find((s) => s.id === 'SK02')
  const g = new Group()
  g.name = 'Scenery_SK02_Shimonada_Amaharashi'
  if (!sk02) return g

  // Work directly in world coordinates anchored around SK02 [-112, 0, -1.34] (yaw = 0)
  const j = joinery()

  // --- A) Sculpted Natural Sandy-Rocky Coastal Shoal Islet (x ∈ [-138, -94], z ∈ [4.2, 22]) ---
  const shoalGeo = trackGeo(d, new PlaneGeometry(46, 20, 36, 18))
  shoalGeo.rotateX(-Math.PI / 2)
  const sp = shoalGeo.attributes.position as BufferAttribute
  const sc = new Float32Array(sp.count * 3)
  const tmpCol = new Color()
  for (let i = 0; i < sp.count; i++) {
    const lx = sp.getX(i)
    const lz = sp.getZ(i)
    const q = (lx / 22.0) ** 2 + (lz / 9.2) ** 2
    const falloff = Math.max(0, 1 - q)
    const shelf = Math.pow(falloff, 0.62)
    // Slope gently downward toward +Z sea so launch rails emerge cleanly into water
    const beachSlope = lz > 0 ? Math.max(0, 1 - lz / 9.5) : 1.0
    const noise = 0.14 * Math.sin(lx * 0.35 + lz * 0.42) + 0.08 * Math.cos(lx * 0.7 - lz * 0.55)
    const h = -1.8 + 2.75 * shelf * (0.48 + 0.52 * beachSlope) + noise * falloff
    sp.setY(i, h)
    if (h < -0.15) tmpCol.setHex(0x6d746e) // wet tidal rock
    else if (h < 0.25) tmpCol.setHex(0xd4ccb3) // damp shoreline sand
    else if (h < 0.72) tmpCol.setHex(0xece2c9) // sunlit white sand beach
    else tmpCol.setHex(0x889968) // mossy dune terrace
    sc[i * 3] = tmpCol.r
    sc[i * 3 + 1] = tmpCol.g
    sc[i * 3 + 2] = tmpCol.b
  }
  shoalGeo.setAttribute('color', new BufferAttribute(sc, 3))
  shoalGeo.computeVertexNormals()
  const sandMaps = getBeachSandMaps()
  const shoalMat = trackMat(
    d,
    applySeasonalSurface(
      applyWaterlineWetness(
        new MeshStandardMaterial({
          vertexColors: true,
          map: sandMaps.map,
          bumpMap: sandMaps.bumpMap,
          bumpScale: 0.04,
          roughnessMap: sandMaps.roughnessMap,
          roughness: 0.94,
        }),
        0.28,
      ),
      'ground',
    ),
  )
  const shoalMesh = new Mesh(shoalGeo, shoalMat)
  shoalMesh.position.set(-116.0, 0, 12.2)
  shoalMesh.receiveShadow = true
  g.add(shoalMesh)

  // Grounded granite shoal boulders with coastal rock PBR + wet waterline
  const rockMaps = getCoastalRockMaps()
  const coveRockGeo = makeRockGeo(d, 11.2, 0.58)
  const coveRockMat = trackMat(
    d,
    applyWaterlineWetness(
      new MeshStandardMaterial({
        color: 0x808780,
        map: rockMaps.map,
        bumpMap: rockMaps.bumpMap,
        bumpScale: 0.08,
        roughnessMap: rockMaps.roughnessMap,
        roughness: 0.94,
      }),
      0.55,
    ),
  )
  for (const [rx, ry, rz, sx, sy, sz] of [
    [-135.2, -0.1, 10.5, 2.8, 1.8, 2.4],
    [-133.4, -0.2, 16.0, 2.2, 1.4, 2.0],
    [-97.2, 0.05, 8.8, 2.6, 1.6, 2.2],
    [-95.0, -0.15, 13.4, 2.4, 1.5, 2.0],
  ] as const) {
    const rm = new Mesh(coveRockGeo, coveRockMat)
    rm.position.set(rx, ry, rz)
    rm.scale.set(sx, sy, sz)
    rm.rotation.y = rx * 0.3
    rm.castShadow = rm.receiveShadow = true
    g.add(rm)
  }

  // --- B) Shimonada Boat Slipway (海へ続く線路) x ≈ -128.5 ---
  const slipX = -128.5
  const rampGeo = trackGeo(d, new BoxGeometry(5.2, 0.48, 13.2))
  const rampMat = trackMat(d, new MeshStandardMaterial({ color: 0x9da39e, roughness: 0.92 }))
  const ramp = new Mesh(rampGeo, rampMat)
  ramp.position.set(slipX, 0.16, 10.4)
  ramp.rotation.x = 0.095
  ramp.receiveShadow = true
  g.add(ramp)

  // Twin rusty launch rails descending smoothly across the white sand into turquoise sea
  for (const dx of [-1.05, 1.05]) {
    j.rod([slipX + dx, 0.78, 4.6], [slipX + dx, -0.58, 17.8], 0.062, 0x6f432e)
  }
  for (let i = 0; i < 12; i++) {
    const f = i / 11
    j.box([slipX, 0.68 - f * 1.18, 5.0 + f * 12.2], 2.8, 0.09, 0.22, 0, 0x5c4738)
  }
  // Weathered timber boat shed (艇庫) firmly grounded on the shoal terrace
  j.box([slipX, 0.35, 6.2], 5.6, 1.4, 4.0, 0, 0x7c827e) // solid stone foundation into sand
  j.box([slipX, 2.05, 6.2], 5.4, 2.6, 3.6, 0, 0x7c553b)
  j.box([slipX, 3.42, 6.2], 6.0, 0.22, 4.2, 0, 0x3b4e57)
  j.box([slipX, 1.75, 8.02], 3.2, 2.0, 0.14, 0, 0x263236) // open bay
  // Wooden skiff on launch cradle
  j.box([slipX, 0.56, 10.2], 1.55, 0.24, 3.6, 0, 0x8f5b37)
  j.box([slipX, 0.79, 10.2], 1.62, 0.22, 3.7, 0, 0x2d6b7d)
  j.box([slipX, 0.39, 10.2], 1.8, 0.14, 2.4, 0, 0x4b3b30)

  // Stone seawall coping along the terrace edge (grounded into shoal)
  j.box([-110.5, 0.28, 6.2], 23.5, 1.4, 1.6, 0, 0xb6bbb5)
  j.box([-110.5, 1.02, 6.2], 23.8, 0.14, 1.8, 0, 0xcfd3cc)

  // Dune grass & sea-bindweed flowers
  const grassCols = [0x4c7c3f, 0x629648, 0x76ab53]
  for (let i = 0; i < 20; i++) {
    const gx = -121.5 + i * 1.18 + (i % 3) * 0.22
    const gz = 8.8 + ((i * 7) % 5) * 0.92
    j.rod([gx, 0.36, gz], [gx - 0.15, 0.96, gz + 0.1], 0.036, grassCols[i % 3])
    j.rod([gx, 0.36, gz], [gx + 0.16, 0.88, gz - 0.08], 0.034, grassCols[(i + 1) % 3])
    if (i % 3 === 0) j.rod([gx, 0.84, gz], [gx, 0.94, gz], 0.09, i % 2 ? 0xf2a7c3 : 0xfff8df)
  }

  // Beached wooden rowboat resting on pale sand
  j.box([-117.2, 0.54, 12.2], 3.3, 0.24, 1.28, 0.32, 0x9b653c)
  j.box([-117.2, 0.74, 12.2], 3.4, 0.16, 1.34, 0.32, 0x2f6d82)

  // Concrete tetrapods anchoring east/west edges of the cove
  addTetrapod(j, -123.8, -0.1, 16.4, 0.95, 0.4)
  addTetrapod(j, -121.6, -0.15, 17.6, 0.85, 1.1)
  addTetrapod(j, -98.4, -0.1, 15.8, 0.95, 0.2)
  addTetrapod(j, -96.2, -0.2, 14.0, 0.88, 1.5)

  // Retro red cylindrical Japanese postbox (丸型ポスト) on coastal terrace
  const px = -104.2
  const pz = 6.2
  j.rod([px, 1.04, pz], [px, 1.18, pz], 0.27, 0x8e9390)
  j.rod([px, 1.18, pz], [px, 2.18, pz], 0.22, 0xc93528)
  j.rod([px, 2.18, pz], [px, 2.38, pz], 0.25, 0xc93528)
  j.box([px, 1.88, pz - 0.21], 0.22, 0.05, 0.04, 0, 0x1c2224)

  // Shimonada-style mobile wooden seaside coffee cart (海辺の珈琲屋台)
  const cx = -111.6
  const cz = 6.4
  j.box([cx, 1.54, cz], 2.4, 0.98, 1.25, 0, 0x8f5b37)
  j.box([cx, 2.08, cz], 2.58, 0.09, 1.42, 0, 0xc9965c) // counter top
  j.rod([cx - 0.9, 1.08, cz + 0.5], [cx - 0.9, 1.08, cz + 0.65], 0.28, 0x262e33)
  j.rod([cx - 0.9, 1.08, cz - 0.5], [cx - 0.9, 1.08, cz - 0.65], 0.28, 0x262e33)
  // Espresso machine box & ceramic mugs
  j.box([cx - 0.45, 2.34, cz], 0.46, 0.44, 0.36, 0, 0x3b4952)
  j.rod([cx + 0.35, 2.12, cz + 0.2], [cx + 0.35, 2.26, cz + 0.2], 0.06, 0xf6eed6)
  j.rod([cx + 0.55, 2.12, cz + 0.2], [cx + 0.55, 2.26, cz + 0.2], 0.06, 0x2c8fa3)
  // Corner posts & striped awning
  for (const dx of [-1.12, 1.12]) {
    for (const dz of [-0.54, 0.54]) {
      j.rod([cx + dx, 2.08, cz + dz], [cx + dx, 3.21, cz + dz], 0.04, 0x5c3e2f)
    }
  }
  for (let i = 0; i < 8; i++) {
    j.box([cx - 1.05 + i * 0.30, 3.28, cz], 0.29, 0.08, 1.72, 0, i % 2 ? 0xfbf4df : 0x1e6f8c)
  }
  // Chalkboard menu
  const cbTex = trackTex(d, makeChalkboardTexture())
  const cbGeo = trackGeo(d, new PlaneGeometry(0.68, 1.02))
  const cbMat = trackMat(d, new MeshStandardMaterial({ map: cbTex, roughness: 0.78 }))
  const cb = new Mesh(cbGeo, cbMat)
  cb.position.set(cx + 1.55, 1.64, cz + 0.2)
  cb.rotation.y = Math.PI + 0.25
  g.add(cb)
  j.box([cx + 1.55, 1.64, cz + 0.22], 0.76, 1.10, 0.05, 0.25, 0x734a30)
  // Warm hanging bulb inside coffee cart
  const cartBulbMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffb34e, emissiveIntensity: 0.18, roughness: 0.2 }),
  )
  const cartBulb = new Mesh(trackGeo(d, new SphereGeometry(0.11, 10, 8)), cartBulbMat)
  cartBulb.position.set(cx, 3.00, cz)
  g.add(cartBulb)
  const cartHalo = new Sprite(haloMat)
  cartHalo.position.set(cx, 3.00, cz)
  cartHalo.scale.set(2.8, 2.8, 1)
  cartHalo.renderOrder = 7
  g.add(cartHalo)
  lamps.push({ bulbMat: cartBulbMat, halo: cartHalo, baseIntensity: 2.3, baseScale: 2.8 })

  // --- C) Amaharashi-Style Sculpted Pine Rock Islet (松女岩) seaward -Z side ---
  // x ∈ [-116, -96], z ∈ [-26, -14], ≥12m clear of track at z=-1.34!
  const isletX = -106.5
  const isletZ = -20.5
  const rockGeo = makeRockGeo(d, 19.3, 0.72)
  const rockBleachedMat = trackMat(d, new MeshStandardMaterial({ color: 0x9aa09a, roughness: 0.92, flatShading: true }))
  const rockMat = trackMat(d, new MeshStandardMaterial({ color: 0x6b726f, roughness: 0.94, flatShading: true }))
  const rockDarkMat = trackMat(d, new MeshStandardMaterial({ color: 0x3b4445, roughness: 0.96, flatShading: true }))
  // Layered sea-worn rock strata: wet dark tide base -> mid granite -> salt-bleached upper stone
  for (const [rx, ry, rz, sx, sy, sz, tier] of [
    [0, -0.1, 0, 6.8, 2.2, 5.2, 0],
    [-4.8, -0.2, 1.2, 4.1, 2.0, 3.5, 0],
    [4.6, -0.15, -0.8, 4.4, 2.1, 3.6, 0],
    [0, 1.5, 0, 5.8, 3.2, 4.5, 1],
    [-4.5, 0.9, 1.0, 3.4, 2.1, 2.9, 1],
    [4.3, 1.1, -0.7, 3.6, 2.3, 3.0, 1],
    [1.2, 3.1, -0.5, 2.9, 2.2, 2.4, 2],
    [-2.2, 2.3, -0.7, 2.3, 1.8, 2.0, 2],
  ] as const) {
    const m = new Mesh(rockGeo, tier === 0 ? rockDarkMat : tier === 1 ? rockMat : rockBleachedMat)
    m.position.set(isletX + rx, ry, isletZ + rz)
    m.scale.set(sx, sy, sz)
    m.rotation.y = rx * 0.4
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  // 3 gnarled twisted Japanese black pines (黒松) crowning the islet
  addOrganicBlackPine(g, isletX + 1.1, 4.2, isletZ - 0.5, 1.05, 1.2, d)
  addOrganicBlackPine(g, isletX - 2.6, 3.0, isletZ - 0.6, 0.85, -1.0, d)
  addOrganicBlackPine(g, isletX + 4.4, 2.1, isletZ - 0.9, 0.72, 0.9, d)

  // Tiny carved stone sea-shrine (祠) + graceful miniature vermilion Torii facing the train
  j.box([isletX - 0.4, 3.85, isletZ + 1.5], 0.95, 0.55, 0.85, 0, 0x9aa09c)
  j.box([isletX - 0.4, 4.42, isletZ + 1.5], 0.72, 0.68, 0.62, 0, 0xb6bbb5)
  j.box([isletX - 0.4, 4.86, isletZ + 1.5], 1.15, 0.18, 1.02, 0, 0x6f7674)
  j.box([isletX - 0.4, 4.98, isletZ + 1.5], 0.85, 0.12, 0.65, 0, 0x6f7674)
  // Miniature vermilion Torii beside the stone shrine
  const tX = isletX - 0.4
  const tZ = isletZ + 2.85
  const tY = 3.15
  j.rod([tX - 0.62, tY, tZ], [tX - 0.62, tY + 1.75, tZ], 0.08, 0xc93b28)
  j.rod([tX + 0.62, tY, tZ], [tX + 0.62, tY + 1.75, tZ], 0.08, 0xc93b28)
  j.box([tX, tY + 1.42, tZ], 1.58, 0.11, 0.10, 0, 0xc93b28)
  j.box([tX, tY + 1.80, tZ], 1.92, 0.14, 0.18, 0, 0xc93b28)
  j.box([tX, tY + 1.90, tZ], 2.04, 0.06, 0.22, 0, 0x1e252a)

  // Coastal grass tufts & perched seabirds on islet
  for (let i = 0; i < 6; i++) {
    const gx = isletX - 3.6 + i * 1.4
    const gz = isletZ + 1.8 + (i % 2) * 0.9
    j.rod([gx, 1.2, gz], [gx + 0.12, 2.0, gz], 0.04, 0x4e7c44)
    j.rod([gx, 1.2, gz], [gx - 0.1, 1.9, gz + 0.1], 0.04, 0x669650)
  }
  addPerchedBird(j, isletX + 5.6, 2.2, isletZ + 1.4, -0.5)
  addPerchedBird(j, isletX - 5.2, 1.8, isletZ + 2.1, 0.7)

  // --- D) Wave 6/7: Retro Beach House (海の家 · 白砂亭) x ∈ [-105, -94], z ∈ [7.5, 17.5] ---
  const bhX = -100.2
  const bhZ = 9.8
  const weatheredMaps = getWoodPlankMaps('weathered')
  const weatheredMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xc8bca8,
      map: weatheredMaps.map,
      bumpMap: weatheredMaps.bumpMap,
      bumpScale: 0.045,
      roughnessMap: weatheredMaps.roughnessMap,
      roughness: 0.86,
    }),
  )
  const plasterMaps = getPlasterMaps('warmCream')
  const plasterMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff8e8,
      map: plasterMaps.map,
      bumpMap: plasterMaps.bumpMap,
      bumpScale: 0.03,
      roughnessMap: plasterMaps.roughnessMap,
      roughness: 0.88,
    }),
  )
  j.box([bhX, 0.42, bhZ], 7.8, 0.75, 4.8, 0, 0x7c827e) // solid sand plinth
  const bhDeck = new Mesh(trackGeo(d, new BoxGeometry(7.4, 0.22, 4.4)), weatheredMat)
  bhDeck.position.set(bhX, 0.88, bhZ)
  bhDeck.receiveShadow = true
  g.add(bhDeck)
  const bhWall = new Mesh(trackGeo(d, new BoxGeometry(6.8, 2.4, 2.9)), plasterMat)
  bhWall.position.set(bhX, 2.15, bhZ - 0.65)
  bhWall.castShadow = bhWall.receiveShadow = true
  g.add(bhWall)
  j.box([bhX, 1.45, bhZ + 0.85], 6.8, 0.95, 0.52, 0, 0x8f5b37) // serving counter
  j.box([bhX, 1.96, bhZ + 0.85], 7.0, 0.08, 0.72, 0, 0xc9965c)
  // Counter wooden stools
  for (const sx of [-2.0, -0.6, 0.8, 2.2]) {
    j.rod([bhX + sx, 0.92, bhZ + 1.55], [bhX + sx, 1.42, bhZ + 1.55], 0.04, 0x5c3e2f)
    j.rod([bhX + sx, 1.42, bhZ + 1.55], [bhX + sx, 1.49, bhZ + 1.55], 0.19, 0xa87854)
  }
  // Ramune bottles & shaved-ice bowls on counter
  for (const [rx, col] of [[-1.5, 0x6cd4e8], [-1.32, 0x7de0a8], [-1.14, 0xf2a7c3]] as const) {
    j.rod([bhX + rx, 2.0, bhZ + 0.82], [bhX + rx, 2.22, bhZ + 0.82], 0.042, col)
  }
  j.rod([bhX + 0.9, 2.0, bhZ + 0.82], [bhX + 0.9, 2.12, bhZ + 0.82], 0.13, 0xf6eed6)
  j.rod([bhX + 0.9, 2.12, bhZ + 0.82], [bhX + 0.9, 2.22, bhZ + 0.82], 0.10, 0x4ca6d1)
  j.rod([bhX + 1.35, 2.0, bhZ + 0.82], [bhX + 1.35, 2.12, bhZ + 0.82], 0.13, 0xf6eed6)
  j.rod([bhX + 1.35, 2.12, bhZ + 0.82], [bhX + 1.35, 2.22, bhZ + 0.82], 0.10, 0xef5842)
  // Red/blue beach cooler box beside counter
  j.box([bhX - 2.95, 1.18, bhZ + 1.45], 0.72, 0.52, 0.48, 0.15, 0x2b87a8)
  j.box([bhX - 2.95, 1.46, bhZ + 1.45], 0.74, 0.08, 0.50, 0.15, 0xfbf4df)
  // Fluttering Japanese shaved-ice (氷) flag hanging from corner eave
  const iceTex = trackTex(d, makeShavedIceFlagTexture())
  const iceFlag = new Mesh(
    trackGeo(d, new PlaneGeometry(0.62, 0.92, 2, 4)),
    trackMat(d, new MeshStandardMaterial({ map: iceTex, side: DoubleSide, roughness: 0.82 })),
  )
  iceFlag.position.set(bhX - 3.35, 2.66, bhZ + 2.02)
  g.add(iceFlag)
  cloths.push({ mesh: iceFlag, phase: 2.4 })
  // Coastal bicycle leaning beside red postbox
  addCoastalBicycle(j, px + 0.85, 0.88, pz + 0.55, 0.42)
  // Directional wooden signpost (← 桜海終着 / 望海灯台港 →)
  j.rod([-105.6, 0.75, 6.2], [-105.6, 2.65, 6.2], 0.06, 0x5c3e2f)
  const dsTex = trackTex(d, makeDirectionalSignTexture())
  const dsMat = trackMat(d, new MeshStandardMaterial({ map: dsTex, emissiveMap: dsTex, emissive: 0xffe4b8, emissiveIntensity: 0.12 }))
  const dsMesh = new Mesh(trackGeo(d, new PlaneGeometry(1.9, 0.48)), dsMat)
  dsMesh.position.set(-105.6, 2.38, 6.14)
  dsMesh.rotation.y = Math.PI
  g.add(dsMesh)
  // Driftwood log, shells & seaweed on dry white sand
  j.rod([-112.4, 0.42, 13.8], [-109.8, 0.46, 13.2], 0.14, 0x9c8b76)
  j.box([-108.4, 0.36, 13.9], 0.18, 0.05, 0.28, 0.4, 0x2c8fa3) // flip-flops
  j.box([-108.15, 0.36, 13.85], 0.18, 0.05, 0.28, 0.2, 0xf2a7c3)
  for (const dx of [-3.3, -1.1, 1.1, 3.3]) {
    j.rod([bhX + dx, 0.92, bhZ + 1.85], [bhX + dx, 3.22, bhZ + 1.85], 0.065, 0x5c3e2f)
  }
  // Striped awning (red/white & teal)
  for (let i = 0; i < 14; i++) {
    j.box([bhX - 3.25 + i * 0.5, 3.34, bhZ + 0.45], 0.49, 0.12, 3.9, 0, i % 2 === 0 ? 0xc8452c : 0xfbf4df)
  }
  // Hand-painted menu signboard (かき氷 / ラムネ / 焼きそば)
  const menuTex = trackTex(d, makeBeachHouseMenuTexture())
  const menuGeo = trackGeo(d, new PlaneGeometry(3.8, 1.35))
  const menuMat = trackMat(d, new MeshStandardMaterial({ map: menuTex, emissiveMap: menuTex, emissive: 0xffe4b8, emissiveIntensity: 0.14 }))
  const menu = new Mesh(menuGeo, menuMat)
  menu.position.set(bhX, 3.72, bhZ + 2.12)
  g.add(menu)
  j.box([bhX, 3.72, bhZ + 2.06], 4.0, 1.5, 0.08, 0, 0x5c3e2f)
  // Warm string light bulbs under awning
  const bulbGeoSmall = trackGeo(d, new SphereGeometry(0.085, 8, 6))
  for (let i = 0; i < 7; i++) {
    const bm = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffb34e, emissiveIntensity: 0.18, roughness: 0.2 }),
    )
    const bx = bhX - 2.7 + i * 0.9
    const bulb = new Mesh(bulbGeoSmall, bm)
    bulb.position.set(bx, 3.08, bhZ + 1.85)
    g.add(bulb)
    lamps.push({ bulbMat: bm, baseIntensity: 2.3, baseScale: 0 })
  }
  // Smooth striped cone beach parasol (zero Z-fighting) & loungers grounded on dry white sand
  const parX = -107.2
  const parZ = 12.6
  j.rod([parX, 0.25, parZ], [parX, 2.72, parZ], 0.045, 0x5c3e2f)
  const parCanvas = document.createElement('canvas')
  parCanvas.width = 256
  parCanvas.height = 64
  const pCtx = parCanvas.getContext('2d')!
  for (let i = 0; i < 8; i++) {
    pCtx.fillStyle = i % 2 === 0 ? '#1d88b5' : '#fbf4df'
    pCtx.fillRect(i * 32, 0, 32, 64)
  }
  const parTex = trackTex(d, new CanvasTexture(parCanvas))
  parTex.colorSpace = SRGBColorSpace
  const parGeo = trackGeo(d, new ConeGeometry(1.48, 0.56, 16, 1, true))
  const parMat = trackMat(d, new MeshStandardMaterial({ map: parTex, side: DoubleSide, roughness: 0.78 }))
  const parMesh = new Mesh(parGeo, parMat)
  parMesh.position.set(parX, 2.48, parZ)
  parMesh.castShadow = true
  g.add(parMesh)
  for (const dx of [-1.0, 1.0]) {
    j.box([parX + dx, 0.48, parZ + 0.2], 0.72, 0.14, 1.85, 0.08, 0xf2ead6)
    j.box([parX + dx, 0.74, parZ - 0.55], 0.72, 0.42, 0.12, 0.08, 0x1d88b5)
    j.box([parX + dx, 0.30, parZ + 0.2], 0.64, 0.28, 1.65, 0.08, 0x734a30)
    // Striped beach towel draped over lounger
    j.box([parX + dx, 0.56, parZ + 0.22], 0.58, 0.03, 0.92, 0.08, dx < 0 ? 0xf27d6b : 0x52c2b8)
    j.box([parX + dx, 0.58, parZ + 0.22], 0.58, 0.02, 0.22, 0.08, 0xfbf4df)
  }
  // Colorful swim rings & SUP paddleboard
  const ringGeo = trackGeo(d, new TorusGeometry(0.42, 0.13, 8, 20))
  for (const [rx, ry, rz, col] of [
    [bhX - 3.6, 1.55, bhZ + 1.9, 0xef5842],
    [bhX - 3.6, 2.15, bhZ + 1.9, 0x35a8d4],
  ] as const) {
    const rm = new Mesh(ringGeo, trackMat(d, new MeshStandardMaterial({ color: col, roughness: 0.45 })))
    rm.position.set(rx, ry, rz)
    rm.rotation.y = Math.PI / 2
    g.add(rm)
  }
  j.box([bhX - 4.4, 1.35, bhZ + 2.2], 0.68, 2.35, 0.10, 0.25, 0x2ea89c)
  j.box([bhX - 4.4, 1.35, bhZ + 2.22], 0.22, 2.25, 0.11, 0.25, 0xfbf4df)

  // --- E) Wave 6: Driftwood Seaside Swing (海辺のブランコ) at x ≈ -116, z ≈ 10.5 ---
  const swX = -116.0
  const swZ = 10.5
  j.rod([swX - 1.65, 0.3, swZ - 0.95], [swX - 1.45, 3.25, swZ], 0.11, 0x7b5c43)
  j.rod([swX - 1.65, 0.3, swZ + 0.95], [swX - 1.45, 3.25, swZ], 0.11, 0x7b5c43)
  j.rod([swX + 1.65, 0.3, swZ - 0.95], [swX + 1.45, 3.25, swZ], 0.11, 0x7b5c43)
  j.rod([swX + 1.65, 0.3, swZ + 0.95], [swX + 1.45, 3.25, swZ], 0.11, 0x7b5c43)
  j.rod([swX - 1.85, 3.22, swZ], [swX + 1.85, 3.22, swZ], 0.12, 0x6f513a)

  const swingPivot = new Group()
  swingPivot.position.set(swX, 3.18, swZ)
  const sj = joinery()
  sj.rod([-0.55, 0, 0], [-0.55, -2.05, 0], 0.025, 0xc9b48a)
  sj.rod([0.55, 0, 0], [0.55, -2.05, 0], 0.025, 0xc9b48a)
  sj.box([0, -2.08, 0], 1.32, 0.08, 0.42, 0, 0xa87854)
  const seatMesh = sj.build(swingPivot, 'SK02_SwingSeat')
  trackGeo(d, seatMesh.geometry)
  if (seatMesh.material instanceof Material) trackMat(d, seatMesh.material)
  g.add(swingPivot)
  swings.push({ group: swingPivot, phase: 0.4, amp: 0.18, speed: 1.45 })

  // --- F) Wave 6: 5 Smooth-Shaded Coastal Windbreak Black Pines (防風松林) ---
  for (const [bx, by, bz, bsc, blean] of [
    [-95.8, 0.6, 8.2, 1.05, 0.6],
    [-106.8, 0.65, 7.6, 0.92, -0.5],
    [-119.8, 0.62, 7.8, 1.02, 0.4],
    [-123.5, 0.55, 7.2, 0.85, -0.7],
    [-101.6, 0.5, 7.4, 0.88, 0.5],
  ] as const) {
    addSmoothBlackPine(g, bx, by, bz, bsc, blean, d)
  }

  // --- Wave 9: authentic signage (SK02) ---
  placeSign(g, signs, 'shop-kakigori-beach', 'shopBoard', 0.95, bhX + 1.6, 2.72, bhZ + 0.84, 0)
  placeSign(g, signs, 'enamel-ramune', 'enamel', 0.68, bhX - 2.5, 2.72, bhZ + 0.84, 0)
  const aX = -103.8
  const aZ = 12.4
  placeSign(g, signs, 'shop-kakigori-beach', 'shopAFrame', 0.64, aX, shoalHeightAt(aX, aZ) - 0.04, aZ, Math.PI)
  const tsX = -109.6
  const tsZ = 11.6
  placeSign(g, signs, 'safety-tsunami-evac', 'safetyPost', 0.78, tsX, shoalHeightAt(tsX, tsZ) - 0.06, tsZ, Math.PI)

  const built = j.build(g, 'SK02_Shimonada_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return g
}

// ---------------------------------------------------------------------------
// 2. SK05 浮波海境 Surroundings (Omisaki + Chiba Egawa Coast)
// ---------------------------------------------------------------------------

function buildSK05Surroundings(
  d: Disposables,
  haloMat: SpriteMaterial,
  lamps: LampState[],
  cloths: ClothItem[],
  bobbers: BobbingItem[],
  chimes: SwingItem[],
  signs: FramedSign[],
) {
  const sk05 = stations.find((s) => s.id === 'SK05')
  const g = new Group()
  g.name = 'Scenery_SK05_Omisaki_Egawa'
  if (!sk05) return g

  const j = joinery()

  // --- A) Omisaki Fluttering Wish Handkerchiefs (幸せの黄色いハンカチ) ---
  // Attached in SK05 local space along shelter eaves & seaward rail
  const hankyGroup = new Group()
  hankyGroup.position.set(sk05.pos[0], 0, sk05.pos[2])
  hankyGroup.rotation.y = sk05.yaw
  g.add(hankyGroup)

  const lineCurve = new CatmullRomCurve3([
    new Vector3(-13.8, 2.05, 5.65),
    new Vector3(-7.0, 2.75, 5.45),
    new Vector3(0.0, 3.35, 5.28),
    new Vector3(7.0, 2.75, 5.45),
    new Vector3(13.8, 2.05, 5.65),
  ])
  const ropeGeo = trackGeo(d, new TubeGeometry(lineCurve, 32, 0.018, 6, false))
  const ropeMat = trackMat(d, new MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.9 }))
  hankyGroup.add(new Mesh(ropeGeo, ropeMat))

  const hankyGeo = trackGeo(d, new PlaneGeometry(0.42, 0.56, 2, 3))
  hankyGeo.translate(0, -0.28, 0)
  const hankyCols = [0xf6cf45, 0xf6cf45, 0xfbe068, 0x8fd4ee, 0xf6cf45, 0xa8e0f2]
  for (let i = 0; i < 14; i++) {
    const u = 0.06 + (i / 13) * 0.88
    const p = lineCurve.getPoint(u)
    const mat = trackMat(
      d,
      new MeshStandardMaterial({
        color: hankyCols[i % hankyCols.length],
        emissive: hankyCols[i % hankyCols.length],
        emissiveIntensity: 0.08,
        side: DoubleSide,
        roughness: 0.85,
      }),
    )
    const hanky = new Mesh(hankyGeo, mat)
    hanky.position.copy(p)
    hankyGroup.add(hanky)
    cloths.push({ mesh: hanky, phase: i * 0.78 })
  }

  // --- B) Chiba Egawa Submerged Sea-Poles (海中電柱) curving SE clear of SK05 camera corridor ---
  const polePoints: Vector3[] = []
  const poleCoords: [number, number][] = [
    [174, 88],
    [181, 82],
    [188, 76],
    [195, 70],
    [202, 64],
    [208, 59],
    [214, 54],
  ]
  const poleWoodMat = trackMat(d, new MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.88 }))
  for (let i = 0; i < poleCoords.length; i++) {
    const [wx, wz] = poleCoords[i]
    const h = 6.2 + (i % 2) * 0.4
    // Sleek tapered weathered cedar pole (r = 0.11..0.16m)
    const poleGeo = trackGeo(d, new CylinderGeometry(0.11, 0.16, h + 2.2, 10))
    const pole = new Mesh(poleGeo, poleWoodMat)
    pole.position.set(wx, (h - 2.2) * 0.5, wz)
    pole.castShadow = true
    g.add(pole)
    j.rod([wx, -0.6, wz], [wx, 0.35, wz], 0.165, 0x223338)
    // Delicate cross-arm & ceramic insulators
    j.box([wx, h - 0.55, wz], 0.11, 0.11, 1.75, 0.35, 0x5d4b3d)
    for (const dz of [-0.72, 0, 0.72]) {
      j.rod([wx, h - 0.48, wz + dz], [wx, h - 0.30, wz + dz], 0.048, 0xe8e4d8)
    }
    polePoints.push(new Vector3(wx, h - 0.32, wz))

    // Vintage glass sea-bulb hanging from each pole with additive night halo
    const bulbMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffb34e, emissiveIntensity: 0.2, roughness: 0.2 }),
    )
    const bulb = new Mesh(trackGeo(d, new SphereGeometry(0.15, 10, 8)), bulbMat)
    bulb.position.set(wx - 0.22, h - 1.15, wz)
    g.add(bulb)
    const halo = new Sprite(haloMat)
    halo.position.set(wx - 0.22, h - 1.15, wz)
    halo.scale.set(3.2, 3.2, 1)
    halo.renderOrder = 7
    g.add(halo)
    lamps.push({ bulbMat, halo, baseIntensity: 2.5, baseScale: 3.2 })
  }
  // Sagging catenary power wires connecting submerged sea-poles
  const wireMat = trackMat(d, new MeshStandardMaterial({ color: 0x232d32, roughness: 0.7 }))
  for (let i = 0; i < polePoints.length - 1; i++) {
    const a = polePoints[i]
    const b = polePoints[i + 1]
    const mid = a.clone().add(b).multiplyScalar(0.5)
    mid.y -= 0.75
    const wc = new CatmullRomCurve3([a, mid, b])
    g.add(new Mesh(trackGeo(d, new TubeGeometry(wc, 12, 0.025, 5, false)), wireMat))
  }

  // --- C) Floating Tide-Pool Walkway & Fishing Floats (海境桟橋) ---
  // Off SK05's inland tide steps: x ∈ [142, 154], z ∈ [86, 112]
  const walkX = 148.0
  j.box([walkX, 0.16, 98.6], 2.8, 0.20, 22.0, 0, 0x8f6647)
  j.box([walkX, 0.02, 98.6], 2.7, 0.18, 21.8, 0, 0x26363b)
  for (let wz = 88.5; wz <= 109.5; wz += 4.2) {
    j.rod([walkX - 1.2, -1.8, wz], [walkX - 1.2, 0.65, wz], 0.15, 0x4f3b2e)
    j.rod([walkX + 1.2, -1.8, wz], [walkX + 1.2, 0.65, wz], 0.15, 0x4f3b2e)
  }
  // Connector bridge toward SK05 inland tide steps
  j.box([151.6, 0.16, 90.2], 5.6, 0.18, 2.2, 0, 0x9b6e4a)

  // Carved stone sea-lanterns (海灯籠) along walkway ends
  for (const lz of [88.6, 108.6]) {
    j.box([walkX - 0.85, 0.62, lz], 0.52, 0.72, 0.52, 0, 0x9da39e)
    j.box([walkX - 0.85, 1.38, lz], 0.68, 0.16, 0.68, 0, 0x878d89)
    const lMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xffeec2, emissive: 0xffaa42, emissiveIntensity: 0.2, roughness: 0.25 }),
    )
    const box = new Mesh(trackGeo(d, new BoxGeometry(0.32, 0.34, 0.32)), lMat)
    box.position.set(walkX - 0.85, 1.14, lz)
    g.add(box)
    const halo = new Sprite(haloMat)
    halo.position.set(walkX - 0.85, 1.14, lz)
    halo.scale.set(2.8, 2.8, 1)
    halo.renderOrder = 7
    g.add(halo)
    lamps.push({ bulbMat: lMat, halo, baseIntensity: 2.2, baseScale: 2.8 })
  }

  // Weathered tide-rocks beside walkway
  const tideRockGeo = makeRockGeo(d, 31.4, 0.55)
  const tideRockMat = trackMat(d, new MeshStandardMaterial({ color: 0x5c6360, roughness: 0.95, flatShading: true }))
  for (const [rx, rz, sc] of [
    [144.2, 92.4, 1.8],
    [143.5, 104.8, 2.2],
    [146.2, 111.5, 1.6],
  ] as const) {
    const r = new Mesh(tideRockGeo, tideRockMat)
    r.position.set(rx, 0.15, rz)
    r.scale.set(sc, sc * 0.68, sc * 0.9)
    g.add(r)
  }

  // Clustered emerald & cobalt glass fishing floats (浮き玉) in hemp netting
  const floatGeo = trackGeo(d, new SphereGeometry(0.24, 12, 10))
  const emeraldMat = trackMat(d, new MeshStandardMaterial({ color: 0x2ea889, roughness: 0.14, metalness: 0.25 }))
  const cobaltMat = trackMat(d, new MeshStandardMaterial({ color: 0x2467a8, roughness: 0.14, metalness: 0.25 }))
  for (const [fx, fy, fz, isCobalt] of [
    [walkX + 0.8, 0.42, 95.8, false],
    [walkX + 1.1, 0.38, 96.2, true],
    [walkX + 0.72, 0.40, 96.35, false],
    [walkX + 0.92, 0.72, 96.1, true],
  ] as const) {
    const fl = new Mesh(floatGeo, isCobalt ? cobaltMat : emeraldMat)
    fl.position.set(fx, fy, fz)
    g.add(fl)
  }

  // Retro blue-and-cream seaside drinks vending machine
  j.box([walkX - 0.75, 1.15, 101.2], 0.74, 1.92, 1.02, 0, 0x1e6f8c)
  j.box([walkX - 0.36, 1.45, 101.2], 0.06, 0.94, 0.86, 0, 0xf6eed6)

  // Wooden wish-plaque rack (願い札掛)
  const wx = walkX - 0.6
  const wz = 104.8
  j.rod([wx, 0.24, wz - 1.1], [wx, 2.35, wz - 1.1], 0.065, 0x5c3e2f)
  j.rod([wx, 0.24, wz + 1.1], [wx, 2.35, wz + 1.1], 0.065, 0x5c3e2f)
  j.box([wx, 2.42, wz], 0.56, 0.14, 2.65, 0, 0x3b4e57)
  j.box([wx, 1.85, wz], 0.08, 0.56, 2.2, 0, 0x9b653c)
  const wsTex = trackTex(d, makeWishSignTexture())
  const wsGeo = trackGeo(d, new PlaneGeometry(1.5, 0.5))
  const wsMat = trackMat(d, new MeshStandardMaterial({ map: wsTex, emissiveMap: wsTex, emissive: 0xffe4b8, emissiveIntensity: 0.15 }))
  const ws = new Mesh(wsGeo, wsMat)
  ws.position.set(wx + 0.06, 1.85, wz)
  ws.rotation.y = Math.PI / 2
  g.add(ws)
  // Tiny hung golden/cream wish plaques
  for (let i = 0; i < 10; i++) {
    j.box([wx + 0.08, 1.32 - (i % 2) * 0.22, wz - 0.85 + i * 0.19], 0.03, 0.16, 0.13, 0, i % 3 === 0 ? 0xf6cf45 : 0xf4ead2)
  }

  // --- D) Wave 6/7: Water-Mirror Altar & Circular Moon-Window Gate (浮波の水鏡壇 / 丸窓の海境門) ---
  // x ∈ [132, 146], z ∈ [93, 104], well clear of viaduct at x=160 & walkway at x=148
  const mx = 139.0
  const mz = 98.5
  const wetDeckMaps = getWoodPlankMaps('wetDeck')
  const wetDeckMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xbcb1a0,
      map: wetDeckMaps.map,
      bumpMap: wetDeckMaps.bumpMap,
      bumpScale: 0.04,
      roughnessMap: wetDeckMaps.roughnessMap,
      roughness: 0.58,
    }),
  )
  const warmCedarMaps = getWoodPlankMaps('warmCedar')
  const warmCedarMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xc29364,
      map: warmCedarMaps.map,
      bumpMap: warmCedarMaps.bumpMap,
      bumpScale: 0.04,
      roughnessMap: warmCedarMaps.roughnessMap,
      roughness: 0.72,
    }),
  )
  const wetPilingMat = trackMat(d, makeWorldPatinaMaterial('timber', 0x5c4636, { roughness: 0.85, wetHeight: 0.55 }))
  // Wet corner pilings
  for (const dx of [-5.2, 5.2]) {
    for (const dz of [-4.1, 4.1]) {
      const pMesh = new Mesh(trackGeo(d, new CylinderGeometry(0.18, 0.21, 2.2, 10)), wetPilingMat)
      pMesh.position.set(mx + dx, -0.85, mz + dz)
      g.add(pMesh)
    }
  }
  j.box([mx, 0.08, mz], 11.4, 0.16, 9.2, 0, 0x2c363b) // chamfered dark edge skirt
  const altarDeck = new Mesh(trackGeo(d, new BoxGeometry(11.0, 0.12, 8.8)), wetDeckMat)
  altarDeck.position.set(mx, 0.20, mz)
  altarDeck.receiveShadow = true
  g.add(altarDeck)
  // Embedded shallow sky-mirror pool framed in dark cedar coping
  const mirrorPool = new Mesh(
    trackGeo(d, new PlaneGeometry(4.6, 5.8)),
    trackMat(d, new MeshStandardMaterial({ color: 0x3b788f, roughness: 0.06, metalness: 0.75 })),
  )
  mirrorPool.rotation.x = -Math.PI / 2
  mirrorPool.position.set(mx - 1.1, 0.275, mz)
  g.add(mirrorPool)
  j.box([mx - 1.1, 0.26, mz - 3.0], 4.85, 0.08, 0.22, 0, 0x4b3829)
  j.box([mx - 1.1, 0.26, mz + 3.0], 4.85, 0.08, 0.22, 0, 0x4b3829)
  j.box([mx + 5.8, 0.18, mz], 2.8, 0.14, 2.2, 0, 0x9b6e4a) // bridge linking to tide-pool walkway

  // Circular cedar moon-window arch (丸窓) with brushed brass base shoes & inner-rim night accent
  const archGeo = trackGeo(d, new TorusGeometry(2.65, 0.22, 12, 40))
  const arch = new Mesh(archGeo, warmCedarMat)
  arch.position.set(mx - 2.6, 2.82, mz)
  arch.rotation.y = Math.PI / 2
  arch.castShadow = true
  g.add(arch)
  // Inner warm LED accent rim
  const rimMat = trackMat(d, new MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffb34e, emissiveIntensity: 0.22, roughness: 0.25 }))
  const rim = new Mesh(trackGeo(d, new TorusGeometry(2.43, 0.035, 8, 40)), rimMat)
  rim.position.set(mx - 2.6, 2.82, mz)
  rim.rotation.y = Math.PI / 2
  g.add(rim)
  lamps.push({ bulbMat: rimMat, baseIntensity: 1.8, baseScale: 0 })
  // Brushed brass base shoes & stepped wooden threshold
  j.box([mx - 2.6, 0.34, mz - 1.85], 0.38, 0.26, 0.38, 0, 0xd89850)
  j.box([mx - 2.6, 0.34, mz + 1.85], 0.38, 0.26, 0.38, 0, 0xd89850)
  j.box([mx - 2.6, 0.30, mz], 0.85, 0.12, 3.6, 0, 0x6f4b32)
  // Flanking mossy stone snow-viewing lanterns (雪見灯籠)
  for (const lz of [mz - 3.35, mz + 3.35]) {
    j.rod([mx - 3.6, 0.26, lz], [mx - 3.6, 0.68, lz], 0.28, 0x808780)
    j.box([mx - 3.6, 1.05, lz], 0.72, 0.14, 0.72, 0, 0x737a73)
    const ybMat = trackMat(d, new MeshStandardMaterial({ color: 0xffeec2, emissive: 0xffaa42, emissiveIntensity: 0.22, roughness: 0.25 }))
    const yb = new Mesh(trackGeo(d, new BoxGeometry(0.28, 0.28, 0.28)), ybMat)
    yb.position.set(mx - 3.6, 0.84, lz)
    g.add(yb)
    lamps.push({ bulbMat: ybMat, baseIntensity: 2.0, baseScale: 0 })
  }
  // Stargazing wooden lounger with woven 座布団 cushion, thermos flask & open book
  j.box([mx + 2.4, 0.44, mz], 2.0, 0.14, 0.85, 0, 0xc28955)
  j.box([mx + 3.25, 0.74, mz], 0.16, 0.56, 0.85, 0.35, 0xc28955)
  j.box([mx + 2.35, 0.54, mz], 0.68, 0.08, 0.68, 0.06, 0x264b6d) // indigo zabuton cushion
  j.rod([mx + 2.3, 0.52, mz + 0.62], [mx + 2.3, 0.78, mz + 0.62], 0.065, 0xd89850) // thermos
  j.box([mx + 2.0, 0.53, mz - 0.15], 0.26, 0.04, 0.34, 0.28, 0xf6eed6) // open book
  // Painted tide gauge board (干潮 / 満潮) standing beside altar
  const tbTex = trackTex(d, makeTideBoardTexture())
  const tbMesh = new Mesh(trackGeo(d, new PlaneGeometry(0.32, 1.45)), trackMat(d, new MeshStandardMaterial({ map: tbTex, side: DoubleSide })))
  tbMesh.position.set(mx - 5.1, 0.82, mz + 3.6)
  tbMesh.rotation.y = Math.PI / 2
  g.add(tbMesh)
  // Wooden bucket & brass storm lantern on altar steps
  j.rod([mx + 4.4, 0.26, mz - 2.2], [mx + 4.4, 0.62, mz - 2.2], 0.18, 0x9b6e4a)
  j.rod([mx + 4.4, 0.26, mz - 1.65], [mx + 4.4, 0.52, mz - 1.65], 0.10, 0xd89850)
  // Small wooden skiff moored alongside water-mirror altar
  j.box([mx - 0.5, 0.14, mz - 6.4], 3.3, 0.22, 1.25, 0.18, 0x8f5b37)
  j.box([mx - 0.5, 0.28, mz - 6.4], 3.4, 0.14, 1.32, 0.18, 0x2f6d82)
  j.rod([mx - 1.4, 0.32, mz - 6.3], [mx + 0.6, 0.35, mz - 6.2], 0.028, 0xf0daba)

  // --- E) Wave 6/7: 22 Floating Washi Water Lanterns (灯籠流し) ---
  const washiMap = getWashiPaperMap()
  // Strictly clear of viaduct track/deck around x ∈ [154, 170]!
  const lanternCoords: [number, number][] = [
    [131, 78], [135, 84], [140, 74], [145, 80], [150, 75], [143, 88],
    [134, 110], [138, 116], [144, 122], [149, 115], [152, 120], [132, 104],
    [172, 74], [176, 82], [171, 90], [175, 100], [173, 108], [177, 116],
    [171, 122], [148, 84], [136, 92], [142, 108],
  ]
  const lanternBaseGeo = trackGeo(d, new BoxGeometry(0.48, 0.08, 0.48))
  const lanternBodyGeo = trackGeo(d, new BoxGeometry(0.32, 0.42, 0.32))
  const lanternBaseMat = trackMat(d, new MeshStandardMaterial({ color: 0x4b3222, roughness: 0.86 }))
  // Pre-build a single shared dark-cedar lattice frame geometry (4 corner posts + top/bottom rails)
  const fj = joinery()
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      fj.box([sx * 0.165, 0.24, sz * 0.165], 0.032, 0.44, 0.032, 0, 0x4b3222)
    }
    fj.box([sx * 0.165, 0.455, 0], 0.036, 0.032, 0.36, 0, 0x4b3222)
    fj.box([0, 0.455, sx * 0.165], 0.36, 0.032, 0.036, 0, 0x4b3222)
    fj.box([sx * 0.165, 0.045, 0], 0.036, 0.028, 0.36, 0, 0x4b3222)
    fj.box([0, 0.045, sx * 0.165], 0.36, 0.028, 0.036, 0, 0x4b3222)
  }
  const tmpFrameGroup = new Group()
  const frameMeshProto = fj.build(tmpFrameGroup, 'LanternFrameProto', lanternBaseMat)
  const lanternFrameGeo = trackGeo(d, frameMeshProto.geometry)

  // Share one warm glowing washi material across all 22 lanterns (1x material, lower overhead)
  const lanternBodyMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff0c8,
      map: washiMap,
      emissive: 0xffa83c,
      emissiveMap: washiMap,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }),
  )
  lamps.push({ bulbMat: lanternBodyMat, baseIntensity: 2.2, baseScale: 0 })

  for (let i = 0; i < lanternCoords.length; i++) {
    const [lx, lz] = lanternCoords[i]
    const lg = new Group()
    lg.position.set(lx, 0.04, lz)
    const base = new Mesh(lanternBaseGeo, lanternBaseMat)
    const body = new Mesh(lanternBodyGeo, lanternBodyMat)
    body.position.y = 0.24
    const frame = new Mesh(lanternFrameGeo, lanternBaseMat)
    const lHalo = new Sprite(haloMat)
    lHalo.position.y = 0.26
    lHalo.scale.set(2.2, 2.2, 1)
    lHalo.renderOrder = 7
    lg.add(base, body, frame, lHalo)
    g.add(lg)
    bobbers.push({ group: lg, baseY: 0.04, phase: i * 0.9 })
  }

  // --- F) Wave 6: 2 Bamboo Pearl/Oyster Rafts (真珠筏) x ∈ [184, 204], z ∈ [116, 134] ---
  for (const [rx, rz] of [[189, 121], [199, 129]] as const) {
    for (let k = -2; k <= 2; k++) {
      j.rod([rx - 3.6, 0.14, rz + k * 0.9], [rx + 3.6, 0.14, rz + k * 0.9], 0.08, 0xc2ab6f)
      j.rod([rx + k * 1.4, 0.22, rz - 2.2], [rx + k * 1.4, 0.22, rz + 2.2], 0.075, 0xb89f63)
    }
    for (const fx of [-3.2, 3.2]) {
      for (const fz of [-1.8, 1.8]) {
        j.rod([rx + fx, -0.05, rz + fz], [rx + fx, 0.24, rz + fz], 0.24, 0x26343c)
      }
    }
    // Hanging hemp oyster ropes beneath raft
    for (const hx of [-2.0, 0, 2.0]) {
      j.rod([rx + hx, 0.14, rz], [rx + hx, -1.35, rz], 0.025, 0x9c8b64)
    }
  }

  // --- G) Wave 6: Translucent Shell Wind-Chimes (貝殻風鈴) along SK05 seaward rail ---
  const shellGeo = trackGeo(d, new CylinderGeometry(0.05, 0.09, 0.12, 8))
  const shellMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xf4ece1,
      emissive: 0xdff5ff,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
    }),
  )
  for (let i = 0; i < 8; i++) {
    const chPivot = new Group()
    chPivot.position.set(-4.2 + i * 1.2, 3.35, 5.15)
    for (let k = 0; k < 3; k++) {
      const sh = new Mesh(shellGeo, shellMat)
      sh.position.set((k - 1) * 0.06, -0.18 - k * 0.15, 0)
      chPivot.add(sh)
    }
    hankyGroup.add(chPivot)
    chimes.push({ group: chPivot, phase: i * 0.7, amp: 0.16, speed: 2.3 })
  }

  // --- Wave 9: harbor-caution safety post beside the tide walkway (clear of the moon-window gate) ---
  placeSign(g, signs, 'safety-harbor-caution', 'safetyPost', 0.8, walkX - 1.0, 0.26, 93.0, 0)

  const built = j.build(g, 'SK05_Omisaki_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return g
}

export function createBayAndTideScenery(scene: Scene): BayAndTideController {
  const d: Disposables = { geos: [], mats: [], texs: [] }
  const lamps: LampState[] = []
  const cloths: ClothItem[] = []
  const bobbers: BobbingItem[] = []
  const swings: SwingItem[] = []
  const chimes: SwingItem[] = []
  const signs: FramedSign[] = []

  const root = new Group()
  root.name = 'BayAndTideScenery'
  scene.add(root)

  const haloTex = trackTex(d, makeHaloTexture())
  const haloMat = trackMat(
    d,
    new SpriteMaterial({
      map: haloTex,
      color: 0xffd27a,
      blending: AdditiveBlending,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    }),
  )

  root.add(buildSK02Surroundings(d, haloMat, lamps, swings, cloths, signs))
  root.add(buildSK05Surroundings(d, haloMat, lamps, cloths, bobbers, chimes, signs))

  function update(elapsed: number, daylight: number, _cameraPos: Vector3) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)

    haloMat.opacity = 0.05 + glow * 0.72
    for (const sg of signs) sg.updateDaylight(daylight)
    for (const l of lamps) {
      l.bulbMat.emissiveIntensity = 0.15 + glow * l.baseIntensity
      if (l.halo) {
        const pulse = 1 + 0.03 * Math.sin(elapsed * 2.1 + l.halo.position.x * 0.25)
        l.halo.scale.set(l.baseScale * pulse, l.baseScale * pulse, 1)
      }
    }

    // Fluttering yellow & sky-blue wish handkerchiefs at SK05
    for (const c of cloths) {
      c.mesh.rotation.x = 0.18 + Math.sin(elapsed * 3.1 + c.phase) * 0.24
      c.mesh.rotation.z = Math.cos(elapsed * 2.2 + c.phase) * 0.12
    }

    // Gently bobbing floating water lanterns (灯籠流し)
    for (const b of bobbers) {
      b.group.position.y = b.baseY + Math.sin(elapsed * 1.15 + b.phase) * 0.045
      b.group.rotation.z = Math.sin(elapsed * 0.85 + b.phase) * 0.04
    }

    // Swaying driftwood beach swing at SK02
    for (const s of swings) {
      s.group.rotation.x = Math.sin(elapsed * s.speed + s.phase) * s.amp
    }

    // Swaying shell wind-chimes at SK05
    for (const ch of chimes) {
      ch.group.rotation.z = Math.sin(elapsed * ch.speed + ch.phase) * ch.amp
      ch.group.rotation.x = Math.cos(elapsed * ch.speed * 0.7 + ch.phase) * (ch.amp * 0.4)
    }
  }

  function dispose() {
    scene.remove(root)
    for (const sg of signs) sg.dispose()
    for (const g of d.geos) g.dispose()
    for (const m of d.mats) m.dispose()
    for (const t of d.texs) t.dispose()
  }

  return { update, dispose }
}
