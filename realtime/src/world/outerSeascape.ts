import {
  AdditiveBlending,
  Box3,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  SRGBColorSpace,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
  type Object3D,
  type Scene,
  type Texture,
} from 'three'
import { joinery } from './kit'
import {
  applyWaterlineWetness,
  getCoastalRockMaps,
  getPineNeedleCardMap,
} from './coastalMaterials'

export interface OuterSeascapeController {
  update(elapsed: number, daylight: number, cameraPos: Vector3): void
  dispose(): void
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

function seededRand(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function makeHaloTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,252,232,1)')
  grad.addColorStop(0.16, 'rgba(255,228,158,0.78)')
  grad.addColorStop(0.42, 'rgba(255,186,88,0.28)')
  grad.addColorStop(0.75, 'rgba(255,152,62,0.06)')
  grad.addColorStop(1, 'rgba(255,136,44,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  return tex
}

function sampleMeshVertices(root: Object3D, targetName: string): Vector3[] {
  const pts: Vector3[] = []
  const tmp = new Vector3()
  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return
    if (!obj.name.includes(targetName)) return
    const pos = obj.geometry.getAttribute('position')
    if (!pos) return
    const step = Math.max(1, Math.floor(pos.count / 900))
    for (let i = 0; i < pos.count; i += step) {
      tmp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)
      pts.push(tmp.clone())
    }
  })
  return pts
}

function findMeshBounds(root: Object3D, targetName: string): Box3 | null {
  const box = new Box3()
  let found = false
  root.traverse((obj) => {
    if (!(obj instanceof Mesh)) return
    if (!obj.name.includes(targetName)) return
    box.expandByObject(obj)
    found = true
  })
  return found ? box : null
}

