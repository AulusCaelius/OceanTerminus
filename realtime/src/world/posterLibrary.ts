import {
  BoxGeometry, Color, CylinderGeometry, Group, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry,
  type BufferGeometry, type Material, type Texture,
} from 'three'

export type PosterId =
  | 'enamel-ramune' | 'enamel-tackle' | 'enamel-local-miso'
  | 'poster-island-loop' | 'poster-lighthouse-port' | 'poster-hanami-hill'
  | 'shop-shirasu-don' | 'shop-kakigori-beach' | 'shop-asaichi-hamayaki' | 'shop-matcha-dango'
  | 'enamel-railway-pass' | 'safety-yellow-line' | 'safety-harbor-caution' | 'poster-train-manners'
  | 'safety-fumikiri' | 'safety-tsunami-evac'

/** width / height of every poster image. */
export const POSTER_ASPECT: Record<PosterId, number> = {
  'enamel-ramune': 2 / 3,
  'enamel-tackle': 2 / 3,
  'enamel-local-miso': 2 / 3,
  'poster-island-loop': 2 / 3,
  'poster-lighthouse-port': 2 / 3,
  'poster-hanami-hill': 2 / 3,
  'shop-shirasu-don': 2 / 3,
  'shop-kakigori-beach': 2 / 3,
  'shop-asaichi-hamayaki': 2 / 3,
  'shop-matcha-dango': 2 / 3,
  'enamel-railway-pass': 3 / 2,
  'safety-yellow-line': 3 / 2,
  'safety-harbor-caution': 3 / 2,
  'poster-train-manners': 3 / 2,
  'safety-fumikiri': 3 / 4,
  'safety-tsunami-evac': 3 / 4,
}

export type SignStyle = 'enamel' | 'glassCase' | 'safetyPost' | 'shopAFrame' | 'shopBoard'

function posterURL(id: PosterId): string {
  return new URL('./assets/posters/' + id + '.jpg', document.baseURI).href
}

let loader: TextureLoader | undefined
const textures = new Map<PosterId, Texture>()

/** Shared, module-cached poster texture. Never dispose it from a caller. */
export function loadPosterTexture(id: PosterId): Texture {
  const hit = textures.get(id)
  if (hit) return hit
  loader ??= new TextureLoader()
  const tex = loader.load(posterURL(id))
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  textures.set(id, tex)
  return tex
}

/** Paints a poster into a canvas rectangle using centred "cover" cropping (no stretching). */
export function paintPosterIntoPaper(
  ctx: CanvasRenderingContext2D, id: PosterId,
  sx: number, sy: number, w: number, h: number, onReady: () => void,
): void {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    const iw = img.naturalWidth, ih = img.naturalHeight
    if (!iw || !ih) return
    const scale = Math.max(w / iw, h / ih)
    const cw = w / scale, ch = h / scale
    const cx = (iw - cw) / 2, cy = (ih - ch) / 2
    ctx.save()
    ctx.beginPath()
    ctx.rect(sx, sy, w, h)
    ctx.clip()
    ctx.drawImage(img, cx, cy, cw, ch, sx, sy, w, h)
    ctx.restore()
    onReady()
  }
  img.src = posterURL(id)
}

export interface FramedSignOptions {
  id: PosterId
  width: number
  height?: number
  style: SignStyle
  postHeight?: number
  backlit?: boolean
}

