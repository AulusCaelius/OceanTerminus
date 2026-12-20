import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  type SpriteMaterial,
  TubeGeometry,
  Vector3,
  type BufferAttribute,
  type BufferGeometry,
} from 'three'
import {
  applyWaterlineWetness,
  getBarkMaps,
  getCoastalRockMaps,
  getPineNeedleCardMap,
} from './coastalMaterials'
import { joinery } from './kit'

export interface InnerBayController {
  group: Group
  update(elapsed: number, daylight: number): void
  dispose(): void
}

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

function makeRockGeo(d: Disposables, seed: number, flatten = 0.62): BufferGeometry {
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

function makeFoamRingMaterial(d: Disposables): ShaderMaterial {
  return trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uDaylight: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uDaylight;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float band = smoothstep(0.60, 0.72, d) * (1.0 - smoothstep(0.84, 1.0, d));
          float wave = 0.55 + 0.45 * sin(uTime * 1.9 + atan(vUv.y - 0.5, vUv.x - 0.5) * 5.0);
          float alpha = band * wave * (0.28 + 0.48 * uDaylight);
          gl_FragColor = vec4(vec3(0.92, 0.97, 0.99), alpha);
        }
      `,
    }),
  )
}

function addLonePine(
  parent: Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  leanX: number,
  d: Disposables,
  barkMat: MeshStandardMaterial,
  cardMat: MeshStandardMaterial,
  coreMat: MeshStandardMaterial,
) {
  const g = new Group()
  g.position.set(x, y, z)
  g.scale.setScalar(scale)
  parent.add(g)

  const curve = new CatmullRomCurve3([
    new Vector3(0, -0.35, 0),
    new Vector3(leanX * 0.35, 1.5, 0.12),
    new Vector3(leanX * 0.85, 3.2, 0.32),
    new Vector3(leanX * 0.58, 4.4, 0.4),
  ])
  g.add(new Mesh(trackGeo(d, new TubeGeometry(curve, 12, 0.17, 7, false)), barkMat))

  const coreGeo = trackGeo(d, new SphereGeometry(1, 9, 7))
  const cardGeo = trackGeo(d, new PlaneGeometry(2.2, 1.45))
  for (const [cx, cy, cz, sc] of [
    [leanX * 0.58, 4.4, 0.4, 1.15],
    [leanX * 0.95, 3.3, 0.35, 0.92],
  ] as const) {
    const core = new Mesh(coreGeo, coreMat)
    core.position.set(cx, cy, cz)
    core.scale.set(0.72 * sc, 0.32 * sc, 0.64 * sc)
    g.add(core)
    for (let k = 0; k < 4; k++) {
      const card = new Mesh(cardGeo, cardMat)
      card.position.set(
        cx + Math.cos(k * 1.57) * 0.32 * sc,
        cy + 0.10 * sc + (k % 2) * 0.12,
        cz + Math.sin(k * 1.57) * 0.28 * sc,
      )
      card.rotation.set(-0.52 + (k % 2) * 0.2, (k * Math.PI) / 2 + 0.35, (k % 2 ? -1 : 1) * 0.15)
      card.scale.setScalar(sc)
      g.add(card)
    }
  }
}

export function buildInnerBayDetails(haloMat: SpriteMaterial): InnerBayController {
  const d: Disposables = { geos: [], mats: [] }
  const group = new Group()
  group.name = 'InnerBayDetails'

  const rockMaps = getCoastalRockMaps()
  const rockMat = trackMat(
    d,
    applyWaterlineWetness(
      new MeshStandardMaterial({
        color: 0x7c847e,
        map: rockMaps.map,
        bumpMap: rockMaps.bumpMap,
        bumpScale: 0.08,
        roughnessMap: rockMaps.roughnessMap,
        roughness: 0.94,
      }),
      0.55,
    ),
  )

  const barkMaps = getBarkMaps()
  const barkMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x6f5745,
      map: barkMaps.map,
      bumpMap: barkMaps.bumpMap,
      bumpScale: 0.05,
      roughnessMap: barkMaps.roughnessMap,
      roughness: 0.92,
    }),
  )
  const cardMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: getPineNeedleCardMap(),
      alphaTest: 0.35,
      side: DoubleSide,
      roughness: 0.82,
    }),
  )
  const coreMat = trackMat(d, new MeshStandardMaterial({ color: 0x264b34, roughness: 0.9 }))
  const foamMat = makeFoamRingMaterial(d)
  const foamGeo = trackGeo(d, new RingGeometry(0.1, 1.0, 28))
  foamGeo.rotateX(-Math.PI / 2)

  // --- 1. 3 Inner Bay Rocky Islets (弁天岩 / 松島礁) ---
  // Strictly clear of main island, stations, ferry berth & viaduct
  const islets: [number, number, number, number][] = [
    [-168, 52, 5.2, 0.95],
    [-135, 136, 4.6, 0.88],
    [108, 48, 4.8, 0.92],
  ]
  const lanternMats: MeshStandardMaterial[] = []
  const lanternHalos: Sprite[] = []
  const stoneLanternGeo = trackGeo(d, new BoxGeometry(0.26, 0.28, 0.26))
  const j = joinery()

  for (let i = 0; i < islets.length; i++) {
    const [ix, iz, rad, pineScale] = islets[i]
    const rGeo = makeRockGeo(d, 41 + i * 13, 0.65)
    const main = new Mesh(rGeo, rockMat)
    main.position.set(ix, 0.8, iz)
    main.scale.set(rad, rad * 0.62, rad * 0.86)
    main.rotation.y = i * 1.1
    main.castShadow = main.receiveShadow = true
    group.add(main)

    const side = new Mesh(rGeo, rockMat)
    side.position.set(ix + rad * 0.55, 0.15, iz - rad * 0.25)
    side.scale.set(rad * 0.52, rad * 0.36, rad * 0.48)
    group.add(side)

    const foam = new Mesh(foamGeo, foamMat)
    foam.position.set(ix, 0.04, iz)
    foam.scale.set(rad * 1.52, 1, rad * 1.38)
    group.add(foam)

    addLonePine(group, ix - 0.6, rad * 0.42, iz, pineScale, i % 2 ? 0.9 : -0.9, d, barkMat, cardMat, coreMat)

    // Miniature stone lantern glowing softly at night
    const lx = ix + 1.1
    const lz = iz + 0.85
    const ly = rad * 0.36
    j.box([lx, ly + 0.32, lz], 0.42, 0.62, 0.42, 0, 0x9aa09c)
    j.box([lx, ly + 0.92, lz], 0.56, 0.14, 0.56, 0, 0x7e857f)
    const lm = trackMat(
      d,
      new MeshStandardMaterial({ color: 0xffeec2, emissive: 0xffaa42, emissiveIntensity: 0.2, roughness: 0.25 }),
    )
    const box = new Mesh(stoneLanternGeo, lm)
    box.position.set(lx, ly + 0.72, lz)
    group.add(box)
    const halo = new Sprite(haloMat)
    halo.position.set(lx, ly + 0.72, lz)
    halo.scale.set(2.4, 2.4, 1)
    halo.renderOrder = 7
    group.add(halo)
    lanternMats.push(lm)
    lanternHalos.push(halo)
  }

  // --- 2. 2 Curved Coastal Aquaculture Float Lines (養殖ブイ列) ---
  const bobbers: { group: Group; baseY: number; phase: number }[] = []
  const floatGeo = trackGeo(d, new SphereGeometry(0.32, 10, 8))
  const orangeMat = trackMat(d, new MeshStandardMaterial({ color: 0xe6652c, roughness: 0.42 }))
  const whiteMat = trackMat(d, new MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.45 }))
  const ropeMat = trackMat(d, new MeshStandardMaterial({ color: 0x5d5646, roughness: 0.92 }))
  const flagGeo = trackGeo(d, new PlaneGeometry(0.42, 0.28))
  const flagMat = trackMat(d, new MeshStandardMaterial({ color: 0xd93f2e, side: DoubleSide, roughness: 0.75 }))

  const floatLines: Vector3[][] = [
    [new Vector3(-186, 0.04, 152), new Vector3(-174, 0.04, 160), new Vector3(-160, 0.04, 164), new Vector3(-148, 0.04, 162)],
    [new Vector3(114, 0.04, 128), new Vector3(122, 0.04, 138), new Vector3(128, 0.04, 148), new Vector3(132, 0.04, 158)],
  ]
  for (let li = 0; li < floatLines.length; li++) {
    const pts = floatLines[li]
    const curve = new CatmullRomCurve3(pts)
    group.add(new Mesh(trackGeo(d, new TubeGeometry(curve, 24, 0.03, 5, false)), ropeMat))
    for (let k = 0; k < 7; k++) {
      const p = curve.getPoint(k / 6)
      const bg = new Group()
      bg.position.copy(p)
      bg.add(new Mesh(floatGeo, k % 2 === 0 ? orangeMat : whiteMat))
      group.add(bg)
      bobbers.push({ group: bg, baseY: 0.04, phase: li * 2.1 + k * 0.65 })
    }
    // End marker pole with small red flag
    const end = pts[pts.length - 1]
    j.rod([end.x, -0.4, end.z], [end.x, 1.9, end.z], 0.045, 0x5c3e2f)
    const flag = new Mesh(flagGeo, flagMat)
    flag.position.set(end.x + 0.22, 1.72, end.z)
    group.add(flag)
  }

  const built = j.build(group, 'InnerBay_Props')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  // --- 3. 4 Blinking Red/Green Channel Navigation Buoys (航路ブイ) ---
  const buoys: { group: Group; mat: MeshStandardMaterial; halo: Sprite; phase: number }[] = []
  const bBodyGeo = trackGeo(d, new CylinderGeometry(0.45, 0.72, 1.1, 10))
  const bCageGeo = trackGeo(d, new CylinderGeometry(0.14, 0.36, 1.45, 8))
  const bBulbGeo = trackGeo(d, new SphereGeometry(0.18, 8, 6))
  const buoyDefs: [number, number, boolean][] = [
    [-192, 92, true],
    [-156, 36, false],
    [98, 86, true],
    [118, 18, false],
  ]
  for (let i = 0; i < buoyDefs.length; i++) {
    const [bx, bz, isRed] = buoyDefs[i]
    const bg = new Group()
    bg.position.set(bx, 0, bz)
    const hullMat = trackMat(
      d,
      new MeshStandardMaterial({ color: isRed ? 0xc93f2e : 0x1e8a5c, roughness: 0.46, metalness: 0.2 }),
    )
    const body = new Mesh(bBodyGeo, hullMat)
    body.position.y = 0.2
    const cage = new Mesh(bCageGeo, hullMat)
    cage.position.y = 1.42
    const bm = trackMat(
      d,
      new MeshStandardMaterial({
        color: isRed ? 0xff927a : 0x7affc2,
        emissive: isRed ? 0xff3b22 : 0x22ff99,
        emissiveIntensity: 0.25,
        roughness: 0.15,
      }),
    )
    const bulb = new Mesh(bBulbGeo, bm)
    bulb.position.y = 2.24
    const halo = new Sprite(haloMat)
    halo.position.y = 2.24
    halo.scale.set(2.2, 2.2, 1)
    halo.renderOrder = 7
    bg.add(body, cage, bulb, halo)
    group.add(bg)
    buoys.push({ group: bg, mat: bm, halo, phase: i * 1.6 })
  }

  function update(elapsed: number, daylight: number) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)

    foamMat.uniforms.uTime.value = elapsed
    foamMat.uniforms.uDaylight.value = daylight

    for (let i = 0; i < lanternMats.length; i++) {
      lanternMats[i].emissiveIntensity = 0.14 + glow * 2.1
      lanternHalos[i].visible = night > 0.12
    }
    for (const b of bobbers) {
      b.group.position.y = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.055
    }
    for (const bu of buoys) {
      bu.group.position.y = Math.sin(elapsed * 1.2 + bu.phase) * 0.14
      bu.group.rotation.z = Math.sin(elapsed * 0.85 + bu.phase) * 0.06
      const blink = Math.sin(elapsed * 3.0 + bu.phase) > 0.35 ? 1 : 0.14
      bu.mat.emissiveIntensity = (0.16 + glow * 2.5) * blink
      bu.halo.visible = night > 0.12 && blink > 0.5
    }
  }

  function dispose() {
    for (const g of d.geos) g.dispose()
    for (const m of d.mats) m.dispose()
  }

  return { group, update, dispose }
}
