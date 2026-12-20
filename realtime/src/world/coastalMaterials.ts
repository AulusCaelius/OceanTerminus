import {
  CanvasTexture,
  Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector4,
  type DataTexture,
} from 'three'
import { makePatina, randomStream } from './field'

export interface PBRMaps {
  map: CanvasTexture
  bumpMap: CanvasTexture
  roughnessMap: CanvasTexture
}

export type WoodVariant = 'weathered' | 'warmCedar' | 'darkYakisugi' | 'wetDeck'
export type KawaraTint = 'charcoal' | 'terracotta' | 'slateBlue'
export type PlasterTint = 'shikkuiWhite' | 'warmCream' | 'lighthouseWhite'
export type PatinaKind = 'timber' | 'stone' | 'plaster' | 'concrete' | 'kawara' | 'metal'

export interface WorldPatinaOptions {
  roughness?: number
  metalness?: number
  vertexColors?: boolean
  wetHeight?: number
}

const pbrCache = new Map<string, PBRMaps>()
const texCache = new Map<string, CanvasTexture>()
let sharedPatina: DataTexture | null = null

function getSharedPatina(): DataTexture {
  if (!sharedPatina) sharedPatina = makePatina()
  return sharedPatina
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const rr = clampByte(r), gg = clampByte(g), bb = clampByte(b)
  return a >= 1 ? `rgb(${rr},${gg},${bb})` : `rgba(${rr},${gg},${bb},${a.toFixed(3)})`
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isSRGB: boolean,
  clampEdge = false,
): CanvasTexture {
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = isSRGB ? SRGBColorSpace : NoColorSpace
  tex.wrapS = tex.wrapT = clampEdge ? tex.wrapS : RepeatWrapping
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function makeTileableNoise(size: number, freq: number, seed: number): Float32Array {
  const rnd = randomStream(seed)
  const grid = new Float32Array(freq * freq)
  for (let i = 0; i < grid.length; i++) grid[i] = rnd()
  const out = new Float32Array(size * size)
  const ease = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < size; y++) {
    const v = (y / size) * freq
    const iy = Math.floor(v)
    const fy = ease(v - iy)
    const r0 = (iy % freq) * freq
    const r1 = ((iy + 1) % freq) * freq
    for (let x = 0; x < size; x++) {
      const u = (x / size) * freq
      const ix = Math.floor(u)
      const fx = ease(u - ix)
      const c0 = ix % freq
      const c1 = (ix + 1) % freq
      const top = grid[r0 + c0] * (1 - fx) + grid[r0 + c1] * fx
      const bot = grid[r1 + c0] * (1 - fx) + grid[r1 + c1] * fx
      out[y * size + x] = top * (1 - fy) + bot * fy
    }
  }
  return out
}

function paintPBRFromHeight(
  albedoCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
): PBRMaps {
  return {
    map: finalizeTexture(albedoCanvas, true),
    bumpMap: finalizeTexture(bumpCanvas, false),
    roughnessMap: finalizeTexture(roughCanvas, false),
  }
}

/**
 * Tileable coastal wood planks with seams, growth rings, subtle plank tint variation,
 * and nail holes. Bright sunlit watercolor palette matching the seaside scene.
 */