export function buildFramedSign(opts: FramedSignOptions) {
  const { id, style } = opts
  const width = opts.width
  const height = opts.height ?? width / POSTER_ASPECT[id]
  const tex = loadPosterTexture(id)
  const group = new Group()
  group.name = `Poster • ${id} • ${style}`

  const geometries: BufferGeometry[] = []
  const materials: Material[] = []
  const geo = <T extends BufferGeometry>(g: T) => { geometries.push(g); return g }
  const mat = <T extends Material>(m: T) => { materials.push(m); return m }
  function add(g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  // Mid-tone matte face avoids over-exposed paper in full sun.
  const face = (rough: number, metal: number) => mat(new MeshStandardMaterial({
    map: tex, roughness: rough, metalness: metal,
  }))
  const frameBox = (w: number, h: number, d: number) => geo(new BoxGeometry(w, h, d))
  const timber = (hex: number, rough = 0.78) => mat(new MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0 }))
  const steel = (hex: number, rough = 0.5, metal = 0.55) => mat(new MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }))

  let glowMat: MeshStandardMaterial | undefined

  if (style === 'enamel') {
    const t = 0.02
    add(geo(new PlaneGeometry(width, height)), face(0.34, 0.14), 0, 0, t / 2 + 0.0008)
    const rim = steel(0x3a332c, 0.62, 0.3)
    const b = Math.min(width, height) * 0.025
    add(frameBox(width + b * 2, b, t + 0.004), rim, 0, height / 2 + b / 2, 0)
    add(frameBox(width + b * 2, b, t + 0.004), rim, 0, -height / 2 - b / 2, 0)
    add(frameBox(b, height, t + 0.004), rim, -width / 2 - b / 2, 0, 0)
    add(frameBox(b, height, t + 0.004), rim, width / 2 + b / 2, 0, 0)
    const back = mat(new MeshStandardMaterial({ color: 0x4a423a, roughness: 0.7, metalness: 0.2 }))
    add(frameBox(width, height, t), back, 0, 0, 0)
    const rivetGeo = geo(new SphereGeometry(Math.min(width, height) * 0.014, 8, 6))
    const rivet = steel(0x8a7a66, 0.4, 0.7)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const r = add(rivetGeo, rivet, sx * (width / 2 - b * 1.6), sy * (height / 2 - b * 1.6), t / 2 + 0.002)
      r.scale.z = 0.5
      r.castShadow = false
    }
  } else if (style === 'glassCase') {
    const depth = 0.09
    const rim = timber(0x3b2c22, 0.6)
    const fw = Math.min(width, height) * 0.06
    add(frameBox(width + fw * 2, height + fw * 2, depth * 0.6), mat(new MeshStandardMaterial({ color: 0x241b16, roughness: 0.75 })), 0, 0, -depth * 0.2)
    const m = mat(new MeshStandardMaterial({
      map: tex, roughness: 0.55, metalness: 0,
      emissive: new Color(0xffffff), emissiveMap: tex,
      emissiveIntensity: opts.backlit === false ? 0 : 0,
    }))
    glowMat = m
    add(geo(new PlaneGeometry(width, height)), m, 0, 0, depth * 0.1)
    add(frameBox(width + fw * 2, fw, depth), rim, 0, height / 2 + fw / 2, 0)
    add(frameBox(width + fw * 2, fw, depth), rim, 0, -height / 2 - fw / 2, 0)
    add(frameBox(fw, height, depth), rim, -width / 2 - fw / 2, 0, 0)
    add(frameBox(fw, height, depth), rim, width / 2 + fw / 2, 0, 0)
    const glass = mat(new MeshStandardMaterial({
      color: 0xd8ecf2, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false,
    }))
    const pane = add(geo(new PlaneGeometry(width, height)), glass, 0, 0, depth * 0.45)
    pane.castShadow = false
  } else if (style === 'safetyPost') {
    const postH = opts.postHeight ?? 1.55
    const pipe = steel(0xa7aeb0, 0.45, 0.65)
    const concrete = mat(new MeshStandardMaterial({ color: 0x9b968c, roughness: 0.9 }))
    const radius = 0.032
    add(geo(new CylinderGeometry(radius, radius, postH + height / 2 + 0.05, 12)), pipe, 0, (postH + height / 2 + 0.05) / 2, -0.035)
    const footH = 0.2
    add(geo(new CylinderGeometry(0.1, 0.13, footH, 14)), concrete, 0, footH / 2, -0.035)
    const t = 0.02
    add(geo(new PlaneGeometry(width, height)), face(0.4, 0.2), 0, postH, t / 2 + 0.0008)
    const b = Math.min(width, height) * 0.02
    const rim = steel(0x6c706f, 0.55, 0.5)
    add(frameBox(width + b * 2, b, t + 0.004), rim, 0, postH + height / 2 + b / 2, 0)
    add(frameBox(width + b * 2, b, t + 0.004), rim, 0, postH - height / 2 - b / 2, 0)
    add(frameBox(b, height, t + 0.004), rim, -width / 2 - b / 2, postH, 0)
    add(frameBox(b, height, t + 0.004), rim, width / 2 + b / 2, postH, 0)
    add(frameBox(width, height, t), mat(new MeshStandardMaterial({ color: 0x777b79, roughness: 0.6, metalness: 0.4 })), 0, postH, 0)
    const clampGeo = geo(new TorusGeometry(radius + 0.004, 0.006, 6, 16))
    for (const dy of [-height * 0.28, height * 0.28]) {
      const c = add(clampGeo, rim, 0, postH + dy, -0.035)
      c.rotation.x = Math.PI / 2
      c.castShadow = false
    }
    for (const dy of [-height * 0.28, height * 0.28]) {
      add(frameBox(radius * 1.2, 0.03, 0.028), rim, 0, postH + dy, -0.012).castShadow = false
    }
  } else if (style === 'shopAFrame') {
    const board = timber(0x8a6a48, 0.78)
    const dark = timber(0x4c3a2b, 0.82)
    const lean = 0.2
    const frameT = 0.035
    const sideW = Math.min(width, height) * 0.05
    const bottom = 0.05
    const h = height
    const inner = new Group()
    inner.position.set(0, bottom, 0)
    inner.rotation.x = -lean
    group.add(inner)
    const part = (g: BufferGeometry, m: Material, x: number, y: number, z: number) => {
      const mesh = new Mesh(g, m)
      mesh.position.set(x, y, z)
      mesh.castShadow = true
      mesh.receiveShadow = true
      inner.add(mesh)
      return mesh
    }
    const slab = frameBox(width + sideW * 2, h + sideW * 2, frameT)
    part(slab, board, 0, h / 2 + sideW, 0)
    const pf = part(geo(new PlaneGeometry(width, h)), face(0.7, 0), 0, h / 2 + sideW, frameT / 2 + 0.001)
    pf.castShadow = false
    const strip = frameBox(width + sideW * 2, sideW * 0.9, frameT + 0.01)
    part(strip, dark, 0, sideW * 0.45, 0)
    part(strip, dark, 0, h + sideW * 1.55, 0)
    const rail = frameBox(sideW, h + sideW * 2, frameT + 0.01)
    part(rail, dark, -width / 2 - sideW / 2, h / 2 + sideW, 0)
    part(rail, dark, width / 2 + sideW / 2, h / 2 + sideW, 0)
    // Rear folding leg.
    const legLen = (h + sideW * 2) / Math.cos(lean * 0.9)
    const leg = new Mesh(frameBox(sideW * 1.1, legLen, frameT), dark)
    leg.position.set(0, bottom + (legLen / 2) * Math.cos(lean * 1.6) * 0.9, -0.28)
    leg.rotation.x = lean * 1.6
    leg.castShadow = true
    group.add(leg)
    // Ground-level feet.
    for (const sx of [-1, 1]) {
      add(frameBox(sideW * 1.4, 0.05, 0.1), dark, sx * (width / 2 + sideW / 2), 0.025, 0.02)
    }
    group.userData.groundY = 0
  } else {
    // shopBoard: cedar-framed menu board
    const fw = Math.min(width, height) * 0.07
    const d = 0.05
    const cedar = timber(0x7a5a3d, 0.65)
    add(frameBox(width + fw * 2, height + fw * 2, d * 0.5), timber(0x3f2f23, 0.8), 0, 0, -d * 0.15)
    add(geo(new PlaneGeometry(width, height)), face(0.65, 0), 0, 0, d * 0.1 + 0.001).castShadow = false
    add(frameBox(width + fw * 2, fw, d), cedar, 0, height / 2 + fw / 2, 0)
    add(frameBox(width + fw * 2, fw, d), cedar, 0, -height / 2 - fw / 2, 0)
    add(frameBox(fw, height, d), cedar, -width / 2 - fw / 2, 0, 0)
    add(frameBox(fw, height, d), cedar, width / 2 + fw / 2, 0, 0)
    const hook = steel(0x3a3a38, 0.5, 0.6)
    for (const sx of [-1, 1]) add(geo(new SphereGeometry(fw * 0.22, 8, 6)), hook, sx * (width / 2 - fw), height / 2 + fw * 0.5, d * 0.55)
  }

  function updateDaylight(daylight: number) {
    if (!glowMat) return
    if (opts.backlit === false) { glowMat.emissiveIntensity = 0; return }
    glowMat.emissiveIntensity = Math.max(0, Math.min(1, 1 - daylight)) * 0.65
  }
  updateDaylight(1)

  return {
    group,
    updateDaylight,
    dispose() {
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
      geometries.length = 0
      materials.length = 0
      group.removeFromParent()
    },
  }
}
