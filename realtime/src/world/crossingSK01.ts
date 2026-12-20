import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Scene,
  type Texture,
} from 'three'
import {
  applySeasonalSurface,
  coastalClimateUniforms,
  getBarkMaps,
  getConcreteQuayMaps,
  getKawaraRoofMaps,
  getSakuraBlossomMap,
  getWashiPaperMap,
  getWeepingSakuraFrondMap,
  getWoodPlankMaps,
} from './coastalMaterials.ts'
import { buildFramedSign, type PosterId, type SignStyle } from './posterLibrary.ts'
import type { Service } from './rail.ts'

// Archetype: 江ノ電「鎌倉高校前駅」+「七里ヶ浜」
// Wave 5 placement fixes:
// - Western Fumikiri crossing relocated to x ∈ [-41.0, -33.5], z ∈ [-4.2, +11.6]
//   (completely clear of Enoshima_Harbor_Boats western basin x ∈ [-29, -17] and SK01 x ∈ [-16, 16]).
// - Eastern Shichirigahama surf & cafe corner placed directly on top of the existing solid
//   eastern jetty deck at x ∈ [+26.5, +35.5], z ∈ [+8.8, +12.4], y = 0.60 (east of KeiTruck x ≤ 23.6,
//   water-blocking apron slab removed).

function makeHaloTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62)
  g.addColorStop(0, 'rgba(255, 240, 200, 1.0)')
  g.addColorStop(0.28, 'rgba(255, 200, 120, 0.55)')
  g.addColorStop(0.62, 'rgba(255, 165, 80, 0.16)')
  g.addColorStop(1, 'rgba(255, 150, 60, 0.0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeRoadSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 320
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0e4c8a'
  ctx.fillRect(0, 0, 512, 320)
  ctx.strokeStyle = '#f4f7fb'
  ctx.lineWidth = 14
  ctx.strokeRect(14, 14, 484, 292)

  ctx.fillStyle = '#f4f7fb'
  ctx.beginPath()
  ctx.moveTo(46, 54)
  ctx.lineTo(176, 54)
  ctx.lineTo(176, 128)
  ctx.lineTo(111, 164)
  ctx.lineTo(46, 128)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#0e4c8a'
  ctx.font = 'bold 58px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('134', 111, 106)

  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'left'
  ctx.font = 'bold 58px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillText('海岸通り', 202, 104)
  ctx.font = 'bold 34px sans-serif'
  ctx.fillStyle = '#dce8f5'
  ctx.fillText('KAIGAN-DORI AVE.', 202, 152)

  ctx.fillStyle = '#f4f7fb'
  ctx.fillRect(46, 198, 420, 4)

  ctx.font = 'bold 36px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('← 白砂松湾・望海灯台港　　浮波海境 →', 256, 246)
  ctx.font = '24px sans-serif'
  ctx.fillStyle = '#cfe1f5'
  ctx.fillText('NATIONAL ROUTE 134  ·  SHONAN COAST', 256, 282)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeArchSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#3c241b'
  ctx.fillRect(0, 0, 512, 128)
  ctx.strokeStyle = '#f4b6c4'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 496, 112)
  // Decorative sakura blossom accents
  const drawBlossom = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#ffd1dc'
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#e56f8c'
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.25, 0, Math.PI * 2)
    ctx.fill()
  }
  drawBlossom(36, 64, 15)
  drawBlossom(476, 64, 15)

  ctx.fillStyle = '#fff5f7'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 34px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillText('桜海終着駅 · SAKURAMI', 256, 65)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeNoticeBoardTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 384
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f5eedc'
  ctx.fillRect(0, 0, 512, 384)
  ctx.fillStyle = '#254a6b'
  ctx.fillRect(0, 0, 512, 74)
  ctx.strokeStyle = '#6c5138'
  ctx.lineWidth = 10
  ctx.strokeRect(5, 5, 502, 374)

  ctx.fillStyle = '#fff9ee'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 34px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillText('桜海漁港  潮見・案内板', 256, 38)

  ctx.fillStyle = '#2b3944'
  ctx.textAlign = 'left'
  ctx.font = 'bold 24px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillText('本日の潮汐（大潮）', 36, 114)
  ctx.fillStyle = '#1b6f8a'
  ctx.font = '22px monospace'
  ctx.fillText('満潮  06:18 (162cm) / 18:42 (155cm)', 36, 152)
  ctx.fillText('干潮  12:24 ( 38cm) / 00:15 ( 42cm)', 36, 184)

  ctx.fillStyle = '#c85a48'
  ctx.fillRect(36, 212, 440, 3)

  ctx.fillStyle = '#3c3026'
  ctx.font = 'bold 22px "Hiragino Sans", "Noto Sans JP", sans-serif'
  ctx.fillText('■ 朝の鮮魚市：毎朝 6:30〜 望海灯台港', 36, 250)
  ctx.fillText('■ 桜海終着駅 発車：毎時 05 / 20 / 35 / 50', 36, 288)
  ctx.fillText('■ 岸壁では足元・救命具にご注意ください', 36, 326)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeStripeTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 64
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f2bf26'
  ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#1b1d20'
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 32, 0)
    ctx.lineTo(x + 64, 64)
    ctx.lineTo(x + 32, 64)
    ctx.closePath()
    ctx.fill()
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createSK01Surroundings(scene: Scene) {
  const root = new Group()
  root.name = 'SK01 • Kamakura-Kokomae crossing & Shichirigahama surf corner'
  scene.add(root)

  const geos: BufferGeometry[] = []
  const mats: Material[] = []
  const texs: Texture[] = []

  const trackGeo = <T extends BufferGeometry>(g: T): T => { geos.push(g); return g }
  const trackMat = <T extends Material>(m: T): T => { mats.push(m); return m }
  const trackTex = <T extends Texture>(t: T): T => { texs.push(t); return t }

  const haloTex = trackTex(makeHaloTexture())
  const stripeTex = trackTex(makeStripeTexture())
  const signTex = trackTex(makeRoadSignTexture())

  // Shared cached coastal PBR textures (do NOT dispose cached maps on scene teardown)
  const barkMaps = getBarkMaps()
  const cedarMaps = getWoodPlankMaps('warmCedar')
  const weatheredMaps = getWoodPlankMaps('weathered')
  const concreteMaps = getConcreteQuayMaps()
  const kawaraMaps = getKawaraRoofMaps('charcoal')
  const washiMap = getWashiPaperMap()
  const sakuraMap = getSakuraBlossomMap()
  const frondMap = getWeepingSakuraFrondMap()

  const mStripe = trackMat(new MeshStandardMaterial({ map: stripeTex, roughness: 0.55, metalness: 0.1 }))
  const mWhite = trackMat(new MeshStandardMaterial({ color: 0xebeae4, roughness: 0.62, metalness: 0.08 }))
  const mBlue = trackMat(new MeshStandardMaterial({ color: 0x1e6094, roughness: 0.52, metalness: 0.18 }))
  const mSteel = trackMat(new MeshStandardMaterial({ color: 0x5c6670, roughness: 0.42, metalness: 0.72 }))
  const mDarkSteel = trackMat(new MeshStandardMaterial({ color: 0x2a3138, roughness: 0.48, metalness: 0.6 }))
  const mConcrete = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: concreteMaps.map, bumpMap: concreteMaps.bumpMap, bumpScale: 0.04, roughnessMap: concreteMaps.roughnessMap,
    color: 0xd0cec6, roughness: 0.9, metalness: 0.03,
  }), 'solid'))
  const mWetConcrete = trackMat(new MeshStandardMaterial({ color: 0x464a46, roughness: 0.75, metalness: 0.05 }))
  const mAsphalt = trackMat(applySeasonalSurface(new MeshStandardMaterial({ color: 0x3b4046, roughness: 0.94, metalness: 0.02 }), 'solid'))
  const mCedar = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: cedarMaps.map, bumpMap: cedarMaps.bumpMap, bumpScale: 0.025, roughnessMap: cedarMaps.roughnessMap,
    color: 0xe6d2be, roughness: 0.80, metalness: 0.03,
  }), 'solid'))
  const mDarkWood = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: weatheredMaps.map, bumpMap: weatheredMaps.bumpMap, bumpScale: 0.03, roughnessMap: weatheredMaps.roughnessMap,
    color: 0x8d7660, roughness: 0.86, metalness: 0.03,
  }), 'solid'))
  const mKawara = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: kawaraMaps.map, bumpMap: kawaraMaps.bumpMap, bumpScale: 0.04, roughnessMap: kawaraMaps.roughnessMap,
    color: 0xc2c8ce, roughness: 0.72, metalness: 0.12,
  }), 'solid'))
  const mCopper = trackMat(new MeshStandardMaterial({ color: 0xb06b42, roughness: 0.36, metalness: 0.72 }))
  const mRope = trackMat(new MeshStandardMaterial({ color: 0xb99d6e, roughness: 0.95, metalness: 0.0 }))
  const mOrange = trackMat(new MeshStandardMaterial({ color: 0xe6651d, roughness: 0.38, metalness: 0.15 }))
  const mMirror = trackMat(new MeshStandardMaterial({ color: 0xd9e3eb, roughness: 0.08, metalness: 0.96 }))
  const mRedCross = trackMat(new MeshStandardMaterial({ color: 0xc92c25, roughness: 0.5 }))
  const mYellow = trackMat(new MeshStandardMaterial({ color: 0xf2c63b, roughness: 0.65 }))
  const mRedLampA = trackMat(new MeshStandardMaterial({ color: 0x581214, emissive: 0xff281c, emissiveIntensity: 0.05 }))
  const mRedLampB = trackMat(new MeshStandardMaterial({ color: 0x581214, emissive: 0xff281c, emissiveIntensity: 0.05 }))
  const mLampGlobe = trackMat(new MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc668, emissiveIntensity: 0.15 }))
  const mSign = trackMat(new MeshStandardMaterial({ map: signTex, roughness: 0.42, metalness: 0.12 }))

  const addBox = (
    parent: Group,
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    mat: Material,
    ry = 0, rz = 0,
    cast = true,
  ) => {
    const m = new Mesh(trackGeo(new BoxGeometry(w, h, d)), mat)
    m.position.set(x, y, z)
    if (ry) m.rotation.y = ry
    if (rz) m.rotation.z = rz
    m.castShadow = cast
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  // =========================================================================
  // 1. WESTERN COASTAL LEVEL CROSSING (海边踏切 / Fumikiri)
  //    x ∈ [-41.0, -33.5], z ∈ [-4.2, +11.6]
  //    Clear of western harbor boats (x ∈ [-29, -17]) and SK01 (x ∈ [-16, +16]).
  // =========================================================================
  const crossing = new Group()
  crossing.name = 'SK01 • Fumikiri crossing'
  root.add(crossing)

  const cx = -37.2

  // Grounded concrete crossing deck bridging promenade (z=11.6) across rails (z=-1.34)
  // to a compact seaward viewing balcony (z=-4.2) with wet tidal pier foundation.
  addBox(crossing, 6.2, 2.34, 15.8, cx, -1.03, 3.7, mConcrete, 0, 0, false)
  addBox(crossing, 6.28, 0.56, 15.88, cx, -0.35, 3.7, mWetConcrete, 0, 0, false)

  // Asphalt pedestrian/road crossing surface (y = 0.16..0.22, flush below rail head y=0.30)
  addBox(crossing, 5.2, 0.08, 15.4, cx, 0.18, 3.7, mAsphalt, 0, 0, false)
  // Concrete sidewalk edge curbs on east & west sides (kept outside rail track z ∈ [-2.4, -0.2])
  addBox(crossing, 0.52, 0.16, 11.2, cx - 2.86, 0.22, 6.0, mConcrete, 0, 0, false)
  addBox(crossing, 0.52, 0.16, 11.2, cx + 2.86, 0.22, 6.0, mConcrete, 0, 0, false)
  // Timber deck inlay on the seaward viewing balcony (z ∈ [-4.2, -2.8])
  addBox(crossing, 5.6, 0.08, 1.4, cx, 0.20, -3.55, mCedar, 0, 0, false)
  // Balcony safety rail along seaward edge (z = -4.12)
  addBox(crossing, 5.8, 0.08, 0.08, cx, 1.12, -4.12, mWhite)
  addBox(crossing, 5.8, 0.06, 0.06, cx, 0.72, -4.12, mWhite)
  for (let i = 0; i <= 4; i++) {
    addBox(crossing, 0.09, 0.96, 0.09, cx - 2.8 + i * 1.4, 0.68, -4.12, mWhite)
  }

  // Painted crosswalk zebra stripes (inland approach z ∈ [2.0, 4.4])
  for (let i = 0; i < 5; i++) {
    addBox(crossing, 0.52, 0.02, 2.2, cx - 1.84 + i * 0.92, 0.23, 3.2, mWhite, 0, 0, false)
  }
  // Yellow crossing stop line & center dashed lane markings
  addBox(crossing, 4.8, 0.02, 0.22, cx, 0.23, 4.85, mYellow, 0, 0, false)
  for (let i = 0; i < 4; i++) {
    addBox(crossing, 0.18, 0.02, 1.0, cx, 0.23, 6.0 + i * 1.5, mWhite, 0, 0, false)
  }

  // Animated crossing gate pivots & flashing red lamps
  const gatePivots: { pivot: Group; dir: number }[] = []
  const redHalos: Sprite[] = []
  const mRedHalo = trackMat(new SpriteMaterial({
    map: haloTex,
    color: 0xff2c1f,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  }))
  const mWarmHalo = trackMat(new SpriteMaterial({
    map: haloTex,
    color: 0xffc86f,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  }))

  // Twin crossing masts strictly clear of train envelope (z ∈ [-2.6, -0.1]):
  // inland mast at (-39.2, 1.25), seaward mast at (-35.2, -3.55).
  const mastConfigs = [
    { x: -39.2, z: 1.25, faceZ: 1, gateDir: 1 },
    { x: -35.2, z: -3.55, faceZ: -1, gateDir: -1 },
  ]
  const lampGeo = trackGeo(new SphereGeometry(0.115, 12, 8))
  const mastGeo = trackGeo(new CylinderGeometry(0.085, 0.11, 3.85, 10))
  const gateArmGeo = trackGeo(new BoxGeometry(4.0, 0.11, 0.065))

  for (const cfg of mastConfigs) {
    const mastGroup = new Group()
    mastGroup.position.set(cfg.x, 0, cfg.z)
    crossing.add(mastGroup)

    // Concrete foundation plinth
    addBox(mastGroup, 0.52, 0.55, 0.52, 0, 0.26, 0, mConcrete)
    // Striped vertical mast
    const mast = new Mesh(mastGeo, mStripe)
    mast.position.y = 2.08
    mast.castShadow = true
    mastGroup.add(mast)
    // Dark weather cap
    addBox(mastGroup, 0.22, 0.12, 0.22, 0, 4.04, 0, mDarkSteel)

    // Red-and-white X crossbuck (踏切警標)
    const xb = new Group()
    xb.position.set(0, 3.26, cfg.faceZ * 0.13)
    addBox(xb, 1.08, 0.15, 0.04, 0, 0, 0, mWhite, 0, Math.PI / 4)
    addBox(xb, 1.08, 0.15, 0.04, 0, 0, 0, mWhite, 0, -Math.PI / 4)
    addBox(xb, 0.28, 0.13, 0.048, 0.36, 0.36, 0, mRedCross, 0, Math.PI / 4)
    addBox(xb, 0.28, 0.13, 0.048, -0.36, -0.36, 0, mRedCross, 0, Math.PI / 4)
    addBox(xb, 0.28, 0.13, 0.048, -0.36, 0.36, 0, mRedCross, 0, -Math.PI / 4)
    addBox(xb, 0.28, 0.13, 0.048, 0.36, -0.36, 0, mRedCross, 0, -Math.PI / 4)
    mastGroup.add(xb)

    // Alternating flashing red warning lamps
    for (const [idx, sx] of [-0.30, 0.30].entries()) {
      addBox(mastGroup, 0.28, 0.28, 0.18, sx, 2.56, cfg.faceZ * 0.14, mDarkSteel)
      const lens = new Mesh(lampGeo, idx === 0 ? mRedLampA : mRedLampB)
      lens.scale.set(1, 1, 0.45)
      lens.position.set(sx, 2.56, cfg.faceZ * 0.22)
      mastGroup.add(lens)

      const halo = new Sprite(mRedHalo)
      halo.position.set(sx, 2.56, cfg.faceZ * 0.30)
      halo.scale.setScalar(0.95)
      mastGroup.add(halo)
      redHalos.push(halo)
    }

    // Animated striped crossing boom gate pivoted along ±X along the track edge
    // so lowered gates close the pedestrian approach without clipping the train!
    const pivot = new Group()
    pivot.position.set(0, 1.22, cfg.faceZ * 0.14)
    const arm = new Mesh(gateArmGeo, mStripe)
    arm.position.set(cfg.gateDir * 1.98, 0, 0)
    arm.castShadow = true
    pivot.add(arm)
    addBox(pivot, 0.56, 0.22, 0.18, -cfg.gateDir * 0.36, 0, 0, mDarkSteel)
    const tipLamp = new Mesh(lampGeo, mRedLampA)
    tipLamp.scale.setScalar(0.45)
    tipLamp.position.set(cfg.gateDir * 3.85, 0.08, 0)
    pivot.add(tipLamp)
    mastGroup.add(pivot)
    gatePivots.push({ pivot, dir: cfg.gateDir })
  }

  // Japanese orange convex traffic mirror (カーブミラー) at (-34.6, 0, 3.6)
  const mirrorGroup = new Group()
  mirrorGroup.position.set(-34.6, 0.18, 3.6)
  const mirrorPole = new Mesh(trackGeo(new CylinderGeometry(0.048, 0.058, 3.05, 8)), mSteel)
  mirrorPole.position.y = 1.525
  mirrorPole.castShadow = true
  mirrorGroup.add(mirrorPole)
  const mirrorHead = new Group()
  mirrorHead.position.set(-0.22, 2.95, 0)
  mirrorHead.rotation.y = Math.PI * 0.65
  mirrorHead.add(new Mesh(trackGeo(new TorusGeometry(0.36, 0.048, 10, 20)), mOrange))
  const back = new Mesh(trackGeo(new CylinderGeometry(0.36, 0.34, 0.08, 18)), mOrange)
  back.rotation.x = Math.PI / 2
  back.position.z = -0.04
  mirrorHead.add(back)
  const glass = new Mesh(trackGeo(new SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.38)), mMirror)
  glass.rotation.x = Math.PI / 2
  glass.scale.set(1, 0.45, 1)
  glass.position.z = -0.06
  mirrorHead.add(glass)
  mirrorGroup.add(mirrorHead)
  crossing.add(mirrorGroup)

  // Coastal white steel guardrails along east & west crossing approaches
  for (const gx of [-40.0, -34.4]) {
    addBox(crossing, 0.08, 0.09, 8.2, gx, 0.96, 7.2, mWhite)
    addBox(crossing, 0.07, 0.07, 8.2, gx, 0.62, 7.2, mWhite)
    for (let z = 3.2; z <= 11.2; z += 2.0) {
      addBox(crossing, 0.08, 0.88, 0.08, gx, 0.58, z, mWhite)
    }
  }

  // Blue coastal Route 134 signboard at (-40.2, 0, 5.2)
  const signGroup = new Group()
  signGroup.position.set(-40.2, 0.18, 5.2)
  signGroup.rotation.y = 0.22
  for (const sx of [-0.62, 0.62]) {
    const sp = new Mesh(trackGeo(new CylinderGeometry(0.055, 0.065, 3.15, 8)), mSteel)
    sp.position.set(sx, 1.575, 0)
    sp.castShadow = true
    signGroup.add(sp)
  }
  addBox(signGroup, 1.92, 1.18, 0.06, 0, 2.75, 0, mSteel)
  const signFace = new Mesh(trackGeo(new PlaneGeometry(1.86, 1.14)), mSign)
  signFace.position.set(0, 2.75, 0.036)
  signGroup.add(signFace)
  const signBack = new Mesh(trackGeo(new PlaneGeometry(1.86, 1.14)), mSign)
  signBack.position.set(0, 2.75, -0.036)
  signBack.rotation.y = Math.PI
  signGroup.add(signBack)
  crossing.add(signGroup)

  // Warm coastal streetlamp at (-39.6, 0, 8.8) with dusk/night halo
  const lampGroup = new Group()
  lampGroup.position.set(-39.6, 0.18, 8.8)
  const lpPole = new Mesh(trackGeo(new CylinderGeometry(0.05, 0.085, 4.3, 10)), mDarkSteel)
  lpPole.position.y = 2.15
  lpPole.castShadow = true
  lampGroup.add(lpPole)
  addBox(lampGroup, 0.06, 0.06, 0.95, 0, 4.22, -0.45, mDarkSteel)
  const lpGlobe = new Mesh(trackGeo(new SphereGeometry(0.20, 12, 8)), mLampGlobe)
  lpGlobe.position.set(0, 4.02, -0.88)
  lampGroup.add(lpGlobe)
  addBox(lampGroup, 0.42, 0.06, 0.42, 0, 4.24, -0.88, mDarkSteel)
  const lpHalo = new Sprite(mWarmHalo)
  lpHalo.position.set(0, 4.02, -0.88)
  lpHalo.scale.setScalar(2.6)
  lampGroup.add(lpHalo)
  crossing.add(lampGroup)

  // =========================================================================
  // 2. EASTERN SHICHIRIGAHAMA SURF & CAFE CORNER
  //    Directly ON TOP of the existing solid eastern jetty deck:
  //    x ∈ [+26.5, +35.5], z ∈ [+8.8, +12.4], y = 0.60
  //    (east of KeiTruck x ≤ 23.6; water-blocking slab removed!)
  // =========================================================================
  const corner = new Group()
  corner.name = 'SK01 • Shichirigahama surf & cafe corner'
  corner.position.set(0, 0.60, 0)
  root.add(corner)

  // Subtle blue-and-white coastal guardrail framing the jetty edge (z = 8.95)
  for (let i = 0; i <= 3; i++) {
    const x = 27.0 + i * 2.65
    addBox(corner, 0.09, 0.92, 0.09, x, 0.46, 8.95, mBlue)
  }
  addBox(corner, 8.1, 0.07, 0.08, 30.98, 0.88, 8.95, mWhite)
  addBox(corner, 8.1, 0.05, 0.06, 30.98, 0.54, 8.95, mBlue)

  // Wooden surfboard rack + 3 colorful retro longboards (teal, sunset-coral, cream stripes)
  const rack = new Group()
  rack.position.set(28.2, 0.0, 10.65)
  rack.rotation.y = -0.15
  for (const sx of [-0.92, 0.92]) {
    addBox(rack, 0.10, 0.10, 1.12, sx, 0.05, 0, mDarkWood)
    addBox(rack, 0.09, 1.05, 0.09, sx, 0.54, -0.34, mCedar)
    addBox(rack, 0.09, 0.58, 0.09, sx, 0.30, 0.30, mCedar)
    addBox(rack, 0.08, 0.08, 0.68, sx, 0.52, -0.02, mCedar)
  }
  addBox(rack, 1.96, 0.08, 0.08, 0, 0.96, -0.34, mDarkWood)
  addBox(rack, 1.96, 0.08, 0.08, 0, 0.24, 0.26, mDarkWood)

  const boardSpecs = [
    { x: -0.56, body: 0x209ca3, stripe: 0xf6f1e0, tilt: 0.22 },
    { x: 0.0, body: 0xe86b4f, stripe: 0xf2c94c, tilt: 0.25 },
    { x: 0.56, body: 0xf4eee0, stripe: 0x1b4f7a, tilt: 0.20 },
  ]
  const boardGeo = trackGeo(new CylinderGeometry(0.23, 0.21, 2.2, 10))
  boardGeo.scale(1.0, 1.0, 0.16)
  for (const bs of boardSpecs) {
    const bMat = trackMat(new MeshStandardMaterial({ color: bs.body, roughness: 0.26, metalness: 0.08 }))
    const sMat = trackMat(new MeshStandardMaterial({ color: bs.stripe, roughness: 0.28, metalness: 0.06 }))
    const bGroup = new Group()
    bGroup.position.set(bs.x, 1.10, -0.10)
    bGroup.rotation.x = -bs.tilt
    const board = new Mesh(boardGeo, bMat)
    board.castShadow = true
    bGroup.add(board)
    addBox(bGroup, 0.10, 2.08, 0.08, 0, 0, 0, sMat, 0, 0, false)
    addBox(bGroup, 0.03, 0.22, 0.15, 0, -0.90, -0.10, mDarkWood, 0, 0, false)
    rack.add(bGroup)
  }
  corner.add(rack)

  // Retro seaside timber cafe table + 2 benches + striped beach parasol + warm hanging lantern
  const cafe = new Group()
  cafe.position.set(32.5, 0.0, 10.75)
  addBox(cafe, 1.62, 0.08, 0.88, 0, 0.76, 0, mCedar)
  for (const lx of [-0.60, 0.60]) {
    addBox(cafe, 0.09, 0.74, 0.64, lx, 0.37, 0, mDarkWood)
  }
  for (const bz of [-0.84, 0.84]) {
    addBox(cafe, 1.50, 0.07, 0.32, 0, 0.44, bz, mCedar)
    addBox(cafe, 0.08, 0.42, 0.26, -0.56, 0.21, bz, mDarkWood)
    addBox(cafe, 0.08, 0.42, 0.26, 0.56, 0.21, bz, mDarkWood)
  }
  const pPole = new Mesh(trackGeo(new CylinderGeometry(0.035, 0.04, 2.52, 8)), mWhite)
  pPole.position.y = 1.26
  pPole.castShadow = true
  cafe.add(pPole)
  const canopyGeo = trackGeo(new CylinderGeometry(0.04, 1.44, 0.52, 8, 1, true))
  const canopy = new Mesh(
    canopyGeo,
    trackMat(new MeshStandardMaterial({ color: 0x206f9e, roughness: 0.72, side: DoubleSide })),
  )
  canopy.position.y = 2.40
  canopy.castShadow = true
  cafe.add(canopy)
  const canopyWhite = new Mesh(
    trackGeo(new CylinderGeometry(0.045, 1.45, 0.51, 4, 1, true)),
    trackMat(new MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.74, side: DoubleSide })),
  )
  canopyWhite.position.y = 2.40
  cafe.add(canopyWhite)
  const pLantern = new Mesh(trackGeo(new SphereGeometry(0.11, 10, 8)), mLampGlobe)
  pLantern.position.set(0.32, 2.00, 0.22)
  cafe.add(pLantern)
  const pHalo = new Sprite(mWarmHalo)
  pHalo.position.set(0.32, 2.00, 0.22)
  pHalo.scale.setScalar(1.6)
  cafe.add(pHalo)
  corner.add(cafe)

  // Blooming potted coastal hibiscus / hydrangeas on the solid jetty
  const planterCoords: [number, number, number][] = [
    [27.0, 12.0, 0x5d8ce0],
    [30.4, 12.05, 0xe86d8a],
    [34.7, 9.65, 0x7a7be0],
    [34.7, 11.85, 0xe85a6f],
  ]
  const mLeaf = trackMat(new MeshStandardMaterial({ color: 0x3b6e42, roughness: 0.85 }))
  const bushGeo = trackGeo(new SphereGeometry(0.30, 8, 6))
  const bloomGeo = trackGeo(new SphereGeometry(0.11, 7, 5))
  for (const [px, pz, hex] of planterCoords) {
    addBox(corner, 0.74, 0.42, 0.54, px, 0.21, pz, mCedar)
    addBox(corner, 0.80, 0.06, 0.60, px, 0.44, pz, mDarkWood)
    const bMat = trackMat(new MeshStandardMaterial({ color: hex, roughness: 0.7 }))
    for (const ox of [-0.18, 0.18]) {
      const bush = new Mesh(bushGeo, mLeaf)
      bush.position.set(px + ox, 0.56, pz)
      bush.scale.set(0.95, 0.76, 0.95)
      corner.add(bush)
    }
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25
      const bl = new Mesh(bloomGeo, bMat)
      bl.position.set(px + Math.cos(a) * 0.20, 0.70 + (k % 2) * 0.08, pz + Math.sin(a) * 0.15)
      corner.add(bl)
    }
  }

  // =========================================================================
  // 3. WAVE 6: SK01 樱吹雪画廊 · 花筏与枝垂樱
  //    - 420 InstancedMesh floating sakura petal rafts (y=0.03) in west & east calm bays
  //    - 4 smooth-shaded weeping sakura trees (no flat-shaded icosahedra!)
  //    - 10 hexagonal paper bonbori lanterns glowing warmly at dusk/night
  //    - Commemorative wooden arch on eastern jetty (桜海終着駅 · SAKURAMI)
  // =========================================================================
  const gallery = new Group()
  gallery.name = 'SK01 • Sakura blizzard gallery (hanaikada, weeping sakura, bonbori, arch)'
  root.add(gallery)

  // Deterministic PRNG for clean repeatable layout
  let seed = 307357
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  // 3a. 花筏 (Hanaikada): ~420 floating sakura petal clusters on y = 0.03
  const raftCount = 420
  const raftGeo = trackGeo(new CylinderGeometry(0.11, 0.13, 0.016, 7))
  const raftMat = trackMat(new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.02,
    transparent: true,
    opacity: 0.92,
  }))
  const rafts = new InstancedMesh(raftGeo, raftMat, raftCount)
  rafts.name = 'SK01 • Hanaikada petal rafts'
  rafts.receiveShadow = false
  rafts.castShadow = false

  interface RaftData { x: number; z: number; sx: number; sz: number; yaw: number; phase: number; speed: number }
  const raftData: RaftData[] = []
  const petalPalette = [0xffdbe6, 0xfff0f4, 0xf9bfd0, 0xf5a8c0, 0xffe4ec]
  const dummy = new Object3D()
  const tmpColor = new Color()

  // Keep a small clear pocket around the central moored boat hull lines
  const westBoatAvoid = (x: number, z: number) => Math.hypot((x + 23.0) / 3.4, (z - 5.1) / 1.45) < 1.0
  const eastBoatAvoid = (x: number, z: number) => Math.hypot((x - 21.8) / 2.8, (z - 5.2) / 1.4) < 1.0

  for (let i = 0; i < raftCount; i++) {
    const isWest = i < 230
    let rx = 0, rz = 0
    for (let tries = 0; tries < 12; tries++) {
      if (isWest) {
        rx = -28.8 + rand() * 11.4 // x ∈ [-28.8, -17.4]
        rz = 1.65 + rand() * 5.7   // z ∈ [1.65, 7.35]
        if (!westBoatAvoid(rx, rz)) break
      } else {
        rx = 18.2 + rand() * 7.6   // x ∈ [18.2, 25.8]
        rz = 1.65 + rand() * 5.7   // z ∈ [1.65, 7.35]
        if (!eastBoatAvoid(rx, rz)) break
      }
    }
    const sx = 0.65 + rand() * 1.45
    const sz = 0.6 + rand() * 1.35
    const yaw = rand() * Math.PI * 2
    raftData.push({ x: rx, z: rz, sx, sz, yaw, phase: rand() * Math.PI * 2, speed: 0.25 + rand() * 0.45 })
    dummy.position.set(rx, 0.03, rz)
    dummy.rotation.set(0, yaw, 0)
    dummy.scale.set(sx, 1, sz)
    dummy.updateMatrix()
    rafts.setMatrixAt(i, dummy.matrix)
    tmpColor.setHex(petalPalette[i % petalPalette.length])
    rafts.setColorAt(i, tmpColor)
  }
  rafts.instanceMatrix.needsUpdate = true
  if (rafts.instanceColor) rafts.instanceColor.needsUpdate = true
  gallery.add(rafts)

  // 3b. 枝垂樱 (4 smooth-shaded weeping sakura trees with bark maps, blossom crown & alpha-cutout fronds)
  const mBark = trackMat(new MeshStandardMaterial({
    map: barkMaps.map, bumpMap: barkMaps.bumpMap, bumpScale: 0.05, roughnessMap: barkMaps.roughnessMap,
    color: 0xd0bcb0, roughness: 0.92, metalness: 0.02,
  }))
  const mBlossomLight = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: sakuraMap, color: 0xfff0f4, roughness: 0.72, metalness: 0.0,
  }), 'sakura'))
  const mBlossomMid = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: sakuraMap, color: 0xffd2df, roughness: 0.74, metalness: 0.0,
  }), 'sakura'))
  const mBlossomDeep = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: sakuraMap, color: 0xf4adc4, roughness: 0.76, metalness: 0.0,
  }), 'sakura'))
  const mWeepCurtain = trackMat(applySeasonalSurface(new MeshStandardMaterial({
    map: frondMap,
    alphaTest: 0.35,
    color: 0xffe4ec,
    roughness: 0.70,
    side: DoubleSide,
  }), 'sakura'))
  const puffGeo = trackGeo(new SphereGeometry(0.62, 14, 12))
  const curtainGeo = trackGeo(new PlaneGeometry(0.56, 2.15, 2, 5))
  // Gently bow the weeping frond planes outward for natural gravity drape
  const cgPos = curtainGeo.getAttribute('position')
  for (let i = 0; i < cgPos.count; i++) {
    const py = cgPos.getY(i)
    const drop = Math.max(0, 1.075 - py) / 2.15
    cgPos.setZ(i, Math.sin(drop * Math.PI * 0.85) * 0.14)
  }
  curtainGeo.computeVertexNormals()
  const trunkGeo = trackGeo(new CylinderGeometry(0.10, 0.22, 2.75, 10))
  const branchGeo = trackGeo(new CylinderGeometry(0.052, 0.095, 1.85, 8))
  const frondPivots: { obj: Object3D; baseRx: number; phase: number }[] = []

  const buildWeepingSakura = (x: number, y: number, z: number, scale: number, yaw: number) => {
    const t = new Group()
    t.position.set(x, y, z)
    t.rotation.y = yaw
    t.scale.setScalar(scale)

    // Slightly curved gnarled sakura trunk with bark PBR
    const trunk = new Mesh(trunkGeo, mBark)
    trunk.position.set(0.06, 1.32, 0)
    trunk.rotation.z = -0.09
    trunk.castShadow = true
    trunk.receiveShadow = true
    t.add(trunk)

    // Sweeping umbrella limbs
    for (let b = 0; b < 5; b++) {
      const a = (b * Math.PI * 2) / 5 + 0.35
      const br = new Mesh(branchGeo, mBark)
      br.position.set(Math.cos(a) * 0.62, 2.65, Math.sin(a) * 0.62)
      br.rotation.set(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72)
      br.castShadow = true
      t.add(br)
    }

    // Layered smooth-shaded blossom crown puffs with painted sakura texture
    const puffs: [number, number, number, number, Material][] = [
      [0, 3.30, 0, 1.38, mBlossomLight],
      [-0.85, 2.98, 0.35, 1.15, mBlossomMid],
      [0.88, 3.02, -0.32, 1.12, mBlossomLight],
      [0.25, 2.95, 0.88, 1.08, mBlossomDeep],
      [-0.35, 2.92, -0.84, 1.06, mBlossomMid],
      [0.95, 2.75, 0.68, 0.88, mBlossomMid],
      [-0.95, 2.78, -0.58, 0.90, mBlossomLight],
    ]
    for (const [px, py, pz, s, mat] of puffs) {
      const puff = new Mesh(puffGeo, mat)
      puff.position.set(px, py, pz)
      puff.scale.set(s * 1.15, s * 0.74, s * 1.15)
      puff.castShadow = true
      t.add(puff)
    }

    // Cascading alpha-cutout weeping sakura curtains hanging from outer & mid canopy
    for (let c = 0; c < 18; c++) {
      const a = (c / 18) * Math.PI * 2 + (c % 2) * 0.14
      const ring = c % 2 === 0 ? 1.16 : 0.88
      const rad = ring + (c % 3) * 0.16
      const pivot = new Group()
      pivot.position.set(Math.cos(a) * rad, 2.86 - (c % 3) * 0.12, Math.sin(a) * rad)
      pivot.rotation.y = -a + Math.PI / 2
      const cur = new Mesh(curtainGeo, mWeepCurtain)
      cur.position.y = -0.96
      cur.scale.y = 0.78 + (c % 3) * 0.18
      cur.castShadow = false
      pivot.add(cur)
      t.add(pivot)
      frondPivots.push({ obj: pivot, baseRx: 0.06, phase: a * 1.7 + x * 0.3 })
    }
    gallery.add(t)
  }

  // Western coastal promenade (x ∈ [-34, -27], z ∈ [8.8, 12.2])
  buildWeepingSakura(-32.2, 0.25, 10.6, 1.04, 0.4)
  buildWeepingSakura(-28.4, 0.25, 11.4, 0.92, 1.9)
  // Eastern solid jetty (shifted clear of SK01 commemorative arch at x=33.5, z=9.25)
  buildWeepingSakura(26.5, 0.60, 12.15, 0.92, 2.7)
  buildWeepingSakura(36.55, 0.60, 11.35, 0.90, -0.8)

  // 3c. 10 ぼんぼり hexagonal handmade washi paper sakura lanterns
  const mBonboriPaper = trackMat(new MeshStandardMaterial({
    map: washiMap,
    color: 0xfff0f3,
    emissive: 0xffa6b8,
    emissiveIntensity: 0.2,
    roughness: 0.62,
  }))
  const mBonboriHalo = trackMat(new SpriteMaterial({
    map: haloTex,
    color: 0xffb8c2,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  }))
  const bonboriShadeGeo = trackGeo(new CylinderGeometry(0.16, 0.12, 0.34, 6))
  const bonboriCapGeo = trackGeo(new CylinderGeometry(0.05, 0.20, 0.08, 6))
  const bonboriPostGeo = trackGeo(new CylinderGeometry(0.032, 0.044, 1.65, 6))
  const bonboriCoords: [number, number, number][] = [
    // Western coastal promenade (5 lanterns)
    [-33.6, 0.25, 9.1],
    [-31.4, 0.25, 9.1],
    [-29.2, 0.25, 9.1],
    [-27.6, 0.25, 10.2],
    [-33.2, 0.25, 11.9],
    // Eastern solid jetty (5 lanterns)
    [26.6, 0.60, 9.15],
    [29.1, 0.60, 9.15],
    [31.5, 0.60, 9.15],
    [34.2, 0.60, 11.95],
    [35.2, 0.60, 9.2],
  ]
  for (const [bx, by, bz] of bonboriCoords) {
    const post = new Mesh(bonboriPostGeo, mDarkWood)
    post.position.set(bx, by + 0.825, bz)
    post.castShadow = true
    gallery.add(post)

    const shade = new Mesh(bonboriShadeGeo, mBonboriPaper)
    shade.position.set(bx, by + 1.72, bz)
    gallery.add(shade)

    const cap = new Mesh(bonboriCapGeo, mDarkWood)
    cap.position.set(bx, by + 1.92, bz)
    gallery.add(cap)

    const halo = new Sprite(mBonboriHalo)
    halo.position.set(bx, by + 1.72, bz)
    halo.scale.setScalar(1.45)
    gallery.add(halo)
  }

  // 3d. 樱海纪念拱门 on eastern jetty (warm cedar, knee brackets, mini kawara roof, copper ridge, tassels)
  const archTex = trackTex(makeArchSignTexture())
  const mArchSign = trackMat(new MeshStandardMaterial({ map: archTex, roughness: 0.48, metalness: 0.06 }))
  const arch = new Group()
  arch.position.set(33.5, 0.60, 9.25)
  // Twin cedar arch pillars + stone plinth shoes + joinery knee brackets
  for (const sx of [-1.25, 1.25]) {
    addBox(arch, 0.34, 0.16, 0.34, sx, 0.08, 0, mConcrete)
    addBox(arch, 0.26, 0.22, 0.26, sx, 0.24, 0, mDarkSteel)
    addBox(arch, 0.17, 2.75, 0.17, sx, 1.54, 0, mCedar)
    // Joinery diagonal knee bracket + horizontal peg bar
    addBox(arch, 0.08, 0.64, 0.08, sx - Math.sign(sx) * 0.27, 2.48, 0, mDarkWood, 0, Math.sign(sx) * 0.72)
    addBox(arch, 0.06, 0.08, 0.32, sx, 2.66, 0, mDarkWood)
  }
  // Upper double crossbeam & mini double-pitched charcoal kawara roof with copper ridge
  addBox(arch, 3.12, 0.16, 0.22, 0, 2.90, 0, mDarkWood)
  const roofL = new Mesh(trackGeo(new BoxGeometry(3.52, 0.07, 0.56)), mKawara)
  roofL.position.set(0, 3.14, 0.22)
  roofL.rotation.x = 0.36
  roofL.castShadow = true
  arch.add(roofL)
  const roofR = new Mesh(trackGeo(new BoxGeometry(3.52, 0.07, 0.56)), mKawara)
  roofR.position.set(0, 3.14, -0.22)
  roofR.rotation.x = -0.36
  roofR.castShadow = true
  arch.add(roofR)
  // Copper ridge cap + end finials
  addBox(arch, 3.58, 0.09, 0.11, 0, 3.25, 0, mCopper)
  addBox(arch, 0.12, 0.14, 0.16, -1.78, 3.28, 0, mCopper)
  addBox(arch, 0.12, 0.14, 0.16, 1.78, 3.28, 0, mCopper)
  // Dangling sakura tassels under both eaves
  for (const sx of [-1.42, 1.42]) {
    addBox(arch, 0.03, 0.42, 0.03, sx, 2.62, 0.08, mRope)
    const tassel = new Mesh(trackGeo(new SphereGeometry(0.08, 8, 6)), mBlossomMid)
    tassel.position.set(sx, 2.38, 0.08)
    arch.add(tassel)
  }
  // Framed commemorative signboard: 桜海終着駅 · SAKURAMI
  addBox(arch, 2.46, 0.62, 0.08, 0, 2.74, 0.02, mDarkWood)
  const archFront = new Mesh(trackGeo(new PlaneGeometry(2.38, 0.56)), mArchSign)
  archFront.position.set(0, 2.74, 0.065)
  arch.add(archFront)
  const archBack = new Mesh(trackGeo(new PlaneGeometry(2.38, 0.56)), mArchSign)
  archBack.position.set(0, 2.74, -0.025)
  archBack.rotation.y = Math.PI
  arch.add(archBack)
  gallery.add(arch)

  // 3e. SK01 渔港生活化微景观 (strictly in x ∈ [26.5, 37.5] and x ∈ [-39.5, -26.5], z ∈ [8.5, 13.0])
  // Cast-iron mooring bollards + coiled hemp ropes along eastern jetty & western promenade edge
  const bollardCoords: [number, number, number][] = [
    [27.4, 0.60, 8.72],
    [31.8, 0.60, 8.72],
    [-28.0, 0.25, 8.75],
    [-33.0, 0.25, 8.75],
  ]
  const bollardBaseGeo = trackGeo(new CylinderGeometry(0.14, 0.17, 0.12, 10))
  const bollardStemGeo = trackGeo(new CylinderGeometry(0.085, 0.095, 0.34, 10))
  const bollardCapGeo = trackGeo(new CylinderGeometry(0.125, 0.10, 0.08, 10))
  const ropeCoilGeo = trackGeo(new TorusGeometry(0.13, 0.032, 7, 16))
  for (const [bx, by, bz] of bollardCoords) {
    const base = new Mesh(bollardBaseGeo, mDarkSteel)
    base.position.set(bx, by + 0.06, bz)
    gallery.add(base)
    const stem = new Mesh(bollardStemGeo, mDarkSteel)
    stem.position.set(bx, by + 0.26, bz)
    stem.castShadow = true
    gallery.add(stem)
    const cap = new Mesh(bollardCapGeo, mDarkSteel)
    cap.position.set(bx, by + 0.44, bz)
    gallery.add(cap)
    for (let r = 0; r < 2; r++) {
      const coil = new Mesh(ropeCoilGeo, mRope)
      coil.rotation.x = Math.PI / 2
      coil.position.set(bx + 0.02 * r, by + 0.14 + r * 0.055, bz)
      gallery.add(coil)
    }
  }

  // Yellow/white harbor safety edge stripes along eastern jetty edge
  for (let i = 0; i < 6; i++) {
    addBox(gallery, 0.72, 0.015, 0.14, 27.2 + i * 1.48, 0.612, 8.62, i % 2 === 0 ? mYellow : mWhite, 0, 0, false)
  }

  // Wooden harbor noticeboard with glass cover & mini kawara eaves (桜海漁港 潮見・案内板)
  const noticeTex = trackTex(makeNoticeBoardTexture())
  const mNotice = trackMat(new MeshStandardMaterial({ map: noticeTex, roughness: 0.35, metalness: 0.08 }))
  const nb = new Group()
  nb.position.set(-30.2, 0.25, 11.7)
  nb.rotation.y = 0.08
  for (const sx of [-0.62, 0.62]) {
    addBox(nb, 0.11, 1.98, 0.11, sx, 0.99, 0, mDarkWood)
  }
  addBox(nb, 1.38, 1.04, 0.12, 0, 1.38, 0, mCedar)
  const nbFace = new Mesh(trackGeo(new PlaneGeometry(1.24, 0.90)), mNotice)
  nbFace.position.set(0, 1.38, 0.068)
  nb.add(nbFace)
  const nbRoof = new Mesh(trackGeo(new BoxGeometry(1.66, 0.07, 0.46)), mKawara)
  nbRoof.position.set(0, 1.98, 0.04)
  nbRoof.rotation.x = 0.22
  nbRoof.castShadow = true
  nb.add(nbRoof)
  gallery.add(nb)

  // Woven fish basket, folded blue/orange fishing nets, rubber dock boots & terracotta pot
  const mBasket = trackMat(new MeshStandardMaterial({ color: 0xa6814e, roughness: 0.92 }))
  const mNetBlue = trackMat(new MeshStandardMaterial({ color: 0x2a6990, roughness: 0.88 }))
  const mNetOrange = trackMat(new MeshStandardMaterial({ color: 0xd46a34, roughness: 0.86 }))
  const mTerracotta = trackMat(new MeshStandardMaterial({ color: 0xb86443, roughness: 0.82 }))
  const basket = new Mesh(trackGeo(new CylinderGeometry(0.28, 0.21, 0.34, 10)), mBasket)
  basket.position.set(27.5, 0.77, 9.7)
  basket.castShadow = true
  gallery.add(basket)
  addBox(gallery, 0.56, 0.16, 0.44, 27.6, 0.68, 10.22, mNetBlue, 0.28)
  addBox(gallery, 0.42, 0.14, 0.36, 27.95, 0.67, 9.85, mNetOrange, -0.35)
  // Rubber dock boots pair
  for (const bx of [-0.09, 0.09]) {
    addBox(gallery, 0.11, 0.28, 0.11, 28.2 + bx, 0.74, 9.55, mDarkSteel)
    addBox(gallery, 0.11, 0.08, 0.22, 28.2 + bx, 0.64, 9.48, mDarkSteel)
  }
  // Terracotta hydrangea pot
  const pot = new Mesh(trackGeo(new CylinderGeometry(0.24, 0.18, 0.38, 10)), mTerracotta)
  pot.position.set(34.1, 0.79, 10.0)
  pot.castShadow = true
  gallery.add(pot)
  const potLeaf = new Mesh(bushGeo, mLeaf)
  potLeaf.position.set(34.1, 1.08, 10.0)
  potLeaf.scale.setScalar(0.85)
  gallery.add(potLeaf)
  const potBloom = new Mesh(bloomGeo, trackMat(new MeshStandardMaterial({ color: 0x779ce8, roughness: 0.68 })))
  potBloom.position.set(34.1, 1.24, 10.0)
  gallery.add(potBloom)

  // Vintage coastal bicycle leaning against eastern guardrail (x = 30.1, z = 9.25, y = 0.60)
  const bike = new Group()
  bike.position.set(30.1, 0.60, 9.26)
  bike.rotation.x = -0.14
  bike.rotation.y = 0.08
  const wheelGeo = trackGeo(new TorusGeometry(0.29, 0.032, 8, 18))
  for (const wx of [-0.46, 0.46]) {
    const wh = new Mesh(wheelGeo, mDarkSteel)
    wh.position.set(wx, 0.31, 0)
    wh.castShadow = true
    bike.add(wh)
  }
  const mBikePaint = trackMat(new MeshStandardMaterial({ color: 0x3f8f9b, roughness: 0.38, metalness: 0.45 }))
  addBox(bike, 0.88, 0.045, 0.045, 0, 0.56, 0, mBikePaint, 0, 0.12)
  addBox(bike, 0.045, 0.52, 0.045, -0.32, 0.54, 0, mBikePaint, 0, -0.25)
  addBox(bike, 0.045, 0.64, 0.045, 0.34, 0.58, 0, mBikePaint, 0, 0.22)
  addBox(bike, 0.24, 0.06, 0.16, -0.24, 0.80, 0, mDarkWood) // saddle
  addBox(bike, 0.04, 0.04, 0.42, 0.28, 0.88, 0, mSteel)     // handlebar
  addBox(bike, 0.24, 0.20, 0.28, 0.42, 0.78, 0, mBasket)    // woven front basket
  gallery.add(bike)

  // 3f. Wave 9: real Japanese safety / enamel / shop signs (faces +Z locally; rotation.y = PI faces -Z).
  const signs: ReturnType<typeof buildFramedSign>[] = []
  const placeSign = (
    id: PosterId, style: SignStyle, width: number,
    x: number, y: number, z: number, yaw: number,
    postHeight?: number,
  ) => {
    const sign = buildFramedSign({ id, style, width, postHeight })
    sign.group.position.set(x, y, z)
    sign.group.rotation.y = yaw
    gallery.add(sign.group)
    signs.push(sign)
    return sign
  }
  // Railway crossing warning beside the crossing road (faces inland road users, +Z).
  placeSign('safety-fumikiri', 'safetyPost', 0.72, -34.2, 0.30, 6.2, -0.12)
  // Tsunami evacuation guidance on the west promenade (faces the promenade/harbor, -Z).
  placeSign('safety-tsunami-evac', 'safetyPost', 0.78, -26.55, 0.25, 11.6, Math.PI + 0.1)
  // East jetty: harbor caution post at the jetty corner (faces the harbor/plaza, -Z).
  placeSign('safety-harbor-caution', 'safetyPost', 0.80, 31.5, 0.60, 9.45, Math.PI - 0.08)
  // East jetty: weathered cedar back-board carrying two enamel signs (faces -Z).
  addBox(gallery, 0.12, 1.5, 0.12, 28.0, 1.35, 12.3, mDarkWood)
  addBox(gallery, 0.12, 1.5, 0.12, 29.8, 1.35, 12.3, mDarkWood)
  addBox(gallery, 2.0, 1.4, 0.08, 28.9, 1.62, 12.31, mCedar)
  placeSign('enamel-ramune', 'enamel', 0.65, 28.38, 1.62, 12.255, Math.PI)
  placeSign('enamel-tackle', 'enamel', 0.65, 29.47, 1.62, 12.255, Math.PI)
  // Sandwich-board menu beside the cafe parasol, firmly on the jetty deck (y = 0.60).
  placeSign('shop-shirasu-don', 'shopAFrame', 0.62, 30.95, 0.60, 11.3, Math.PI - 0.1)

  let gateAngle = 0

  return {
    update(elapsed: number, run: Service, daylight: number) {
      const night = MathUtils.clamp(1 - daylight, 0, 1)
      const active = run.t < 30 || run.t > 195
      const targetAngle = active ? 0 : Math.PI * 0.47
      gateAngle = MathUtils.lerp(gateAngle, targetAngle, 0.08)

      for (const g of gatePivots) {
        g.pivot.rotation.z = g.dir * gateAngle
      }

      if (active) {
        const blink = Math.floor(elapsed * 3.6) % 2 === 0
        mRedLampA.emissiveIntensity = blink ? 2.6 + 1.2 * night : 0.08
        mRedLampB.emissiveIntensity = blink ? 0.08 : 2.6 + 1.2 * night
        mRedHalo.opacity = 0.25 + 0.55 * night
        redHalos.forEach((s, idx) => {
          s.visible = (idx % 2 === 0) ? blink : !blink
        })
      } else {
        mRedLampA.emissiveIntensity = 0.04
        mRedLampB.emissiveIntensity = 0.04
        mRedHalo.opacity = 0
        redHalos.forEach(s => { s.visible = false })
      }

      mLampGlobe.emissiveIntensity = 0.12 + 2.1 * night
      mWarmHalo.opacity = 0.05 + 0.55 * night
      mBonboriPaper.emissiveIntensity = 0.16 + 1.45 * night
      mBonboriHalo.opacity = 0.05 + 0.48 * night

      // Gentle breeze sway on alpha-cutout weeping sakura curtains
      for (const fp of frondPivots) {
        fp.obj.rotation.x = fp.baseRx + Math.sin(elapsed * 1.15 + fp.phase) * 0.065
        fp.obj.rotation.z = Math.cos(elapsed * 0.92 + fp.phase * 1.3) * 0.045
      }

      // Gentle drifting & rotation for floating hanaikada sakura petal rafts (spring only)
      const springMix = coastalClimateUniforms.uSeasonMix.value.x
      rafts.visible = springMix > 0.08
      if (rafts.visible) {
        for (let i = 0; i < raftCount; i++) {
          const rd = raftData[i]
          const driftX = Math.sin(elapsed * rd.speed + rd.phase) * 0.18
          const driftZ = Math.cos(elapsed * rd.speed * 0.85 + rd.phase) * 0.14
          const bobY = 0.03 + Math.sin(elapsed * 1.15 + rd.phase) * 0.008
          dummy.position.set(rd.x + driftX, bobY, rd.z + driftZ)
          dummy.rotation.set(0, rd.yaw + Math.sin(elapsed * 0.22 + rd.phase) * 0.18, 0)
          dummy.scale.set(rd.sx * Math.min(1, springMix * 1.4), 1, rd.sz * Math.min(1, springMix * 1.4))
          dummy.updateMatrix()
          rafts.setMatrixAt(i, dummy.matrix)
        }
        rafts.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      scene.remove(root)
      for (const s of signs) s.dispose()
      for (const g of geos) g.dispose()
      for (const m of mats) m.dispose()
      for (const t of texs) t.dispose()
    },
  }
}
