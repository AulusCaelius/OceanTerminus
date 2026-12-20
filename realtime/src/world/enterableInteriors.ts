import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Scene,
  type Texture,
} from 'three'
import { getIshigakiStoneMaps, getPlasterMaps, getWoodPlankMaps } from './coastalMaterials'
import { ENTERABLE_ROOMS, worldToRoomLocal, type EnterableRoom } from './enterableSpec'
import { buildFramedSign } from './posterLibrary'

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
  texs: Texture[]
  signs: ReturnType<typeof buildFramedSign>[]
}

function tGeo<T extends BufferGeometry>(d: Disposables, g: T): T {
  d.geos.push(g)
  return g
}
function tMat<T extends Material>(d: Disposables, m: T): T {
  d.mats.push(m)
  return m
}
function tTex<T extends Texture>(d: Disposables, t: T): T {
  d.texs.push(t)
  return t
}

function makeTatamiTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#c8be88'
  g.fillRect(0, 0, 256, 256)
  // Woven igusa reed stripes
  for (let y = 0; y < 256; y += 3) {
    g.fillStyle = y % 6 === 0 ? 'rgba(130,118,62,0.16)' : 'rgba(245,236,185,0.14)'
    g.fillRect(0, y, 256, 2)
  }
  // Indigo cloth border (縁)
  g.strokeStyle = '#1f364a'
  g.lineWidth = 14
  g.strokeRect(7, 7, 242, 242)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeShojiWashiTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#f8efd6'
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#5c3d28'
  g.lineWidth = 8
  for (let i = 0; i <= 4; i++) {
    const p = i * 64
    g.beginPath()
    g.moveTo(p, 0)
    g.lineTo(p, 256)
    g.moveTo(0, p)
    g.lineTo(256, p)
    g.stroke()
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeScrollTexture(glyph: string, accent: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#e7ddc4'
  g.fillRect(0, 0, 128, 256)
  g.strokeStyle = '#6f5c3e'
  g.lineWidth = 8
  g.strokeRect(6, 6, 116, 244)
  g.fillStyle = '#f7f2e4'
  g.fillRect(20, 28, 88, 198)
  g.fillStyle = accent
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 54px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.fillText(glyph, 64, 124)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

interface RoomRig {
  room: EnterableRoom
  leftDoor: Group
  rightDoor: Group
  lastActual: number
  lastChime: number
  pointLight: PointLight
  lampBulbMat: MeshStandardMaterial
}

function addBox(
  parent: Group,
  d: Disposables,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  depth: number,
  mat: Material,
) {
  const m = new Mesh(tGeo(d, new BoxGeometry(w, h, depth)), mat)
  m.position.set(x, y, z)
  m.receiveShadow = true
  parent.add(m)
  return m
}

function buildSlidingLatticeDoor(
  parent: Group,
  d: Disposables,
  w: number,
  h: number,
  frameMat: Material,
  glassMat: Material,
): Group {
  const g = new Group()
  // Outer vertical & horizontal stiles
  addBox(g, d, -w * 0.5 + 0.03, h * 0.5, 0, 0.06, h, 0.045, frameMat)
  addBox(g, d, w * 0.5 - 0.03, h * 0.5, 0, 0.06, h, 0.045, frameMat)
  addBox(g, d, 0, h - 0.04, 0, w, 0.08, 0.045, frameMat)
  // Lower cedar kickboard panel
  addBox(g, d, 0, 0.34, 0, w - 0.08, 0.68, 0.032, frameMat)
  // Clear lightly tinted sliding glass
  const glass = new Mesh(tGeo(d, new PlaneGeometry(w - 0.1, h - 0.78)), glassMat)
  glass.position.set(0, 0.68 + (h - 0.78) * 0.5, 0)
  g.add(glass)
  // Fine horizontal & vertical lattice muntins (格子)
  for (let i = 1; i <= 2; i++) {
    addBox(g, d, -w * 0.5 + (w * i) / 3, 0.68 + (h - 0.78) * 0.5, 0, 0.02, h - 0.78, 0.026, frameMat)
  }
  for (let i = 1; i <= 3; i++) {
    addBox(g, d, 0, 0.68 + ((h - 0.78) * i) / 4, 0, w - 0.08, 0.02, 0.026, frameMat)
  }
  parent.add(g)
  return g
}

export function buildEnterableInteriors(
  scene: Scene,
  onDoorChime?: (roomIndex: number) => void,
): {
  update(
    eye: Vector3,
    walking: boolean,
    daylight: number,
    elapsed: number,
    setRoomDoors?: (t: number[], p?: Vector3) => number[],
  ): void
  dispose(): void
} {
  const d: Disposables = { geos: [], mats: [], texs: [], signs: [] }
  const root = new Group()
  root.name = 'Enterable_Shop_Interiors'
  scene.add(root)

  const warmCedar = getWoodPlankMaps('warmCedar')
  const weatheredWood = getWoodPlankMaps('weathered')
  const yakisugi = getWoodPlankMaps('darkYakisugi')
  const plaster = getPlasterMaps('warmCream')
  const stone = getIshigakiStoneMaps()

  const cedarMat = tMat(
    d,
    new MeshStandardMaterial({ map: warmCedar.map, bumpMap: warmCedar.bumpMap, bumpScale: 0.04, roughness: 0.78 }),
  )
  const darkWoodMat = tMat(
    d,
    new MeshStandardMaterial({ map: yakisugi.map, bumpMap: yakisugi.bumpMap, bumpScale: 0.04, roughness: 0.76 }),
  )
  const floorWoodMat = tMat(
    d,
    new MeshStandardMaterial({ map: weatheredWood.map, bumpMap: weatheredWood.bumpMap, bumpScale: 0.04, roughness: 0.84 }),
  )
  const plasterMat = tMat(
    d,
    new MeshStandardMaterial({ map: plaster.map, bumpMap: plaster.bumpMap, bumpScale: 0.05, roughness: 0.9 }),
  )
  const stoneMat = tMat(
    d,
    new MeshStandardMaterial({ map: stone.map, bumpMap: stone.bumpMap, bumpScale: 0.08, roughness: 0.92 }),
  )
  const tatamiTex = tTex(d, makeTatamiTexture())
  const tatamiMat = tMat(d, new MeshStandardMaterial({ map: tatamiTex, roughness: 0.9 }))
  const shojiTex = tTex(d, makeShojiWashiTexture())
  const shojiMat = tMat(
    d,
    new MeshStandardMaterial({
      map: shojiTex,
      emissiveMap: shojiTex,
      emissive: 0xffd28a,
      emissiveIntensity: 0.25,
      roughness: 0.65,
      transparent: true,
      opacity: 0.92,
      side: DoubleSide,
    }),
  )
  const doorGlassMat = tMat(
    d,
    new MeshStandardMaterial({
      color: 0xdff2f5,
      transparent: true,
      opacity: 0.24,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
      side: DoubleSide,
    }),
  )
  const displayGlassMat = tMat(
    d,
    new MeshStandardMaterial({
      color: 0xeef8fa,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      depthWrite: false,
    }),
  )
  const brassMat = tMat(d, new MeshStandardMaterial({ color: 0xd6a64c, roughness: 0.28, metalness: 0.82 }))
  const velvetRedMat = tMat(d, new MeshStandardMaterial({ color: 0x8f242c, roughness: 0.88 }))
  const indigoMat = tMat(d, new MeshStandardMaterial({ color: 0x1e3c5c, roughness: 0.88 }))
  const ironMat = tMat(d, new MeshStandardMaterial({ color: 0x262c30, roughness: 0.45, metalness: 0.72 }))
  const creamCeramicMat = tMat(d, new MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.35 }))
  const mahoganyMat = tMat(d, new MeshStandardMaterial({ color: 0x42241a, roughness: 0.48 }))

  const rigs: RoomRig[] = []

  for (const room of ENTERABLE_ROOMS) {
    const g = new Group()
    g.name = `Enterable_Room_${room.index}_${room.name}`
    g.position.set(room.x, room.y, room.z)
    g.rotation.y = room.yaw
    root.add(g)

    const hw = room.halfW
    const hd = room.halfD
    const wallH = 2.48
    const doorHW = room.doorHalfW // 0.74
    const doorH = room.doorHeight // 2.15

    // Floor slab (flagstone for room 3 土間 entry, weathered wood for rooms 0..2)
    addBox(g, d, 0, -0.04, 0, room.w, 0.08, room.d, room.index === 3 ? stoneMat : floorWoodMat)
    // Ceiling deck + exposed timber rafters
    addBox(g, d, 0, wallH + 0.05, 0, room.w, 0.1, room.d, darkWoodMat)
    for (let rz = -hd + 0.5; rz <= hd - 0.5; rz += 0.85) {
      addBox(g, d, 0, wallH - 0.06, rz, room.w - 0.1, 0.1, 0.12, cedarMat)
    }

    // Perimeter plaster walls + cedar wainscoting (front wall at lz = -hd, back wall at lz = +hd)
    // Back wall
    addBox(g, d, 0, wallH * 0.5, hd - 0.04, room.w, wallH, 0.08, plasterMat)
    addBox(g, d, 0, 0.42, hd - 0.08, room.w, 0.84, 0.04, cedarMat)
    // Left & right interior walls
    for (const s of [-1, 1]) {
      addBox(g, d, s * (hw - 0.04), wallH * 0.5, 0, 0.08, wallH, room.d, plasterMat)
      addBox(g, d, s * (hw - 0.08), 0.42, 0, 0.04, 0.84, room.d, cedarMat)
    }
    // Front wall flanking 1.48m doorway (lz = -hd)
    const sideWallW = hw - doorHW
    for (const s of [-1, 1]) {
      addBox(g, d, s * (doorHW + sideWallW * 0.5), wallH * 0.5, -hd + 0.04, sideWallW, wallH, 0.1, plasterMat)
      addBox(g, d, s * (doorHW + sideWallW * 0.5), 0.42, -hd + 0.02, sideWallW, 0.84, 0.12, darkWoodMat)
    }
    // Overhead transom header & rail framing doorway
    addBox(g, d, 0, doorH + (wallH - doorH) * 0.5, -hd + 0.04, doorHW * 2 + 0.12, wallH - doorH, 0.1, darkWoodMat)
    addBox(g, d, 0, doorH + 0.03, -hd + 0.09, doorHW * 2 + 1.4, 0.06, 0.07, brassMat)
    // Stone threshold slab
    addBox(g, d, 0, -0.01, -hd - 0.02, doorHW * 2 + 0.24, 0.06, 0.32, stoneMat)

    // Two proximity-sliding wooden lattice glass doors (引き戸)
    const leftDoor = buildSlidingLatticeDoor(g, d, doorHW + 0.02, doorH, darkWoodMat, doorGlassMat)
    leftDoor.position.set(-doorHW * 0.5, 0, -hd + 0.08)
    const rightDoor = buildSlidingLatticeDoor(g, d, doorHW + 0.02, doorH, darkWoodMat, doorGlassMat)
    rightDoor.position.set(doorHW * 0.5, 0, -hd + 0.08)

    // Warm pendant lamp + subtle short-range interior PointLight
    const lampBulbMat = tMat(
      d,
      new MeshStandardMaterial({ color: 0xfff2d2, emissive: 0xffc06a, emissiveIntensity: 0.9, roughness: 0.25 }),
    )
    const cord = new Mesh(tGeo(d, new CylinderGeometry(0.012, 0.012, 0.45, 6)), ironMat)
    cord.position.set(0, wallH - 0.22, 0.2)
    const shade = new Mesh(tGeo(d, new CylinderGeometry(0.09, 0.24, 0.16, 12)), ironMat)
    shade.position.set(0, wallH - 0.46, 0.2)
    const bulb = new Mesh(tGeo(d, new SphereGeometry(0.085, 10, 8)), lampBulbMat)
    bulb.position.set(0, wallH - 0.54, 0.2)
    g.add(cord, shade, bulb)

    const pointLight = new PointLight(0xffcf88, 2.2, 6.5, 2)
    pointLight.position.set(0, wallH - 0.65, 0.25)
    g.add(pointLight)

    // --- Per-room bespoke 3D furnishings (central aisle |lx| < 0.9 always clear!) ---
    if (room.index === 0) {
      // 汐見茶屋: glass wagashi counter on left, raised tatami bench & tea tables on right
      addBox(g, d, -hw + 0.52, 0.45, 0.2, 0.78, 0.9, room.d - 1.4, cedarMat)
      addBox(g, d, -hw + 0.52, 1.06, 0.2, 0.74, 0.34, room.d - 1.5, displayGlassMat)
      // Dango & sakura mochi trays inside glass counter
      for (let t = -1; t <= 1; t++) {
        addBox(g, d, -hw + 0.52, 0.93, 0.2 + t * 0.65, 0.42, 0.03, 0.32, darkWoodMat)
        for (let k = -1; k <= 1; k++) {
          const m = new Mesh(
            tGeo(d, new SphereGeometry(0.048, 8, 6)),
            tMat(d, new MeshStandardMaterial({ color: [0xf7a8c2, 0xfff5e8, 0x73b25a][k + 1], roughness: 0.5 })),
          )
          m.position.set(-hw + 0.52 + k * 0.1, 0.98, 0.2 + t * 0.65)
          g.add(m)
        }
      }
      // Iron kettle (鉄瓶) & register on counter
      const tetsubin = new Mesh(tGeo(d, new SphereGeometry(0.11, 10, 8)), ironMat)
      tetsubin.position.set(-hw + 0.52, 1.32, -0.85)
      g.add(tetsubin)
      addBox(g, d, -hw + 0.52, 1.35, 1.15, 0.32, 0.24, 0.28, brassMat)
      // Raised tatami bench on right + low cedar table & indigo zabuton
      addBox(g, d, hw - 0.65, 0.2, 0.3, 1.08, 0.4, room.d - 1.8, darkWoodMat)
      addBox(g, d, hw - 0.65, 0.42, 0.3, 1.02, 0.06, room.d - 1.9, tatamiMat)
      addBox(g, d, hw - 0.65, 0.66, 0.3, 0.58, 0.05, 1.1, cedarMat)
      for (const sz of [-0.15, 0.75]) {
        addBox(g, d, hw - 0.65, 0.47, sz, 0.42, 0.06, 0.42, indigoMat)
      }
      // Back wall scroll + framed shop-matcha-dango poster
      const scrollTex = tTex(d, makeScrollTexture('茶', '#2d5c42'))
      const scroll = new Mesh(tGeo(d, new PlaneGeometry(0.58, 1.25)), tMat(d, new MeshStandardMaterial({ map: scrollTex, roughness: 0.8 })))
      scroll.position.set(0.45, 1.55, hd - 0.1)
      scroll.rotation.y = Math.PI
      g.add(scroll)
      const sign = buildFramedSign({ id: 'shop-matcha-dango', width: 0.72, style: 'shopBoard' })
      sign.group.position.set(-0.65, 1.48, hd - 0.11)
      sign.group.rotation.y = Math.PI
      g.add(sign.group)
      d.signs.push(sign)
    } else if (room.index === 1) {
      // 波音珈琲: dark mahogany L-shaped bar counter on left, crimson velvet retro booth on right
      addBox(g, d, -hw + 0.52, 0.48, 0.15, 0.76, 0.96, room.d - 1.5, mahoganyMat)
      addBox(g, d, -hw + 0.56, 0.98, 0.15, 0.84, 0.06, room.d - 1.4, cedarMat)
      // Brass siphon brewers & grinder
      for (let s = -1; s <= 1; s += 2) {
        const base = new Mesh(tGeo(d, new CylinderGeometry(0.06, 0.08, 0.34, 10)), brassMat)
        base.position.set(-hw + 0.52, 1.18, s * 0.45)
        g.add(base)
      }
      addBox(g, d, -hw + 0.52, 1.16, 0.95, 0.22, 0.32, 0.22, ironMat)
      // Crimson velvet retro booths + round tables on right
      for (const bz of [-0.45, 0.95]) {
        addBox(g, d, hw - 0.42, 0.36, bz, 0.62, 0.42, 1.1, velvetRedMat)
        addBox(g, d, hw - 0.16, 0.72, bz, 0.16, 0.62, 1.1, velvetRedMat)
        const tbl = new Mesh(tGeo(d, new CylinderGeometry(0.32, 0.32, 0.05, 14)), mahoganyMat)
        tbl.position.set(hw - 0.95, 0.72, bz)
        const leg = new Mesh(tGeo(d, new CylinderGeometry(0.04, 0.08, 0.7, 8)), ironMat)
        leg.position.set(hw - 0.95, 0.35, bz)
        // Coffee cup & custard pudding (プリン)
        const cup = new Mesh(tGeo(d, new CylinderGeometry(0.045, 0.036, 0.06, 10)), creamCeramicMat)
        cup.position.set(hw - 0.92, 0.78, bz - 0.1)
        const pud = new Mesh(
          tGeo(d, new CylinderGeometry(0.032, 0.045, 0.048, 10)),
          tMat(d, new MeshStandardMaterial({ color: 0xf4c860, roughness: 0.3 })),
        )
        pud.position.set(hw - 0.98, 0.77, bz + 0.12)
        g.add(tbl, leg, cup, pud)
      }
      // Back wall pendulum clock & vinyl shelf + poster-island-loop
      addBox(g, d, 0.65, 1.55, hd - 0.12, 0.34, 0.72, 0.14, mahoganyMat)
      const sign = buildFramedSign({ id: 'poster-island-loop', width: 0.72, style: 'shopBoard' })
      sign.group.position.set(-0.55, 1.48, hd - 0.11)
      sign.group.rotation.y = Math.PI
      g.add(sign.group)
      d.signs.push(sign)
    } else if (room.index === 2) {
      // 浜の食堂: open kitchen counter on left with indigo noren, dining benches on right, drink fridge
      addBox(g, d, -hw + 0.54, 0.48, 0.25, 0.78, 0.96, room.d - 1.5, cedarMat)
      for (const sz of [-0.55, 0.25, 1.05]) {
        const stool = new Mesh(tGeo(d, new CylinderGeometry(0.16, 0.16, 0.06, 12)), cedarMat)
        stool.position.set(-hw + 1.12, 0.56, sz)
        const post = new Mesh(tGeo(d, new CylinderGeometry(0.03, 0.035, 0.54, 8)), darkWoodMat)
        post.position.set(-hw + 1.12, 0.27, sz)
        g.add(stool, post)
      }
      // Short indigo noren above kitchen counter
      addBox(g, d, -hw + 0.85, 2.02, 0.25, 0.04, 0.42, 2.6, indigoMat)
      // Donburi bowls on counter
      for (let b = -1; b <= 1; b++) {
        const bowl = new Mesh(tGeo(d, new CylinderGeometry(0.09, 0.055, 0.08, 10)), creamCeramicMat)
        bowl.position.set(-hw + 0.54, 1.0, 0.25 + b * 0.55)
        g.add(bowl)
      }
      // Dining table & benches on right
      addBox(g, d, hw - 0.78, 0.72, 0.15, 0.76, 0.06, 1.85, cedarMat)
      addBox(g, d, hw - 0.78, 0.35, -0.55, 0.12, 0.7, 0.12, darkWoodMat)
      addBox(g, d, hw - 0.78, 0.35, 0.85, 0.12, 0.7, 0.12, darkWoodMat)
      addBox(g, d, hw - 0.3, 0.44, 0.15, 0.34, 0.06, 1.85, cedarMat)
      // Glowing glass drink fridge on back wall right
      const fridgeGlow = tMat(
        d,
        new MeshStandardMaterial({ color: 0xe6f8ff, emissive: 0xbce8f5, emissiveIntensity: 0.45, roughness: 0.2 }),
      )
      addBox(g, d, hw - 0.58, 0.92, hd - 0.36, 0.78, 1.82, 0.58, creamCeramicMat)
      addBox(g, d, hw - 0.58, 1.02, hd - 0.66, 0.64, 1.25, 0.04, fridgeGlow)
      const sign = buildFramedSign({ id: 'shop-shirasu-don', width: 0.74, style: 'shopBoard' })
      sign.group.position.set(-0.35, 1.5, hd - 0.11)
      sign.group.rotation.y = Math.PI
      g.add(sign.group)
      d.signs.push(sign)
    } else {
      // 古民家・菓匠 椿: flagstone 土間 entry + raised tatami parlor (畳の間) + shoji screen + tokonoma + tansu
      addBox(g, d, -hw + 0.5, 0.45, -1.0, 0.74, 0.9, 1.6, cedarMat)
      addBox(g, d, -hw + 0.5, 1.04, -1.0, 0.7, 0.28, 1.52, displayGlassMat)
      // Step beam (框) stepping up +0.18m into tatami living parlor (lz > +0.2)
      addBox(g, d, 0, 0.09, 0.2, room.w, 0.18, 0.16, darkWoodMat)
      addBox(g, d, 0, 0.09, (hd + 0.2) * 0.5, room.w - 0.12, 0.18, hd - 0.2, tatamiMat)
      // Round low chabudai table + tea set + mikan bowl
      const chabu = new Mesh(tGeo(d, new CylinderGeometry(0.46, 0.46, 0.05, 18)), mahoganyMat)
      chabu.position.set(0.15, 0.52, 1.2)
      const pot = new Mesh(tGeo(d, new SphereGeometry(0.08, 10, 8)), ironMat)
      pot.position.set(0.05, 0.59, 1.15)
      const mikan = new Mesh(
        tGeo(d, new SphereGeometry(0.045, 8, 6)),
        tMat(d, new MeshStandardMaterial({ color: 0xf47c22, roughness: 0.5 })),
      )
      mikan.position.set(0.32, 0.58, 1.26)
      g.add(chabu, pot, mikan)
      // Translucent shoji divider screen along left parlor wing
      const screen = new Mesh(tGeo(d, new PlaneGeometry(1.4, 1.85)), shojiMat)
      screen.position.set(-hw + 0.95, 1.1, 0.3)
      g.add(screen)
      // Tokonoma alcove with scroll & celadon vase + sakura twig
      const scrollTex = tTex(d, makeScrollTexture('椿', '#a62c28'))
      const scroll = new Mesh(tGeo(d, new PlaneGeometry(0.62, 1.3)), tMat(d, new MeshStandardMaterial({ map: scrollTex, roughness: 0.8 })))
      scroll.position.set(0.2, 1.48, hd - 0.1)
      scroll.rotation.y = Math.PI
      g.add(scroll)
      const vase = new Mesh(
        tGeo(d, new CylinderGeometry(0.05, 0.09, 0.28, 10)),
        tMat(d, new MeshStandardMaterial({ color: 0x7ca89a, roughness: 0.22 })),
      )
      vase.position.set(0.85, 0.32, hd - 0.38)
      const sakuraBud = new Mesh(
        tGeo(d, new SphereGeometry(0.08, 8, 6)),
        tMat(d, new MeshStandardMaterial({ color: 0xffc6d9, roughness: 0.7 })),
      )
      sakuraBud.position.set(0.85, 0.62, hd - 0.38)
      g.add(vase, sakuraBud)
      // Dark lacquered tansu chest & vintage dial radio on right
      addBox(g, d, hw - 0.45, 0.62, 1.25, 0.52, 0.88, 1.1, mahoganyMat)
      addBox(g, d, hw - 0.45, 1.18, 1.25, 0.34, 0.24, 0.22, darkWoodMat)
    }

    rigs.push({
      room,
      leftDoor,
      rightDoor,
      lastActual: 0,
      lastChime: -99,
      pointLight,
      lampBulbMat,
    })
  }

  function update(
    eye: Vector3,
    walking: boolean,
    daylight: number,
    elapsed: number,
    setRoomDoors?: (t: number[], p?: Vector3) => number[],
  ) {
    const targets = rigs.map(({ room }) => {
      if (!walking) return 0
      const loc = worldToRoomLocal(room, eye.x, eye.y, eye.z)
      const inRoom = Math.abs(loc.u) <= room.halfW + 0.15 && Math.abs(loc.d) <= room.halfD + 0.15
      const doorDist = Math.hypot(loc.u, loc.d - room.halfD)
      return inRoom || doorDist < 2.75 ? 1 : 0
    })

    const actuals = setRoomDoors ? setRoomDoors(targets, eye) : targets
    const night = Math.max(0, Math.min(1, 1 - daylight))

    for (let i = 0; i < rigs.length; i++) {
      const rig = rigs[i]
      const a = actuals[i] ?? targets[i]
      const slide = 0.62 * a
      rig.leftDoor.position.x = -rig.room.doorHalfW * 0.5 - slide
      rig.rightDoor.position.x = rig.room.doorHalfW * 0.5 + slide

      if (rig.lastActual <= 0.15 && a > 0.15 && elapsed - rig.lastChime > 4.0) {
        rig.lastChime = elapsed
        onDoorChime?.(rig.room.index)
      }
      rig.lastActual = a

      rig.pointLight.intensity = 1.4 + night * 2.4
      rig.lampBulbMat.emissiveIntensity = 0.65 + night * 1.4
    }

    for (const s of d.signs) s.updateDaylight(daylight)
  }

  return {
    update,
    dispose: () => {
      scene.remove(root)
      for (const s of d.signs) s.dispose()
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      for (const t of d.texs) t.dispose()
    },
  }
}