export function getWoodPlankMaps(variant: WoodVariant): PBRMaps {
  const key = `wood:${variant}`
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 512
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)

  const palette: Record<WoodVariant, { base: number; dark: number; roughBase: number; seed: number; planks: number }> = {
    weathered: { base: 0xb7a793, dark: 0x7a6b5b, roughBase: 205, seed: 1101, planks: 8 },
    warmCedar: { base: 0xc28f61, dark: 0x835937, roughBase: 188, seed: 1102, planks: 8 },
    darkYakisugi: { base: 0x52453d, dark: 0x2f2622, roughBase: 214, seed: 1103, planks: 8 },
    wetDeck: { base: 0x8c7762, dark: 0x57483b, roughBase: 118, seed: 1104, planks: 8 },
  }
  const cfg = palette[variant]
  const rnd = randomStream(cfg.seed)
  const [br, bgc, bb] = hexToRgb(cfg.base)
  const [dr, dgc, db] = hexToRgb(cfg.dark)
  const nFine = makeTileableNoise(size, 64, cfg.seed + 13)
  const nBroad = makeTileableNoise(size, 8, cfg.seed + 29)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  const plankCount = cfg.planks
  const plankH = size / plankCount
  const plankTint: number[] = []
  const plankPhase: number[] = []
  const plankOffset: number[] = []
  for (let i = 0; i < plankCount; i++) {
    plankTint.push(0.89 + rnd() * 0.22)
    plankPhase.push(rnd() * Math.PI * 2)
    plankOffset.push(rnd() * size)
  }

  for (let y = 0; y < size; y++) {
    const pIdx = Math.floor(y / plankH)
    const py = y - pIdx * plankH
    const edgeDist = Math.min(py, plankH - 1 - py)
    const seam = edgeDist < 1.8 ? 0 : edgeDist < 3.6 ? (edgeDist - 1.8) / 1.8 : 1
    const tint = plankTint[pIdx]
    const phase = plankPhase[pIdx]
    const endJointX = Math.floor(plankOffset[pIdx])

    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const fine = nFine[idx]
      const broad = nBroad[idx]
      const warp = Math.sin((x / size) * Math.PI * 4 + phase) * 0.14 + (broad - 0.5) * 0.35
      const rings = 0.5 + 0.5 * Math.sin((py / plankH) * Math.PI * 10 + warp * 8 + phase)
      const fiber = 0.5 + 0.5 * Math.sin((y * 1.15 + fine * 3.2) * 0.7)
      const grain = rings * 0.48 + fiber * 0.28 + fine * 0.24

      const jointDist = Math.min(
        Math.abs(x - endJointX),
        size - Math.abs(x - endJointX),
      )
      const endSeam = jointDist < 1.4 ? 0 : jointDist < 2.8 ? (jointDist - 1.4) / 1.4 : 1
      const mask = seam * endSeam

      const mixG = 0.22 + 0.72 * grain
      let r = (dr + (br - dr) * mixG) * tint
      let g = (dgc + (bgc - dgc) * mixG) * tint
      let b = (db + (bb - db) * mixG) * tint

      // Sun-bleached salt highlight on weathered/warm planks
      if (variant === 'weathered' || variant === 'warmCedar') {
        const salt = Math.max(0, broad - 0.56) * 28
        r += salt
        g += salt * 0.96
        b += salt * 0.88
      }

      // Darken seams gently (watercolor groove, not harsh black)
      r = r * (0.42 + 0.58 * mask)
      g = g * (0.40 + 0.60 * mask)
      b = b * (0.39 + 0.61 * mask)

      const bump = clampByte((95 + 120 * grain) * (0.25 + 0.75 * mask))
      let rough = cfg.roughBase + (0.5 - grain) * 34 + (1 - mask) * 35
      if (variant === 'wetDeck') {
        // Subtle damp puddles with lower roughness
        const puddle = Math.max(0, broad - 0.48) * 1.9
        rough -= puddle * 48
        r *= 1 - puddle * 0.14
        g *= 1 - puddle * 0.12
        b *= 1 - puddle * 0.08
      }

      const o = idx * 4
      aImg.data[o] = clampByte(r)
      aImg.data[o + 1] = clampByte(g)
      aImg.data[o + 2] = clampByte(b)
      aImg.data[o + 3] = 255

      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bump
      bImg.data[o + 3] = 255

      const rv = clampByte(rough)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }

  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)

  // Subtle countersunk nail pairs near each plank end joint
  for (let i = 0; i < plankCount; i++) {
    const cy = i * plankH
    const jx = plankOffset[i]
    for (const dx of [-10, 10]) {
      for (const dy of [plankH * 0.28, plankH * 0.72]) {
        const nx = (jx + dx + size) % size
        const ny = cy + dy
        ag.fillStyle = rgbStr(dr * 0.55, dgc * 0.55, db * 0.58, 0.75)
        ag.beginPath()
        ag.arc(nx, ny, 1.9, 0, Math.PI * 2)
        ag.fill()

        bg.fillStyle = 'rgb(42,42,42)'
        bg.beginPath()
        bg.arc(nx, ny, 2.0, 0, Math.PI * 2)
        bg.fill()
      }
    }
  }

  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Japanese staggered coastal stone wall (石垣) with soft mossy mortar joints
 * and warm-cool coastal stone variation.
 */
export function getIshigakiStoneMaps(): PBRMaps {
  const key = 'stone:ishigaki'
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 512
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)
  const rnd = randomStream(2203)
  const nFine = makeTileableNoise(size, 64, 2207)

  // Mortar base (warm grey with a hint of sea moss)
  ag.fillStyle = '#6f7368'
  ag.fillRect(0, 0, size, size)
  bg.fillStyle = '#262626'
  bg.fillRect(0, 0, size, size)
  rg.fillStyle = '#eaeaea'
  rg.fillRect(0, 0, size, size)

  const rows = 6
  const rowH = size / rows
  const hues = [
    [156, 152, 144],
    [139, 142, 138],
    [168, 158, 142],
    [126, 130, 128],
    [150, 145, 136],
  ]

  const drawStone = (x0: number, y0: number, w: number, h: number, seedHue: number[], bevelSeed: number) => {
    const pad = 4
    const sx = x0 + pad
    const sy = y0 + pad
    const sw = w - pad * 2
    const sh = h - pad * 2
    const rad = Math.min(sw, sh) * 0.16

    const trace = (ctx: CanvasRenderingContext2D, ox = 0, oy = 0, inset = 0) => {
      const rx = sx + ox + inset
      const ry = sy + oy + inset
      const rw = Math.max(2, sw - inset * 2)
      const rh = Math.max(2, sh - inset * 2)
      const rr = Math.min(rad, rw * 0.3, rh * 0.3)
      ctx.beginPath()
      ctx.moveTo(rx + rr, ry)
      ctx.lineTo(rx + rw - rr * (0.7 + bevelSeed * 0.5), ry + (bevelSeed - 0.5) * 3)
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr)
      ctx.lineTo(rx + rw - (bevelSeed - 0.5) * 2, ry + rh - rr)
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh)
      ctx.lineTo(rx + rr, ry + rh - (bevelSeed - 0.5) * 2)
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr)
      ctx.lineTo(rx, ry + rr)
      ctx.quadraticCurveTo(rx, ry, rx + rr, ry)
      ctx.closePath()
    }

    const shade = 0.88 + bevelSeed * 0.22
    // Ambient bevel halo in mortar
    trace(ag, 0, 0, -1.5)
    ag.fillStyle = 'rgba(72,78,66,0.45)'
    ag.fill()

    trace(ag)
    ag.fillStyle = rgbStr(seedHue[0] * shade, seedHue[1] * shade, seedHue[2] * shade)
    ag.fill()

    // Upper-left sunlit highlight & lower-right bounce
    const grad = ag.createLinearGradient(sx, sy, sx + sw, sy + sh)
    grad.addColorStop(0, 'rgba(255,248,235,0.16)')
    grad.addColorStop(0.55, 'rgba(255,255,255,0)')
    grad.addColorStop(1, 'rgba(42,50,58,0.18)')
    trace(ag)
    ag.fillStyle = grad
    ag.fill()

    // Subtle moss along lower joints
    if (bevelSeed > 0.42) {
      ag.fillStyle = 'rgba(98,122,82,0.22)'
      ag.beginPath()
      ag.ellipse(sx + sw * (0.25 + bevelSeed * 0.5), sy + sh - 1, sw * 0.28, 6, 0, 0, Math.PI * 2)
      ag.fill()
    }

    trace(bg)
    bg.fillStyle = rgbStr(155 + bevelSeed * 65, 155 + bevelSeed * 65, 155 + bevelSeed * 65)
    bg.fill()
    trace(bg, 0, 0, 5)
    bg.fillStyle = rgbStr(190 + bevelSeed * 45, 190 + bevelSeed * 45, 190 + bevelSeed * 45)
    bg.fill()

    trace(rg)
    const rVal = 190 + bevelSeed * 38
    rg.fillStyle = rgbStr(rVal, rVal, rVal)
    rg.fill()
  }

  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH
    const cols = row % 2 === 0 ? 4 : 5
    const shift = row % 2 === 0 ? 0 : size / cols * 0.45
    const cw = size / cols
    for (let col = -1; col <= cols; col++) {
      const x0 = col * cw + shift
      const hue = hues[Math.floor(rnd() * hues.length)]
      const bSeed = rnd()
      drawStone(x0, y0, cw, rowH, hue, bSeed)
    }
  }

  // Fine mineral grain across stones & mortar
  const aImg = ag.getImageData(0, 0, size, size)
  const bImg = bg.getImageData(0, 0, size, size)
  for (let i = 0; i < size * size; i++) {
    const d = (nFine[i] - 0.5) * 24
    const o = i * 4
    aImg.data[o] = clampByte(aImg.data[o] + d)
    aImg.data[o + 1] = clampByte(aImg.data[o + 1] + d)
    aImg.data[o + 2] = clampByte(aImg.data[o + 2] + d * 0.9)
    bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = clampByte(bImg.data[o] + d * 1.1)
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)

  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Japanese curved clay roof tiles (瓦) with glazed specular ridges and overlap shadows.
 */
