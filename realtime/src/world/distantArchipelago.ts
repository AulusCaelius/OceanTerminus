import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from 'three'
import {
  applyWaterlineWetness,
  getCoastalRockMaps,
  getPineNeedleCardMap,
  makeWorldPatinaMaterial,
} from './coastalMaterials'
import { joinery } from './kit'

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
}

function trackGeo<T extends BufferGeometry>(d: Disposables, g: T): T {
  d.geos.push(g)
  return g
}

function trackMat<T extends Material>(d: Disposables, m: T): T {
  d.mats.push(m)
  return m
}

function seededRand(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function makeRockGeo(d: Disposables, seed: number, squashY = 0.72): BufferGeometry {
  const geo = trackGeo(d, new DodecahedronGeometry(1, 1))
  const pos = geo.attributes.position as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)
    const n = 0.8 + 0.22 * Math.sin(vx * 3.1 + seed + vy * 2.5 + vz * 3.7)
    pos.setXYZ(i, vx * n, vy * n * squashY, vz * n)
  }
  geo.computeVertexNormals()
  return geo
}

function addFoamRing(
  parent: Group,
  d: Disposables,
  rings: { mesh: Mesh; phase: number; baseScale: number }[],
  x: number,
  z: number,
  innerR: number,
  outerR: number,
  phase: number,
) {
  const geo = trackGeo(d, new RingGeometry(innerR, outerR, 36))
  geo.rotateX(-Math.PI / 2)
  const mat = trackMat(
    d,
    new MeshBasicMaterial({
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: DoubleSide,
    }),
  )
  const mesh = new Mesh(geo, mat)
  mesh.position.set(x, 0.08, z)
  parent.add(mesh)
  rings.push({ mesh, phase, baseScale: 1 })
}

// ---------------------------------------------------------------------------
// Public entry point: buildDistantArchipelago
// ---------------------------------------------------------------------------

