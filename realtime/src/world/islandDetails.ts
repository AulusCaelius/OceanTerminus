import {
  AdditiveBlending,
  Box3,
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
  LinearFilter,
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
  Vector3,
  type Object3D,
  type Scene,
  type Texture,
} from 'three'
import type { Quality } from '../atmosphere'
import {
  applySeasonalSurface,
  getKawaraRoofMaps,
  getPineNeedleCardMap,
  getSakuraBlossomMap,
  getWashiPaperMap,
  getWoodPlankMaps,
  makeWorldPatinaMaterial,
} from './coastalMaterials'
import { joinery } from './kit'
import { buildFramedSign, type PosterId } from './posterLibrary'
import { onTrail } from './trail'
import { centre } from './town'

// ---------------------------------------------------------------------------
// Disposables & deterministic helpers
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

function makeHaloTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,252,235,1)')
  grad.addColorStop(0.16, 'rgba(255,228,155,0.75)')
  grad.addColorStop(0.42, 'rgba(255,188,92,0.25)')
  grad.addColorStop(1, 'rgba(255,140,48,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  return tex
}

function makeKawaraTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#29343e'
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
      grad.addColorStop(0, '#1b232b')
      grad.addColorStop(0.3, '#3c4b58')
      grad.addColorStop(0.68, '#303e4a')
      grad.addColorStop(1, '#192129')
      g.fillStyle = grad
      g.fillRect(x, y, cw, rh)
      g.fillStyle = 'rgba(10,14,18,0.5)'
      g.fillRect(x, y + rh - 5, cw, 5)
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeShojiTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#f5dfb2'
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = '#5a3a25'
  g.lineWidth = 5
  for (let i = 0; i <= 4; i++) {
    const p = i * 32
    g.beginPath()
    g.moveTo(p, 0)
    g.lineTo(p, 128)
    g.moveTo(0, p)
    g.lineTo(128, p)
    g.stroke()
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

// ---------------------------------------------------------------------------
// Strict clearance check so walk.test.mjs & clearance.test.mjs remain 100% green
// ---------------------------------------------------------------------------

function isClearForProp(x: number, z: number, margin = 1.0): boolean {
  // SK01 platform & plaza
  if (x >= -16 - margin && x <= 16 + margin && z >= 0 && z <= 14 + margin) return false
  // Nakamise street corridor
  if (z >= 12 - margin && z <= 72 + margin && Math.abs(x - centre(z)) < 5.4 + margin) return false
  // Coastal park promenade
  if (x >= -74 - margin && x <= -30 + margin && z >= 8 && z <= 54 + margin) return false
  // Walkable trail route with small buffer
  if (
    onTrail(x, z) ||
    onTrail(x + margin * 0.7, z) ||
    onTrail(x - margin * 0.7, z) ||
    onTrail(x, z + margin * 0.7) ||
    onTrail(x, z - margin * 0.7)
  ) {
    return false
  }
  return true
}

function makeDisplacedRockGeo(d: Disposables, seed: number, detail = 1, squashY = 0.68): BufferGeometry {
  const geo = trackGeo(d, new DodecahedronGeometry(1, detail))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.78 +
      0.24 * Math.sin(vx * 3.5 + seed + vy * 2.4 + vz * 3.8) +
      0.14 * Math.cos(vz * 5.0 - vx * 4.2 + seed * 0.6)
    pos.setXYZ(i, vx * n, vy * n * squashY, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeSoftSakuraPuffGeo(d: Disposables, seed: number, squashY = 0.72): BufferGeometry {
  const geo = trackGeo(d, new SphereGeometry(1, 14, 10))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.9 +
      0.11 * Math.sin(vx * 3.5 + vy * 2.8 + seed) +
      0.07 * Math.cos(vz * 4.5 - vx * 3.2 + seed * 1.4)
    pos.setXYZ(i, vx * n, vy * n * (vy < 0 ? squashY * 0.85 : squashY * 1.06), vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeSakuraSprayTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.clearRect(0, 0, 256, 256)
  const rand = seededRand(29411)
  const colors = ['#fff0f5', '#ffd7e5', '#f6b8cd', '#eaa0ba']
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 82
    const cx = 128 + Math.cos(a) * r
    const cy = 128 + Math.sin(a) * r
    const size = 13 + rand() * 14
    g.save()
    g.translate(cx, cy)
    g.rotate(rand() * Math.PI * 2)
    g.fillStyle = colors[Math.floor(rand() * colors.length)]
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

function makeOrganicLobeGeo(d: Disposables, seed: number, squashY = 0.66): BufferGeometry {
  const geo = trackGeo(d, new IcosahedronGeometry(1, 2))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n =
      0.86 +
      0.18 * Math.sin(vx * 4.0 + vy * 3.1 + seed) +
      0.11 * Math.cos(vz * 5.3 - vx * 3.6 + seed * 1.2)
    pos.setXYZ(i, vx * n, vy * n * (vy < 0 ? squashY * 0.8 : squashY * 1.08), vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function makeWildflowerGeo(d: Disposables): BufferGeometry {
  const verts: number[] = [0, 0.03, 0]
  const indices: number[] = []
  const petals = 5
  for (let i = 0; i < petals * 2; i++) {
    const a = (i / (petals * 2)) * Math.PI * 2
    const r = i % 2 === 0 ? 0.17 : 0.06
    const y = i % 2 === 0 ? 0.05 : 0.015
    verts.push(Math.cos(a) * r, y, Math.sin(a) * r)
  }
  for (let i = 0; i < petals * 2; i++) {
    indices.push(0, ((i + 1) % (petals * 2)) + 1, i + 1)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return trackGeo(d, geo)
}

interface CanopyBatch {
  matrices: Matrix4[]
  colors: Color[]
}

function addSakura(
  j: ReturnType<typeof joinery>,
  batch: CanopyBatch,
  tx: number,
  ty: number,
  tz: number,
  scale: number,
  rand: () => number,
) {
  const bark = 0x4b3329
  const h = (3.4 + rand() * 1.3) * scale
  const lx = (rand() - 0.5) * 0.85 * scale
  const lz = (rand() - 0.5) * 0.85 * scale
  const p0: [number, number, number] = [tx, ty - 0.6, tz]
  const p1: [number, number, number] = [tx + lx * 0.45, ty + h * 0.44, tz + lz * 0.45]
  const p2: [number, number, number] = [tx + lx, ty + h * 0.82, tz + lz]
  j.rod(p0, p1, 0.24 * scale, bark)
  j.rod(p1, p2, 0.16 * scale, bark)

  const palette = [0xd88fa7, 0xf2b5c9, 0xffd2e0, 0xfff0f4]
  const q = new Quaternion()
  const e = new Euler()
  const vp = new Vector3()
  const vs = new Vector3()
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + rand() * 0.5
    const reach = (1.5 + rand() * 1.1) * scale
    const bx = p2[0] + Math.cos(a) * reach
    const by = p2[1] + (0.7 + rand() * 0.7) * scale
    const bz = p2[2] + Math.sin(a) * reach
    j.rod(p2, [bx, by, bz], 0.08 * scale, bark)
    for (let l = 0; l < 3; l++) {
      const sc = (0.75 + rand() * 0.65) * scale
      const m = new Matrix4()
      q.setFromEuler(e.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3))
      m.compose(
        vp.set(bx + (rand() - 0.5) * 1.1 * scale, by + (l === 0 ? -0.1 : 0.28 + rand() * 0.45) * scale, bz + (rand() - 0.5) * 1.1 * scale),
        q,
        vs.set(sc * 1.2, sc * 0.76, sc * 1.12),
      )
      batch.matrices.push(m)
      batch.colors.push(new Color(palette[Math.min(3, l + (rand() > 0.5 ? 1 : 0))]))
    }
  }
  const mTop = new Matrix4()
  mTop.makeScale(1.25 * scale, 0.85 * scale, 1.18 * scale)
  mTop.setPosition(p2[0], p2[1] + 1.35 * scale, p2[2])
  batch.matrices.push(mTop)
  batch.colors.push(new Color(palette[3]))
}

function addPine(
  j: ReturnType<typeof joinery>,
  batch: CanopyBatch,
  tx: number,
  ty: number,
  tz: number,
  scale: number,
  windYaw: number,
  rand: () => number,
) {
  const bark = 0x4c372e
  const h = (4.2 + rand() * 1.9) * scale
  const wx = Math.cos(windYaw)
  const wz = Math.sin(windYaw)
  const p0: [number, number, number] = [tx, ty - 0.65, tz]
  const p1: [number, number, number] = [tx + wx * 0.55 * scale, ty + h * 0.4, tz + wz * 0.55 * scale]
  const p2: [number, number, number] = [tx + wx * 1.2 * scale, ty + h * 0.75, tz + wz * 1.2 * scale]
  const p3: [number, number, number] = [tx + wx * 1.5 * scale, ty + h, tz + wz * 1.5 * scale]
  j.rod(p0, p1, 0.24 * scale, bark)
  j.rod(p1, p2, 0.16 * scale, bark)
  j.rod(p2, p3, 0.095 * scale, bark)

  const palette = [0x224030, 0x2f593b, 0x467346, 0x67904d]
  const tiers = [
    { o: p1, r: 1.85, dy: 0.42 },
    { o: p2, r: 2.05, dy: 0.14 },
    { o: p2, r: 1.55, dy: 0.65 },
    { o: p3, r: 1.15, dy: 0.22 },
  ]
  for (let t = 0; t < tiers.length; t++) {
    const tr = tiers[t]
    const ba = windYaw + (t % 2 === 0 ? 0.85 : -0.95) + (rand() - 0.5) * 0.6
    const bx = tr.o[0] + Math.cos(ba) * tr.r * scale
    const by = tr.o[1] + tr.dy * scale
    const bz = tr.o[2] + Math.sin(ba) * tr.r * scale
    j.rod(tr.o, [bx, by, bz], 0.07 * scale, bark)
    for (let l = 0; l < 3; l++) {
      const sc = (0.76 + rand() * 0.55) * scale * (1 - t * 0.08)
      const m = new Matrix4()
      m.makeRotationY(rand() * Math.PI * 2)
      m.scale(new Vector3(sc * 1.5, sc * 0.46, sc * 1.24))
      m.setPosition(bx + (rand() - 0.5) * 1.0 * scale, by + l * 0.16 * scale, bz + (rand() - 0.5) * 0.9 * scale)
      batch.matrices.push(m)
      batch.colors.push(new Color(palette[Math.min(3, Math.floor((t / 3) * 2.3 + (l > 0 ? 0.8 : 0)))]))
    }
  }
}

function addStoneLantern(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  yBase: number,
  z: number,
  fireboxMat: MeshStandardMaterial,
  haloMat: SpriteMaterial,
  halos: Sprite[],
  d: Disposables,
  scale = 1,
) {
  const s = scale
  j.box([x, yBase - 0.32 * s, z], 0.72 * s, 0.85 * s, 0.72 * s, 0, 0x70746c)
  j.box([x, yBase + 0.15 * s, z], 0.62 * s, 0.15 * s, 0.62 * s, 0, 0x949890)
  j.rod([x, yBase + 0.2 * s, z], [x, yBase + 0.96 * s, z], 0.14 * s, 0xb2b5ad)
  j.box([x, yBase + 1.04 * s, z], 0.56 * s, 0.13 * s, 0.56 * s, Math.PI * 0.25, 0x949890)
  for (const dx of [-0.16, 0.16]) {
    for (const dz of [-0.16, 0.16]) {
      j.rod([x + dx * s, yBase + 1.1 * s, z + dz * s], [x + dx * s, yBase + 1.44 * s, z + dz * s], 0.034 * s, 0x70746c)
    }
  }
  const core = new Mesh(trackGeo(d, new BoxGeometry(0.26 * s, 0.3 * s, 0.26 * s)), fireboxMat)
  core.position.set(x, yBase + 1.28 * s, z)
  parent.add(core)

  j.box([x, yBase + 1.5 * s, z], 0.76 * s, 0.1 * s, 0.76 * s, 0, 0x949890)
  j.box([x, yBase + 1.61 * s, z], 0.48 * s, 0.11 * s, 0.48 * s, 0, 0xb2b5ad)
  j.rod([x, yBase + 1.68 * s, z], [x, yBase + 1.88 * s, z], 0.068 * s, 0xb2b5ad)

  const halo = new Sprite(haloMat)
  halo.position.set(x, yBase + 1.3 * s, z)
  halo.scale.set(2.3 * s, 2.3 * s, 1)
  halo.renderOrder = 7
  parent.add(halo)
  halos.push(halo)
}

// ---------------------------------------------------------------------------
// 1. East Cove Funaya Boathouses (海边舟屋) & Fishing Pier
// ---------------------------------------------------------------------------

function buildFunayaCove(
  root: Group,
  j: ReturnType<typeof joinery>,
  kawaraMat: MeshStandardMaterial,
  shojiMat: MeshStandardMaterial,
  warmLanternMat: MeshStandardMaterial,
  haloMat: SpriteMaterial,
  halos: Sprite[],
  d: Disposables,
): { boats: { group: Group; baseY: number; phase: number }[]; signs: ReturnType<typeof buildFramedSign>[] } {
  const boats: { group: Group; baseY: number; phase: number }[] = []
  const cedar = 0x7b5236
  const cedarDark = 0x452f22
  const plaster = 0xeee5d0
  const piling = 0x3b2f26

  // Weathered timber fishing jetty extending from east cove shoreline
  const pierY = 0.85
  for (let px = 56; px <= 71; px += 2.5) {
    for (const pz of [60.6, 63.4]) {
      j.rod([px, -2.6, pz], [px, pierY + 0.05, pz], 0.16, piling)
    }
    j.box([px, pierY - 0.12, 62.0], 0.24, 0.22, 3.1, 0, cedarDark)
  }
  for (let px = 56; px <= 71; px += 0.45) {
    j.box([px, pierY + 0.02, 62.0], 0.39, 0.07, 3.2, 0, px % 0.9 < 0.45 ? 0x9b6e49 : 0x865d3d)
  }
  // Mooring bollards & stacked crab traps on jetty
  for (const bx of [63.5, 69.8]) {
    j.rod([bx, pierY, 63.4], [bx, pierY + 0.65, 63.4], 0.14, 0x263138)
    j.rod([bx, pierY + 0.65, 63.4], [bx, pierY + 0.72, 63.4], 0.18, 0x263138)
  }
  for (const [cx, cz, cy] of [[60.5, 61.1, pierY + 0.22], [61.2, 61.1, pierY + 0.22], [60.8, 61.1, pierY + 0.62]]) {
    j.box([cx, cy, cz], 0.58, 0.38, 0.48, 0.15, 0x3b6e78)
  }
  // Drying net rack near shore
  j.rod([57.8, pierY, 60.7], [57.8, pierY + 1.85, 60.7], 0.055, cedarDark)
  j.rod([59.8, pierY, 60.7], [59.8, pierY + 1.85, 60.7], 0.055, cedarDark)
  j.rod([57.8, pierY + 1.8, 60.7], [59.8, pierY + 1.8, 60.7], 0.045, cedarDark)
  j.box([58.8, pierY + 1.15, 60.7], 1.85, 1.15, 0.05, 0, 0x4b5c58)

  // Two traditional Funaya boathouses on timber sea pilings
  const funayas: [number, number, number][] = [
    [64.5, 55.2, Math.PI * 0.48],
    [65.2, 68.8, Math.PI * 0.52],
  ]
  const funayaSigns: ReturnType<typeof buildFramedSign>[] = []
  for (let idx = 0; idx < funayas.length; idx++) {
    const [fx, fz, rot] = funayas[idx]
    const fg = new Group()
    fg.name = `EastCove_Funaya_${idx + 1}`
    fg.position.set(fx, 0, fz)
    fg.rotation.y = rot
    root.add(fg)
    const fj = joinery()
    const w = 6.4
    const len = 8.2

    // Weathered Showa enamel signs mounted on the Funaya seaward-flank timber walls
    const signId: PosterId = idx === 0 ? 'enamel-tackle' : 'enamel-local-miso'
    const fs = buildFramedSign({ id: signId, width: 0.72, style: 'enamel' })
    fs.group.position.set(w * 0.45 + 0.2, 2.05, len * 0.25)
    fs.group.rotation.y = Math.PI / 2
    fg.add(fs.group)
    funayaSigns.push(fs)

    // Sea pilings down to seabed + diagonal timber cross-bracing
    for (const px of [-w * 0.45, 0, w * 0.45]) {
      for (const pz of [-len * 0.42, 0, len * 0.42]) {
        fj.rod([px, -2.8, pz], [px, 0.85, pz], 0.18, piling)
      }
    }
    for (const sx of [-1, 1]) {
      const bx = sx * (w * 0.45)
      fj.rod([bx, -0.8, -len * 0.42], [bx, 0.72, 0], 0.065, cedarDark)
      fj.rod([bx, 0.72, -len * 0.42], [bx, -0.8, 0], 0.065, cedarDark)
      fj.rod([bx, -0.8, 0], [bx, 0.72, len * 0.42], 0.065, cedarDark)
      fj.rod([bx, 0.72, 0], [bx, -0.8, len * 0.42], 0.065, cedarDark)
    }
    // Darker recessed boat-bay interior lining
    fj.box([0, 1.85, -0.35], w - 0.82, 2.05, len - 1.1, 0, 0x1e1816)
    // Side walls leaving an open boat bay facing +Z (out to sea)
    for (const sx of [-1, 1]) {
      fj.box([sx * (w * 0.45), 1.9, 0], 0.32, 2.3, len, 0, cedar)
      fj.box([sx * (w * 0.45), 0.72, 0], 0.38, 0.32, len + 0.2, 0, cedarDark)
      // Hanging drying fishing net draped along seaward side wall
      fj.rod([sx * (w * 0.49), 2.55, -2.2], [sx * (w * 0.49), 2.55, 1.6], 0.032, cedarDark)
      fj.box([sx * (w * 0.51), 1.85, -0.3], 0.04, 1.25, 3.6, 0, 0x455852)
    }
    // Back landward wall
    fj.box([0, 1.9, -len * 0.46], w, 2.3, 0.32, 0, cedar)
    // Open boat bay crossbeam header
    fj.box([0, 2.9, len * 0.46], w + 0.2, 0.34, 0.38, 0, cedarDark)
    // Upper living floor (plaster walls + cedar framing)
    fj.box([0, 4.15, 0], w - 0.12, 2.25, len - 0.12, 0, plaster)
    fj.box([0, 3.12, 0], w + 0.12, 0.24, len + 0.12, 0, cedarDark)
    fj.box([0, 3.45, 0], w - 0.04, 0.56, len - 0.04, 0, cedar)
    // Glowing upper shoji windows facing sea (+Z) & side
    const winFront = new Mesh(trackGeo(d, new BoxGeometry(2.2, 1.05, 0.08)), shojiMat)
    winFront.position.set(0, 4.28, len * 0.49)
    fg.add(winFront)
    // Warm hanging boat-bay lanterns (both sides of bay arch)
    const lGeo = trackGeo(d, new CylinderGeometry(0.12, 0.13, 0.38, 10))
    for (const ls of [-1, 1]) {
      const lMesh = new Mesh(lGeo, warmLanternMat)
      lMesh.position.set(ls * w * 0.34, 2.48, len * 0.48)
      fg.add(lMesh)
      const lh = new Sprite(haloMat)
      lh.position.set(ls * w * 0.34, 2.48, len * 0.48)
      lh.scale.set(2.9, 2.9, 1)
      lh.renderOrder = 7
      fg.add(lh)
      halos.push(lh)
    }

    // Pitched kawara gabled roof
    const rY = 5.26
    const slopeLen = w * 0.68 + 0.6
    const pitch = 0.46
    const slabGeo = trackGeo(d, new BoxGeometry(slopeLen, 0.14, len + 1.4))
    for (const side of [-1, 1]) {
      const slab = new Mesh(slabGeo, kawaraMat)
      slab.position.set(side * Math.cos(pitch) * slopeLen * 0.46, rY + Math.sin(pitch) * slopeLen * 0.46, 0)
      slab.rotation.z = -side * pitch
      slab.castShadow = slab.receiveShadow = true
      fg.add(slab)
    }
    const ridgeY = rY + Math.sin(pitch) * slopeLen * 0.94
    fj.box([0, ridgeY + 0.12, 0], 0.44, 0.26, len + 1.5, 0, 0x3b4854)

    const built = fj.build(
      fg,
      `Funaya_Struct_${idx + 1}`,
      trackMat(d, makeWorldPatinaMaterial('timber', 0xffffff, { roughness: 0.85, vertexColors: true, wetHeight: 0.55 })),
    )
    trackGeo(d, built.geometry)
  }

  // Wooden steps tying jetty cleanly into eastern shoreline slope
  for (let i = 0; i < 6; i++) {
    j.box([55.2 - i * 0.72, pierY + 0.12 + i * 0.22, 62.0], 0.85, 0.28, 2.8, 0, i % 2 ? 0x9b6e49 : 0x7c5335)
  }

  // 2 gently bobbing wooden fishing boats moored beside the Funaya bays
  const boatSpots: [number, number, number][] = [
    [71.8, 56.2, 0.12],
    [72.4, 68.5, -0.22],
  ]
  for (let i = 0; i < boatSpots.length; i++) {
    const [bx, bz, yaw] = boatSpots[i]
    const bg = new Group()
    bg.position.set(bx, 0.08, bz)
    bg.rotation.y = yaw
    const bj = joinery()
    bj.box([0, 0.12, 0], 1.65, 0.52, 4.4, 0, 0x8f5d38)
    bj.box([0, 0.28, 0], 1.42, 0.28, 3.9, 0, 0x5c3c26)
    bj.box([0, 0.26, 2.35], 1.05, 0.46, 1.05, 0, 0x7c4e2e)
    bj.box([0, 0.48, -0.4], 1.62, 0.08, 0.38, 0, 0xc49562)
    bj.box([0, 0.48, 0.85], 1.58, 0.08, 0.38, 0, 0xc49562)
    bj.rod([-0.15, 0.42, -1.6], [1.45, 0.42, -2.1], 0.03, 0xc29868)
    const bm = bj.build(bg, `Cove_Boat_${i + 1}`)
    trackGeo(d, bm.geometry)
    if (bm.material instanceof Material) trackMat(d, bm.material)
    root.add(bg)
    boats.push({ group: bg, baseY: 0.08, phase: i * 2.1 })
  }

  return { boats, signs: funayaSigns }
}

// ---------------------------------------------------------------------------
// 2. Wooden Observation Gazebos (东岬展望台 & 北崖松风亭)
// ---------------------------------------------------------------------------

function buildGazebo(
  parent: Group,
  j: ReturnType<typeof joinery>,
  x: number,
  y: number,
  z: number,
  yaw: number,
  name: string,
  kawaraMat: MeshStandardMaterial,
  warmLanternMat: MeshStandardMaterial,
  haloMat: SpriteMaterial,
  halos: Sprite[],
  d: Disposables,
) {
  const g = new Group()
  g.name = name
  g.position.set(x, y, z)
  g.rotation.y = yaw
  parent.add(g)

  const gj = joinery()
  const cedar = 0x7e5336
  const cedarDark = 0x4b3120
  const stone = 0x9aa09a
  const r = 2.65

  // Solid stone terrace skirt down into hillside (ZERO floating corners!)
  gj.box([0, -1.65, 0], r * 2.15, 3.6, r * 2.15, 0, 0x7e837c)
  gj.box([0, 0.14, 0], r * 2.22, 0.22, r * 2.22, 0, stone)
  // Stone entry steps on -Z side
  gj.box([0, -0.02, -r - 0.55], 1.85, 0.26, 0.65, 0, stone)
  gj.box([0, -0.24, -r - 1.05], 1.85, 0.26, 0.65, 0, 0x848982)

  // 4 corner cedar posts + knee braces + balustrades + benches
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (r - 0.35)
      const pz = sz * (r - 0.35)
      gj.box([px, 1.55, pz], 0.2, 2.85, 0.2, 0, cedarDark)
      gj.rod([px, 2.2, pz], [px - sx * 0.55, 2.85, pz], 0.075, cedar)
      gj.rod([px, 2.2, pz], [px, 2.85, pz - sz * 0.55], 0.075, cedar)
    }
    // Side balustrades & benches
    gj.box([sx * (r - 0.35), 0.96, 0], 0.09, 0.09, r * 1.65, 0, cedarDark)
    gj.box([sx * (r - 0.72), 0.52, 0], 0.48, 0.09, r * 1.35, 0, 0xb88454)
  }
  // Seaward (+Z) railing & coin binoculars
  gj.box([0, 0.96, r - 0.35], r * 1.65, 0.09, 0.09, 0, cedarDark)
  gj.rod([0.65, 0.25, r - 0.65], [0.65, 1.28, r - 0.65], 0.045, 0x2c3b45)
  gj.box([0.65, 1.34, r - 0.58], 0.26, 0.14, 0.36, 0, 0x2c3b45)

  // Hipped dark-kawara roof + ridge cap
  const rGeo = trackGeo(d, new ConeGeometry(r * 1.62, 1.55, 4))
  rGeo.rotateY(Math.PI * 0.25)
  const roof = new Mesh(rGeo, kawaraMat)
  roof.position.y = 3.68
  roof.castShadow = roof.receiveShadow = true
  g.add(roof)
  gj.box([0, 4.42, 0], 0.42, 0.28, 0.42, 0, 0x2c353d)

  // Warm hanging eaves lantern
  const lantern = new Mesh(trackGeo(d, new CylinderGeometry(0.14, 0.15, 0.42, 10)), warmLanternMat)
  lantern.position.set(0, 2.58, 0)
  g.add(lantern)
  gj.rod([0, 2.95, 0], [0, 2.78, 0], 0.018, cedarDark)
  const h = new Sprite(haloMat)
  h.position.set(0, 2.58, 0)
  h.scale.set(3.4, 3.4, 1)
  h.renderOrder = 7
  g.add(h)
  halos.push(h)

  const built = gj.build(g, `${name}_Struct`)
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  void j
}

// ---------------------------------------------------------------------------
// Public Entry Point: dressIsland
// ---------------------------------------------------------------------------

export function dressIsland(
  scene: Scene,
  model: Object3D,
  explorer: { height(x: number, z: number): number; stand(x: number, z: number): number },
): {
  update(elapsed: number, daylight: number, cameraPos: Vector3, quality: Quality): void
  dispose(): void
} {
  const d = createDisposables()
  const root = new Group()
  root.name = 'MainIsland_Details'
  scene.add(root)

  const rand = seededRand(202612)
  const j = joinery()

  const haloTex = trackTex(d, makeHaloTexture())
  const haloMat = trackMat(
    d,
    new SpriteMaterial({
      map: haloTex,
      color: 0xffd27a,
      blending: AdditiveBlending,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    }),
  )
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
      emissive: 0xffb85c,
      emissiveIntensity: 0.2,
      roughness: 0.5,
    }),
  )
  void getWoodPlankMaps('darkYakisugi')
  const warmLanternMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff1cf,
      emissive: 0xffb14a,
      emissiveIntensity: 0.25,
      roughness: 0.32,
    }),
  )
  const halos: Sprite[] = []

  // 1. East Cove Funaya Boathouses & Fishing Pier
  const cove = buildFunayaCove(root, j, kawaraMat, shojiMat, warmLanternMat, haloMat, halos, d)

  // 2. East Cliff & North Overlook Wooden Gazebos
  const eastY = Math.max(2.5, explorer.height(48.5, 74.5))
  buildGazebo(root, j, 48.5, eastY, 74.5, Math.PI * 0.45, 'EastCliff_Gazebo', kawaraMat, warmLanternMat, haloMat, halos, d)

  const northY = Math.max(4.0, explorer.height(-10.5, 105.5))
  buildGazebo(root, j, -10.5, northY, 105.5, 0.08, 'NorthOverlook_Gazebo', kawaraMat, warmLanternMat, haloMat, halos, d)

  // 3. Western Sea Candle Crown & Slope Polish
  let candleBeaconPivot: Group | null = null
  let candleBeamMat: ShaderMaterial | null = null
  let candleHalo: Sprite | null = null
  const candleObj =
    model.getObjectByName('Enoshima_SeaCandle') ||
    (() => {
      let found: Object3D | null = null
      model.traverse((o) => {
        if (!found && o.name.toLowerCase().includes('seacandle')) found = o
      })
      return found
    })()
  if (candleObj) {
    const box = new Box3().setFromObject(candleObj)
    if (!box.isEmpty()) {
      const center = box.getCenter(new Vector3())
      const topY = box.max.y - 3.0
      candleHalo = new Sprite(haloMat)
      candleHalo.position.set(center.x, topY, center.z)
      candleHalo.scale.set(18, 18, 1)
      candleHalo.renderOrder = 8
      root.add(candleHalo)

      candleBeaconPivot = new Group()
      candleBeaconPivot.position.set(center.x, topY, center.z)
      root.add(candleBeaconPivot)
      const beamLen = 58
      const beamGeo = trackGeo(d, new ConeGeometry(7.2, beamLen, 20, 1, true))
      beamGeo.translate(0, -beamLen / 2, 0)
      beamGeo.rotateZ(Math.PI / 2)
      candleBeamMat = trackMat(
        d,
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          side: DoubleSide,
          uniforms: { uOpacity: { value: 0 } },
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
          `,
          fragmentShader: /* glsl */ `
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.6);
              gl_FragColor = vec4(1.0, 0.9, 0.62, uOpacity * fade * 0.34);
            }
          `,
        }),
      )
      const b1 = new Mesh(beamGeo, candleBeamMat)
      b1.position.x = 1.4
      const b2 = new Mesh(beamGeo, candleBeamMat)
      b2.rotation.y = Math.PI
      b2.position.x = -1.4
      candleBeaconPivot.add(b1, b2)
    }
  }

  // Western ridge stone lanterns & viewing benches overlooking SK02
  const westSpots: [number, number][] = [
    [-58, 66],
    [-64, 75],
    [-68, 84],
  ]
  for (const [wx, wz] of westSpots) {
    if (!isClearForProp(wx, wz, 1.2)) continue
    const wy = explorer.height(wx, wz)
    if (wy < 2.0) continue
    addStoneLantern(root, j, wx, wy, wz, warmLanternMat, haloMat, halos, d, 0.95)
    j.box([wx + 1.4, wy + 0.35, wz - 0.8], 1.65, 0.1, 0.48, 0.4, 0xb68454)
    j.box([wx + 1.0, wy + 0.16, wz - 0.55], 0.12, 0.38, 0.42, 0.4, 0x4b3120)
    j.box([wx + 1.8, wy + 0.16, wz - 1.05], 0.12, 0.38, 0.42, 0.4, 0x4b3120)
  }

  // 4. Main Island Summit Shrine Precinct (辺津宮 Ridge, x ∈ [-16..-2], z ∈ [74..92])
  const lanternPoles: [number, number][] = [
    [-14.2, 76.5],
    [-3.6, 76.5],
    [-14.2, 83.2],
    [-3.6, 83.2],
    [-13.5, 89.5],
    [-4.2, 89.5],
  ]
  const lanternBulbGeo = trackGeo(d, new CylinderGeometry(0.14, 0.14, 0.34, 8))
  for (let i = 0; i < lanternPoles.length; i++) {
    const [px, pz] = lanternPoles[i]
    const py = explorer.height(px, pz)
    j.rod([px, py - 0.5, pz], [px, py + 3.6, pz], 0.085, 0x4a2f22)
    addStoneLantern(root, j, px + (i % 2 === 0 ? -1.1 : 1.1), py, pz, warmLanternMat, haloMat, halos, d, 0.98)
  }
  // Festive vermilion-and-white hanging lantern strings (提灯) between pairs
  for (let row = 0; row < 3; row++) {
    const [ax, az] = lanternPoles[row * 2]
    const [bx, bz] = lanternPoles[row * 2 + 1]
    const ay = explorer.height(ax, az) + 3.45
    const by = explorer.height(bx, bz) + 3.45
    const segs = 7
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs
      const t1 = (s + 1) / segs
      const x0 = ax + (bx - ax) * t0
      const z0 = az + (bz - az) * t0
      const y0 = ay + (by - ay) * t0 - Math.sin(t0 * Math.PI) * 0.65
      const x1 = ax + (bx - ax) * t1
      const z1 = az + (bz - az) * t1
      const y1 = ay + (by - ay) * t1 - Math.sin(t1 * Math.PI) * 0.65
      j.rod([x0, y0, z0], [x1, y1, z1], 0.018, 0x2a2422)
      if (s > 0) {
        const bulb = new Mesh(lanternBulbGeo, warmLanternMat)
        bulb.position.set(x0, y0 - 0.22, z0)
        root.add(bulb)
      }
    }
  }

  // Wooden Ema prayer plaque rack (絵馬掛)
  const ex = -12.6
  const ez = 80.2
  const ey = explorer.height(ex, ez)
  j.rod([ex - 1.15, ey - 0.4, ez], [ex - 1.15, ey + 2.1, ez], 0.075, 0x5c3c28)
  j.rod([ex + 1.15, ey - 0.4, ez], [ex + 1.15, ey + 2.1, ez], 0.075, 0x5c3c28)
  j.box([ex, ey + 2.18, ez], 2.75, 0.14, 0.72, 0, 0x3b4852)
  for (let r = 0; r < 3; r++) {
    const ry = ey + 1.05 + r * 0.34
    j.rod([ex - 1.12, ry, ez], [ex + 1.12, ry, ez], 0.02, 0x452f20)
    for (let k = 0; k < 8; k++) {
      const px = ex - 0.92 + k * 0.26
      j.box([px, ry - 0.1, ez], 0.16, 0.12, 0.03, (rand() - 0.5) * 0.25, k % 3 === 0 ? 0xe9cf8a : 0xdcb97a)
    }
  }

  // Sacred ancient camphor tree (御神木) with braided shimenawa & folded white shide
  const pineBatch: CanopyBatch = { matrices: [], colors: [] }
  const sakuraBatch: CanopyBatch = { matrices: [], colors: [] }
  const sx = -5.2
  const sz = 85.4
  const sy = explorer.height(sx, sz)
  addPine(j, pineBatch, sx, sy, sz, 1.68, 0.4, rand)
  // Braided shimenawa wrapped around trunk
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * Math.PI * 2
    const a1 = ((i + 1) / 10) * Math.PI * 2
    j.rod(
      [sx + Math.cos(a0) * 0.46, sy + 1.35, sz + Math.sin(a0) * 0.46],
      [sx + Math.cos(a1) * 0.46, sy + 1.35, sz + Math.sin(a1) * 0.46],
      0.072,
      0xc9ab6c,
    )
    if (i % 2 === 0) {
      j.box([sx + Math.cos(a0) * 0.52, sy + 1.05, sz + Math.sin(a0) * 0.52], 0.1, 0.22, 0.02, a0, 0xfaf8f2)
    }
  }

  // 5a. 360° Shoreline Reefs sampled from Enoshima_Terrain vertices
  const terrainMesh = model.getObjectByName('Enoshima_Terrain')
  const rockGeo = makeDisplacedRockGeo(d, 4.4, 1, 0.65)
  const rockMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, flatShading: true }))
  const shorePts: Vector3[] = []
  if (terrainMesh instanceof Mesh) {
    terrainMesh.updateWorldMatrix(true, false)
    const pos = terrainMesh.geometry.getAttribute('position')
    const seen = new Set<string>()
    const tv = new Vector3()
    for (let i = 0; i < pos.count; i++) {
      tv.fromBufferAttribute(pos, i).applyMatrix4(terrainMesh.matrixWorld)
      if (tv.z <= 22 || tv.y < -0.9 || tv.y > 0.95) continue
      const key = `${Math.round(tv.x / 5.5)}:${Math.round(tv.z / 5.5)}`
      if (seen.has(key)) continue
      seen.add(key)
      shorePts.push(tv.clone())
    }
  }
  const rockCount = Math.min(130, shorePts.length)
  if (rockCount > 0) {
    const rockInst = new InstancedMesh(rockGeo, rockMat, rockCount)
    const m4 = new Matrix4()
    const v3 = new Vector3()
    const rc = new Color()
    for (let i = 0; i < rockCount; i++) {
      const p = shorePts[Math.floor((i / rockCount) * shorePts.length)]
      const scY = 0.65 + rand() * 1.15
      m4.makeRotationY(rand() * Math.PI * 2)
      m4.scale(v3.set(1.4 + rand() * 2.2, scY, 1.3 + rand() * 1.9))
      m4.setPosition(p.x, p.y - scY * 0.42, p.z)
      rockInst.setMatrixAt(i, m4)
      rc.setHex(p.y < 0.25 ? 0x454e4c : 0x767a73).offsetHSL(0, 0, (rand() - 0.5) * 0.08)
      rockInst.setColorAt(i, rc)
    }
    rockInst.instanceMatrix.needsUpdate = true
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true
    rockInst.receiveShadow = rockInst.castShadow = true
    root.add(rockInst)
  }

  // 5b. 14 Organic Sakura trees + 16 Tiered Windswept Coastal Pines across sparse east & north slopes
  const sakuraCandidates: [number, number, number][] = [
    [28, 38, 1.05], [34, 48, 1.1], [41, 56, 1.02], [46, 65, 1.08], [38, 78, 1.12],
    [26, 86, 1.0], [16, 94, 1.05], [4, 98, 1.1], [-22, 92, 1.08], [-32, 96, 1.0],
    [-42, 88, 1.12], [22, 62, 0.96], [32, 92, 1.04], [-18, 68, 0.98],
  ]
  for (const [tx, tz, sc] of sakuraCandidates) {
    if (!isClearForProp(tx, tz, 1.6)) continue
    const ty = explorer.height(tx, tz)
    if (ty < 1.2) continue
    addSakura(j, sakuraBatch, tx, ty, tz, sc, rand)
  }

  const pineCandidates: [number, number, number, number][] = [
    [35, 32, 1.1, 2.8], [44, 46, 1.15, 2.9], [52, 58, 1.05, 3.0], [50, 84, 1.12, 2.5],
    [40, 94, 1.18, 2.2], [28, 102, 1.08, 1.9], [14, 108, 1.12, 1.6], [-2, 112, 1.05, 1.5],
    [-24, 108, 1.14, 1.2], [-38, 102, 1.1, 0.9], [-50, 94, 1.15, 0.7], [-58, 82, 1.08, 0.5],
    [-64, 68, 1.12, 0.4], [-48, 56, 1.0, 0.3], [24, 48, 0.95, 2.6], [12, 78, 1.02, 2.1],
  ]
  for (const [tx, tz, sc, wy] of pineCandidates) {
    if (!isClearForProp(tx, tz, 1.6)) continue
    const ty = explorer.height(tx, tz)
    if (ty < 1.2) continue
    addPine(j, pineBatch, tx, ty, tz, sc, wy, rand)
  }

  const structMesh = j.build(root, 'MainIsland_Structures')
  trackGeo(d, structMesh.geometry)
  if (structMesh.material instanceof Material) trackMat(d, structMesh.material)

  // Instanced smooth-shaded Sakura & organic Pine canopies with watercolor blossom/needle maps
  const sakuraLobeGeo = makeSoftSakuraPuffGeo(d, 2.1, 0.72)
  const sakuraLobeMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({ color: 0xffffff, map: getSakuraBlossomMap(), roughness: 0.78, flatShading: false }),
      'sakura',
    ),
  )
  const sprayGeo = trackGeo(d, new PlaneGeometry(1, 1))
  if (sakuraBatch.matrices.length > 0) {
    const sInst = new InstancedMesh(sakuraLobeGeo, sakuraLobeMat, sakuraBatch.matrices.length)
    for (let i = 0; i < sakuraBatch.matrices.length; i++) {
      sInst.setMatrixAt(i, sakuraBatch.matrices[i])
      sInst.setColorAt(i, sakuraBatch.colors[i])
    }
    sInst.instanceMatrix.needsUpdate = true
    if (sInst.instanceColor) sInst.instanceColor.needsUpdate = true
    sInst.castShadow = sInst.receiveShadow = true
    root.add(sInst)

    // Soft alpha-cutout painted sakura petal spray billboards layered around crowns
    const sprayTex = trackTex(d, makeSakuraSprayTexture())
    const sprayMat = trackMat(
      d,
      new MeshStandardMaterial({ map: sprayTex, alphaTest: 0.32, side: DoubleSide, roughness: 0.76 }),
    )
    const sprayCount = Math.floor(sakuraBatch.matrices.length / 3)
    const sprayInst = new InstancedMesh(sprayGeo, sprayMat, sprayCount)
    const spM = new Matrix4()
    const spP = new Vector3()
    const spQ = new Quaternion()
    const spS = new Vector3()
    for (let i = 0; i < sprayCount; i++) {
      sakuraBatch.matrices[i * 3].decompose(spP, spQ, spS)
      spQ.setFromAxisAngle(new Vector3(0, 1, 0), rand() * Math.PI * 2)
      spM.compose(spP, spQ, new Vector3(spS.x * 2.1, spS.x * 1.9, 1))
      sprayInst.setMatrixAt(i, spM)
    }
    sprayInst.instanceMatrix.needsUpdate = true
    root.add(sprayInst)
  }

  const pineLobeGeo = makeOrganicLobeGeo(d, 6.4, 0.5)
  const pineLobeMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), 'foliage'))
  if (pineBatch.matrices.length > 0) {
    const pInst = new InstancedMesh(pineLobeGeo, pineLobeMat, pineBatch.matrices.length)
    for (let i = 0; i < pineBatch.matrices.length; i++) {
      pInst.setMatrixAt(i, pineBatch.matrices[i])
      pInst.setColorAt(i, pineBatch.colors[i])
    }
    pInst.instanceMatrix.needsUpdate = true
    if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true
    pInst.castShadow = pInst.receiveShadow = true
    root.add(pInst)

    const pineNeedleMap = getPineNeedleCardMap()
    const pineCardMat = trackMat(
      d,
      applySeasonalSurface(
        new MeshStandardMaterial({ map: pineNeedleMap, alphaTest: 0.35, side: DoubleSide, roughness: 0.82 }),
        'foliage',
      ),
    )
    const pineCardCount = Math.floor(pineBatch.matrices.length / 2)
    const pineCardInst = new InstancedMesh(sprayGeo, pineCardMat, pineCardCount)
    const pcM = new Matrix4()
    const pcP = new Vector3()
    const pcQ = new Quaternion()
    const pcS = new Vector3()
    for (let i = 0; i < pineCardCount; i++) {
      pineBatch.matrices[i * 2].decompose(pcP, pcQ, pcS)
      pcQ.setFromAxisAngle(new Vector3(0, 1, 0), rand() * Math.PI * 2)
      pcM.compose(pcP, pcQ, new Vector3(pcS.x * 1.9, pcS.x * 1.5, 1))
      pineCardInst.setMatrixAt(i, pcM)
    }
    pineCardInst.instanceMatrix.needsUpdate = true
    root.add(pineCardInst)
  }

  // 5c. ~160 domed blue/lavender/pink Hydrangea (紫陽花) bushes + ~1,600 wildflowers
  const hydraLeafGeo = makeDisplacedRockGeo(d, 7.1, 1, 0.72)
  const hydraBloomGeo = trackGeo(d, new IcosahedronGeometry(0.24, 1))
  const hydraLeafMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0x2d5833, roughness: 0.9 }), 'foliage'))
  const hydraBloomMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }), 'foliage'))
  const hydraSpots: Vector3[] = []
  let guard = 0
  while (hydraSpots.length < 160 && guard < 4000) {
    guard++
    const lx = -82 + rand() * 144
    const lz = 22 + rand() * 94
    if (!isClearForProp(lx, lz, 1.4)) continue
    const hy = explorer.height(lx, lz)
    if (hy < 1.6 || hy > 26) continue
    hydraSpots.push(new Vector3(lx, hy, lz))
  }
  const m4 = new Matrix4()
  const v3 = new Vector3()
  const gCol = new Color()
  const hydraColors = [0x6fa4ea, 0x8d88e8, 0xc38ce2, 0xe89dc2]
  if (hydraSpots.length > 0) {
    const hl = new InstancedMesh(hydraLeafGeo, hydraLeafMat, hydraSpots.length)
    const hb = new InstancedMesh(hydraBloomGeo, hydraBloomMat, hydraSpots.length * 4)
    let bi = 0
    for (let i = 0; i < hydraSpots.length; i++) {
      const p = hydraSpots[i]
      const sc = 0.65 + rand() * 0.45
      m4.makeRotationY(rand() * Math.PI * 2)
      m4.scale(v3.set(sc * 1.15, sc * 0.82, sc * 1.1))
      m4.setPosition(p.x, p.y + sc * 0.25, p.z)
      hl.setMatrixAt(i, m4)
      const col = hydraColors[Math.floor(rand() * hydraColors.length)]
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + rand() * 0.5
        const r = (0.34 + rand() * 0.34) * sc
        m4.makeScale(sc, sc * 0.9, sc)
        m4.setPosition(p.x + Math.cos(a) * r, p.y + sc * (0.62 + rand() * 0.28), p.z + Math.sin(a) * r)
        hb.setMatrixAt(bi, m4)
        gCol.setHex(col).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06)
        hb.setColorAt(bi, gCol)
        bi++
      }
    }
    hl.instanceMatrix.needsUpdate = true
    hb.instanceMatrix.needsUpdate = true
    if (hb.instanceColor) hb.instanceColor.needsUpdate = true
    root.add(hl, hb)
  }

  const flowerGeo = makeWildflowerGeo(d)
  const flowerMat = trackMat(d, applySeasonalSurface(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: DoubleSide }), 'foliage'))
  const flowerInst = new InstancedMesh(flowerGeo, flowerMat, 1600)
  const flowerPalette = [0xfffbf2, 0xf6c945, 0x8b74d9, 0xf7aec4]
  let placed = 0
  guard = 0
  while (placed < 1600 && guard < 12000) {
    guard++
    const lx = -84 + rand() * 148
    const lz = 20 + rand() * 98
    if (!isClearForProp(lx, lz, 0.9)) continue
    const hy = explorer.height(lx, lz)
    if (hy < 1.5 || hy > 28) continue
    const sc = 0.85 + rand() * 0.9
    m4.makeRotationY(rand() * Math.PI * 2)
    m4.scale(v3.set(sc, sc, sc))
    m4.setPosition(lx, hy + 0.14 + rand() * 0.16, lz)
    flowerInst.setMatrixAt(placed, m4)
    gCol.setHex(flowerPalette[Math.floor(rand() * flowerPalette.length)])
    flowerInst.setColorAt(placed, gCol)
    placed++
  }
  flowerInst.count = placed
  flowerInst.instanceMatrix.needsUpdate = true
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true
  root.add(flowerInst)

  // 5d. 180 gentle pulsing night fireflies over northern/eastern wooded coves & shrine ridge
  const ffCount = 180
  const ffPos = new Float32Array(ffCount * 3)
  const ffCadence = new Float32Array(ffCount * 2)
  for (let i = 0; i < ffCount; i++) {
    const lx = -24 + rand() * 82
    const lz = 58 + rand() * 54
    const hy = Math.max(1.8, explorer.height(lx, lz))
    ffPos[i * 3] = lx
    ffPos[i * 3 + 1] = hy + 1.0 + Math.pow(rand(), 1.5) * 3.8
    ffPos[i * 3 + 2] = lz
    ffCadence[i * 2] = rand() * Math.PI * 20
    ffCadence[i * 2 + 1] = 0.65 + rand() * 0.95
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
            0.7 * cos(a * 0.62) + 0.14 * sin(a * 2.6),
            0.35 * sin(a * 1.1) + 0.12 * cos(a * 1.8),
            0.66 * sin(a * 0.56)
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(420.0 / dist, 4.5, 32.0);
          float pulse = 0.5 + 0.5 * sin(a * 1.8 + cos(a * 0.6));
          vIntensity = (0.3 + 0.7 * pow(pulse, 1.35)) * uNight * (1.0 - smoothstep(180.0, 340.0, dist));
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
          vec3 col = mix(vec3(0.45, 1.0, 0.54), vec3(1.0, 0.84, 0.24), vHeat);
          float glow = (exp(-d * 95.0) * 2.4 + 0.55 * exp(-d * 18.0)) * vIntensity;
          gl_FragColor = vec4(col * glow, 1.0);
        }
      `,
    }),
  )
  const fireflies = new Points(ffGeo, ffMat)
  fireflies.name = 'MainIsland_Fireflies'
  root.add(fireflies)

  function update(elapsed: number, daylight: number, _cameraPos: Vector3, _quality: Quality) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)

    shojiMat.emissiveIntensity = 0.14 + glow * 1.85
    warmLanternMat.emissiveIntensity = 0.22 + glow * 2.35
    haloMat.opacity = 0.06 + glow * 0.65
    for (const h of halos) h.visible = night > 0.12

    for (const b of cove.boats) {
      b.group.position.y = b.baseY + Math.sin(elapsed * 1.15 + b.phase) * 0.08
      b.group.rotation.x = Math.sin(elapsed * 0.7 + b.phase) * 0.025
      b.group.rotation.z = Math.cos(elapsed * 0.82 + b.phase) * 0.03
    }

    if (candleBeaconPivot && candleBeamMat && candleHalo) {
      candleBeaconPivot.rotation.y = elapsed * 0.42
      candleBeamMat.uniforms.uOpacity.value = Math.max(0, (night - 0.12) / 0.88)
      candleHalo.visible = night > 0.12
    }

    const showFF = daylight < 0.35
    fireflies.visible = showFF
    if (showFF) {
      ffMat.uniforms.uTime.value = elapsed
      ffMat.uniforms.uNight.value = Math.min(1, (0.35 - daylight) / 0.35)
    }
  }

  return {
    update,
    dispose: () => {
      for (const s of cove.signs) s.dispose()
      scene.remove(root)
      disposeAll(d)
    },
  }
}