function makeFacetedRockGeo(d: Disposables, seed: number, yScale = 0.72): BufferGeometry {
  const geo = trackGeo(d, new DodecahedronGeometry(1.0, 1))
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n = 0.78 + 0.24 * Math.sin(vx * 3.1 + vy * 2.3 + vz * 3.7 + seed)
    pos.setXYZ(i, vx * n, vy * n * yScale, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

// ---------------------------------------------------------------------------
// 1. Distant Enoshima Lighthouse Island + Peninsula
// ---------------------------------------------------------------------------

function buildDistantEnoshima(
  d: Disposables,
  group: Group,
  model: Object3D,
  haloMat: SpriteMaterial,
) {
  const rand = seededRand(50112)
  const islandVerts = sampleMeshVertices(model, 'Coast_Island_Enoshima')

  // Smooth-shaded multi-tiered pine/camphor crowns across the island (no chunky flat icosahedrons)
  const treeCandidates = islandVerts.filter((v) => v.y > 1.2 && v.y < 32)
  const clusterPerTree = 2
  const treeBaseCount = Math.min(104, treeCandidates.length)
  const totalInstances = treeBaseCount * clusterPerTree
  if (treeBaseCount > 0) {
    const canopyGeo = trackGeo(d, new SphereGeometry(1.0, 10, 7))
    const canopyMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }),
    )
    const canopy = new InstancedMesh(canopyGeo, canopyMat, totalInstances)
    const mat = new Matrix4()
    const col = new Color()
    const greens = [0x2b583a, 0x366943, 0x45794a, 0x254b32, 0x528250]
    let outIdx = 0
    for (let i = 0; i < treeBaseCount; i++) {
      const idx = Math.floor((i / treeBaseCount) * treeCandidates.length)
      const v = treeCandidates[idx]
      const baseR = 1.6 + rand() * 1.9
      for (let t = 0; t < clusterPerTree; t++) {
        const tierScale = t === 0 ? 1.0 : 0.64 + rand() * 0.18
        const r = baseR * tierScale
        const h = r * (0.48 + rand() * 0.22)
        const ox = t === 0 ? 0 : (rand() - 0.5) * 1.5
        const oz = t === 0 ? 0 : (rand() - 0.5) * 1.5
        const oy = t === 0 ? h * 0.15 : baseR * 0.58 + h * 0.18
        mat.makeRotationY(rand() * Math.PI * 2)
        mat.scale(new Vector3(r * 1.2, h, r * (0.92 + rand() * 0.25)))
        mat.setPosition(v.x + ox, v.y + oy, v.z + oz)
        canopy.setMatrixAt(outIdx, mat)
        col.setHex(greens[Math.floor(rand() * greens.length)])
        canopy.setColorAt(outIdx, col)
        outIdx++
      }
    }
    canopy.instanceMatrix.needsUpdate = true
    if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true
    group.add(canopy)

    // Subtle pine needle card accents perched along upper ridges
    const cardTex = getPineNeedleCardMap()
    const cardMat = trackMat(
      d,
      new MeshStandardMaterial({ map: cardTex, alphaTest: 0.35, side: DoubleSide, roughness: 0.9 }),
    )
    const cardGeo = trackGeo(d, new PlaneGeometry(3.4, 2.2))
    const upperVerts = treeCandidates.filter((v) => v.y > 14)
    const cardCount = Math.min(28, upperVerts.length)
    for (let i = 0; i < cardCount; i++) {
      const v = upperVerts[Math.floor((i / cardCount) * upperVerts.length)]
      const card = new Mesh(cardGeo, cardMat)
      card.position.set(v.x, v.y + 1.8, v.z)
      card.rotation.set(-0.2 + rand() * 0.2, rand() * Math.PI * 2, 0)
      group.add(card)
    }
  }

  // Faceted shoreline reef boulders (y ∈ [-0.6, 2.5])
  const shoreCandidates = islandVerts.filter((v) => v.y >= -0.6 && v.y <= 2.5)
  const rockCount = Math.min(34, shoreCandidates.length)
  if (rockCount > 0) {
    const rockGeo = makeFacetedRockGeo(d, 1.3, 0.65)
    const rockMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0x565c58, roughness: 0.94, flatShading: true }),
    )
    const rocks = new InstancedMesh(rockGeo, rockMat, rockCount)
    const mat = new Matrix4()
    for (let i = 0; i < rockCount; i++) {
      const idx = Math.floor((i / rockCount) * shoreCandidates.length)
      const v = shoreCandidates[idx]
      const sc = 2.2 + rand() * 3.2
      mat.makeRotationY(rand() * Math.PI * 2)
      mat.scale(new Vector3(sc * 1.15, sc * 0.7, sc))
      mat.setPosition(v.x, Math.max(-0.4, v.y - 0.5), v.z)
      rocks.setMatrixAt(i, mat)
    }
    rocks.instanceMatrix.needsUpdate = true
    group.add(rocks)
  }

  // Soft narrow pulsing white shoreline foam ring hugged tightly to actual rock shoreline
  const shorePts = islandVerts.filter((v) => v.y >= -0.8 && v.y <= 1.8)
  let fx0 = Infinity, fx1 = -Infinity, fz0 = Infinity, fz1 = -Infinity
  for (const v of shorePts) {
    if (v.x < fx0) fx0 = v.x
    if (v.x > fx1) fx1 = v.x
    if (v.z < fz0) fz0 = v.z
    if (v.z > fz1) fz1 = v.z
  }
  const fcx = Number.isFinite(fx0) ? (fx0 + fx1) * 0.5 : -345
  const fcz = Number.isFinite(fz0) ? (fz0 + fz1) * 0.5 : 118
  const fw = Number.isFinite(fx0) ? (fx1 - fx0) * 1.06 : 92
  const fd = Number.isFinite(fz0) ? (fz1 - fz0) * 1.06 : 104
  const islandFoamGeo = trackGeo(d, new PlaneGeometry(fw, fd))
  islandFoamGeo.rotateX(-Math.PI / 2)
  const islandFoamMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uOpacity: { value: 0.26 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float dist = length(vUv - 0.5);
          float outer = smoothstep(0.5, 0.44, dist);
          float inner = smoothstep(0.39, 0.43, dist);
          float a = outer * inner * uOpacity;
          if (a < 0.01) discard;
          gl_FragColor = vec4(0.92, 0.98, 1.0, a);
        }
      `,
    }),
  )
  const islandFoam = new Mesh(islandFoamGeo, islandFoamMat)
  islandFoam.position.set(fcx, 0.04, fcz)
  group.add(islandFoam)

  // 14 terraced coastal village cottages on east-facing slope (toward SK03)
  const eastMid = islandVerts
    .filter((v) => v.y > 2.8 && v.y < 18 && v.x > -356)
    .sort((a, b) => b.x - a.x)
  const cottageWinMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x3b5868,
      emissive: 0xffc46b,
      emissiveIntensity: 0.14,
      roughness: 0.3,
    }),
  )
  const cj = joinery()
  const chosen: Vector3[] = []
  for (const v of eastMid) {
    if (chosen.length >= 14) break
    if (chosen.every((c) => c.distanceToSquared(v) > 58)) {
      chosen.push(v)
      const yaw = (rand() - 0.5) * 0.65
      const sc = 0.85 + rand() * 0.38
      cj.box([v.x, v.y + 0.1, v.z], 4.6 * sc, 2.8 * sc, 3.6 * sc, yaw, 0x9aa09a)
      cj.box([v.x, v.y + 2.2 * sc, v.z], 4.2 * sc, 2.2 * sc, 3.2 * sc, yaw, 0xf2eee2)
      cj.box([v.x, v.y + 3.55 * sc, v.z], 5.0 * sc, 0.72 * sc, 4.0 * sc, yaw, 0x33424c)
      const wMesh = new Mesh(trackGeo(d, new BoxGeometry(0.32, 0.85 * sc, 1.8 * sc)), cottageWinMat)
      wMesh.position.set(v.x + 2.15 * sc, v.y + 2.25 * sc, v.z)
      wMesh.rotation.y = yaw
      group.add(wMesh)
    }
  }

  // Miniature vermilion 5-tier pagoda (朱紅五重塔) firmly seated on actual sampled hilltop vertex
  const hillTopCandidates = islandVerts.filter((v) => v.y > 10 && v.y < 29)
  const pagodaSpot = hillTopCandidates.length > 0
    ? hillTopCandidates.reduce((best, v) => (v.y > best.y ? v : best), hillTopCandidates[0])
    : new Vector3(-346, 18, 118)
  const px = pagodaSpot.x
  const py = pagodaSpot.y - 1.2
  const pz = pagodaSpot.z
  // Tall dressed-stone foundation sunk deep into hilltop slope (ZERO floating gap)
  cj.box([px, py - 2.2, pz], 6.8, 6.2, 6.8, 0, 0x8d938d)
  for (let tier = 0; tier < 5; tier++) {
    const ty = py + 1.6 + tier * 2.0
    const tw = 4.6 - tier * 0.62
    cj.box([px, ty, pz], tw * 0.72, 1.4, tw * 0.72, 0, 0xc93b2c)
    cj.box([px, ty + 0.82, pz], tw * 1.15, 0.42, tw * 1.15, 0, 0x2f3b44)
  }
  cj.rod([px, py + 11.6, pz], [px, py + 15.2, pz], 0.16, 0xd4a84e)

  // Curved stone breakwater arm & blinking red mini lighthouse on east shore
  const bwPts: [number, number][] = [
    [-304, 112],
    [-294, 108],
    [-286, 102],
  ]
  for (let i = 0; i < bwPts.length - 1; i++) {
    const [x0, z0] = bwPts[i]
    const [x1, z1] = bwPts[i + 1]
    const mx = (x0 + x1) * 0.5
    const mz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0) + 1.5
    const yaw = -Math.atan2(z1 - z0, x1 - x0)
    cj.box([mx, -0.4, mz], len, 2.8, 3.2, yaw, 0x6f7570)
    cj.box([mx, 1.1, mz], len, 0.4, 2.8, yaw, 0xa8aea7)
  }
  const mlX = -286
  const mlZ = 102
  cj.rod([mlX, -1.6, mlZ], [mlX, 1.4, mlZ], 2.2, 0x8d938c)
  cj.rod([mlX, 1.4, mlZ], [mlX, 7.6, mlZ], 1.15, 0xd63626)
  cj.rod([mlX, 5.4, mlZ], [mlX, 5.85, mlZ], 1.22, 0xf4f2ea)
  cj.rod([mlX, 7.6, mlZ], [mlX, 8.6, mlZ], 0.9, 0xd63626)

  const miniRedMat = trackMat(
    d,
    new MeshBasicMaterial({ color: 0xff3b2c, transparent: true, opacity: 0.9 }),
  )
  const miniBeacon = new Mesh(trackGeo(d, new SphereGeometry(0.55, 10, 8)), miniRedMat)
  miniBeacon.position.set(mlX, 8.2, mlZ)
  group.add(miniBeacon)

  const miniRedHalo = new Sprite(haloMat)
  miniRedHalo.position.set(mlX, 8.2, mlZ)
  miniRedHalo.scale.set(6, 6, 1)
  miniRedHalo.renderOrder = 8
  group.add(miniRedHalo)

  if (chosen.length > 0) {
    const cm = cj.build(group, 'DistantEnoshima_Village_Pagoda_Breakwater')
    trackGeo(d, cm.geometry)
    if (cm.material instanceof Material) trackMat(d, cm.material)
  }

  // Rotating warm beacon atop Coast_Lighthouse_Enoshima
  const lhBox = findMeshBounds(model, 'Coast_Lighthouse_Enoshima')
  const beaconPos = lhBox
    ? new Vector3(
        (lhBox.min.x + lhBox.max.x) * 0.5,
        lhBox.max.y - 0.8,
        (lhBox.min.z + lhBox.max.z) * 0.5,
      )
    : new Vector3(-344, 36, 118)

  const lhHalo = new Sprite(haloMat)
  lhHalo.position.copy(beaconPos)
  lhHalo.scale.set(16, 16, 1)
  lhHalo.renderOrder = 8
  group.add(lhHalo)

  const beaconMat = trackMat(
    d,
    new MeshBasicMaterial({ color: 0xffefc0, transparent: true, opacity: 0.9 }),
  )
  const beaconCore = new Mesh(trackGeo(d, new SphereGeometry(1.1, 10, 8)), beaconMat)
  beaconCore.position.copy(beaconPos)
  group.add(beaconCore)

  return { cottageWinMat, lhHalo, beaconMat, miniRedMat, miniRedHalo, islandFoamMat }
}

function buildDistantPeninsula(d: Disposables, group: Group, model: Object3D, haloMat: SpriteMaterial) {
  const rand = seededRand(88317)
  const verts = sampleMeshVertices(model, 'Coast_Peninsula_Izu')

  // Continuous low-contrast misty blue-green canopy band deeply embedded in terrain (zero floating ovals!)
  const bandVerts = verts.filter((v) => v.y >= 2.2 && v.y <= 12.0)
  const bandCount = Math.min(72, bandVerts.length)
  if (bandCount > 0) {
    const geo = trackGeo(d, new SphereGeometry(1.0, 10, 7))
    const mat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0x5a797d, roughness: 0.96 }),
    )
    const mesh = new InstancedMesh(geo, mat, bandCount)
    const m = new Matrix4()
    for (let i = 0; i < bandCount; i++) {
      const idx = Math.floor((i / bandCount) * bandVerts.length)
      const v = bandVerts[idx]
      const r = 7.5 + rand() * 6.5
      const h = r * 0.34
      m.makeRotationY(rand() * Math.PI * 2)
      m.scale(new Vector3(r * 1.45, h, r * 1.35))
      m.setPosition(v.x, v.y - h * 0.72, v.z)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
    group.add(mesh)
  }

  // 22 terraced coastal village cottages along the east-facing shore
  const eastShore = verts
    .filter((v) => v.y >= 0.8 && v.y <= 10.5 && v.x > -478)
    .sort((a, b) => b.x - a.x)
  const penWinMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x3b5868,
      emissive: 0xffc46b,
      emissiveIntensity: 0.14,
      roughness: 0.3,
    }),
  )
  const pj = joinery()
  const pChosen: Vector3[] = []
  for (const v of eastShore) {
    if (pChosen.length >= 22) break
    if (pChosen.every((c) => c.distanceToSquared(v) > 85)) {
      pChosen.push(v)
      const sc = 0.9 + rand() * 0.45
      pj.box([v.x, v.y + 0.1, v.z], 4.8 * sc, 2.8 * sc, 3.8 * sc, 0.15, 0x8e9694)
      pj.box([v.x, v.y + 2.1 * sc, v.z], 4.4 * sc, 2.1 * sc, 3.4 * sc, 0.15, 0xebe6d8)
      pj.box([v.x, v.y + 3.45 * sc, v.z], 5.1 * sc, 0.72 * sc, 4.1 * sc, 0.15, 0x354550)
      const wMesh = new Mesh(trackGeo(d, new BoxGeometry(0.32, 0.85 * sc, 1.8 * sc)), penWinMat)
      wMesh.position.set(v.x + 2.25 * sc, v.y + 2.15 * sc, v.z)
      group.add(wMesh)
    }
  }

  // White cape lighthouse with slowly rotating warm glow halo + small stone breakwater
  const capeVert = eastShore[0] ?? new Vector3(-415, 5, -45)
  const cx = capeVert.x + 4
  const cy = Math.max(2, capeVert.y)
  const cz = capeVert.z
  pj.box([cx + 7, 0.2, cz], 16, 2.8, 3.4, 0, 0x737b78)
  pj.rod([cx, cy - 1.5, cz], [cx, cy + 12.5, cz], 1.65, 0xf2f0e8)
  pj.rod([cx, cy + 12.5, cz], [cx, cy + 14.0, cz], 1.85, 0x3b4852)
  pj.rod([cx, cy + 14.0, cz], [cx, cy + 15.6, cz], 1.35, 0xd63c2a)
  const capeBeaconPos = new Vector3(cx, cy + 13.8, cz)
  const capeHalo = new Sprite(haloMat)
  capeHalo.position.copy(capeBeaconPos)
  capeHalo.scale.set(14, 14, 1)
  capeHalo.renderOrder = 8
  group.add(capeHalo)

  if (pChosen.length > 0) {
    const pm = pj.build(group, 'DistantPeninsula_Village_CapeLighthouse')
    trackGeo(d, pm.geometry)
    if (pm.material instanceof Material) trackMat(d, pm.material)
  }

  // Distant coastal town lights (対岸の灯り) expanded to 140 twinkling lights along waterline
  const shoreVerts = verts.filter((v) => v.y >= 0.4 && v.y <= 9.5 && v.x > -482)
  const lightPositions: number[] = []
  const lightPhases: number[] = []
  const maxLights = Math.min(140, shoreVerts.length)
  for (let i = 0; i < maxLights; i++) {
    const idx = Math.floor((i / maxLights) * shoreVerts.length)
    const v = shoreVerts[idx]
    lightPositions.push(v.x + (rand() - 0.5) * 4.5, v.y + 1.2 + rand() * 1.8, v.z + (rand() - 0.5) * 4.5)
    lightPhases.push(rand() * Math.PI * 2)
  }
  const pGeo = trackGeo(d, new BufferGeometry())
  pGeo.setAttribute('position', new Float32BufferAttribute(lightPositions, 3))
  pGeo.setAttribute('aPhase', new Float32BufferAttribute(lightPhases, 1))
  const pMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vTwinkle;
        void main() {
          vTwinkle = 0.62 + 0.38 * sin(uTime * 1.9 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(240.0 / max(-mv.z, 20.0), 2.5, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vTwinkle;
        void main() {
          float dist = length(gl_PointCoord - 0.5);
          if (dist > 0.5) discard;
          float glow = pow(1.0 - dist * 2.0, 2.0);
          gl_FragColor = vec4(1.0, 0.84, 0.54, glow * uOpacity * vTwinkle);
        }
      `,
    }),
  )
  const lights = new Points(pGeo, pMat)
  lights.name = 'Peninsula_TownLights'
  group.add(lights)

  return { pMat, penWinMat, capeHalo }
}