export function getKawaraRoofMaps(tint: KawaraTint = 'charcoal'): PBRMaps {
  const key = `kawara:${tint}`
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 512
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)

  const palette: Record<KawaraTint, { base: number; hi: number; lo: number; roughBase: number; seed: number }> = {
    charcoal: { base: 0x454c54, hi: 0x6a7684, lo: 0x292f36, roughBase: 128, seed: 3101 },
    terracotta: { base: 0x9e5944, hi: 0xc27a5d, lo: 0x683526, roughBase: 146, seed: 3102 },
    slateBlue: { base: 0x3b5873, hi: 0x5d82a3, lo: 0x23384c, roughBase: 122, seed: 3103 },
  }
  const cfg = palette[tint]
  const [br, bgc, bb] = hexToRgb(cfg.base)
  const [hr, hgc, hb] = hexToRgb(cfg.hi)
  const [lr, lgc, lb] = hexToRgb(cfg.lo)
  const nFine = makeTileableNoise(size, 32, cfg.seed)
  const nBroad = makeTileableNoise(size, 8, cfg.seed + 7)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  const cols = 10
  const rows = 8
  for (let y = 0; y < size; y++) {
    const v = (y / size) * rows
    const row = Math.floor(v)
    const fy = v - row
    const stagger = (row % 2) * 0.0
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const u = (x / size) * cols + stagger
      const fx = u - Math.floor(u)
      // Curved barrel tile profile
      const arc = Math.sin(fx * Math.PI)
      const groove = Math.pow(arc, 0.55)
      // Overlapping row lip shadow
      const lipShadow = fy < 0.14 ? 0.52 + (fy / 0.14) * 0.48 : 1
      const lipStep = fy < 0.1 ? 0.25 : 0.78 + fy * 0.22
      const noise = (nFine[idx] - 0.5) * 0.14 + (nBroad[idx] - 0.5) * 0.18

      const hMix = Math.max(0, Math.min(1, groove * 0.8 + noise))
      let r = lr + (br - lr) * hMix + (hr - br) * Math.max(0, arc - 0.65) * 1.9
      let g = lgc + (bgc - lgc) * hMix + (hgc - bgc) * Math.max(0, arc - 0.65) * 1.9
      let b = lb + (bb - lb) * hMix + (hb - bb) * Math.max(0, arc - 0.65) * 1.9
      r *= lipShadow
      g *= lipShadow
      b *= lipShadow

      const bump = clampByte((55 + 165 * groove) * lipStep)
      const rough = clampByte(cfg.roughBase - arc * 36 + (1 - lipShadow) * 45 + noise * 32)

      const o = idx * 4
      aImg.data[o] = clampByte(r)
      aImg.data[o + 1] = clampByte(g)
      aImg.data[o + 2] = clampByte(b)
      aImg.data[o + 3] = 255

      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bump
      bImg.data[o + 3] = 255

      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rough
      rImg.data[o + 3] = 255
    }
  }

  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)
  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Hand-troweled lime plaster (漆喰) with coastal aggregate and warm airy bounce.
 */