export function buildDistantArchipelago(haloMat: SpriteMaterial): {
  group: Group
  update(elapsed: number, daylight: number): void
  dispose(): void
} {
  const d: Disposables = { geos: [], mats: [] }
  const group = new Group()
  group.name = 'Distant_Archipelago_360'
  const rand = seededRand(108423)

  const foamRings: { mesh: Mesh; phase: number; baseScale: number }[] = []
  const blinkingLights: { mat: MeshStandardMaterial; halo: Sprite; phase: number; speed: number }[] = []
  const villageWinMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x3b5868,
      emissive: 0xffc06a,
      emissiveIntensity: 0.14,
      roughness: 0.3,
    }),
  )
  const rockMaps = getCoastalRockMaps()
  const rockMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xffffff,
      map: rockMaps.map,
      bumpMap: rockMaps.bumpMap,
      bumpScale: 0.12,
      roughness: 0.92,
      flatShading: true,
    }),
  )
  applyWaterlineWetness(rockMat, 0.65)

  const pineNeedleMap = getPineNeedleCardMap()
  const pineCardMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xffffff,
      map: pineNeedleMap,
      alphaTest: 0.35,
      side: DoubleSide,
      roughness: 0.85,
    }),
  )
  const smoothCanopyGeo = trackGeo(d, new SphereGeometry(1, 10, 8))
  const smoothCanopyMat = trackMat(d, new MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }))
  const m4 = new Matrix4()
  const v3 = new Vector3()
  const cTmp = new Color()

  // =========================================================================
  // 1. North / Northeast Setouchi Islands + Suspension Bridge (汐風瀬戸大橋)
  // =========================================================================
  const northIslands = [
    { name: 'Kitamisaki_Island', cx: -68, cz: 326, rx: 68, rz: 36, peakH: 26, seed: 1.7 },
    { name: 'Kochi_Island', cx: 192, cz: 330, rx: 56, rz: 34, peakH: 23, seed: 4.3 },
  ]

  const treeMatrices: Matrix4[] = []
  const treeColors: Color[] = []
  const j = joinery()

  for (let ii = 0; ii < northIslands.length; ii++) {
    const spec = northIslands[ii]
    const islandGeo = trackGeo(d, new PlaneGeometry(spec.rx * 2.2, spec.rz * 2.2, 40, 24))
    islandGeo.rotateX(-Math.PI / 2)
    const pos = islandGeo.attributes.position as BufferAttribute
    const cols = new Float32Array(pos.count * 3)
    const heightAt = (lx: number, lz: number) => {
      const q = (lx / spec.rx) ** 2 + (lz / spec.rz) ** 2
      if (q >= 1.1) return -2.6
      const fall = Math.max(0, 1 - q / 1.05)
      const peaks =
        spec.peakH * Math.pow(fall, 0.78) +
        4.2 * Math.sin(lx * 0.08 + spec.seed) * Math.cos(lz * 0.09 - spec.seed) * fall +
        2.1 * Math.cos(lx * 0.14 - lz * 0.11) * fall
      return -2.6 + (peaks + 2.6)
    }

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i)
      const lz = pos.getZ(i)
      const h = heightAt(lx, lz)
      pos.setY(i, h)
      if (h < 1.2) cTmp.setHex(0x636b68)
      else if (h < 3.4) cTmp.setHex(0x8a8c82)
      else if (h < 15) cTmp.setHex(0x456e44)
      else cTmp.setHex(0x557e4d)
      cols[i * 3] = cTmp.r
      cols[i * 3 + 1] = cTmp.g
      cols[i * 3 + 2] = cTmp.b
    }
    islandGeo.setAttribute('color', new BufferAttribute(cols, 3))
    islandGeo.computeVertexNormals()
    const islandMat = trackMat(
      d,
      makeWorldPatinaMaterial('stone', 0xffffff, { roughness: 0.94, vertexColors: true, wetHeight: 0.6 }),
    )
    const islandMesh = new Mesh(islandGeo, islandMat)
    islandMesh.name = spec.name
    islandMesh.position.set(spec.cx, 0, spec.cz)
    group.add(islandMesh)

    // Pulsing white surf foam ring
    addFoamRing(group, d, foamRings, spec.cx, spec.cz, Math.min(spec.rx, spec.rz) * 0.95, Math.min(spec.rx, spec.rz) * 1.18, ii * 1.8)

    // Lush smooth coastal pine/camphor clusters across island slopes
    const treeCount = 46
    for (let t = 0; t < treeCount; t++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * 0.76
      const lx = Math.cos(a) * spec.rx * r
      const lz = Math.sin(a) * spec.rz * r
      const hy = heightAt(lx, lz)
      if (hy < 2.8) continue
      const sc = 3.2 + rand() * 3.8
      const m = new Matrix4()
      m.makeScale(sc * 1.25, sc * 0.78, sc * 1.15)
      m.setPosition(spec.cx + lx, hy + sc * 0.3, spec.cz + lz)
      treeMatrices.push(m)
      treeColors.push(new Color(t % 3 === 0 ? 0x355c3c : t % 3 === 1 ? 0x456e43 : 0x2e5036))
    }

    // Terraced white-wall coastal village facing south toward the main island
    const houseCount = 9
    for (let h = 0; h < houseCount; h++) {
      const lx = (h - (houseCount - 1) * 0.5) * 9.5 + (rand() - 0.5) * 2.5
      const lz = -spec.rz * (0.42 + (h % 2) * 0.16)
      const hy = heightAt(lx, lz)
      if (hy < 1.8) continue
      const wx = spec.cx + lx
      const wz = spec.cz + lz
      j.box([wx, hy + 1.8, wz], 5.6, 3.8, 4.4, (rand() - 0.5) * 0.2, 0xeae4d6)
      j.box([wx, hy + 4.1, wz], 6.4, 1.2, 5.2, 0, 0x3a4854)
      const win = new Mesh(trackGeo(d, new BoxGeometry(3.2, 1.1, 0.2)), villageWinMat)
      win.position.set(wx, hy + 2.1, wz - 2.25)
      group.add(win)
    }

    // Red-capped headland navigation beacon
    const bx = spec.cx + (ii === 0 ? spec.rx * 0.62 : -spec.rx * 0.6)
    const bz = spec.cz - spec.rz * 0.35
    const by = Math.max(2.0, heightAt(bx - spec.cx, bz - spec.cz))
    j.rod([bx, by - 1, bz], [bx, by + 9.5, bz], 1.15, 0xebeae2)
    j.rod([bx, by + 9.5, bz], [bx, by + 11.4, bz], 1.25, 0xc93b28)
    const bMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xffb8a0, emissive: 0xff462b, emissiveIntensity: 0.4, roughness: 0.2 }),
    )
    const bBulb = new Mesh(trackGeo(d, new SphereGeometry(0.95, 8, 6)), bMat)
    bBulb.position.set(bx, by + 12.2, bz)
    group.add(bBulb)
    const bHalo = new Sprite(haloMat)
    bHalo.position.set(bx, by + 12.2, bz)
    bHalo.scale.set(14, 14, 1)
    bHalo.renderOrder = 8
    group.add(bHalo)
    blinkingLights.push({ mat: bMat, halo: bHalo, phase: ii * 2.1, speed: 2.2 })
  }

  // --- Suspension Bridge (汐風瀬戸大橋) anchored solidly into BOTH islands ---
  // Kitamisaki_Island east shore ≈ x=0, Kochi_Island west shore ≈ x=136 (cx=192, rx=56).
  // Span deck from x=-26 (embedded in Kitamisaki) to x=178 (embedded in Kochi)!
  const bridgeZ = 318
  const bridgeX0 = -26
  const bridgeX1 = 178
  const bridgeSpan = bridgeX1 - bridgeX0
  const bridgeMidX = (bridgeX0 + bridgeX1) * 0.5
  const deckY = 12.0
  const towerXs = [34, 128]
  const towerH = 38
  const steelMat = 0x5c7280
  const cableMat = trackMat(d, new MeshStandardMaterial({ color: 0xd0dce2, roughness: 0.5, metalness: 0.4 }))

  // Solid concrete bridge abutments anchoring deck into both island shores
  for (const ax of [-8, 156]) {
    j.box([ax, 4.5, bridgeZ], 18, 15.0, 12.8, 0, 0x7e8682)
  }

  // Elevated steel truss deck spanning continuously between both island abutments
  j.box([bridgeMidX, deckY, bridgeZ], bridgeSpan, 2.2, 7.6, 0, 0x4b5f6c)
  j.box([bridgeMidX, deckY + 1.2, bridgeZ - 3.6], bridgeSpan, 0.7, 0.4, 0, 0x8ea0aa)
  j.box([bridgeMidX, deckY + 1.2, bridgeZ + 3.6], bridgeSpan, 0.7, 0.4, 0, 0x8ea0aa)

  // Twin H-frame main towers + aviation warning beacons
  for (let ti = 0; ti < towerXs.length; ti++) {
    const tx = towerXs[ti]
    j.box([tx, 0.8, bridgeZ], 7.8, 8.8, 14.8, 0, 0x8a9290) // deep concrete sea footing
    for (const sz of [-5.2, 5.2]) {
      j.box([tx, deckY * 0.5 + towerH * 0.5, bridgeZ + sz], 2.2, towerH + 4, 2.2, 0, steelMat)
    }
    for (const cy of [18, 28, 36]) {
      j.box([tx, cy, bridgeZ], 1.8, 1.6, 11.4, 0, 0x768c98)
    }
    // Red aviation beacon atop tower
    const tMat = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xff8070, emissive: 0xff2822, emissiveIntensity: 0.5, roughness: 0.2 }),
    )
    const tBulb = new Mesh(trackGeo(d, new SphereGeometry(0.95, 8, 6)), tMat)
    tBulb.position.set(tx, towerH + 3.8, bridgeZ)
    group.add(tBulb)
    const tHalo = new Sprite(haloMat)
    tHalo.position.set(tx, towerH + 3.8, bridgeZ)
    tHalo.scale.set(15, 15, 1)
    tHalo.renderOrder = 8
    group.add(tHalo)
    blinkingLights.push({ mat: tMat, halo: tHalo, phase: ti * 1.4, speed: 2.8 })
  }

  // Parabolic main suspension cables + vertical suspender cables anchored into both abutments
  for (const sz of [-5.0, 5.0]) {
    const pts = [
      new Vector3(bridgeX0 + 16, deckY + 1.2, bridgeZ + sz),
      new Vector3(towerXs[0], towerH + 2.0, bridgeZ + sz),
      new Vector3((towerXs[0] + towerXs[1]) * 0.5, deckY + 4.8, bridgeZ + sz),
      new Vector3(towerXs[1], towerH + 2.0, bridgeZ + sz),
      new Vector3(bridgeX1 - 18, deckY + 1.2, bridgeZ + sz),
    ]
    const curve = new CatmullRomCurve3(pts)
    const cableGeo = trackGeo(d, new TubeGeometry(curve, 40, 0.36, 6, false))
    const cableMesh = new Mesh(cableGeo, cableMat)
    group.add(cableMesh)

    // Vertical suspenders
    for (let s = 1; s < 24; s++) {
      const p = curve.getPoint(s / 24)
      if (p.y > deckY + 1.8) {
        j.rod([p.x, deckY + 1.0, p.z], [p.x, p.y, p.z], 0.14, 0xb6c6ce)
      }
    }
  }

  // Glowing warm deck-edge roadway lights across the suspension bridge at dusk/night
  const bLightCount = 34
  const bLightPos = new Float32Array(bLightCount * 3)
  for (let i = 0; i < bLightCount; i++) {
    const t = i / (bLightCount - 1)
    bLightPos[i * 3] = 20 + t * 172
    bLightPos[i * 3 + 1] = deckY + 2.3
    bLightPos[i * 3 + 2] = bridgeZ + (i % 2 === 0 ? -3.4 : 3.4)
  }
  const bLightGeo = trackGeo(d, new BufferGeometry())
  bLightGeo.setAttribute('position', new BufferAttribute(bLightPos, 3))
  const bridgeLightsMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uNight: { value: 0 } },
      vertexShader: /* glsl */ `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(2400.0 / dist, 3.0, 14.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.0, r) * uNight;
          gl_FragColor = vec4(1.0, 0.85, 0.55, a * 0.9);
        }
      `,
    }),
  )
  const bridgeLights = new Points(bLightGeo, bridgeLightsMat)
  group.add(bridgeLights)

  // =========================================================================
  // 2. East Horizon Sea-Arch Cape (東岬・海蝕アーチ, x ≈ 295..345, z ≈ 45..135)
  // =========================================================================
  const capeRockGeo = makeRockGeo(d, 7.2, 0.88)
  const capeTiers: [number, number, number, number, number, number][] = [
    // South pillar of natural sea-arch
    [318, 12, 68, 18, 22, 20],
    // North pillar of natural sea-arch
    [320, 14, 108, 20, 26, 22],
    // Connecting natural stone arch bridge overhead (carving clear gap over water!)
    [318, 24, 88, 16, 7.5, 24],
    // Distant rocky spine behind cape
    [340, 16, 86, 18, 30, 38],
  ]
  const capeInst = new InstancedMesh(capeRockGeo, rockMat, capeTiers.length)
  for (let i = 0; i < capeTiers.length; i++) {
    const [x, y, z, sx, sy, sz] = capeTiers[i]
    m4.makeRotationY(rand() * Math.PI)
    m4.scale(v3.set(sx, sy, sz))
    m4.setPosition(x, y - sy * 0.35, z)
    capeInst.setMatrixAt(i, m4)
    capeInst.setColorAt(i, cTmp.setHex(i === 2 ? 0x868a82 : 0x6f7470))
  }
  capeInst.instanceMatrix.needsUpdate = true
  if (capeInst.instanceColor) capeInst.instanceColor.needsUpdate = true
  group.add(capeInst)
  addFoamRing(group, d, foamRings, 319, 68, 15, 21, 0.8)
  addFoamRing(group, d, foamRings, 320, 108, 17, 23, 2.3)

  // Windswept pines crowning the East Sea-Arch Cape
  for (let i = 0; i < 14; i++) {
    const px = 312 + rand() * 20
    const pz = 64 + rand() * 48
    const py = pz > 76 && pz < 98 ? 27.5 : 22.0
    const sc = 3.2 + rand() * 2.8
    const m = new Matrix4()
    m.makeScale(sc * 1.35, sc * 0.65, sc * 1.2)
    m.setPosition(px, py + rand() * 2.0, pz)
    treeMatrices.push(m)
    treeColors.push(new Color(i % 2 === 0 ? 0x2f5838 : 0x3f6d42))
  }

  // White stepped headland lighthouse on north peak of sea-arch cape
  const lhX = 318
  const lhZ = 108
  j.rod([lhX, 24, lhZ], [lhX, 38, lhZ], 2.2, 0xf2f0e8)
  j.rod([lhX, 34, lhZ], [lhX, 36.2, lhZ], 2.35, 0xc93b28)
  j.rod([lhX, 38, lhZ], [lhX, 40.5, lhZ], 1.8, 0xc93b28)
  const lhBeamMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xfff5cf, emissive: 0xffd270, emissiveIntensity: 0.6, roughness: 0.2 }),
  )
  const lhBulb = new Mesh(trackGeo(d, new SphereGeometry(1.5, 10, 8)), lhBeamMat)
  lhBulb.position.set(lhX, 38.6, lhZ)
  group.add(lhBulb)
  const lhHalo = new Sprite(haloMat)
  lhHalo.position.set(lhX, 38.6, lhZ)
  lhHalo.scale.set(22, 22, 1)
  lhHalo.renderOrder = 8
  group.add(lhHalo)
  blinkingLights.push({ mat: lhBeamMat, halo: lhHalo, phase: 0.4, speed: 1.3 })

  // =========================================================================
  // 3. South/Southeast Offshore Reefs (沖の磯), Beacon Tower & Mt. Fuji Horizon
  // =========================================================================
  const reefDefs: [number, number, number, number][] = [
    [-145, -130, 12, 9.5],
    [38, -148, 10, 8.2],
    [172, -118, 13, 11.0],
  ]
  const reefInst = new InstancedMesh(makeRockGeo(d, 13.7, 0.78), rockMat, reefDefs.length)
  for (let i = 0; i < reefDefs.length; i++) {
    const [rx, rz, rad, h] = reefDefs[i]
    m4.makeRotationY(rand() * Math.PI)
    m4.scale(v3.set(rad, h, rad * 0.85))
    m4.setPosition(rx, h * 0.16, rz)
    reefInst.setMatrixAt(i, m4)
    reefInst.setColorAt(i, cTmp.setHex(0x525a58))
    addFoamRing(group, d, foamRings, rx, rz, rad * 0.92, rad * 1.32, i * 1.9)
    if (i !== 1) {
      const pm = new Matrix4()
      pm.makeScale(3.4, 1.8, 3.0)
      pm.setPosition(rx, h * 0.78, rz)
      treeMatrices.push(pm)
      treeColors.push(new Color(0x32583a))
    }
  }
  reefInst.instanceMatrix.needsUpdate = true
  if (reefInst.instanceColor) reefInst.instanceColor.needsUpdate = true
  group.add(reefInst)

  // Red-and-white striped offshore sea beacon tower on central reef (38, -148)
  j.rod([38, 4, -148], [38, 11, -148], 1.5, 0xf2f0e8)
  j.rod([38, 11, -148], [38, 16, -148], 1.3, 0xc93b28)
  j.rod([38, 16, -148], [38, 20, -148], 1.15, 0xf2f0e8)
  j.rod([38, 20, -148], [38, 22, -148], 1.25, 0xc93b28)
  const reefBeaconMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffa838, emissiveIntensity: 0.5, roughness: 0.2 }),
  )
  const rbBulb = new Mesh(trackGeo(d, new SphereGeometry(0.95, 8, 6)), reefBeaconMat)
  rbBulb.position.set(38, 22.8, -148)
  group.add(rbBulb)
  const rbHalo = new Sprite(haloMat)
  rbHalo.position.set(38, 22.8, -148)
  rbHalo.scale.set(16, 16, 1)
  rbHalo.renderOrder = 8
  group.add(rbHalo)
  blinkingLights.push({ mat: reefBeaconMat, halo: rbHalo, phase: 3.1, speed: 2.0 })

  // Bake all distant structural geometry
  const built = j.build(group, 'Distant_Archipelago_Structures')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  // Instanced smooth coastal canopy clusters + subtle pine needle fan cards
  const treeInst = new InstancedMesh(smoothCanopyGeo, smoothCanopyMat, treeMatrices.length)
  for (let i = 0; i < treeMatrices.length; i++) {
    treeInst.setMatrixAt(i, treeMatrices[i])
    treeInst.setColorAt(i, treeColors[i])
  }
  treeInst.instanceMatrix.needsUpdate = true
  if (treeInst.instanceColor) treeInst.instanceColor.needsUpdate = true
  group.add(treeInst)

  const cardGeo = trackGeo(d, new PlaneGeometry(1, 1))
  const cardCount = Math.floor(treeMatrices.length / 2)
  const cardInst = new InstancedMesh(cardGeo, pineCardMat, cardCount)
  const pPos = new Vector3()
  const pQuat = new Matrix4()
  for (let i = 0; i < cardCount; i++) {
    pPos.setFromMatrixPosition(treeMatrices[i * 2])
    pQuat.makeRotationY(rand() * Math.PI * 2)
    pQuat.scale(v3.set(7.5, 5.2, 1))
    pQuat.setPosition(pPos.x, pPos.y + 0.6, pPos.z)
    cardInst.setMatrixAt(i, pQuat)
  }
  cardInst.instanceMatrix.needsUpdate = true
  group.add(cardInst)

  // --- Continuous Organic South Distant Mountain Range & Concave Mt. Fuji Silhouette ---
  const mtnW = 540
  const mtnD = 88
  const mtnGeo = trackGeo(d, new PlaneGeometry(mtnW, mtnD, 112, 16))
  mtnGeo.rotateX(-Math.PI / 2)
  const mPos = mtnGeo.attributes.position as BufferAttribute
  const mCols = new Float32Array(mPos.count * 3)
  const cFoot = new Color(0x889eb2)
  const cRidge = new Color(0x6e859e)
  const cSnow = new Color(0xeef4fa)
  for (let i = 0; i < mPos.count; i++) {
    const lx = mPos.getX(i) // -270 .. +270 (world x = lx + 65)
    const lz = mPos.getZ(i) // -44 .. +44
    const zEnv = Math.max(0, 1 - (lz / (mtnD * 0.5)) ** 2)
    // Smooth rolling coastal mountain range profile (NO sharp pyramid cones!)
    const rolling =
      (16 +
        9.5 * Math.sin(lx * 0.017 + 0.6) +
        6.2 * Math.cos(lx * 0.031 - 1.1) +
        3.4 * Math.sin(lx * 0.068 + 2.3) +
        1.8 * Math.cos(lx * 0.12 - 0.5)) *
      Math.max(0, 1 - (lx / 278) ** 4)
    // Broad graceful concave Mount Fuji volcanic curve centered near lx = 10 (world x ≈ 75)
    const dxFuji = Math.abs(lx - 10)
    const fujiRaw = 64 * Math.exp(-Math.pow(dxFuji / 72, 1.38))
    const fuji = Math.min(54, fujiRaw) // flattened gentle crater summit
    const h = Math.max(-2.5, (rolling + fuji) * Math.pow(zEnv, 0.72) - 1.8)
    mPos.setY(i, h)

    const ridgeT = Math.min(1, Math.max(0, h / 40))
    cTmp.copy(cFoot).lerp(cRidge, ridgeT)
    // Soft snow cap only on upper concave Fuji slope
    if (dxFuji < 46 && h > 41) {
      const snowT = Math.min(1, (h - 41) / 10)
      cTmp.lerp(cSnow, snowT * 0.88)
    }
    mCols[i * 3] = cTmp.r
    mCols[i * 3 + 1] = cTmp.g
    mCols[i * 3 + 2] = cTmp.b
  }
  mtnGeo.setAttribute('color', new BufferAttribute(mCols, 3))
  mtnGeo.computeVertexNormals()
  const mtnMat = trackMat(d, new MeshStandardMaterial({ vertexColors: true, roughness: 0.98 }))
  const mtnMesh = new Mesh(mtnGeo, mtnMat)
  mtnMesh.position.set(65, 0, -348)
  group.add(mtnMesh)

  function update(elapsed: number, daylight: number) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)

    villageWinMat.emissiveIntensity = 0.08 + glow * 1.9
    bridgeLightsMat.uniforms.uNight.value = Math.max(0, (night - 0.08) / 0.92)

    for (const r of foamRings) {
      const pulse = 1 + 0.04 * Math.sin(elapsed * 1.3 + r.phase)
      r.mesh.scale.set(pulse, 1, pulse)
      const mat = r.mesh.material as MeshBasicMaterial
      mat.opacity = 0.28 + 0.18 * Math.sin(elapsed * 1.5 + r.phase)
    }

    for (const bl of blinkingLights) {
      const blink = Math.sin(elapsed * bl.speed + bl.phase) > 0.15 ? 1 : 0.18
      bl.mat.emissiveIntensity = (0.25 + glow * 2.8) * blink
      bl.halo.visible = night > 0.1 && blink > 0.5
    }
  }

  return {
    group,
    update,
    dispose: () => {
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      d.geos.length = 0
      d.mats.length = 0
    },
  }
}