// ---------------------------------------------------------------------------
// 2. Sacred Twin Reef Rocks (夫婦岩) & Sea-Torii (海中鳥居)
// ---------------------------------------------------------------------------

function buildMeotoIwaAndSeaTorii(d: Disposables, group: Group, haloMat: SpriteMaterial) {
  const landmark = new Group()
  landmark.name = 'MeotoIwa_SeaTorii'
  group.add(landmark)

  const vermilion = 0xc83e2b
  const wetRock = 0x3b423f
  const j = joinery()

  // Twin sacred rocks at (96, 0, 152) — clear of main island (x≤72, z≤128) & loop (z=198.66, x=160)
  const malePos = new Vector3(95, 0, 152)
  const femalePos = new Vector3(103.5, 0, 154.5)
  const makeStrataRockGeo = (seed: number, yScale: number) => {
    const geo = trackGeo(d, new DodecahedronGeometry(1.0, 2))
    const pos = geo.getAttribute('position')
    const cols = new Float32Array(pos.count * 3)
    const cTmp = new Color()
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i)
      const strata = 0.08 * Math.sin(vy * 9.5 + seed)
      const crag = 0.16 * Math.sin(vx * 3.4 + vz * 2.9 + seed * 1.7) + 0.09 * Math.cos(vz * 6.1 - vy * 4.2)
      const s = 0.84 + strata + crag
      pos.setXYZ(i, vx * s, vy * s * yScale, vz * s)
      // Vertex colors: dark wet mussel-line base -> weathered grey granite -> subtle moss crest
      if (vy < -0.25) cTmp.setHex(0x28322f)
      else if (vy < 0.05) cTmp.setHex(0x414a46)
      else if (vy > 0.62) cTmp.setHex(0x566b4c)
      else cTmp.setHex(0x70756e).offsetHSL(0, 0, 0.06 * Math.sin(vy * 12.0 + seed))
      cols[i * 3] = cTmp.r
      cols[i * 3 + 1] = cTmp.g
      cols[i * 3 + 2] = cTmp.b
    }
    geo.setAttribute('color', new Float32BufferAttribute(cols, 3))
    geo.computeVertexNormals()
    return geo
  }
  const maleGeo = makeStrataRockGeo(4.1, 1.38)
  const femaleGeo = makeStrataRockGeo(7.3, 1.28)
  const rockMaps = getCoastalRockMaps()
  const strataMat = trackMat(
    d,
    applyWaterlineWetness(
      new MeshStandardMaterial({
        map: rockMaps.map,
        bumpMap: rockMaps.bumpMap,
        bumpScale: 0.14,
        roughnessMap: rockMaps.roughnessMap,
        vertexColors: true,
        roughness: 0.9,
        flatShading: true,
      }),
      0.65,
    ),
  )

  // Male stack (larger, ~9.5m tall)
  const male = new Mesh(maleGeo, strataMat)
  male.position.set(malePos.x, 3.6, malePos.z)
  male.scale.set(4.3, 5.3, 3.9)
  male.rotation.y = 0.4
  male.castShadow = male.receiveShadow = true
  landmark.add(male)
  const maleBase = new Mesh(maleGeo, strataMat)
  maleBase.position.set(malePos.x, 0.15, malePos.z)
  maleBase.scale.set(5.2, 1.5, 4.7)
  landmark.add(maleBase)

  // Female stack (smaller, ~6.2m tall)
  const female = new Mesh(femaleGeo, strataMat)
  female.position.set(femalePos.x, 2.2, femalePos.z)
  female.scale.set(3.0, 3.7, 2.8)
  female.rotation.y = 1.7
  female.castShadow = female.receiveShadow = true
  landmark.add(female)
  const femaleBase = new Mesh(femaleGeo, strataMat)
  femaleBase.position.set(femalePos.x, 0.1, femalePos.z)
  femaleBase.scale.set(3.7, 1.25, 3.4)
  landmark.add(femaleBase)

  // White tidal foam collars pulsing around the bases of both twin rocks at y = 0.04
  const makeFoamRing = (pos: Vector3, rInner: number, rOuter: number) => {
    const geo = trackGeo(d, new PlaneGeometry(rOuter * 2, rOuter * 2))
    geo.rotateX(-Math.PI / 2)
    // Soft radial ring using shader alpha
    const rMat = trackMat(
      d,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uInner: { value: (rInner / rOuter) * 0.5 },
          uOpacity: { value: 0.58 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uInner;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float dist = length(vUv - 0.5);
            float outer = smoothstep(0.5, 0.36, dist);
            float inner = smoothstep(uInner - 0.06, uInner + 0.04, dist);
            float a = outer * inner * uOpacity;
            if (a < 0.01) discard;
            gl_FragColor = vec4(0.92, 0.98, 1.0, a);
          }
        `,
      }),
    )
    const mesh = new Mesh(geo, rMat)
    mesh.position.set(pos.x, 0.04, pos.z)
    landmark.add(mesh)
    return { mesh, rMat }
  }
  const foamMale = makeFoamRing(malePos, 4.1, 7.6)
  const foamFemale = makeFoamRing(femalePos, 2.8, 5.4)

  // Secondary dark reef shelves & tidal rock ridges flanking Meoto-Iwa
  for (const [rx, rz, sx, sy, sz, ry] of [
    [90.5, 149.2, 2.6, 1.15, 2.2, 0.6],
    [106.8, 156.8, 2.4, 1.05, 1.9, 1.2],
    [99.2, 157.4, 3.1, 0.85, 1.6, 0.2],
  ] as const) {
    const shelf = new Mesh(femaleGeo, strataMat)
    shelf.position.set(rx, 0.05, rz)
    shelf.scale.set(sx, sy, sz)
    shelf.rotation.y = ry
    landmark.add(shelf)
  }

  // Miniature windswept coastal pine needle cards perched atop male rock
  const needleTex = getPineNeedleCardMap()
  const needleMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: needleTex,
      alphaTest: 0.35,
      side: DoubleSide,
      roughness: 0.88,
    }),
  )
  const pineCardGeo = trackGeo(d, new PlaneGeometry(2.1, 1.3))
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const card = new Mesh(pineCardGeo, needleMat)
    card.position.set(malePos.x - 1.85 + Math.cos(a) * 0.72, 9.0 + (i % 3) * 0.38, malePos.z + Math.sin(a) * 0.72)
    card.rotation.set(-0.25 + (i % 2) * 0.14, a, 0.12)
    landmark.add(card)
  }

  // Crisper golden-straw braided shimenawa rope + zigzag white shide
  const ropeCurve = new CatmullRomCurve3([
    new Vector3(malePos.x + 2.0, 6.4, malePos.z + 0.35),
    new Vector3((malePos.x + femalePos.x) * 0.5, 4.6, (malePos.z + femalePos.z) * 0.5),
    new Vector3(femalePos.x - 1.35, 4.95, femalePos.z - 0.25),
  ])
  const ropeGeo = trackGeo(d, new TubeGeometry(ropeCurve, 24, 0.28, 10, false))
  const ropeMat = trackMat(d, new MeshStandardMaterial({ color: 0xdfb663, roughness: 0.88 }))
  landmark.add(new Mesh(ropeGeo, ropeMat))

  for (const t of [0.22, 0.38, 0.54, 0.70, 0.84]) {
    const pt = ropeCurve.getPoint(t)
    // Multi-segment zigzag shide paper streamer
    j.box([pt.x, pt.y - 0.35, pt.z], 0.30, 0.36, 0.05, 0.25, 0xfcfaf2)
    j.box([pt.x + 0.09, pt.y - 0.68, pt.z + 0.02], 0.26, 0.34, 0.05, 0.15, 0xf4f0e4)
    j.box([pt.x - 0.05, pt.y - 0.98, pt.z + 0.04], 0.24, 0.32, 0.05, 0.35, 0xfcfaf2)
  }

  // Miniature vermilion Torii crowned atop male rock
  const mx = malePos.x
  const my = 9.2
  const mz = malePos.z
  j.rod([mx - 1.05, my - 0.6, mz], [mx - 0.95, my + 2.2, mz], 0.14, vermilion)
  j.rod([mx + 1.05, my - 0.6, mz], [mx + 0.95, my + 2.2, mz], 0.14, vermilion)
  j.box([mx, my + 2.25, mz], 3.2, 0.24, 0.32, 0, vermilion)
  j.box([mx, my + 1.55, mz], 2.7, 0.18, 0.22, 0, vermilion)
  j.box([mx, my + 2.42, mz], 3.35, 0.10, 0.36, 0, 0x262c30)

  // Larger Sea-Torii (海中鳥居) knee-deep in the ocean at (84, 0, 142) angled toward north overlook
  const tx = 84
  const tz = 142
  const tyaw = 0.58
  const c = Math.cos(tyaw)
  const s = Math.sin(tyaw)
  const tpt = (lx: number, ly: number, lz: number): [number, number, number] => [
    tx + lx * c - lz * s,
    ly,
    tz + lx * s + lz * c,
  ]
  for (const sx of [-3.4, 3.4]) {
    j.rod(tpt(sx, -1.8, 0), tpt(sx * 0.92, 8.8, 0), 0.44, vermilion)
    j.rod(tpt(sx, -1.8, 0), tpt(sx, 0.85, 0), 0.56, 0x2a3330) // wet tidal barnacle base
  }
  j.box(tpt(0, 8.9, 0), 10.6, 0.58, 0.86, tyaw, vermilion)
  j.box(tpt(0, 9.35, 0), 11.2, 0.26, 0.98, tyaw, 0x242a2e)
  j.box(tpt(0, 6.85, 0), 9.0, 0.46, 0.54, tyaw, vermilion)
  j.box(tpt(0, 7.85, 0), 0.95, 1.35, 0.22, tyaw, 0x1e2528) // plaque frame

  // Twin glowing stone sea-lanterns rising beside Sea-Torii
  const lanternMats: MeshStandardMaterial[] = []
  const lanternHalos: Sprite[] = []
  for (const sx of [-6.2, 6.2]) {
    const lp = tpt(sx, 0, 2.2)
    j.rod([lp[0], -1.6, lp[2]], [lp[0], 0.9, lp[2]], 0.95, wetRock)
    j.rod([lp[0], 0.9, lp[2]], [lp[0], 2.9, lp[2]], 0.36, 0xb8bdb6)
    j.box([lp[0], 3.9, lp[2]], 1.15, 0.26, 1.15, tyaw, 0x9fa59f)
    const fMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xffefc4,
        emissive: 0xffb858,
        emissiveIntensity: 0.25,
        roughness: 0.25,
      }),
    )
    const box = new Mesh(trackGeo(d, new BoxGeometry(0.54, 0.62, 0.54)), fMat)
    box.position.set(lp[0], 3.4, lp[2])
    landmark.add(box)
    lanternMats.push(fMat)

    const lh = new Sprite(haloMat)
    lh.position.set(lp[0], 3.4, lp[2])
    lh.scale.set(4.4, 4.4, 1)
    lh.renderOrder = 7
    landmark.add(lh)
    lanternHalos.push(lh)
  }

  const built = j.build(landmark, 'MeotoIwa_Structures')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { lanternMats, lanternHalos, foamMale, foamFemale }
}

// ---------------------------------------------------------------------------
// 3. Two Cruising Traditional Wooden Fishing Trawlers (漁船)
// ---------------------------------------------------------------------------

function buildFishingTrawler(d: Disposables, hullHex: number) {
  const g = new Group()
  const j = joinery()

  const hullShape = new Shape()
  hullShape.moveTo(-2.1, -6.2)
  hullShape.lineTo(2.1, -6.2)
  hullShape.lineTo(2.3, 1.8)
  hullShape.quadraticCurveTo(2.0, 5.2, 0, 6.8)
  hullShape.quadraticCurveTo(-2.0, 5.2, -2.3, 1.8)
  hullShape.closePath()
  const hullGeo = trackGeo(d, new ExtrudeGeometry(hullShape, { depth: 1.55, bevelEnabled: false }))
  hullGeo.rotateX(-Math.PI / 2)
  const hullMat = trackMat(d, new MeshStandardMaterial({ color: hullHex, roughness: 0.72 }))
  const hull = new Mesh(hullGeo, hullMat)
  hull.position.y = -0.35
  hull.castShadow = hull.receiveShadow = true
  g.add(hull)

  // White cabin wheelhouse & timber deck
  j.box([0, 1.24, -0.4], 3.9, 0.14, 10.6, 0, 0x9c7850)
  j.box([0, 2.25, -1.6], 2.5, 1.9, 3.2, 0, 0xf2efe4)
  j.box([0, 3.28, -1.6], 2.8, 0.18, 3.6, 0, 0x2a546e)
  j.rod([0, 3.3, 1.4], [0, 7.6, 1.4], 0.085, 0x6b4b32)
  j.rod([0, 6.2, 1.4], [0, 5.1, -1.4], 0.032, 0x3b4852)

  // Fluttering maritime flag
  const flagMat = trackMat(d, new MeshStandardMaterial({ color: 0xd94b36, side: DoubleSide }))
  const flag = new Mesh(trackGeo(d, new PlaneGeometry(1.1, 0.62)), flagMat)
  flag.position.set(0.55, 7.2, 1.4)
  g.add(flag)

  // Warm cabin windows & deck lantern
  const winMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x3b5868,
      emissive: 0xffc668,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    }),
  )
  const win = new Mesh(trackGeo(d, new BoxGeometry(2.58, 0.62, 1.8)), winMat)
  win.position.set(0, 2.5, -1.0)
  g.add(win)

  // Red port, green starboard & warm masthead navigation lights (clear at night)
  const navGeo = trackGeo(d, new SphereGeometry(0.18, 8, 6))
  const portNavMat = trackMat(d, new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.2 }))
  const stbdNavMat = trackMat(d, new MeshBasicMaterial({ color: 0x30d158, transparent: true, opacity: 0.2 }))
  const mastNavMat = trackMat(d, new MeshBasicMaterial({ color: 0xffe8a6, transparent: true, opacity: 0.25 }))
  const portNav = new Mesh(navGeo, portNavMat)
  portNav.position.set(-1.38, 3.45, -0.6)
  const stbdNav = new Mesh(navGeo, stbdNavMat)
  stbdNav.position.set(1.38, 3.45, -0.6)
  const mastNav = new Mesh(navGeo, mastNavMat)
  mastNav.position.set(0, 7.68, 1.4)
  g.add(portNav, stbdNav, mastNav)

  // Tapered V-shaped fading foam wake ribbon (attenuates cleanly at night)
  const wakeGeo = trackGeo(d, new PlaneGeometry(5.6, 15.0, 1, 1))
  wakeGeo.rotateX(-Math.PI / 2)
  const wakeMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uOpacity: { value: 0.26 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          // vUv.y: 1.0 at stern, 0.0 at far tail
          float along = 1.0 - vUv.y;
          float halfWidth = mix(0.18, 0.48, along);
          float xDist = abs(vUv.x - 0.5) / max(halfWidth, 0.01);
          float edge = smoothstep(1.0, 0.35, xDist);
          float vRidge = smoothstep(0.45, 0.85, xDist) * edge * 0.75 + (1.0 - xDist) * 0.35;
          float fadeTail = pow(max(vUv.y, 0.0), 1.6) * smoothstep(0.0, 0.14, along);
          float alpha = uOpacity * fadeTail * clamp(vRidge, 0.0, 1.0);
          gl_FragColor = vec4(0.88, 0.96, 0.98, alpha);
        }
      `,
    }),
  )
  const wake = new Mesh(wakeGeo, wakeMat)
  wake.position.set(0, 0.06, -13.4)
  g.add(wake)

  const built = j.build(g, 'FishingTrawler_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { group: g, winMat, flag, wakeMat, portNavMat, stbdNavMat, mastNavMat }
}