export function getPlasterMaps(tint: PlasterTint = 'shikkuiWhite'): PBRMaps {
  const key = `plaster:${tint}`
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 256
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)

  const palette: Record<PlasterTint, { base: number; seed: number; roughBase: number }> = {
    shikkuiWhite: { base: 0xf1ece2, seed: 4101, roughBase: 222 },
    warmCream: { base: 0xf0e1c8, seed: 4102, roughBase: 218 },
    lighthouseWhite: { base: 0xf6f7f5, seed: 4103, roughBase: 205 },
  }
  const cfg = palette[tint]
  const [br, bgc, bb] = hexToRgb(cfg.base)
  const nBroad = makeTileableNoise(size, 6, cfg.seed)
  const nMid = makeTileableNoise(size, 18, cfg.seed + 5)
  const nFine = makeTileableNoise(size, 64, cfg.seed + 19)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const trowel = Math.sin((x / size) * Math.PI * 6 + nBroad[idx] * 4.5) * 0.5 + 0.5
      const m = nBroad[idx] * 0.45 + nMid[idx] * 0.35 + nFine[idx] * 0.2
      const delta = (m - 0.5) * 20 + (trowel - 0.5) * 7
      const o = idx * 4
      aImg.data[o] = clampByte(br + delta)
      aImg.data[o + 1] = clampByte(bgc + delta * 0.98)
      aImg.data[o + 2] = clampByte(bb + delta * 0.93)
      aImg.data[o + 3] = 255

      const bv = clampByte(115 + (m - 0.5) * 65 + (trowel - 0.5) * 45)
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bv
      bImg.data[o + 3] = 255

      const rv = clampByte(cfg.roughBase + (nFine[idx] - 0.5) * 26)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)
  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Harbor quay concrete with expansion joints, salt bloom, fine pores, and sea mist stains.
 */
export function getConcreteQuayMaps(): PBRMaps {
  const key = 'concrete:quay'
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 512
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)
  const nBroad = makeTileableNoise(size, 6, 5101)
  const nMid = makeTileableNoise(size, 24, 5107)
  const nFine = makeTileableNoise(size, 64, 5113)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  const grid = 2
  const cell = size / grid
  for (let y = 0; y < size; y++) {
    const jy = Math.min(y % cell, cell - 1 - (y % cell))
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const jx = Math.min(x % cell, cell - 1 - (x % cell))
      const jointDist = Math.min(jx, jy)
      const seam = jointDist < 1.6 ? 0 : jointDist < 3.6 ? (jointDist - 1.6) / 2.0 : 1
      const pit = nFine[idx] > 0.88 ? 0.72 : 1
      const salt = Math.max(0, nBroad[idx] - 0.58) * 38
      const stain = (nMid[idx] - 0.5) * 26 + (nBroad[idx] - 0.5) * 22
      const baseR = 176 + stain + salt
      const baseG = 178 + stain + salt * 0.98
      const baseB = 175 + stain + salt * 0.95
      const factor = (0.58 + 0.42 * seam) * pit

      const o = idx * 4
      aImg.data[o] = clampByte(baseR * factor)
      aImg.data[o + 1] = clampByte(baseG * factor)
      aImg.data[o + 2] = clampByte(baseB * factor)
      aImg.data[o + 3] = 255

      const bv = clampByte((120 + (nMid[idx] - 0.5) * 58 + (nFine[idx] - 0.5) * 42) * (0.28 + 0.72 * seam) * pit)
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bv
      bImg.data[o + 3] = 255

      const rv = clampByte(206 + (nBroad[idx] - 0.5) * 36 + (1 - seam) * 28)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)
  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Sunlit white coastal sand with gentle wind ripples and tiny shell flecks.
 */
export function getBeachSandMaps(): PBRMaps {
  const key = 'sand:beach'
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 256
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)
  const nMid = makeTileableNoise(size, 16, 6101)
  const nFine = makeTileableNoise(size, 64, 6109)
  const rnd = randomStream(6121)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const ripple = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 16 + nMid[idx] * 3.8 + Math.sin((x / size) * Math.PI * 4) * 0.9)
      const sparkle = nFine[idx] > 0.94 ? 22 : 0
      const shade = (ripple - 0.5) * 16 + (nFine[idx] - 0.5) * 12
      const o = idx * 4
      aImg.data[o] = clampByte(236 + shade + sparkle)
      aImg.data[o + 1] = clampByte(226 + shade * 0.96 + sparkle * 0.95)
      aImg.data[o + 2] = clampByte(202 + shade * 0.88 + sparkle * 0.85)
      aImg.data[o + 3] = 255

      const bv = clampByte(80 + ripple * 115 + (nFine[idx] - 0.5) * 32)
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bv
      bImg.data[o + 3] = 255

      const rv = clampByte(228 - sparkle * 1.4 + (ripple - 0.5) * 20)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)

  // Tiny pale shell flecks
  for (let i = 0; i < 65; i++) {
    ag.fillStyle = rnd() > 0.5 ? 'rgba(255,250,242,0.7)' : 'rgba(222,198,176,0.55)'
    ag.beginPath()
    ag.ellipse(rnd() * size, rnd() * size, 1.3 + rnd() * 1.5, 0.7 + rnd() * 0.9, rnd() * Math.PI, 0, Math.PI * 2)
    ag.fill()
  }

  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Stratified coastal granite/basalt rock with crevices and subtle olive sea moss.
 */
export function getCoastalRockMaps(): PBRMaps {
  const key = 'rock:coastal'
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 256
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)
  const nBroad = makeTileableNoise(size, 6, 7103)
  const nMid = makeTileableNoise(size, 20, 7109)
  const nFine = makeTileableNoise(size, 64, 7121)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const strata = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 10 + nBroad[idx] * 5.2)
      const crag = nMid[idx] * 0.5 + nFine[idx] * 0.25 + strata * 0.25
      const moss = Math.max(0, nBroad[idx] - 0.62) * 1.8
      let r = 104 + crag * 62
      let g = 108 + crag * 60
      let b = 112 + crag * 58
      r = r * (1 - moss * 0.35) + 84 * (moss * 0.35)
      g = g * (1 - moss * 0.35) + 112 * (moss * 0.35)
      b = b * (1 - moss * 0.35) + 74 * (moss * 0.35)

      const o = idx * 4
      aImg.data[o] = clampByte(r)
      aImg.data[o + 1] = clampByte(g)
      aImg.data[o + 2] = clampByte(b)
      aImg.data[o + 3] = 255

      const bv = clampByte(45 + crag * 185)
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bv
      bImg.data[o + 3] = 255

      const rv = clampByte(208 - strata * 26 + moss * 34)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)
  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Deeply furrowed bark for Japanese black pines and sakura trunks.
 */
export function getBarkMaps(): PBRMaps {
  const key = 'bark:coastal'
  const hit = pbrCache.get(key)
  if (hit) return hit

  const size = 256
  const [ac, ag] = makeCanvas(size)
  const [bc, bg] = makeCanvas(size)
  const [rc, rg] = makeCanvas(size)
  const nBroad = makeTileableNoise(size, 8, 8101)
  const nFine = makeTileableNoise(size, 64, 8111)

  const aImg = ag.createImageData(size, size)
  const bImg = bg.createImageData(size, size)
  const rImg = rg.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x
      const furrow = 0.5 + 0.5 * Math.sin((x / size) * Math.PI * 24 + nBroad[idx] * 4.5 + Math.sin((y / size) * Math.PI * 6) * 0.9)
      const plate = Math.pow(furrow, 0.72) * (0.65 + 0.35 * Math.sin((y / size) * Math.PI * 14 + nBroad[idx] * 5))
      const val = plate * 0.78 + nFine[idx] * 0.22
      const o = idx * 4
      aImg.data[o] = clampByte(58 + val * 62)
      aImg.data[o + 1] = clampByte(44 + val * 46)
      aImg.data[o + 2] = clampByte(37 + val * 36)
      aImg.data[o + 3] = 255

      const bv = clampByte(30 + val * 200)
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bv
      bImg.data[o + 3] = 255

      const rv = clampByte(226 - val * 24)
      rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rv
      rImg.data[o + 3] = 255
    }
  }
  ag.putImageData(aImg, 0, 0)
  bg.putImageData(bImg, 0, 0)
  rg.putImageData(rImg, 0, 0)
  const maps = paintPBRFromHeight(ac, bc, rc)
  pbrCache.set(key, maps)
  return maps
}

/**
 * Handmade fibrous washi paper texture for lanterns, shoji screens, and bonbori.
 */