// ---------------------------------------------------------------------------
// Main Export
// ---------------------------------------------------------------------------

export function createOuterSeascape(scene: Scene, model: Object3D): OuterSeascapeController {
  model.updateMatrixWorld(true)
  const d: Disposables = { geos: [], mats: [], texs: [] }

  const group = new Group()
  group.name = 'Outer_Seascape'
  scene.add(group)

  const haloTex = trackTex(d, makeHaloTexture())
  const haloMat = trackMat(
    d,
    new SpriteMaterial({
      map: haloTex,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      color: 0xffcf82,
    }),
  )

  const enoshima = buildDistantEnoshima(d, group, model, haloMat)
  const peninsula = buildDistantPeninsula(d, group, model, haloMat)
  const meoto = buildMeotoIwaAndSeaTorii(d, group, haloMat)

  // 2 cruising wooden fishing trawlers outside the loop viaduct
  const trawlers = [
    {
      ...buildFishingTrawler(d, 0x6b4b34),
      cx: 40,
      cz: 262,
      rx: 112,
      rz: 26,
      phase: 0.8,
      omega: 0.021,
    },
    {
      ...buildFishingTrawler(d, 0x3b5866),
      cx: -140,
      cz: -108,
      rx: 120,
      rz: 28,
      phase: 3.4,
      omega: -0.019,
    },
  ]
  for (const t of trawlers) group.add(t.group)

  return {
    update(elapsed: number, daylight: number, _cameraPos: Vector3) {
      const night = Math.max(0, Math.min(1, 1 - daylight * 1.4))

      // Distant Enoshima lighthouse beacon pulse, mini breakwater red beacon, foam & cottages
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 2.1)
      enoshima.lhHalo.scale.setScalar(6 + night * 18 * pulse)
      enoshima.beaconMat.opacity = 0.25 + night * 0.75 * pulse
      enoshima.cottageWinMat.emissiveIntensity = 0.08 + night * 1.4
      const blink = Math.sin(elapsed * 3.0) > 0.15 ? 1.0 : 0.2
      enoshima.miniRedMat.opacity = (0.3 + night * 0.7) * blink
      enoshima.miniRedHalo.scale.setScalar((2.5 + night * 7.5) * (0.45 + 0.55 * blink))
      enoshima.islandFoamMat.uniforms.uOpacity.value = 0.10 + daylight * 0.22

      // Distant peninsula twinkling coastal lights, villages & cape lighthouse halo
      peninsula.pMat.uniforms.uTime.value = elapsed
      peninsula.pMat.uniforms.uOpacity.value = daylight < 0.42 ? night * 0.88 : 0
      peninsula.penWinMat.emissiveIntensity = 0.08 + night * 1.45
      const capePulse = 0.55 + 0.45 * Math.sin(elapsed * 1.35 + 1.1)
      peninsula.capeHalo.scale.setScalar(5 + night * 16 * capePulse)

      // Sea-Torii stone lanterns & pulsing tidal foam rings
      for (const m of meoto.lanternMats) {
        m.emissiveIntensity = 0.18 + night * 1.85
      }
      for (const h of meoto.lanternHalos) {
        h.scale.setScalar(1.2 + night * 4.2)
      }
      const foamWave = 1.0 + Math.sin(elapsed * 1.4) * 0.05
      meoto.foamMale.mesh.scale.setScalar(foamWave)
      meoto.foamFemale.mesh.scale.setScalar(1.0 + Math.cos(elapsed * 1.4 + 0.8) * 0.05)
      meoto.foamMale.rMat.uniforms.uOpacity.value = 0.25 + daylight * 0.42
      meoto.foamFemale.rMat.uniforms.uOpacity.value = 0.25 + daylight * 0.42

      // Cruising wooden fishing trawlers
      for (let i = 0; i < trawlers.length; i++) {
        const t = trawlers[i]
        const a = elapsed * t.omega + t.phase
        const x = t.cx + Math.cos(a) * t.rx
        const z = t.cz + Math.sin(a) * t.rz
        const dx = -Math.sin(a) * t.rx * t.omega
        const dz = Math.cos(a) * t.rz * t.omega
        t.group.position.set(x, 0.06 + Math.sin(elapsed * 1.1 + i * 2) * 0.12, z)
        t.group.rotation.y = Math.atan2(dx, dz)
        t.group.rotation.z = Math.sin(elapsed * 0.7 + i) * 0.024
        t.winMat.emissiveIntensity = 0.12 + night * 1.55
        t.portNavMat.opacity = 0.15 + night * 0.85
        t.stbdNavMat.opacity = 0.15 + night * 0.85
        t.mastNavMat.opacity = 0.2 + night * 0.8
        t.wakeMat.uniforms.uOpacity.value = 0.34 * (0.12 + 0.88 * daylight)
        t.flag.rotation.y = Math.sin(elapsed * 4.5 + i) * 0.22
      }
    },
    dispose() {
      scene.remove(group)
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      for (const t of d.texs) t.dispose()
    },
  }
}