export function getWashiPaperMap(): CanvasTexture {
  const key = 'washi:paper'
  const hit = texCache.get(key)
  if (hit) return hit

  const size = 256
  const [canvas, ctx] = makeCanvas(size)
  const rnd = randomStream(9101)
  ctx.fillStyle = '#fbf4e4'
  ctx.fillRect(0, 0, size, size)

  // Soft cloudy paper pulp washes
  for (let i = 0; i < 42; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const r = 18 + rnd() * 38
    const g = ctx.createRadialGradient(x, y, 2, x, y, r)
    g.addColorStop(0, rnd() > 0.5 ? 'rgba(255,250,235,0.22)' : 'rgba(225,208,178,0.14)')
    g.addColorStop(1, 'rgba(255,250,235,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Delicate kozo mulberry fibers
  ctx.lineWidth = 0.9
  for (let i = 0; i < 240; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const len = 8 + rnd() * 24
    const ang = rnd() * Math.PI * 2
    ctx.strokeStyle = rnd() > 0.3 ? 'rgba(255,252,244,0.45)' : 'rgba(202,184,154,0.26)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.3) * len * 0.5,
      y + Math.sin(ang + 0.3) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len,
    )
    ctx.stroke()
  }

  const tex = finalizeTexture(canvas, true)
  texCache.set(key, tex)
  return tex
}

/**
 * Mottled pastel-pink watercolor sakura blossom cluster map for smooth sakura crowns.
 */
export function getSakuraBlossomMap(): CanvasTexture {
  const key = 'sakura:blossom'
  const hit = texCache.get(key)
  if (hit) return hit

  const size = 256
  const [canvas, ctx] = makeCanvas(size)
  const rnd = randomStream(9201)
  ctx.fillStyle = '#f8c6d8'
  ctx.fillRect(0, 0, size, size)

  const tones = ['#fff2f6', '#ffdce9', '#f7b2cb', '#ee97b9', '#ffd1df']
  for (let i = 0; i < 420; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const r = 6 + rnd() * 14
    const col = tones[Math.floor(rnd() * tones.length)]
    ctx.fillStyle = col
    ctx.globalAlpha = 0.38 + rnd() * 0.4
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue
        ctx.beginPath()
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.globalAlpha = 1

  // Tiny warm-rose blossom centers
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rnd() > 0.4 ? 'rgba(220,104,142,0.34)' : 'rgba(255,248,252,0.68)'
    ctx.beginPath()
    ctx.arc(rnd() * size, rnd() * size, 1.4 + rnd() * 2.2, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = finalizeTexture(canvas, true)
  texCache.set(key, tex)
  return tex
}

/**
 * Alpha-cutout cascading weeping sakura frond curtain for soft organic strands
 * (replaces rigid solid vertical pink strips).
 */
export function getWeepingSakuraFrondMap(): CanvasTexture {
  const key = 'sakura:weepingFrond'
  const hit = texCache.get(key)
  if (hit) return hit

  const size = 256
  const [canvas, ctx] = makeCanvas(size)
  const rnd = randomStream(9307)
  ctx.clearRect(0, 0, size, size)

  const strands = 9
  const tones = ['#fff2f7', '#ffdbe8', '#f9bdd3', '#f29fbf', '#ffe6ef']

  for (let s = 0; s < strands; s++) {
    const baseX = (s + 0.5) * (size / strands) + (rnd() - 0.5) * 14
    const len = size * (0.58 + rnd() * 0.38)
    const sway = (rnd() - 0.5) * 20

    // Fine slender twig inside the blossom curtain
    ctx.strokeStyle = 'rgba(116,80,74,0.65)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(baseX, 0)
    ctx.quadraticCurveTo(baseX + sway * 0.5, len * 0.5, baseX + sway, len)
    ctx.stroke()

    const blossoms = 15 + Math.floor(rnd() * 10)
    for (let i = 0; i < blossoms; i++) {
      const t = i / blossoms
      const bx = baseX + sway * t * t + (rnd() - 0.5) * (16 * (1 - t * 0.5))
      const by = t * len + (rnd() - 0.5) * 7
      const r = (4.5 + rnd() * 6.5) * (1 - t * 0.32)
      const col = tones[Math.floor(rnd() * tones.length)]
      ctx.fillStyle = col
      ctx.beginPath()
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + rnd() * 0.5
        ctx.ellipse(bx + Math.cos(a) * r * 0.48, by + Math.sin(a) * r * 0.48, r * 0.55, r * 0.38, a, 0, Math.PI * 2)
      }
      ctx.fill()
      // Soft pink center dot
      ctx.fillStyle = 'rgba(218,98,136,0.48)'
      ctx.beginPath()
      ctx.arc(bx, by, r * 0.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const tex = finalizeTexture(canvas, true, true)
  tex.wrapS = tex.wrapT = RepeatWrapping
  texCache.set(key, tex)
  return tex
}

/**
 * Alpha-cutout Japanese black pine (クロマツ) needle fan cluster card
 * (deep coastal green core to sunlit jade tips, replaces solid sphere crowns).
 */
export function getPineNeedleCardMap(): CanvasTexture {
  const key = 'pine:needleCard'
  const hit = texCache.get(key)
  if (hit) return hit

  const size = 256
  const [canvas, ctx] = makeCanvas(size)
  const rnd = randomStream(9403)
  ctx.clearRect(0, 0, size, size)

  const cx = size * 0.5
  const cy = size * 0.78

  // Subtle woody center twig
  ctx.strokeStyle = 'rgba(84,60,44,0.85)'
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.moveTo(cx, size * 0.94)
  ctx.lineTo(cx, cy - 12)
  ctx.stroke()

  // Layered fan clusters of slender pine needles
  const clusters = [
    { x: cx, y: cy - 30, spread: 1.4, len: 92, count: 95, dark: '#1e4230', tip: '#4f8249' },
    { x: cx - 34, y: cy - 16, spread: 1.25, len: 74, count: 65, dark: '#193929', tip: '#3e6f40' },
    { x: cx + 34, y: cy - 16, spread: 1.25, len: 74, count: 65, dark: '#193929', tip: '#447644' },
    { x: cx - 14, y: cy - 48, spread: 1.15, len: 68, count: 55, dark: '#275237', tip: '#649a52' },
    { x: cx + 14, y: cy - 48, spread: 1.15, len: 68, count: 55, dark: '#275237', tip: '#6aa257' },
  ]

  for (const cl of clusters) {
    for (let i = 0; i < cl.count; i++) {
      const ang = -Math.PI * 0.5 + (rnd() - 0.5) * cl.spread * Math.PI * 0.65
      const length = cl.len * (0.55 + rnd() * 0.5)
      const ex = cl.x + Math.cos(ang) * length
      const ey = cl.y + Math.sin(ang) * length
      const g = ctx.createLinearGradient(cl.x, cl.y, ex, ey)
      g.addColorStop(0, cl.dark)
      g.addColorStop(0.62, '#2e5d3e')
      g.addColorStop(1, cl.tip)
      ctx.strokeStyle = g
      ctx.lineWidth = 2.0 + rnd() * 1.4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cl.x, cl.y)
      ctx.lineTo(ex, ey)
      ctx.stroke()
    }
  }

  const tex = finalizeTexture(canvas, true, true)
  tex.wrapS = tex.wrapT = RepeatWrapping
  texCache.set(key, tex)
  return tex
}

/**
 * Injects world-space waterline wetness shading into any MeshStandardMaterial.
 * Supports both standard Mesh and InstancedMesh via USE_INSTANCING.
 */
export function applyWaterlineWetness(mat: MeshStandardMaterial, wetHeight = 0.45): MeshStandardMaterial {
  const prevCompile = mat.onBeforeCompile
  const prevKey = mat.customProgramCacheKey?.bind(mat)
  const h = wetHeight.toFixed(2)

  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer)
    shader.uniforms.uCmWetHeight = { value: wetHeight }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCmWetWorldPos;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 cmWetPos = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  cmWetPos = instanceMatrix * cmWetPos;
#endif
cmWetPos = modelMatrix * cmWetPos;
vCmWetWorldPos = cmWetPos.xyz;
#include <project_vertex>`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uCmWetHeight;
varying vec3 vCmWetWorldPos;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float cmWetBand = 1.0 - smoothstep(0.0, max(0.05, uCmWetHeight), vCmWetWorldPos.y);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.56, 0.51), cmWetBand * 0.72);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float cmWetRough = 1.0 - smoothstep(0.0, max(0.05, uCmWetHeight), vCmWetWorldPos.y);
roughnessFactor = clamp(roughnessFactor - cmWetRough * 0.38, 0.08, 1.0);`,
      )
  }

  mat.customProgramCacheKey = () => `${prevKey ? prevKey() + '|' : ''}cm-wet-${h}`
  mat.needsUpdate = true
  return mat
}

const PATINA_DEFAULTS: Record<PatinaKind, { roughness: number; metalness: number; code: number }> = {
  timber: { roughness: 0.74, metalness: 0.0, code: 0 },
  stone: { roughness: 0.88, metalness: 0.0, code: 1 },
  plaster: { roughness: 0.86, metalness: 0.0, code: 2 },
  concrete: { roughness: 0.84, metalness: 0.0, code: 3 },
  kawara: { roughness: 0.54, metalness: 0.08, code: 4 },
  metal: { roughness: 0.38, metalness: 0.58, code: 5 },
}

/**
 * Creates a MeshStandardMaterial with world-space triplanar patina sampling from field.ts
 * so UV-less joinery().build() vertex-color geometry receives crisp, unstretched grain,
 * stone texture, salt mist variation, and optional waterline wetness.
 * Safe for both Mesh and InstancedMesh.
 */
export function makeWorldPatinaMaterial(
  kind: PatinaKind,
  baseHex: number,
  opts: WorldPatinaOptions = {},
): MeshStandardMaterial {
  const def = PATINA_DEFAULTS[kind]
  const wetHeight = opts.wetHeight ?? 0
  const mat = new MeshStandardMaterial({
    color: new Color(baseHex),
    roughness: opts.roughness ?? def.roughness,
    metalness: opts.metalness ?? def.metalness,
    vertexColors: opts.vertexColors ?? false,
  })
  const grain = getSharedPatina()
  const wetTag = wetHeight > 0 ? wetHeight.toFixed(2) : '0'

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCmGrain = { value: grain }
    shader.uniforms.uCmKind = { value: def.code }
    shader.uniforms.uCmWetH = { value: wetHeight }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCmPatinaPos;
varying vec3 vCmPatinaNormal;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 cmPPos = vec4( transformed, 1.0 );
vec3 cmPNrm = objectNormal;
#ifdef USE_INSTANCING
  cmPPos = instanceMatrix * cmPPos;
  cmPNrm = mat3( instanceMatrix ) * cmPNrm;
#endif
cmPPos = modelMatrix * cmPPos;
vCmPatinaPos = cmPPos.xyz;
vCmPatinaNormal = normalize( mat3( modelMatrix ) * cmPNrm );
#include <project_vertex>`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uCmGrain;
uniform float uCmKind;
uniform float uCmWetH;
varying vec3 vCmPatinaPos;
varying vec3 vCmPatinaNormal;

vec2 cmFaceUV(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.y > max(a.x, a.z) ? p.xz : vec2(a.x > a.z ? p.z : p.x, p.y);
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec2 cmUv = cmFaceUV(vCmPatinaPos, vCmPatinaNormal);
vec4 cmFine = texture2D(uCmGrain, cmUv * 0.72);
vec4 cmBroad = texture2D(uCmGrain, cmUv * 0.14);
float cmStain = cmBroad.g - 0.5;
float cmDust = cmFine.r - 0.5;
float cmSalt = smoothstep(0.45, 0.85, cmFine.g + cmStain * 0.65);
float cmRghShift = 0.0;

if (uCmKind < 0.5) {
  // Timber grain & warm salt highlight
  float cmRing = texture2D(uCmGrain, cmUv * vec2(0.55, 1.15)).b;
  diffuseColor.rgb *= 1.0 + 0.52 * (cmRing - 0.52) + 0.14 * cmDust + 0.20 * cmStain;
  diffuseColor.rgb += vec3(0.036, 0.024, 0.015) * smoothstep(0.68, 0.96, cmRing) * cmSalt;
  cmRghShift = 0.16 * (cmRing - 0.45);
} else if (uCmKind < 1.5) {
  // Stone aggregate & subtle coastal moss tint near base
  float cmPits = smoothstep(0.64, 0.92, cmFine.a);
  diffuseColor.rgb *= 1.0 + 0.24 * cmDust + 0.18 * cmStain - 0.16 * cmPits;
  cmRghShift = 0.10 * cmDust;
} else if (uCmKind < 2.5) {
  // Sunlit plaster with delicate trowel grain
  diffuseColor.rgb *= 1.0 + 0.12 * cmDust + 0.10 * cmStain - 0.04 * cmSalt;
  cmRghShift = 0.06 * cmDust;
} else if (uCmKind < 3.5) {
  // Concrete quay slabs & subtle sea spray variation
  float cmPits = smoothstep(0.66, 0.92, cmFine.a);
  diffuseColor.rgb *= 1.0 + 0.20 * cmDust + 0.22 * cmStain - 0.17 * cmPits - 0.06 * cmSalt;
  cmRghShift = 0.14 * cmStain;
} else if (uCmKind < 4.5) {
  // Glazed kawara clay tile sheen
  diffuseColor.rgb *= 1.0 + 0.18 * cmStain + 0.10 * cmDust;
  cmRghShift = 0.10 * cmDust;
} else {
  // Brushed coastal metal with subtle mist patina
  diffuseColor.rgb *= 1.0 + 0.08 * cmDust + 0.06 * cmStain;
  cmRghShift = 0.08 * cmStain;
}

float cmWetMask = 0.0;
if (uCmWetH > 0.001) {
  cmWetMask = 1.0 - smoothstep(0.0, uCmWetH, vCmPatinaPos.y + cmStain * 0.06);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.56, 0.50), cmWetMask * 0.72);
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + cmRghShift - cmWetMask * 0.36, 0.06, 1.0);`,
      )
  }

  mat.customProgramCacheKey = () => `cm-patina-${kind}-${wetTag}`
  mat.needsUpdate = true
  return applySeasonalSurface(mat, 'solid')
}

export type SeasonalRole = 'solid' | 'sakura' | 'foliage' | 'ground'

/**
 * Module-level shared climate uniforms read by every material wrapped in
 * `applySeasonalSurface()` (and all `makeWorldPatinaMaterial()` materials).
 */
export const coastalClimateUniforms = {
  uSeasonMix: { value: new Vector4(1, 0, 0, 0) }, // spring, summer, autumn, winter
  uWetness: { value: 0 },
  uSnow: { value: 0 },
}

export function syncCoastalClimate(env: {
  seasonMix: Vector4
  wetness: number
  snow: number
}): void {
  coastalClimateUniforms.uSeasonMix.value.copy(env.seasonMix)
  coastalClimateUniforms.uWetness.value = env.wetness
  coastalClimateUniforms.uSnow.value = env.snow
}

/**
 * Injects smooth seasonal tinting (sakura -> green -> crimson/gold -> frost),
 * rain wetness darkening/sheen, and upward-facing snow accumulation above sea level.
 * Supports both Mesh and InstancedMesh via USE_INSTANCING.
 */
export function applySeasonalSurface(
  mat: MeshStandardMaterial,
  role: SeasonalRole,
): MeshStandardMaterial {
  const prevCompile = mat.onBeforeCompile
  const prevKey = mat.customProgramCacheKey?.bind(mat)
  const roleCode = role === 'sakura' ? 1 : role === 'foliage' ? 2 : role === 'ground' ? 3 : 0

  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer)
    shader.uniforms.uSeasMix = coastalClimateUniforms.uSeasonMix
    shader.uniforms.uSeasWet = coastalClimateUniforms.uWetness
    shader.uniforms.uSeasSnow = coastalClimateUniforms.uSnow
    shader.uniforms.uSeasRole = { value: roleCode }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vSeasPos;
varying vec3 vSeasN;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 seasPos4 = vec4( transformed, 1.0 );
vec3 seasNrm3 = objectNormal;
#ifdef USE_INSTANCING
  seasPos4 = instanceMatrix * seasPos4;
  seasNrm3 = mat3( instanceMatrix ) * seasNrm3;
#endif
seasPos4 = modelMatrix * seasPos4;
vSeasPos = seasPos4.xyz;
vSeasN = normalize( mat3( modelMatrix ) * seasNrm3 );
#include <project_vertex>`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec4 uSeasMix;
uniform float uSeasWet;
uniform float uSeasSnow;
uniform float uSeasRole;
varying vec3 vSeasPos;
varying vec3 vSeasN;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float seasUp = clamp(normalize(vSeasN).y, 0.0, 1.0);
float seasHash = 0.5 + 0.5 * sin(vSeasPos.x * 0.19 + vSeasPos.z * 0.23 + vSeasPos.y * 0.11);
float seasAbove = smoothstep(0.35, 0.85, vSeasPos.y);
float seasSnowMask = 0.0;

if (uSeasRole > 0.5 && uSeasRole < 1.5) {
  // Sakura: spring pink -> summer hazakura green -> autumn crimson/amber -> winter frost/snow
  vec3 sumCol = vec3(0.28, 0.55, 0.27) * (0.85 + 0.3 * seasHash);
  vec3 autCol = mix(vec3(0.84, 0.25, 0.16), vec3(0.92, 0.62, 0.18), seasHash);
  vec3 winCol = vec3(0.80, 0.83, 0.88);
  vec3 target = diffuseColor.rgb * uSeasMix.x + sumCol * uSeasMix.y + autCol * uSeasMix.z + winCol * uSeasMix.w;
  diffuseColor.rgb = mix(diffuseColor.rgb, target, clamp(uSeasMix.y + uSeasMix.z + uSeasMix.w, 0.0, 1.0));
  seasSnowMask = smoothstep(0.28, 0.78, seasUp) * uSeasSnow * seasAbove;
} else if (uSeasRole > 1.5 && uSeasRole < 2.5) {
  // Foliage (pines / bamboo / shrubs): lush summer, patchy autumn warmth, frosty winter snow
  vec3 sumCol = diffuseColor.rgb * vec3(0.92, 1.12, 0.88);
  vec3 autPatch = mix(diffuseColor.rgb * vec3(1.02, 0.96, 0.78), vec3(0.80, 0.34, 0.16), smoothstep(0.55, 0.9, seasHash));
  vec3 target = diffuseColor.rgb * uSeasMix.x + sumCol * uSeasMix.y + autPatch * uSeasMix.z + diffuseColor.rgb * vec3(0.9, 0.95, 1.02) * uSeasMix.w;
  diffuseColor.rgb = mix(diffuseColor.rgb, target, clamp(uSeasMix.y + uSeasMix.z * 0.65 + uSeasMix.w * 0.4, 0.0, 1.0));
  seasSnowMask = smoothstep(0.32, 0.80, seasUp) * uSeasSnow * seasAbove;
} else {
  // Solid / Ground: rain darkening & upward snow blanket
  diffuseColor.rgb *= 1.0 - 0.16 * uSeasWet;
  if (uSeasRole > 2.5) {
    // Ground warms slightly in autumn
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 0.96, 0.82), uSeasMix.z * 0.5);
  }
  seasSnowMask = smoothstep(0.42, 0.82, seasUp + (seasHash - 0.5) * 0.25) * uSeasSnow * seasAbove;
}

diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.97), clamp(seasSnowMask, 0.0, 0.92));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float seasWetUp = clamp(normalize(vSeasN).y, 0.0, 1.0);
roughnessFactor = mix(roughnessFactor, 0.18, uSeasWet * seasWetUp * 0.68);
roughnessFactor = mix(roughnessFactor, 0.92, clamp(seasSnowMask, 0.0, 0.9));`,
      )
  }

  mat.customProgramCacheKey = () => `${prevKey ? prevKey() + '|' : ''}cm-seas-${role}`
  mat.needsUpdate = true
  return mat
}
