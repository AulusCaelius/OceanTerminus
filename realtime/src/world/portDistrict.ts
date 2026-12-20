import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
  type Texture,
} from 'three'
import { joinery } from './kit'
import { stations } from './loopRoute'
import { buildFramedSign, type PosterId, type SignStyle } from './posterLibrary'
import {
  applySeasonalSurface,
  applyWaterlineWetness,
  getConcreteQuayMaps,
  getKawaraRoofMaps,
  getPlasterMaps,
  getWoodPlankMaps,
} from './coastalMaterials'

export interface PortDistrictController {
  group: Group
  update(elapsed: number, daylight: number, cameraPos: Vector3): void
  dispose(): void
}

interface Disposables {
  geos: BufferGeometry[]
  mats: Material[]
  texs: Texture[]
}

interface LampEntry {
  bulbMat: MeshStandardMaterial
  halo: Sprite
  baseScale: number
  baseIntensity: number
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

// ---------------------------------------------------------------------------
// Procedural Canvas Textures
// ---------------------------------------------------------------------------

function makeFlagstoneQuayTexture(): CanvasTexture {
  const w = 1024
  const h = 512
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const rand = seededRand(40219)

  // Mortar base
  g.fillStyle = '#7f837d'
  g.fillRect(0, 0, w, h)

  // Flagstone courses
  const rows = 14
  const rowH = h / rows
  const palette = ['#b7b4aa', '#c2beb2', '#aba9a1', '#b4afa4', '#c7c1b4', '#a5a7a2']
  for (let r = 0; r < rows; r++) {
    const cols = 16 + (r % 2)
    let x = -(r % 2) * (w / cols) * 0.45
    while (x < w) {
      const cw = (w / cols) * (0.78 + rand() * 0.44)
      g.fillStyle = palette[Math.floor(rand() * palette.length)]
      const pad = 2.2
      g.fillRect(x + pad, r * rowH + pad, cw - pad * 2, rowH - pad * 2)

      // Subtle mineral speckle & wear
      if (rand() > 0.35) {
        g.fillStyle = rand() > 0.5 ? 'rgba(255,250,238,0.12)' : 'rgba(65,68,62,0.10)'
        g.fillRect(x + pad + 2, r * rowH + pad + 2, cw * 0.55, rowH * 0.45)
      }
      x += cw
    }
  }

  // Drainage grates
  g.fillStyle = '#383f44'
  for (const gx of [180, 512, 844]) {
    g.fillRect(gx - 22, 415, 44, 16)
    g.fillStyle = '#5c6469'
    for (let s = 0; s < 5; s++) {
      g.fillRect(gx - 18 + s * 8, 417, 4, 12)
    }
    g.fillStyle = '#383f44'
  }

  // Painted yellow boarding/loading line near seaward edge
  g.fillStyle = 'rgba(235, 192, 86, 0.72)'
  g.fillRect(48, 448, w - 96, 8)
  g.fillStyle = 'rgba(244, 240, 224, 0.52)'
  for (let dx = 72; dx < w - 96; dx += 64) {
    g.fillRect(dx, 464, 34, 5)
  }

  // Subtle salt haze / moss stains near edges
  const grad = g.createLinearGradient(0, h * 0.72, 0, h)
  grad.addColorStop(0, 'rgba(62,74,66,0)')
  grad.addColorStop(1, 'rgba(46,56,48,0.34)')
  g.fillStyle = grad
  g.fillRect(0, h * 0.72, w, h * 0.28)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

function makeSeawallStoneTexture(): CanvasTexture {
  const w = 512
  const h = 256
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const rand = seededRand(99123)

  g.fillStyle = '#484e4a'
  g.fillRect(0, 0, w, h)

  const rows = 6
  const rowH = h / rows
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 32
    const isWet = r >= 4
    while (x < w) {
      const cw = 54 + rand() * 34
      const v = isWet ? 70 + rand() * 24 : 118 + rand() * 38
      g.fillStyle = `rgb(${Math.round(v * 0.96)},${Math.round(v)},${Math.round(v * 0.94)})`
      g.fillRect(x + 2, r * rowH + 2, cw - 4, rowH - 4)
      x += cw
    }
  }

  // Wet tidal darkening gradient on lower apron
  const wet = g.createLinearGradient(0, h * 0.48, 0, h)
  wet.addColorStop(0, 'rgba(28,38,34,0)')
  wet.addColorStop(0.55, 'rgba(24,36,30,0.42)')
  wet.addColorStop(1, 'rgba(18,28,22,0.75)')
  g.fillStyle = wet
  g.fillRect(0, h * 0.48, w, h * 0.52)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
  return tex
}

function makeClapboardTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#f2ede0'
  g.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 16) {
    g.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(218,210,192,0.18)'
    g.fillRect(0, y, 256, 14)
    g.fillStyle = 'rgba(120,112,98,0.28)'
    g.fillRect(0, y + 14, 256, 2)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  return tex
}

function makeFerryHullTextTexture(): CanvasTexture {
  const w = 1024
  const h = 192
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.clearRect(0, 0, w, h)

  g.fillStyle = '#f4f6f0'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 92px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","Songti SC",serif'
  g.fillText('碧 風 丸', 512, 74)

  g.fillStyle = '#9fe2ee'
  g.font = 'bold 34px Georgia, serif'
  g.fillText('H E K I F U   M A R U', 512, 142)

  // Maritime emblem dots
  g.fillStyle = '#f2b857'
  g.beginPath()
  g.arc(210, 74, 14, 0, Math.PI * 2)
  g.arc(814, 74, 14, 0, Math.PI * 2)
  g.fill()

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeKioskSignTexture(): CanvasTexture {
  const w = 1024
  const h = 240
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!

  g.fillStyle = '#134c60'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#eacda2'
  g.lineWidth = 7
  g.strokeRect(10, 10, w - 20, h - 20)

  // Coastal sun & wave crest emblem
  g.fillStyle = '#fff6d5'
  g.beginPath()
  g.arc(108, 120, 72, 0, Math.PI * 2)
  g.fill()
  g.save()
  g.beginPath()
  g.arc(108, 120, 62, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = '#8fdbca'
  g.fillRect(40, 48, 136, 136)
  g.fillStyle = '#e85a3a'
  g.beginPath()
  g.arc(108, 106, 36, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#126d82'
  g.fillRect(40, 134, 136, 56)
  g.fillStyle = '#fff6d5'
  g.fillRect(40, 130, 136, 7)
  g.restore()

  g.fillStyle = '#fff6d5'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 112px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif'
  g.fillText('海 風 茶 屋', 515, 118)

  g.fillStyle = '#ffe397'
  g.fillRect(862, 36, 3, 168)
  g.font = 'bold 38px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('粗', 930, 68)
  g.fillText('点', 930, 120)
  g.fillText('心', 930, 172)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeIceFlagTexture(): CanvasTexture {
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
  g.fillStyle = '#e03e2f'
  g.font = 'bold 172px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('氷', 128, 196)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeVendingMachineTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#f8f6ee'
  g.fillRect(0, 0, 256, 384)
  g.fillStyle = '#1c7da5'
  g.fillRect(0, 0, 256, 48)
  g.fillStyle = '#ffffff'
  g.font = 'bold 26px sans-serif'
  g.textAlign = 'center'
  g.fillText('つめたい飲物', 128, 33)

  const canColors = ['#e04c3a', '#1d88b5', '#42a367', '#f0a838', '#335c85', '#f2e8d2']
  for (let row = 0; row < 3; row++) {
    const y = 76 + row * 88
    g.fillStyle = '#dce6e9'
    g.fillRect(14, y - 6, 228, 70)
    for (let col = 0; col < 5; col++) {
      const x = 24 + col * 42
      g.fillStyle = canColors[(row * 5 + col) % canColors.length]
      g.fillRect(x, y + 6, 28, 44)
      g.fillStyle = 'rgba(255,255,255,0.45)'
      g.fillRect(x + 4, y + 12, 8, 30)
      g.fillStyle = row === 2 ? '#e04c3a' : '#2681bd'
      g.fillRect(x, y + 54, 28, 6)
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeBrassPlaqueTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#8b6f38'
  g.fillRect(0, 0, 512, 256)
  g.strokeStyle = '#d9bc7a'
  g.lineWidth = 8
  g.strokeRect(12, 12, 488, 232)
  g.fillStyle = '#2f2412'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 64px "Yu Mincho","Hiragino Mincho ProN",serif'
  g.fillText('望海灯台', 256, 102)
  g.font = 'bold 28px Georgia, serif'
  g.fillText('BOKAI LIGHTHOUSE · EST. 1912', 256, 178)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeSignpostTexture(label: string, sub: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#f2e8d2'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#184457'
  g.lineWidth = 8
  g.strokeRect(4, 4, 504, 120)
  g.fillStyle = '#184457'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 46px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText(label, 256, 48)
  g.fillStyle = '#c84b31'
  g.font = 'bold 24px Georgia, serif'
  g.fillText(sub, 256, 94)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeTairyoFlagTexture(variant: number): CanvasTexture {
  const w = 512
  const h = 320
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!

  const bg = variant % 2 === 0 ? '#114b7a' : '#b83226'
  const accent = variant % 2 === 0 ? '#f2c14e' : '#1b7da5'
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)

  // Border frame
  g.strokeStyle = '#fff5d6'
  g.lineWidth = 14
  g.strokeRect(10, 10, w - 20, h - 20)
  g.strokeStyle = accent
  g.lineWidth = 6
  g.strokeRect(22, 22, w - 44, h - 44)

  // Rising sun rays
  g.save()
  g.beginPath()
  g.rect(24, 24, w - 48, h - 48)
  g.clip()
  g.fillStyle = variant % 2 === 0 ? '#e0422e' : '#f4c542'
  g.beginPath()
  g.arc(140, 155, 78, 0, Math.PI * 2)
  g.fill()
  // Dynamic ocean wave bands
  g.fillStyle = '#f8f6ee'
  for (let r = 0; r < 3; r++) {
    const wy = 225 + r * 26
    g.beginPath()
    g.moveTo(0, wy)
    for (let x = 0; x <= w; x += 64) {
      g.quadraticCurveTo(x + 16, wy - 18, x + 32, wy)
      g.quadraticCurveTo(x + 48, wy + 14, x + 64, wy)
    }
    g.lineTo(w, wy + 12)
    g.lineTo(0, wy + 12)
    g.closePath()
    g.fill()
  }
  g.restore()

  // Bold calligraphy 大漁
  g.fillStyle = '#fff7de'
  g.strokeStyle = '#142028'
  g.lineWidth = 8
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 126px "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif'
  g.strokeText('大漁', 345, 145)
  g.fillText('大漁', 345, 145)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeMarketSignTexture(): CanvasTexture {
  const w = 1024
  const h = 192
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#4a2f1e'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#e8c488'
  g.lineWidth = 8
  g.strokeRect(10, 10, w - 20, h - 20)
  g.fillStyle = '#fff4d4'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 92px "Yu Mincho","Hiragino Mincho ProN","Songti SC",serif'
  g.fillText('望海朝市 · 浜焼き処', 512, 98)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeMarketPriceTagTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#f2e4c4'
  g.fillRect(0, 0, 512, 128)
  g.strokeStyle = '#5c3c22'
  g.lineWidth = 8
  g.strokeRect(4, 4, 504, 120)
  g.fillStyle = '#1f2830'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 46px "Yu Mincho","Hiragino Mincho ProN",serif'
  g.fillText('真鯛 ¥600  イカ焼き ¥400  サザエ', 256, 66, 480)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeBlackboardTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#23332e'
  g.fillRect(0, 0, 256, 384)
  g.strokeStyle = '#8a5d36'
  g.lineWidth = 16
  g.strokeRect(8, 8, 240, 368)
  g.fillStyle = '#f8f2d8'
  g.textAlign = 'center'
  g.font = 'bold 40px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('本日水揚げ', 128, 78)
  g.fillStyle = '#ffd56b'
  g.fillRect(36, 98, 184, 4)
  g.fillStyle = '#eef4ee'
  g.font = 'bold 30px sans-serif'
  g.fillText('・真鯛', 128, 162)
  g.fillText('・炙りサザエ', 128, 222)
  g.fillText('・イカ姿焼き', 128, 282)
  g.fillStyle = '#f28b70'
  g.font = 'bold 26px sans-serif'
  g.fillText('朝市開催中！', 128, 336)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeNorenTexture(label: string, indigo: boolean): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 160
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = indigo ? '#1a3b5c' : '#f4eee0'
  g.fillRect(0, 0, 160, 256)
  g.fillStyle = indigo ? '#f6f0df' : '#1a3b5c'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 68px "Yu Mincho","Hiragino Mincho ProN",serif'
  for (let i = 0; i < label.length; i++) {
    g.fillText(label[i], 80, 78 + i * 96)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeCompassRoseTexture(): CanvasTexture {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.translate(256, 256)
  // Aged bronze dial
  g.fillStyle = '#755c34'
  g.beginPath()
  g.arc(0, 0, 248, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#d9bc7a'
  g.lineWidth = 10
  g.beginPath()
  g.arc(0, 0, 230, 0, Math.PI * 2)
  g.stroke()
  // Compass star points
  for (let i = 0; i < 8; i++) {
    g.save()
    g.rotate((i * Math.PI) / 4)
    g.fillStyle = i % 2 === 0 ? '#ebd396' : '#a88a50'
    g.beginPath()
    g.moveTo(0, -185)
    g.lineTo(24, 0)
    g.lineTo(0, 30)
    g.lineTo(-24, 0)
    g.closePath()
    g.fill()
    g.restore()
  }
  g.fillStyle = '#fff3cf'
  g.font = 'bold 42px Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('N', 0, -206)
  g.fillText('S', 0, 206)
  g.fillText('E', 206, 0)
  g.fillText('W', -206, 0)
  g.fillStyle = '#f2deb0'
  g.font = 'bold 26px "Hiragino Kaku Gothic ProN",sans-serif'
  g.fillText('方位盤 · 望海灯台', 0, 0)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// ---------------------------------------------------------------------------
// 1. Sculpted Stone Harbor Quay, Tetrapods & Coastal Boulders
// ---------------------------------------------------------------------------

function buildHarborQuay(d: Disposables, group: Group) {
  const j = joinery()
  const rand = seededRand(19871)

  const quayW = 57.0
  const quayD = 30.4
  const quayZ0 = 6.8 // meets SK03 platform backZ=6.74 cleanly
  const quayZMid = quayZ0 + quayD / 2 // 22.0
  const quayZ1 = quayZ0 + quayD // 37.2
  const quayTopY = 0.38

  // Textured warm flagstone top deck
  const flagTex = trackTex(d, makeFlagstoneQuayTexture())
  flagTex.repeat.set(3.2, 2.0)
  const deckGeo = trackGeo(d, new PlaneGeometry(quayW, quayD))
  deckGeo.rotateX(-Math.PI / 2)
  const deckMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: flagTex,
      roughness: 0.86,
      metalness: 0.04,
    }),
  )
  const deck = new Mesh(deckGeo, deckMat)
  deck.position.set(0, quayTopY, quayZMid)
  deck.receiveShadow = true
  group.add(deck)

  // Multi-course concrete/granite seawall body with PBR concrete maps + waterline wetness
  const wallH = quayTopY + 2.2
  const wallY = -2.2 + wallH * 0.5
  const concreteMaps = getConcreteQuayMaps()
  const wallMat = trackMat(
    d,
    applyWaterlineWetness(
      new MeshStandardMaterial({
        map: concreteMaps.map,
        bumpMap: concreteMaps.bumpMap,
        bumpScale: 0.08,
        roughnessMap: concreteMaps.roughnessMap,
        roughness: 0.9,
      }),
      0.55,
    ),
  )
  const wallGeo = trackGeo(d, new BoxGeometry(quayW, wallH, quayD))
  const wall = new Mesh(wallGeo, wallMat)
  wall.position.set(0, wallY - 0.02, quayZMid)
  wall.castShadow = wall.receiveShadow = true
  group.add(wall)

  // Darker wet tidal apron collar around waterline (y ∈ [-2.2, 0.32])
  j.box([0, -1.0, quayZ1 + 0.16], quayW + 0.5, 2.35, 0.34, 0, 0x3b4541)
  j.box([-quayW / 2 - 0.16, -1.0, quayZMid], 0.34, 2.35, quayD + 0.5, 0, 0x3b4541)
  j.box([quayW / 2 + 0.16, -1.0, quayZMid], 0.34, 2.35, quayD + 0.5, 0, 0x3b4541)
  j.box([0, -1.0, quayZ0 - 0.14], quayW + 0.5, 2.35, 0.3, 0, 0x3b4541)

  // Raised granite coping blocks lining edges (clear gap for SK03 stairs at x ∈ [-2.6, 2.6], z = quayZ0)
  const copingA = 0xc9ccc3
  const copingB = 0xb6bbb2
  for (let x = -quayW / 2 + 1.0; x <= quayW / 2 - 1.0; x += 2.0) {
    // Seaward edge coping
    j.box([x, quayTopY + 0.06, quayZ1 - 0.25], 1.94, 0.16, 0.58, 0, Math.round(x) % 2 === 0 ? copingA : copingB)
    // Station-side coping (leave central stair opening wide clear)
    if (Math.abs(x) > 2.8) {
      j.box([x, quayTopY + 0.06, quayZ0 + 0.25], 1.94, 0.16, 0.58, 0, Math.round(x) % 2 === 0 ? copingB : copingA)
    }
  }
  for (let z = quayZ0 + 1.2; z <= quayZ1 - 1.2; z += 2.0) {
    j.box([-quayW / 2 + 0.25, quayTopY + 0.06, z], 0.58, 0.16, 1.94, 0, Math.round(z) % 2 === 0 ? copingA : copingB)
    j.box([quayW / 2 - 0.25, quayTopY + 0.06, z], 0.58, 0.16, 1.94, 0, Math.round(z) % 2 === 0 ? copingB : copingA)
  }

  // Painted landing pad at foot of SK03 stairs
  j.box([0, quayTopY + 0.015, quayZ0 + 1.25], 4.8, 0.03, 2.2, 0, 0xc9ccc3)

  // Weathered concrete Tetrapods along outer east/west seawalls & seaward corners
  const tetraMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x9ea29a, roughness: 0.94, flatShading: true }),
  )
  const legGeo = trackGeo(d, new CylinderGeometry(0.28, 0.44, 1.45, 7))
  legGeo.translate(0, 0.65, 0)

  const makeTetrapod = (x: number, y: number, z: number, scale: number, ry: number) => {
    const t = new Group()
    t.position.set(x, y, z)
    t.rotation.set((rand() - 0.5) * 0.45, ry, (rand() - 0.5) * 0.45)
    t.scale.setScalar(scale)
    // 4 tetrahedral leg directions
    const dirs = [
      new Vector3(0, 1, 0),
      new Vector3(0.9428, -0.3333, 0),
      new Vector3(-0.4714, -0.3333, 0.8165),
      new Vector3(-0.4714, -0.3333, -0.8165),
    ]
    for (const dir of dirs) {
      const leg = new Mesh(legGeo, tetraMat)
      leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
      leg.castShadow = leg.receiveShadow = true
      t.add(leg)
    }
    group.add(t)
  }

  const tetraSpots: [number, number, number, number][] = [
    // East seawall breakwater edge (near lighthouse)
    [30.0, -0.1, 10.5, 1.25],
    [30.6, -0.25, 13.8, 1.15],
    [30.1, 0.05, 16.9, 1.32],
    [30.8, -0.2, 20.2, 1.18],
    [30.2, -0.1, 23.6, 1.28],
    [30.7, -0.22, 27.1, 1.22],
    [30.1, 0.0, 30.8, 1.3],
    [29.8, -0.15, 34.4, 1.2],
    [28.6, -0.2, 38.6, 1.18],
    [25.2, -0.25, 38.8, 1.12],
    // West seawall edge (near kiosk)
    [-30.0, -0.15, 11.2, 1.22],
    [-30.5, -0.25, 15.0, 1.15],
    [-30.1, 0.02, 19.0, 1.28],
    [-30.6, -0.2, 23.2, 1.2],
    [-30.0, -0.1, 27.6, 1.25],
    [-30.4, -0.22, 31.8, 1.18],
    [-29.6, -0.15, 36.2, 1.22],
    [-26.8, -0.25, 38.7, 1.15],
  ]
  for (const [tx, ty, tz, sc] of tetraSpots) {
    makeTetrapod(tx, ty, tz, sc, rand() * Math.PI * 2)
  }

  // Faceted dark coastal granite boulders breaking up outer silhouette
  const rockGeo = trackGeo(d, new DodecahedronGeometry(1.0, 1))
  const posAttr = rockGeo.attributes.position
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i)
    const vy = posAttr.getY(i)
    const vz = posAttr.getZ(i)
    const n = 0.8 + 0.25 * Math.sin(vx * 3.1 + vy * 2.4 + vz * 3.8)
    posAttr.setXYZ(i, vx * n, vy * n * 0.68, vz * n)
  }
  rockGeo.computeVertexNormals()
  const rockMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x525754, roughness: 0.94, flatShading: true }),
  )
  const rockSpots: [number, number, number, number][] = [
    [31.4, -0.4, 8.2, 1.8],
    [32.1, -0.6, 25.0, 2.2],
    [31.0, -0.5, 36.5, 2.0],
    [22.4, -0.5, 39.2, 1.6],
    [-31.2, -0.5, 9.0, 1.7],
    [-32.0, -0.6, 21.0, 2.3],
    [-30.8, -0.4, 34.0, 1.9],
    [-23.5, -0.5, 39.0, 1.5],
  ]
  for (const [rx, ry, rz, sc] of rockSpots) {
    const r = new Mesh(rockGeo, rockMat)
    r.position.set(rx, ry, rz)
    r.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4)
    r.scale.set(sc * (0.9 + rand() * 0.35), sc * 0.72, sc * (0.85 + rand() * 0.3))
    r.castShadow = r.receiveShadow = true
    group.add(r)
  }

  const built = j.build(group, 'Port_HarborQuay')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { quayTopY, quayZ0, quayZ1, quayW }
}

// ---------------------------------------------------------------------------
// 2. Harbor Furniture & Life (Bollards, Fenders, Crates, Bikes, Hydrangeas, Lamps, Pennants)
// ---------------------------------------------------------------------------

function addVintageBicycle(j: ReturnType<typeof joinery>, x: number, y: number, z: number, yaw: number, frameHex: number) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c - lz * s,
    y + ly,
    z + lx * s + lz * c,
  ]
  const tireHex = 0x20262a
  const chrome = 0xcad0d2
  // Wheels (octagonal ring approximation via rods)
  for (const wx of [-0.52, 0.52]) {
    const r = 0.30
    const segs = 10
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2
      const a1 = ((i + 1) / segs) * Math.PI * 2
      j.rod(
        pt(wx + Math.cos(a0) * r, r + Math.sin(a0) * r, 0),
        pt(wx + Math.cos(a1) * r, r + Math.sin(a1) * r, 0),
        0.024,
        tireHex,
      )
    }
  }
  // Step-through frame
  j.rod(pt(-0.52, 0.30, 0), pt(-0.08, 0.28, 0), 0.018, frameHex)
  j.rod(pt(-0.52, 0.30, 0), pt(-0.18, 0.72, 0), 0.018, frameHex)
  j.rod(pt(-0.08, 0.28, 0), pt(-0.20, 0.78, 0), 0.022, frameHex)
  j.rod(pt(-0.08, 0.28, 0), pt(0.36, 0.66, 0), 0.022, frameHex)
  j.rod(pt(0.52, 0.30, 0), pt(0.36, 0.88, 0), 0.022, chrome)
  // Saddle & handlebars
  j.box(pt(-0.22, 0.84, 0), 0.24, 0.06, 0.14, yaw, 0x4b3222)
  j.rod(pt(0.36, 0.88, -0.22), pt(0.36, 0.88, 0.22), 0.018, chrome)
  // Woven front basket
  j.box(pt(0.52, 0.74, 0), 0.26, 0.22, 0.30, yaw, 0xc99c62)
}

function addHydrangeaPot(
  d: Disposables,
  parent: Group,
  x: number,
  y: number,
  z: number,
  bloomHex: number,
  rand: () => number,
) {
  const g = new Group()
  g.position.set(x, y, z)
  const potGeo = trackGeo(d, new CylinderGeometry(0.34, 0.24, 0.42, 10))
  const potMat = trackMat(d, new MeshStandardMaterial({ color: 0xb05f3f, roughness: 0.85 }))
  const pot = new Mesh(potGeo, potMat)
  pot.position.y = 0.21
  pot.castShadow = pot.receiveShadow = true
  g.add(pot)

  const leafGeo = trackGeo(d, new IcosahedronGeometry(0.34, 1))
  const leafMat = trackMat(d, new MeshStandardMaterial({ color: 0x3b6e3e, roughness: 0.82 }))
  const bush = new Mesh(leafGeo, leafMat)
  bush.position.y = 0.56
  bush.scale.set(1.15, 0.78, 1.15)
  bush.castShadow = true
  g.add(bush)

  const bloomGeo = trackGeo(d, new IcosahedronGeometry(0.14, 1))
  const bloomMat = trackMat(d, new MeshStandardMaterial({ color: bloomHex, roughness: 0.72 }))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rand() * 0.4
    const r = i === 0 ? 0.04 : 0.22 + rand() * 0.08
    const b = new Mesh(bloomGeo, bloomMat)
    b.position.set(Math.cos(a) * r, 0.78 + (i === 0 ? 0.14 : rand() * 0.08), Math.sin(a) * r)
    b.scale.setScalar(0.85 + rand() * 0.35)
    g.add(b)
  }
  parent.add(g)
}

function buildHarborProps(
  d: Disposables,
  group: Group,
  haloMat: SpriteMaterial,
  quayTopY: number,
  quayZ1: number,
  lamps: LampEntry[],
) {
  const j = joinery()
  const rand = seededRand(77213)
  const iron = 0x243138
  const rope = 0xc9ab76

  // Heavy cast-iron mooring bollards + coiled hemp ropes along quay edge
  for (const bx of [-22, -12, -2, 8, 18, 25]) {
    j.box([bx, quayTopY + 0.04, quayZ1 - 0.95], 0.72, 0.08, 0.72, 0, iron)
    j.rod([bx, quayTopY + 0.08, quayZ1 - 0.95], [bx, quayTopY + 0.68, quayZ1 - 0.95], 0.20, iron)
    j.rod([bx, quayTopY + 0.68, quayZ1 - 0.95], [bx, quayTopY + 0.80, quayZ1 - 0.95], 0.28, iron)
    // Coiled rope beside bollard
    if (bx % 2 === 0) {
      const coilGeo = trackGeo(d, new TorusGeometry(0.26, 0.048, 8, 18))
      const coilMat = trackMat(d, new MeshStandardMaterial({ color: rope, roughness: 0.92 }))
      const coil = new Mesh(coilGeo, coilMat)
      coil.rotation.x = Math.PI / 2
      coil.position.set(bx, quayTopY + 0.16, quayZ1 - 0.95)
      group.add(coil)
    }
  }

  // Hanging black rubber dock fenders along seaward seawall
  const fenderGeo = trackGeo(d, new CylinderGeometry(0.32, 0.32, 0.24, 14))
  fenderGeo.rotateX(Math.PI / 2)
  const fenderMat = trackMat(d, new MeshStandardMaterial({ color: 0x1c2226, roughness: 0.88 }))
  for (let fx = -20; fx <= 22; fx += 6) {
    const f = new Mesh(fenderGeo, fenderMat)
    f.position.set(fx, -0.05, quayZ1 + 0.28)
    group.add(f)
    j.rod([fx, quayTopY + 0.02, quayZ1 + 0.12], [fx, 0.1, quayZ1 + 0.28], 0.022, 0x3b4449)
  }

  // Stacked blue & weathered wooden fish crates + coiled net near kiosk/quay
  const crateSpots: [number, number, number, number][] = [
    [-21.2, quayTopY, 31.8, 0x2a6d9c],
    [-20.1, quayTopY, 32.0, 0xb88f5c],
    [-20.7, quayTopY + 0.42, 31.9, 0x2a6d9c],
    [-22.2, quayTopY, 30.8, 0x9c784d],
    [10.8, quayTopY, 33.4, 0x2d77a8],
    [11.9, quayTopY, 33.2, 0x2d77a8],
    [11.3, quayTopY + 0.42, 33.3, 0xb88f5c],
  ]
  for (const [cx, cy, cz, hex] of crateSpots) {
    j.box([cx, cy + 0.21, cz], 0.92, 0.42, 0.62, (rand() - 0.5) * 0.24, hex)
    j.box([cx, cy + 0.43, cz], 0.96, 0.05, 0.66, (rand() - 0.5) * 0.24, 0x455159)
  }
  // Coiled fishing net mound
  const netGeo = trackGeo(d, new IcosahedronGeometry(0.68, 1))
  const netMat = trackMat(d, new MeshStandardMaterial({ color: 0x526b5c, roughness: 0.95 }))
  const net = new Mesh(netGeo, netMat)
  net.position.set(-19.2, quayTopY + 0.24, 33.2)
  net.scale.set(1.25, 0.48, 1.05)
  net.castShadow = true
  group.add(net)

  // Wooden harbor benches facing the ferry & sea
  for (const bx of [-8.5, 4.5]) {
    j.box([bx, quayTopY + 0.46, 33.8], 2.4, 0.08, 0.54, 0, 0xb87e48)
    j.box([bx, quayTopY + 0.80, 33.56], 2.4, 0.42, 0.08, 0, 0xc98d54)
    j.box([bx - 0.95, quayTopY + 0.23, 33.8], 0.12, 0.46, 0.48, 0, iron)
    j.box([bx + 0.95, quayTopY + 0.23, 33.8], 0.12, 0.46, 0.48, 0, iron)
  }

  // Vintage bicycle rack with 2 step-through bicycles near station walkway
  j.rod([-7.2, quayTopY + 0.45, 11.2], [-4.2, quayTopY + 0.45, 11.2], 0.032, iron)
  j.rod([-7.2, quayTopY, 11.2], [-7.2, quayTopY + 0.45, 11.2], 0.032, iron)
  j.rod([-4.2, quayTopY, 11.2], [-4.2, quayTopY + 0.45, 11.2], 0.032, iron)
  addVintageBicycle(j, -6.3, quayTopY, 11.55, Math.PI * 0.48, 0x3b7d8c)
  addVintageBicycle(j, -5.0, quayTopY, 11.55, Math.PI * 0.52, 0xc95a42)

  // Potted coastal blue/pink hydrangeas
  addHydrangeaPot(d, group, -3.4, quayTopY, 8.8, 0x5c8fd6, rand)
  addHydrangeaPot(d, group, 3.4, quayTopY, 8.8, 0xd67ca3, rand)
  addHydrangeaPot(d, group, -11.8, quayTopY, 20.6, 0x6b9ce0, rand)
  addHydrangeaPot(d, group, 11.5, quayTopY, 18.8, 0xcf78a0, rand)

  // 6 vintage cast-iron harbor lamp posts with glass lanterns & night halos
  const lampCoords: [number, number][] = [
    [-22.5, 34.8],
    [-8.5, 34.8],
    [4.5, 34.8],
    [16.5, 34.8],
    [-9.5, 12.6],
    [9.5, 12.6],
  ]
  const bulbGeo = trackGeo(d, new SphereGeometry(0.18, 12, 10))
  for (const [lx, lz] of lampCoords) {
    j.rod([lx, quayTopY, lz], [lx, quayTopY + 0.65, lz], 0.14, iron)
    j.rod([lx, quayTopY + 0.65, lz], [lx, quayTopY + 4.15, lz], 0.068, iron)
    j.rod([lx, quayTopY + 4.15, lz], [lx, quayTopY + 4.28, lz], 0.22, iron)
    j.rod([lx, quayTopY + 4.78, lz], [lx, quayTopY + 4.98, lz], 0.26, iron)

    const bulbMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xffc668,
        emissiveIntensity: 0.25,
        roughness: 0.18,
      }),
    )
    const bulb = new Mesh(bulbGeo, bulbMat)
    bulb.position.set(lx, quayTopY + 4.52, lz)
    group.add(bulb)

    const halo = new Sprite(haloMat)
    halo.position.set(lx, quayTopY + 4.52, lz)
    halo.scale.set(3.2, 3.2, 1)
    halo.renderOrder = 7
    group.add(halo)
    lamps.push({ bulbMat, halo, baseScale: 3.2, baseIntensity: 2.2 })
  }

  // Wooden harbor signpost near stair landing
  const postX = 4.6
  const postZ = 10.6
  j.rod([postX, quayTopY, postZ], [postX, quayTopY + 2.85, postZ], 0.085, 0x5c422c)
  const signA = trackTex(d, makeSignpostTexture('碧風丸 のりば →', 'FERRY PIER'))
  const signB = trackTex(d, makeSignpostTexture('← 海風茶屋・灯台', 'KIOSK & LIGHTHOUSE'))
  const sGeo = trackGeo(d, new BoxGeometry(1.75, 0.42, 0.06))
  const sMatA = trackMat(d, new MeshStandardMaterial({ map: signA, roughness: 0.6 }))
  const sMatB = trackMat(d, new MeshStandardMaterial({ map: signB, roughness: 0.6 }))
  const boardA = new Mesh(sGeo, sMatA)
  boardA.position.set(postX + 0.55, quayTopY + 2.45, postZ)
  group.add(boardA)
  const boardB = new Mesh(sGeo, sMatB)
  boardB.position.set(postX - 0.55, quayTopY + 1.92, postZ)
  group.add(boardB)

  // Maritime signal pennant mast with waving cloth pennants
  const mastX = 8.4
  const mastZ = 31.8
  j.rod([mastX, quayTopY, mastZ], [mastX, quayTopY + 7.2, mastZ], 0.075, 0xe8eae2)
  j.rod([mastX - 1.2, quayTopY + 5.6, mastZ], [mastX + 1.2, quayTopY + 5.6, mastZ], 0.042, 0xe8eae2)
  const pennantColors = [0xd94b36, 0x1e78b0, 0xf2c14e]
  const pennants: { mesh: Mesh; basePositions: Float32Array; phase: number }[] = []
  for (let i = 0; i < 3; i++) {
    const pGeo = trackGeo(d, new PlaneGeometry(1.05, 0.36, 6, 1))
    const pos = pGeo.attributes.position
    // Taper into triangle pennant
    for (let k = 0; k < pos.count; k++) {
      const u = (pos.getX(k) + 0.525) / 1.05
      pos.setY(k, pos.getY(k) * (1 - u * 0.78))
    }
    pGeo.computeVertexNormals()
    const basePositions = new Float32Array(pos.array)
    const pMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: pennantColors[i],
        side: DoubleSide,
        roughness: 0.85,
      }),
    )
    const pMesh = new Mesh(pGeo, pMat)
    pMesh.position.set(mastX + 0.55 + (i - 1) * 0.02, quayTopY + 5.2 - i * 0.52, mastZ)
    group.add(pMesh)
    pennants.push({ mesh: pMesh, basePositions, phase: i * 1.4 })
  }

  const built = j.build(group, 'Port_HarborProps')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { pennants }
}

// ---------------------------------------------------------------------------
// 3. Museum-Grade Red-and-White Coastal Lighthouse (with volumetric Shader beam)
// ---------------------------------------------------------------------------

function buildLighthouse(d: Disposables, haloMat: SpriteMaterial) {
  const g = new Group()
  g.name = 'Bokai_Lighthouse'
  const j = joinery()
  const red = 0xd94532
  const steel = 0x2c3e4c
  const enamel = 0xf4f2e8
  const stoneA = 0xd0d3ca
  const stoneB = 0xa9afa7

  // Octagonal dressed-stone plinth
  const plinthGeo = trackGeo(d, new CylinderGeometry(4.15, 4.75, 2.35, 8))
  const plinthMat = trackMat(d, new MeshStandardMaterial({ color: stoneB, roughness: 0.88 }))
  const plinth = new Mesh(plinthGeo, plinthMat)
  plinth.position.y = 0.82
  plinth.castShadow = plinth.receiveShadow = true
  g.add(plinth)

  const capGeo = trackGeo(d, new CylinderGeometry(4.32, 4.22, 0.36, 8))
  const capMat = trackMat(d, new MeshStandardMaterial({ color: stoneA, roughness: 0.82 }))
  const cap = new Mesh(capGeo, capMat)
  cap.position.y = 2.02
  g.add(cap)

  // Weathered brass memorial plaque on plinth face
  const plaqueTex = trackTex(d, makeBrassPlaqueTexture())
  const plaqueGeo = trackGeo(d, new PlaneGeometry(1.45, 0.72))
  const plaqueMat = trackMat(
    d,
    new MeshStandardMaterial({ map: plaqueTex, metalness: 0.55, roughness: 0.38 }),
  )
  const plaque = new Mesh(plaqueGeo, plaqueMat)
  plaque.position.set(-4.12, 1.2, 0.0)
  plaque.rotation.y = -Math.PI / 2
  g.add(plaque)

  // Tapered limewash tower shaft with lighthouse plaster PBR maps
  const shaftGeo = trackGeo(d, new CylinderGeometry(2.12, 3.42, 15.6, 32))
  const lhPlaster = getPlasterMaps('lighthouseWhite')
  const shaftMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: lhPlaster.map,
      bumpMap: lhPlaster.bumpMap,
      bumpScale: 0.04,
      roughnessMap: lhPlaster.roughnessMap,
      roughness: 0.58,
    }),
  )
  const shaft = new Mesh(shaftGeo, shaftMat)
  shaft.position.y = 9.95
  shaft.castShadow = shaft.receiveShadow = true
  g.add(shaft)

  // Subtle horizontal masonry course rings
  for (const ry of [5.4, 8.6, 15.1]) {
    const t = (ry - 2.15) / 15.6
    const rr = 3.42 + (2.12 - 3.42) * t + 0.06
    const ringGeo = trackGeo(d, new TorusGeometry(rr, 0.06, 6, 32))
    const ringMat = trackMat(d, new MeshStandardMaterial({ color: 0xe2dfd4, roughness: 0.65 }))
    const ring = new Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = ry
    g.add(ring)
  }

  // Signature red coastal stripe band
  const bandGeo = trackGeo(d, new CylinderGeometry(2.55, 2.86, 2.45, 32))
  const redMat = trackMat(d, new MeshStandardMaterial({ color: red, roughness: 0.45 }))
  const band = new Mesh(bandGeo, redMat)
  band.position.y = 12.1
  band.castShadow = true
  g.add(band)

  // Bracketed circular gallery balcony with corbels & 24 fine iron balusters
  j.rod([0, 17.65, 0], [0, 18.22, 0], 3.35, enamel)
  j.rod([0, 18.22, 0], [0, 18.38, 0], 3.45, stoneA)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    j.rod([Math.cos(a) * 2.15, 16.95, Math.sin(a) * 2.15], [Math.cos(a) * 3.15, 17.78, Math.sin(a) * 3.15], 0.095, stoneA)
  }
  const balusters = 24
  for (let i = 0; i < balusters; i++) {
    const a = (i / balusters) * Math.PI * 2
    const a2 = ((i + 1) / balusters) * Math.PI * 2
    const r = 3.22
    j.rod([Math.cos(a) * r, 18.36, Math.sin(a) * r], [Math.cos(a) * r, 19.65, Math.sin(a) * r], 0.04, steel)
    j.rod([Math.cos(a) * r, 19.65, Math.sin(a) * r], [Math.cos(a2) * r, 19.65, Math.sin(a2) * r], 0.055, steel)
    j.rod([Math.cos(a) * r, 19.0, Math.sin(a) * r], [Math.cos(a2) * r, 19.0, Math.sin(a2) * r], 0.036, steel)
  }

  // Lantern room pedestal + 12-mullion glass room housing glowing brass Fresnel lens
  j.rod([0, 18.36, 0], [0, 19.72, 0], 1.98, enamel)
  const glassGeo = trackGeo(d, new CylinderGeometry(1.74, 1.74, 2.32, 24))
  const glassMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xdff0f5,
      emissive: 0xffd272,
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
    }),
  )
  const glass = new Mesh(glassGeo, glassMat)
  glass.position.y = 20.88
  g.add(glass)

  // Rotating glowing brass Fresnel lens inside lantern room
  const lensPivot = new Group()
  lensPivot.position.y = 20.92
  g.add(lensPivot)
  const lensMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xffe9a6,
      emissive: 0xffc857,
      emissiveIntensity: 1.1,
      metalness: 0.45,
      roughness: 0.18,
    }),
  )
  const coreGeo = trackGeo(d, new CylinderGeometry(0.68, 0.68, 1.35, 16))
  lensPivot.add(new Mesh(coreGeo, lensMat))
  for (const ry of [-0.45, 0, 0.45]) {
    const bullseyeGeo = trackGeo(d, new TorusGeometry(0.76, 0.12, 8, 20))
    const ring = new Mesh(bullseyeGeo, lensMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = ry
    lensPivot.add(ring)
  }

  // 12 vertical steel mullions
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    j.rod([Math.cos(a) * 1.78, 19.72, Math.sin(a) * 1.78], [Math.cos(a) * 1.78, 22.05, Math.sin(a) * 1.78], 0.06, steel)
  }

  // Red domed roof, cornice & lightning finial
  j.rod([0, 22.0, 0], [0, 22.28, 0], 2.12, 0xb8382a)
  const domeGeo = trackGeo(d, new SphereGeometry(2.02, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2))
  const dome = new Mesh(domeGeo, redMat)
  dome.position.y = 22.26
  dome.castShadow = true
  g.add(dome)
  j.rod([0, 24.22, 0], [0, 24.65, 0], 0.28, 0xd4a448)
  j.rod([0, 24.65, 0], [0, 26.15, 0], 0.065, steel)

  // Entry vestibule & recessed arched windows
  j.box([-3.55, 2.95, 0], 1.4, 2.75, 2.05, 0, enamel)
  j.box([-4.28, 2.55, 0], 0.14, 1.95, 0.96, 0, 0x2c5669)
  j.box([-3.65, 4.35, 0], 1.75, 0.18, 2.35, 0, red)
  for (let i = 0; i < 3; i++) {
    const wy = 6.6 + i * 3.85
    const r = 3.42 - ((wy - 2.15) / 15.6) * 1.30
    j.box([r, wy, 0], 0.32, 1.35, 0.78, 0, 0x263f4d)
    j.box([r + 0.08, wy, 0], 0.18, 1.35, 0.08, 0, enamel)
    j.box([r + 0.08, wy, 0], 0.18, 0.08, 0.78, 0, enamel)
    j.box([r + 0.12, wy - 0.72, 0], 0.44, 0.14, 1.02, 0, stoneA)
  }

  const built = j.build(g, 'Lighthouse_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  // CRITICAL FIX: Soft volumetric rotating ShaderMaterial light beams (ZERO hard edges!)
  const beamPivot = new Group()
  beamPivot.position.set(0, 20.92, 0)
  g.add(beamPivot)

  const beamLen = 96
  const beamGeo = trackGeo(d, new ConeGeometry(13.5, beamLen, 32, 16, true))
  // Orient apex at x = 0 and open end at x = +beamLen
  beamGeo.translate(0, -beamLen / 2, 0)
  beamGeo.rotateZ(Math.PI / 2)

  const beamMat = trackMat(
    d,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
        uBeamLen: { value: beamLen },
      },
      vertexShader: /* glsl */ `
        uniform float uBeamLen;
        varying float vAlong;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vAlong = clamp(position.x / uBeamLen, 0.0, 1.0);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlong;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float axial = pow(max(1.0 - vAlong, 0.0), 1.8) * smoothstep(0.0, 0.08, vAlong);
          float radial = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.7);
          float alpha = uOpacity * axial * radial * 0.56;
          vec3 col = mix(vec3(1.0, 0.94, 0.72), vec3(1.0, 0.78, 0.42), vAlong);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  )

  const beamA = new Mesh(beamGeo, beamMat)
  beamA.position.x = 1.4
  const beamB = new Mesh(beamGeo, beamMat)
  beamB.rotation.y = Math.PI
  beamB.position.x = -1.4
  beamPivot.add(beamA, beamB)

  const halo = new Sprite(haloMat)
  halo.position.set(0, 20.92, 0)
  halo.scale.set(11.0, 11.0, 1)
  halo.renderOrder = 8
  g.add(halo)

  return { group: g, beamPivot, lensPivot, beamMat, glassMat, lensMat, halo }
}

// ---------------------------------------------------------------------------
// 4. Authentic Lighthouse Keeper's Cottage
// ---------------------------------------------------------------------------

function buildKeepersCottage(d: Disposables, haloMat: SpriteMaterial, lamps: LampEntry[]) {
  const g = new Group()
  g.name = 'Keepers_Cottage'
  const j = joinery()

  const stone = 0x9fa59f
  const trim = 0x4b3828
  const tile = 0xb84c3a
  const tileDark = 0x993b2c

  // Stone plinth foundation
  j.box([0, 0.45, 0], 7.4, 0.9, 6.2, 0, stone)

  // Painted clapboard walls
  const clapTex = trackTex(d, makeClapboardTexture())
  clapTex.repeat.set(2.5, 1.2)
  const wallGeo = trackGeo(d, new BoxGeometry(6.8, 3.2, 5.6))
  const wallMat = trackMat(d, new MeshStandardMaterial({ map: clapTex, roughness: 0.78 }))
  const walls = new Mesh(wallGeo, wallMat)
  walls.position.y = 2.5
  walls.castShadow = walls.receiveShadow = true
  g.add(walls)

  // Pitched hipped terracotta roof with ridge cap & overhanging timber eaves
  const roofGeo = trackGeo(d, new ConeGeometry(5.6, 2.3, 4))
  roofGeo.rotateY(Math.PI / 4)
  roofGeo.scale(1.12, 1.0, 0.96)
  const roofMat = trackMat(d, new MeshStandardMaterial({ color: tile, roughness: 0.68 }))
  const roof = new Mesh(roofGeo, roofMat)
  roof.position.y = 5.25
  roof.castShadow = roof.receiveShadow = true
  g.add(roof)
  j.box([0, 4.12, 0], 7.6, 0.18, 6.4, 0, trim)
  j.box([0, 6.32, 0], 2.2, 0.18, 0.34, 0, tileDark)

  // Brick chimney
  j.box([2.2, 5.4, -1.6], 0.78, 2.4, 0.78, 0, 0x8f4638)
  j.box([2.2, 6.66, -1.6], 0.94, 0.16, 0.94, 0, stone)

  // Covered wooden porch facing -X (toward lighthouse / plaza)
  j.box([-3.9, 0.86, 0], 1.35, 0.16, 3.2, 0, 0xa8764a)
  j.rod([-4.42, 0.92, -1.35], [-4.42, 3.1, -1.35], 0.08, 0xf2ede0)
  j.rod([-4.42, 0.92, 1.35], [-4.42, 3.1, 1.35], 0.08, 0xf2ede0)
  j.box([-3.95, 3.15, 0], 1.65, 0.16, 3.5, 0, tileDark)
  j.box([-3.44, 2.02, 0], 0.12, 2.1, 1.15, 0, 0x3b6070)

  // Glowing porch wall sconce
  const sconceMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: 0xffbc58,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),
  )
  const sconce = new Mesh(trackGeo(d, new SphereGeometry(0.12, 10, 8)), sconceMat)
  sconce.position.set(-3.55, 2.45, 0.92)
  g.add(sconce)
  const halo = new Sprite(haloMat)
  halo.position.set(-3.58, 2.45, 0.92)
  halo.scale.set(2.2, 2.2, 1)
  halo.renderOrder = 7
  g.add(halo)
  lamps.push({ bulbMat: sconceMat, halo, baseScale: 2.2, baseIntensity: 1.8 })

  // Timber-framed mullioned windows with warm glowing curtains
  const winMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x456070,
      emissive: 0xffb85c,
      emissiveIntensity: 0.14,
      roughness: 0.25,
    }),
  )
  const winGeo = trackGeo(d, new BoxGeometry(1.25, 1.12, 0.12))
  for (const wx of [-1.75, 1.75]) {
    for (const wz of [-2.82, 2.82]) {
      const w = new Mesh(winGeo, winMat)
      w.position.set(wx, 2.55, wz)
      g.add(w)
      j.box([wx, 2.55, wz + (wz > 0 ? 0.05 : -0.05)], 1.32, 0.08, 0.06, 0, 0xf4f2e8)
      j.box([wx, 2.55, wz + (wz > 0 ? 0.05 : -0.05)], 0.08, 1.18, 0.06, 0, 0xf4f2e8)
      j.box([wx, 1.94, wz + (wz > 0 ? 0.08 : -0.08)], 1.48, 0.10, 0.20, 0, stone)
    }
  }

  // White coastal picket fence framing the front garden
  for (let fx = -4.2; fx <= 4.2; fx += 0.52) {
    j.box([fx, 0.42, -4.3], 0.08, 0.84, 0.05, 0, 0xf2f0e6)
  }
  j.box([0, 0.68, -4.3], 8.6, 0.06, 0.06, 0, 0xf2f0e6)
  j.box([0, 0.26, -4.3], 8.6, 0.06, 0.06, 0, 0xf2f0e6)

  const built = j.build(g, 'Cottage_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { group: g, winMat }
}

// ---------------------------------------------------------------------------
// 5. Upgraded Double-Deck Island Mail Ferry (碧風丸 / HEKIFU MARU)
// ---------------------------------------------------------------------------

function buildFerry(d: Disposables) {
  const g = new Group()
  g.name = 'Ferry_HekifuMaru'
  const j = joinery()

  const snow = 0xf4f5ef
  const shade = 0xd7e4e4
  const navy = 0x12395a
  const blue = 0x1172b6
  const rust = 0xc73c33
  const deck = 0x739c98
  const rail = 0xe9f3ef

  // Sculpted curved sheer hull profile extruded vertically for tapered raked bow (+Z)
  const makeHullBand = (halfW: number, lenBack: number, lenBow: number, yBottom: number, height: number, hex: number) => {
    const s = new Shape()
    s.moveTo(-halfW * 0.88, -lenBack)
    s.lineTo(halfW * 0.88, -lenBack)
    s.lineTo(halfW, -lenBack + 3.2)
    s.lineTo(halfW, lenBow * 0.48)
    s.quadraticCurveTo(halfW * 0.88, lenBow * 0.84, 0, lenBow)
    s.quadraticCurveTo(-halfW * 0.88, lenBow * 0.84, -halfW, lenBow * 0.48)
    s.lineTo(-halfW, -lenBack + 3.2)
    s.closePath()
    const geo = trackGeo(
      d,
      new ExtrudeGeometry(s, {
        depth: height,
        bevelEnabled: false,
      }),
    )
    geo.rotateX(-Math.PI / 2)
    const mat = trackMat(d, new MeshStandardMaterial({ color: hex, roughness: 0.48, metalness: 0.08 }))
    const m = new Mesh(geo, mat)
    m.position.y = yBottom
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }

  // Boot-top antifouling red -> navy -> blue -> white sheer -> teal deck
  makeHullBand(3.95, 13.0, 15.8, -1.05, 1.02, rust)
  makeHullBand(4.10, 13.2, 16.4, -0.05, 0.56, navy)
  makeHullBand(4.18, 13.4, 16.8, 0.50, 0.42, blue)
  makeHullBand(4.24, 13.5, 17.3, 0.90, 1.12, snow)
  makeHullBand(4.02, 13.2, 16.6, 2.02, 0.14, deck)

  // Painted hull lettering (碧風丸 / HEKIFU MARU) on both sides
  const nameTex = trackTex(d, makeFerryHullTextTexture())
  const nameGeo = trackGeo(d, new PlaneGeometry(9.6, 1.55))
  const nameMat = trackMat(
    d,
    new MeshStandardMaterial({ map: nameTex, transparent: true, roughness: 0.4 }),
  )
  for (const side of [-1, 1]) {
    const n = new Mesh(nameGeo, nameMat)
    n.position.set(side * 4.28, 1.38, 1.8)
    n.rotation.y = side * (Math.PI / 2)
    g.add(n)
  }

  // Side hanging black fender tires + hull scuppers
  for (const side of [-1, 1]) {
    for (let z = -9.5; z <= 8.5; z += 4.5) {
      j.box([side * 4.30, 1.25, z], 0.22, 0.56, 0.56, 0, 0x1e2429)
      j.box([side * 4.26, 2.15, z + 1.8], 0.08, 0.18, 0.42, 0, 0x263540)
    }
  }

  // Foredeck anchor winch & bollards
  j.box([0, 2.42, 11.4], 1.6, 0.52, 1.1, 0, 0x2c3c46)
  j.rod([-0.9, 2.45, 11.4], [0.9, 2.45, 11.4], 0.22, 0x3b4d59)
  for (const side of [-1, 1]) {
    j.rod([side * 2.6, 2.16, 10.6], [side * 2.6, 2.65, 10.6], 0.14, navy)
  }

  // Main salon & cantilevered promenade deck
  j.box([0, 3.28, -0.8], 6.4, 2.28, 17.8, 0, shade)
  j.box([0, 2.38, -0.8], 6.48, 0.36, 17.88, 0, blue)
  j.box([0, 4.48, -1.4], 8.0, 0.24, 20.6, 0, snow)
  j.box([0, 4.64, -1.4], 7.82, 0.08, 20.4, 0, deck)
  j.box([0, 4.48, -1.4], 8.06, 0.09, 20.66, 0, blue)

  // Promenade railings & twin lifeboats on davits
  for (const s of [-1, 1]) {
    j.rod([s * 3.84, 5.56, -11.4], [s * 3.84, 5.56, 8.6], 0.048, rail)
    j.rod([s * 3.84, 5.10, -11.4], [s * 3.84, 5.10, 8.6], 0.028, rail)
    for (let z = -11.4; z <= 8.6; z += 2.0) {
      j.rod([s * 3.84, 4.66, z], [s * 3.84, 5.56, z], 0.032, rail)
    }
    // Suspended white lifeboat
    j.box([s * 3.15, 5.45, -6.4], 1.15, 0.56, 3.8, 0, snow)
    j.box([s * 3.15, 5.76, -6.4], 1.22, 0.10, 3.9, 0, 0xd94b36)
    j.rod([s * 2.55, 4.65, -7.8], [s * 3.15, 5.85, -7.8], 0.055, rail)
    j.rod([s * 2.55, 4.65, -5.0], [s * 3.15, 5.85, -5.0], 0.055, rail)
  }
  j.rod([-3.84, 5.56, 8.6], [3.84, 5.56, 8.6], 0.048, rail)

  // Upper lounge & raked 7-pane wheelhouse
  j.box([0, 5.66, -0.4], 5.3, 2.05, 6.2, 0, snow)
  j.box([0, 4.94, -0.4], 5.36, 0.18, 6.26, 0, blue)
  j.box([0, 6.72, -1.6], 6.6, 0.2, 10.6, 0, snow)
  j.box([0, 5.82, 4.6], 5.6, 1.82, 3.6, 0, snow)
  j.box([0, 5.45, 4.6], 5.66, 0.18, 3.66, 0, navy)
  j.box([0, 6.78, 4.6], 6.0, 0.16, 4.0, 0, snow)

  // Striped smokestack & signal mast with radar + nav lights
  j.rod([0, 6.8, -2.2], [0, 9.1, -2.2], 0.78, blue)
  j.rod([0, 8.35, -2.2], [0, 8.95, -2.2], 0.81, 0xd94832)
  j.rod([0, 6.75, 4.2], [0, 10.2, 4.2], 0.075, rail)
  j.rod([-1.4, 9.0, 4.2], [1.4, 9.0, 4.2], 0.045, rail)

  const radarBar = new Group()
  radarBar.position.set(0, 9.65, 4.2)
  const rMesh = new Mesh(
    trackGeo(d, new BoxGeometry(1.5, 0.12, 0.16)),
    trackMat(d, new MeshStandardMaterial({ color: 0xe8eae4, roughness: 0.4 })),
  )
  radarBar.add(rMesh)
  g.add(radarBar)

  // Glowing port (red) & starboard (green) navigation lights
  const portMat = trackMat(d, new MeshBasicMaterial({ color: 0xff3b30 }))
  const stbdMat = trackMat(d, new MeshBasicMaterial({ color: 0x30d158 }))
  const navGeo = trackGeo(d, new SphereGeometry(0.14, 10, 8))
  const portLight = new Mesh(navGeo, portMat)
  portLight.position.set(-2.95, 6.65, 5.4)
  const stbdLight = new Mesh(navGeo, stbdMat)
  stbdLight.position.set(2.95, 6.65, 5.4)
  g.add(portLight, stbdLight)

  // Salon windows & recessed brass portholes
  const winMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x1d435a,
      emissive: 0xffc670,
      emissiveIntensity: 0.18,
      roughness: 0.2,
    }),
  )
  const brassMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xd4a448, metalness: 0.7, roughness: 0.3 }),
  )
  const portGeo = trackGeo(d, new TorusGeometry(0.28, 0.045, 8, 16))
  const salonWinGeo = trackGeo(d, new BoxGeometry(0.12, 1.05, 1.15))
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = -5.8 + i * 1.52
      const w = new Mesh(salonWinGeo, winMat)
      w.position.set(s * 3.22, 3.55, z)
      g.add(w)
      if (i % 2 === 0) {
        const pr = new Mesh(portGeo, brassMat)
        pr.position.set(s * 4.26, 1.52, z - 2.0)
        pr.rotation.y = Math.PI / 2
        g.add(pr)
      }
    }
    const bridgeWin = new Mesh(trackGeo(d, new BoxGeometry(0.12, 0.92, 2.9)), winMat)
    bridgeWin.position.set(s * 2.82, 6.08, 4.6)
    g.add(bridgeWin)
  }
  const frontBridgeWin = new Mesh(trackGeo(d, new BoxGeometry(4.8, 0.92, 0.14)), winMat)
  frontBridgeWin.position.set(0, 6.08, 6.42)
  g.add(frontBridgeWin)

  const built = j.build(g, 'Ferry_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { group: g, winMat, radarBar }
}

// ---------------------------------------------------------------------------
// 6. Upgraded Seaside Tea & Dagashiya Kiosk (海風茶屋・粗点心)
// ---------------------------------------------------------------------------

function buildDagashiyaKiosk(d: Disposables, haloMat: SpriteMaterial, lamps: LampEntry[]) {
  const g = new Group()
  g.name = 'Umikaze_Dagashiya_Kiosk'
  const j = joinery()
  const timber = 0x8f5b37
  const timberDark = 0x5c3c24
  const sky = 0x1d88b5
  const ivory = 0xfbf4df
  const iron = 0x2c3c46
  const red = 0xd6432e

  // Stone base plinth & cedar shop shell
  j.box([0, 0.14, 0], 4.5, 0.28, 7.2, 0, 0x9aa29e)
  j.box([0, 1.72, 0], 4.2, 3.16, 6.8, 0, timber)

  // Pitched dark-kawara tiled roof with PBR kawara maps
  const kawara = getKawaraRoofMaps('charcoal')
  const roofMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        map: kawara.map,
        bumpMap: kawara.bumpMap,
        bumpScale: 0.08,
        roughnessMap: kawara.roughnessMap,
        roughness: 0.72,
      }),
      'solid',
    ),
  )
  const roofSlopeGeo = trackGeo(d, new BoxGeometry(2.85, 0.16, 7.6))
  for (const side of [-1, 1]) {
    const rs = new Mesh(roofSlopeGeo, roofMat)
    rs.position.set(side * 1.25, 3.85, 0)
    rs.rotation.z = -side * 0.34
    rs.castShadow = rs.receiveShadow = true
    g.add(rs)
  }
  j.box([0, 4.38, 0], 0.34, 0.22, 7.75, 0, 0x4b5c66)

  // Painted timber fascia signboard (海風茶屋・粗点心)
  const signTex = trackTex(d, makeKioskSignTexture())
  const signGeo = trackGeo(d, new PlaneGeometry(5.4, 1.15))
  const signMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.14,
      roughness: 0.45,
    }),
  )
  j.box([-2.24, 3.85, 0], 0.18, 1.25, 5.6, 0, timberDark)
  const signMesh = new Mesh(signGeo, signMat)
  signMesh.position.set(-2.35, 3.85, 0)
  signMesh.rotation.y = -Math.PI / 2
  g.add(signMesh)

  // Scalloped blue-and-white canvas awning
  for (let i = 0; i < 14; i++) {
    const z = -2.85 + i * 0.44
    const col = i % 2 === 0 ? ivory : sky
    j.box([-2.92, 2.74, z], 1.7, 0.08, 0.43, 0, col)
    j.box([-3.75, 2.52, z], 0.06, 0.34, 0.43, 0, col)
  }
  j.rod([-3.68, 2.66, -3.1], [-3.68, 2.66, 3.1], 0.032, iron)
  for (const z of [-2.95, 2.95]) {
    j.rod([-3.65, 0, z], [-3.65, 2.66, z], 0.048, iron)
  }

  // Open storefront glow + wooden counter + candy jars & ramune bottles
  const glowMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xffc675,
      emissiveIntensity: 0.22,
      roughness: 0.3,
    }),
  )
  const shopGlow = new Mesh(trackGeo(d, new BoxGeometry(0.12, 1.65, 5.2)), glowMat)
  shopGlow.position.set(-2.12, 1.65, 0)
  g.add(shopGlow)
  j.box([-2.28, 0.86, 0], 0.58, 0.12, 5.4, 0, 0xc48b53)

  const jarColors = [0xe85a3a, 0x3db5a8, 0xf2c14e, 0xd67ca3, 0x5c8fd6]
  for (let i = 0; i < 8; i++) {
    j.rod(
      [-2.35, 0.92, -2.0 + i * 0.52],
      [-2.35, 1.24, -2.0 + i * 0.52],
      0.085,
      jarColors[i % jarColors.length],
    )
  }

  // Chilled drinks vending machine with lit panel
  j.box([-2.55, 0.98, 3.85], 0.74, 1.96, 1.04, 0, red)
  const vmTex = trackTex(d, makeVendingMachineTexture())
  const vmMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: vmTex,
      emissiveMap: vmTex,
      emissive: 0xfff0d0,
      emissiveIntensity: 0.28,
      roughness: 0.25,
    }),
  )
  const vmFace = new Mesh(trackGeo(d, new PlaneGeometry(0.92, 1.38)), vmMat)
  vmFace.position.set(-2.93, 1.18, 3.85)
  vmFace.rotation.y = -Math.PI / 2
  g.add(vmFace)

  // Wooden bench with woven straw hat
  j.box([-3.2, 0.45, -1.3], 0.56, 0.09, 2.1, 0, 0xc28955)
  j.box([-3.2, 0.22, -2.0], 0.46, 0.44, 0.12, 0, timber)
  j.box([-3.2, 0.22, -0.6], 0.46, 0.44, 0.12, 0, timber)
  j.rod([-3.18, 0.50, -1.6], [-3.18, 0.54, -1.6], 0.26, 0xe8c982)
  j.rod([-3.18, 0.54, -1.6], [-3.18, 0.66, -1.6], 0.14, 0xe8c982)
  j.rod([-3.18, 0.55, -1.6], [-3.18, 0.58, -1.6], 0.148, 0x154b62)

  // Two-tone fishing cooler, red pail & angled rods
  j.box([-2.85, 0.24, 1.4], 0.52, 0.48, 0.82, 0.12, 0x2b87a8)
  j.box([-2.85, 0.50, 1.4], 0.54, 0.08, 0.84, 0.12, ivory)
  j.rod([-2.9, 0, 2.3], [-2.9, 0.34, 2.3], 0.18, red)
  j.rod([-2.2, 0.1, 2.7], [-2.75, 2.75, 2.95], 0.018, 0x2b363c)
  j.rod([-2.2, 0.1, 2.85], [-2.68, 2.6, 3.15], 0.018, 0x5c3e2f)

  // Parked vintage bicycle with woven basket
  addVintageBicycle(j, -3.55, 0.0, -3.8, Math.PI * 0.15, 0x2d7f91)

  // Potted sunflowers beside kiosk
  for (const sz of [-3.4, -4.1]) {
    j.rod([-2.3, 0, sz], [-2.3, 0.38, sz], 0.22, 0xb05f3f)
    j.rod([-2.3, 0.38, sz], [-2.3, 1.15, sz], 0.032, 0x3b7a3d)
    j.rod([-2.3, 1.15, sz], [-2.38, 1.15, sz], 0.18, 0xf2c14e)
    j.rod([-2.38, 1.15, sz], [-2.41, 1.15, sz], 0.09, 0x4b2e1a)
  }

  // Fluttering block-printed 氷 cotton flag
  const iceTex = trackTex(d, makeIceFlagTexture())
  const flagGeo = trackGeo(d, new PlaneGeometry(0.68, 1.02, 4, 6))
  const flagMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: iceTex,
      side: DoubleSide,
      roughness: 0.85,
    }),
  )
  j.rod([-3.65, 2.65, -2.55], [-2.95, 2.65, -2.55], 0.018, iron)
  const iceFlag = new Mesh(flagGeo, flagMat)
  iceFlag.position.set(-3.3, 2.12, -2.55)
  g.add(iceFlag)

  // Warm fluorescent awning glow halo
  const halo = new Sprite(haloMat)
  halo.position.set(-2.9, 2.45, 0)
  halo.scale.set(5.8, 4.0, 1)
  halo.renderOrder = 7
  g.add(halo)
  lamps.push({ bulbMat: glowMat, halo, baseScale: 5.8, baseIntensity: 1.35 })

  const built = j.build(g, 'Dagashiya_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { group: g, signMat, glowMat, vmMat, iceFlag, halo }
}

// ---------------------------------------------------------------------------
// 7. Wave 4: Curved Stone Breakwater Arm & Red Harbor Entrance Lighthouse (防波堤赤灯台)
// ---------------------------------------------------------------------------

function buildBreakwaterAndRedLighthouse(d: Disposables, group: Group) {
  const g = new Group()
  g.name = 'Port_Breakwater_RedLighthouse'
  group.add(g)
  const j = joinery()
  const rand = seededRand(61803)

  // Curved breakwater arm extending from quay SE corner (27.5, 36.8) -> (28.5, 51.0) -> (21.0, 56.5) -> (11.5, 57.0)
  const pts: [number, number][] = [
    [27.5, 36.8],
    [28.5, 44.5],
    [27.8, 51.2],
    [22.4, 55.8],
    [15.8, 57.0],
    [11.5, 57.0],
  ]
  const wallColA = 0x8f958e
  const wallColB = 0x767d77
  const parapetCol = 0xc2c6bd
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i]
    const [x1, z1] = pts[i + 1]
    const mx = (x0 + x1) * 0.5
    const mz = (z0 + z1) * 0.5
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz) + 1.2
    const yaw = -Math.atan2(dz, dx)
    // Lower stone base down to seabed
    j.box([mx, -0.75, mz], len, 2.9, 3.2, yaw, wallColB)
    // Dark wet tidal waterline stain band along entire breakwater base
    j.box([mx, -0.18, mz], len + 0.14, 0.72, 3.36, yaw, 0x2f3a36)
    // Upper flat promenade deck + bevelled masonry coping
    j.box([mx, 0.72, mz], len, 0.24, 3.0, yaw, wallColA)
    j.box([mx, 0.86, mz], len + 0.08, 0.10, 3.16, yaw, parapetCol)
    // Outer sea-wall parapet
    const nx = -dz / Math.hypot(dx, dz)
    const nz = dx / Math.hypot(dx, dz)
    j.box([mx + nx * 1.15, 1.32, mz + nz * 1.15], len, 0.96, 0.58, yaw, parapetCol)
  }

  // Weathered stone riprap boulders softening the breakwater-to-quay seam
  const seamRockGeo = trackGeo(d, new DodecahedronGeometry(1.0, 1))
  const srPos = seamRockGeo.attributes.position
  for (let i = 0; i < srPos.count; i++) {
    const vx = srPos.getX(i), vy = srPos.getY(i), vz = srPos.getZ(i)
    const n = 0.8 + 0.22 * Math.sin(vx * 3.2 + vy * 2.5 + vz * 3.6)
    srPos.setXYZ(i, vx * n, vy * n * 0.65, vz * n)
  }
  seamRockGeo.computeVertexNormals()
  const seamRockMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x5c625d, roughness: 0.94, flatShading: true }),
  )
  const seamSpots: [number, number, number, number][] = [
    [25.8, -0.15, 37.8, 1.35],
    [26.6, 0.05, 39.2, 1.15],
    [29.8, -0.1, 36.6, 1.45],
    [30.2, 0.0, 38.4, 1.25],
    [24.9, -0.25, 39.4, 1.05],
    [29.5, -0.2, 40.2, 1.3],
  ]
  for (const [rx, ry, rz, sc] of seamSpots) {
    const r = new Mesh(seamRockGeo, seamRockMat)
    r.position.set(rx, ry, rz)
    r.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3)
    r.scale.set(sc * 1.1, sc * 0.72, sc)
    r.castShadow = r.receiveShadow = true
    g.add(r)
  }

  // Round caisson pad at tip (11.5, 57.0)
  j.rod([11.5, -2.2, 57.0], [11.5, 0.88, 57.0], 2.85, wallColB)
  j.rod([11.5, 0.88, 57.0], [11.5, 1.16, 57.0], 2.98, parapetCol)

  // Concrete tetrapods lining outer edge of breakwater
  const tetraMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x9aa097, roughness: 0.94, flatShading: true }),
  )
  const legGeo = trackGeo(d, new CylinderGeometry(0.26, 0.42, 1.4, 7))
  legGeo.translate(0, 0.62, 0)
  const tetraCoords: [number, number, number][] = [
    [30.9, 41.2, 1.15],
    [31.2, 46.8, 1.22],
    [30.2, 52.8, 1.25],
    [25.6, 58.2, 1.2],
    [19.2, 59.6, 1.24],
    [13.4, 59.8, 1.18],
  ]
  const dirs = [
    new Vector3(0, 1, 0),
    new Vector3(0.9428, -0.3333, 0),
    new Vector3(-0.4714, -0.3333, 0.8165),
    new Vector3(-0.4714, -0.3333, -0.8165),
  ]
  for (const [tx, tz, sc] of tetraCoords) {
    const t = new Group()
    t.position.set(tx, -0.2, tz)
    t.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.4)
    t.scale.setScalar(sc)
    for (const dir of dirs) {
      const leg = new Mesh(legGeo, tetraMat)
      leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize())
      t.add(leg)
    }
    g.add(t)
  }

  // Red Harbor Entrance Lighthouse (防波堤赤灯台) at tip (11.5, 57.0)
  const lx = 11.5
  const lz = 57.0
  const red = 0xd63626
  const white = 0xf4f2ea
  j.rod([lx, 1.16, lz], [lx, 2.35, lz], 1.72, 0xa8afa7) // octagonal-ish plinth
  j.rod([lx, 2.35, lz], [lx, 8.6, lz], 1.18, red) // bright red cylindrical tower
  j.rod([lx, 6.4, lz], [lx, 6.85, lz], 1.24, white) // white trim band
  j.rod([lx, 8.6, lz], [lx, 8.92, lz], 1.58, white) // gallery deck
  // Gallery railing
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const a2 = ((i + 1) / 10) * Math.PI * 2
    j.rod([lx + Math.cos(a) * 1.48, 8.92, lz + Math.sin(a) * 1.48], [lx + Math.cos(a) * 1.48, 9.8, lz + Math.sin(a) * 1.48], 0.038, white)
    j.rod([lx + Math.cos(a) * 1.48, 9.8, lz + Math.sin(a) * 1.48], [lx + Math.cos(a2) * 1.48, 9.8, lz + Math.sin(a2) * 1.48], 0.045, white)
  }
  j.rod([lx, 8.92, lz], [lx, 10.6, lz], 0.85, red) // lantern dome base

  const domeGeo = trackGeo(d, new SphereGeometry(0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2))
  const domeMat = trackMat(d, new MeshStandardMaterial({ color: red, roughness: 0.42 }))
  const dome = new Mesh(domeGeo, domeMat)
  dome.position.set(lx, 10.6, lz)
  g.add(dome)
  j.rod([lx, 11.45, lz], [lx, 12.25, lz], 0.045, 0x2c3c46)

  // Blinking red marine beacon + soft radial red halo
  const beaconMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xff5a4a,
      emissive: 0xff2818,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    }),
  )
  const beaconCore = new Mesh(trackGeo(d, new SphereGeometry(0.46, 12, 10)), beaconMat)
  beaconCore.position.set(lx, 10.05, lz)
  g.add(beaconCore)

  const redHaloTex = trackTex(d, (() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,140,120,1)')
    grad.addColorStop(0.2, 'rgba(255,58,42,0.72)')
    grad.addColorStop(0.55, 'rgba(220,32,20,0.2)')
    grad.addColorStop(1, 'rgba(180,20,12,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
    const tex = new CanvasTexture(c)
    tex.colorSpace = SRGBColorSpace
    return tex
  })())
  const redHaloMat = trackMat(
    d,
    new SpriteMaterial({
      map: redHaloTex,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  const redHalo = new Sprite(redHaloMat)
  redHalo.position.set(lx, 10.05, lz)
  redHalo.scale.set(5.5, 5.5, 1)
  redHalo.renderOrder = 8
  g.add(redHalo)

  const built = j.build(g, 'Breakwater_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { beaconMat, redHalo }
}

// ---------------------------------------------------------------------------
// 8. Wave 4: Floating Pontoon Pier (浮桟橋) & 3 Moored Wooden Fishing Boats (和船)
// ---------------------------------------------------------------------------

function buildFloatingPontoonAndBoats(d: Disposables, group: Group, haloMat: SpriteMaterial) {
  const g = new Group()
  g.name = 'Port_FloatingPontoon_Boats'
  group.add(g)

  // Pontoon clear of 碧風丸 bow (ferry spans x∈[-18.0,+12.8], z∈[38.3,46.9])
  const px = 19.2
  const j = joinery()
  // Sloped aluminum gangway connecting quay (z=36.8, y=0.46) to pontoon (z=39.2, y=0.28)
  j.box([px, 0.37, 38.0], 1.55, 0.10, 2.8, 0, 0xb8c2c7)
  j.rod([px - 0.74, 0.42, 36.8], [px - 0.74, 1.32, 39.2], 0.036, 0x8b969c)
  j.rod([px + 0.74, 0.42, 36.8], [px + 0.74, 1.32, 39.2], 0.036, 0x8b969c)
  // Floating weathered timber pontoon deck
  j.box([px, 0.18, 44.4], 2.5, 0.28, 10.8, 0, 0x8c6844)
  j.box([px, -0.08, 44.4], 2.35, 0.32, 10.6, 0, 0x3b4449) // float drums
  // Mooring cleats & guide pilings
  for (const pz of [40.2, 44.4, 48.8]) {
    j.rod([px - 1.15, -1.6, pz], [px - 1.15, 1.55, pz], 0.14, 0x455159)
    j.rod([px + 1.15, -1.6, pz], [px + 1.15, 1.55, pz], 0.14, 0x455159)
    j.box([px - 0.9, 0.38, pz - 1.2], 0.18, 0.08, 0.42, 0, 0x243138)
  }
  const pontoonMesh = j.build(g, 'Floating_Pontoon_Pier')
  trackGeo(d, pontoonMesh.geometry)
  if (pontoonMesh.material instanceof Material) trackMat(d, pontoonMesh.material)

  // 3 detailed Japanese coastal wooden fishing boats (和船)
  const boats: { group: Group; phase: number; winMat: MeshStandardMaterial; halo: Sprite }[] = []
  const specs: [number, number, number, number, number][] = [
    [16.2, 41.8, 0, 0x1e6b9c, 0.3],      // cobalt gunwale
    [16.2, 47.4, Math.PI, 0x2c8c78, 1.8], // seafoam gunwale
    [22.4, 44.8, 0.08, 0xc94a38, 3.2],    // vermilion gunwale
  ]
  for (const [bx, bz, byaw, stripeHex, phase] of specs) {
    const bg = new Group()
    bg.position.set(bx, 0.04, bz)
    bg.rotation.y = byaw
    const bj = joinery()

    const s = new Shape()
    s.moveTo(-0.98, -2.5)
    s.lineTo(0.98, -2.5)
    s.lineTo(1.08, 0.8)
    s.quadraticCurveTo(0.92, 2.3, 0, 2.95)
    s.quadraticCurveTo(-0.92, 2.3, -1.08, 0.8)
    s.closePath()
    const hullGeo = trackGeo(d, new ExtrudeGeometry(s, { depth: 0.72, bevelEnabled: false }))
    hullGeo.rotateX(-Math.PI / 2)
    const hullMat = trackMat(d, new MeshStandardMaterial({ color: 0xf0ede2, roughness: 0.62 }))
    const hull = new Mesh(hullGeo, hullMat)
    hull.position.y = -0.22
    hull.castShadow = hull.receiveShadow = true
    bg.add(hull)

    // Gunwale stripe & cedar interior deck
    bj.box([0, 0.44, -0.2], 2.18, 0.14, 4.4, 0, stripeHex)
    bj.box([0, 0.50, -0.2], 1.88, 0.08, 4.2, 0, 0xa87c4e)
    // Coiled rope + red fender ball
    bj.rod([0.6, 0.56, 1.3], [0.6, 0.68, 1.3], 0.22, 0xc9ab76)
    bj.rod([-1.14, 0.28, 0.4], [-1.14, 0.56, 0.4], 0.16, 0xd94b36)
    // Small wooden wheelhouse cabin
    bj.box([0, 1.05, -0.75], 1.25, 1.02, 1.45, 0, 0xeae6da)
    bj.box([0, 1.62, -0.75], 1.42, 0.12, 1.65, 0, stripeHex)
    bj.rod([0, 1.65, -0.15], [0, 3.25, -0.15], 0.04, 0x5c422c)

    const winMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0x3b5868,
        emissive: 0xffc668,
        emissiveIntensity: 0.2,
        roughness: 0.2,
      }),
    )
    const win = new Mesh(trackGeo(d, new BoxGeometry(1.30, 0.36, 0.85)), winMat)
    win.position.set(0, 1.22, -0.55)
    bg.add(win)

    const halo = new Sprite(haloMat)
    halo.position.set(0, 1.85, -0.55)
    halo.scale.set(2.2, 2.2, 1)
    halo.renderOrder = 7
    bg.add(halo)

    const bMesh = bj.build(bg, 'Moored_FishingBoat')
    trackGeo(d, bMesh.geometry)
    if (bMesh.material instanceof Material) trackMat(d, bMesh.material)

    g.add(bg)
    boats.push({ group: bg, phase, winMat, halo })
  }

  return { boats }
}

// ---------------------------------------------------------------------------
// 9. Wave 4: Umi-Shibaura Seaside Pocket Park (海芝公園) & Pine Rock Garden
// ---------------------------------------------------------------------------

function buildUmiShibauraParkAndGarden(
  d: Disposables,
  group: Group,
  haloMat: SpriteMaterial,
  quayTopY: number,
  lamps: LampEntry[],
) {
  const g = new Group()
  g.name = 'Port_UmiShibaura_Park'
  group.add(g)
  const j = joinery()
  const rand = seededRand(31415)

  // Curved timber boardwalk in NW corner (local x∈[-27.5, -13.5], z∈[8.2, 17.6])
  for (let i = 0; i < 12; i++) {
    const t = i / 11
    const bx = -25.8 + t * 11.2
    const bz = 14.8 - Math.sin(t * Math.PI) * 3.2
    j.box([bx, quayTopY + 0.05, bz], 1.15, 0.09, 2.35, -Math.cos(t * Math.PI) * 0.25, i % 2 === 0 ? 0xa37449 : 0x94673f)
  }

  // Wooden pergola draped in blooming purple wisteria (藤) & pink bougainvillea
  const pgX = -21.2
  const pgZ = 11.8
  const pgW = 5.4
  const pgD = 3.2
  for (const dx of [-pgW / 2, pgW / 2]) {
    for (const dz of [-pgD / 2, pgD / 2]) {
      j.box([pgX + dx, quayTopY + 1.35, pgZ + dz], 0.20, 2.7, 0.20, 0, 0x5e412c)
    }
  }
  for (let r = 0; r < 6; r++) {
    const rx = pgX - pgW / 2 + (r / 5) * pgW
    j.box([rx, quayTopY + 2.75, pgZ], 0.14, 0.16, pgD + 0.7, 0, 0x6f4d35)
  }
  for (const dz of [-pgD / 2, pgD / 2]) {
    j.box([pgX, quayTopY + 2.66, pgZ + dz], pgW + 0.8, 0.14, 0.16, 0, 0x5e412c)
  }

  // Lush cascading floral racemes (dense purple/lavender wisteria & pink bougainvillea) + warm fairy lights
  const bloomGeo = trackGeo(d, new IcosahedronGeometry(0.26, 1))
  const wisteriaMat = trackMat(d, new MeshStandardMaterial({ color: 0x8f5fd1, roughness: 0.72 }))
  const lavenderMat = trackMat(d, new MeshStandardMaterial({ color: 0xb998eb, roughness: 0.72 }))
  const bougainMat = trackMat(d, new MeshStandardMaterial({ color: 0xdf649c, roughness: 0.74 }))
  const vineLeafMat = trackMat(d, new MeshStandardMaterial({ color: 0x35693a, roughness: 0.84 }))
  const fairyGeo = trackGeo(d, new SphereGeometry(0.065, 8, 6))
  for (let i = 0; i < 42; i++) {
    const fx = pgX + (rand() - 0.5) * pgW * 0.98
    const fz = pgZ + (rand() - 0.5) * pgD * 0.98
    const leaf = new Mesh(bloomGeo, vineLeafMat)
    leaf.position.set(fx, quayTopY + 2.86, fz)
    leaf.scale.set(1.45, 0.58, 1.45)
    g.add(leaf)
    const flowerMat = i % 5 === 0 ? bougainMat : i % 2 === 0 ? wisteriaMat : lavenderMat
    const raceme = new Mesh(bloomGeo, flowerMat)
    const droop = 0.5 + rand() * 0.55
    raceme.position.set(fx, quayTopY + 2.48 - droop * 0.55, fz)
    raceme.scale.set(0.62, 1.65 + droop * 0.85, 0.62)
    g.add(raceme)
  }
  // Warm hanging fairy lights beneath wisteria canopy
  for (let i = 0; i < 8; i++) {
    const lx = pgX - pgW * 0.42 + (i / 7) * pgW * 0.84
    const lz = pgZ + (i % 2 === 0 ? -0.9 : 0.9)
    const fMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xffd078,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      }),
    )
    const bulb = new Mesh(fairyGeo, fMat)
    bulb.position.set(lx, quayTopY + 2.52, lz)
    g.add(bulb)
    const halo = new Sprite(haloMat)
    halo.position.set(lx, quayTopY + 2.52, lz)
    halo.scale.set(1.25, 1.25, 1)
    halo.renderOrder = 7
    g.add(halo)
    lamps.push({ bulbMat: fMat, halo, baseScale: 1.25, baseIntensity: 1.8 })
  }

  // Park benches beneath pergola
  j.box([pgX - 1.2, quayTopY + 0.45, pgZ], 1.8, 0.08, 0.52, 0, 0xc28a54)
  j.box([pgX + 1.2, quayTopY + 0.45, pgZ], 1.8, 0.08, 0.52, 0, 0xc28a54)

  // Glowing glass-globe park lamps flanking the boardwalk
  const globeGeo = trackGeo(d, new SphereGeometry(0.22, 12, 10))
  for (const [gx, gz] of [[-25.4, 13.8], [-16.6, 10.6]]) {
    j.rod([gx, quayTopY, gz], [gx, quayTopY + 2.45, gz], 0.055, 0x26343c)
    const globeMat = trackMat(
      d,
      new MeshStandardMaterial({
        color: 0xfff8e4,
        emissive: 0xffd27a,
        emissiveIntensity: 0.25,
        roughness: 0.16,
      }),
    )
    const globe = new Mesh(globeGeo, globeMat)
    globe.position.set(gx, quayTopY + 2.65, gz)
    g.add(globe)
    const halo = new Sprite(haloMat)
    halo.position.set(gx, quayTopY + 2.65, gz)
    halo.scale.set(2.8, 2.8, 1)
    halo.renderOrder = 7
    g.add(halo)
    lamps.push({ bulbMat: globeMat, halo, baseScale: 2.8, baseIntensity: 2.0 })
  }

  // Enlarged Setouchi-style "Bell of the Sea" (海の鐘) brass bell arch
  const bx = -13.2
  const bz = 14.5
  j.box([bx, quayTopY + 0.22, bz], 2.8, 0.44, 1.8, 0, 0xb8bdb6)
  j.rod([bx - 0.96, quayTopY + 0.44, bz], [bx - 0.96, quayTopY + 3.65, bz], 0.11, 0xf2f0e6)
  j.rod([bx + 0.96, quayTopY + 0.44, bz], [bx + 0.96, quayTopY + 3.65, bz], 0.11, 0xf2f0e6)
  j.rod([bx - 1.16, quayTopY + 3.65, bz], [bx + 1.16, quayTopY + 3.65, bz], 0.11, 0xf2f0e6)
  const bellGeo = trackGeo(d, new CylinderGeometry(0.18, 0.46, 0.78, 18))
  const bellMat = trackMat(d, new MeshStandardMaterial({ color: 0xe2b14f, metalness: 0.78, roughness: 0.24 }))
  const bell = new Mesh(bellGeo, bellMat)
  bell.position.set(bx, quayTopY + 3.05, bz)
  g.add(bell)

  // Terraced granite-and-pine rock garden behind keeper's cottage (x∈[20.5,26.5], z∈[7.8,12.2])
  j.box([23.6, quayTopY + 0.22, 9.6], 6.4, 0.44, 3.6, 0, 0xa8afa7)
  const pinePadGeo = trackGeo(d, new IcosahedronGeometry(0.55, 1))
  const pineMat = trackMat(d, new MeshStandardMaterial({ color: 0x2e5e3b, roughness: 0.86, flatShading: true }))
  for (const [px, pz, h] of [[21.4, 9.2, 2.2], [23.8, 9.8, 2.8], [25.8, 9.0, 1.9]] as const) {
    j.rod([px, quayTopY + 0.44, pz], [px + 0.25, quayTopY + 0.44 + h * 0.55, pz], 0.14, 0x594230)
    j.rod([px + 0.25, quayTopY + 0.44 + h * 0.55, pz], [px - 0.1, quayTopY + 0.44 + h, pz], 0.09, 0x594230)
    for (let k = 0; k < 3; k++) {
      const pad = new Mesh(pinePadGeo, pineMat)
      pad.position.set(px + (k - 1) * 0.45, quayTopY + 0.44 + h * (0.68 + k * 0.16), pz + (rand() - 0.5) * 0.3)
      pad.scale.set(1.25 - k * 0.18, 0.48, 1.05 - k * 0.12)
      g.add(pad)
    }
  }
  addHydrangeaPot(d, g, 20.6, quayTopY + 0.44, 10.6, 0x5c8fd6, rand)
  addHydrangeaPot(d, g, 26.2, quayTopY + 0.44, 10.8, 0xd67ca3, rand)

  const built = j.build(g, 'UmiShibaura_Park_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)
}

// ---------------------------------------------------------------------------
// 10. Wave 6: Morning Market & Hamayaki Stall (望海朝市・浜焼き処), Squid Carousel,
//     Lighthouse Observation Deck, Festive String Lights & Boat Davit Crane
// ---------------------------------------------------------------------------

function buildMorningMarketAndSquidCarousel(
  d: Disposables,
  group: Group,
  haloMat: SpriteMaterial,
  quayTopY: number,
  lamps: LampEntry[],
) {
  const g = new Group()
  g.name = 'Port_MorningMarket_Hamayaki'
  group.add(g)
  const j = joinery()

  // Positioned cleanly in open central harbor plaza (clear of stairs, kiosk, lighthouse, ferry)
  const mx = -1.2
  const mz = 23.0
  const mW = 7.4
  const mD = 3.8
  const timber = 0x7a4e2f
  const timberDark = 0x4d311d

  // Timber deck apron & 6 structural posts
  j.box([mx, quayTopY + 0.08, mz], mW + 0.6, 0.16, mD + 0.6, 0, 0x9aa29e)
  for (const dx of [-mW / 2 + 0.25, 0, mW / 2 - 0.25]) {
    for (const dz of [-mD / 2 + 0.25, mD / 2 - 0.25]) {
      j.box([mx + dx, quayTopY + 1.55, mz + dz], 0.18, 2.95, 0.18, 0, timberDark)
    }
  }

  // Pitched dark-kawara roof with PBR kawara maps + ridge cap
  const mKawara = getKawaraRoofMaps('charcoal')
  const roofMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        map: mKawara.map,
        bumpMap: mKawara.bumpMap,
        bumpScale: 0.08,
        roughnessMap: mKawara.roughnessMap,
        roughness: 0.72,
      }),
      'solid',
    ),
  )
  const slopeGeo = trackGeo(d, new BoxGeometry(mW + 1.3, 0.14, mD * 0.66))
  for (const side of [-1, 1]) {
    const rs = new Mesh(slopeGeo, roofMat)
    rs.position.set(mx, quayTopY + 3.42, mz + side * 1.12)
    rs.rotation.x = side * 0.32
    rs.castShadow = rs.receiveShadow = true
    g.add(rs)
  }
  j.box([mx, quayTopY + 3.82, mz], mW + 1.45, 0.20, 0.30, 0, 0x4d5d66)

  // Fascia signboard (望海朝市・浜焼き処) facing station walkway (-Z)
  const signTex = trackTex(d, makeMarketSignTexture())
  const signMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffd896,
      emissiveIntensity: 0.16,
      roughness: 0.45,
    }),
  )
  j.box([mx, quayTopY + 3.05, mz - mD / 2 - 0.12], 5.2, 0.92, 0.14, 0, timberDark)
  const signMesh = new Mesh(trackGeo(d, new PlaneGeometry(5.0, 0.84)), signMat)
  signMesh.position.set(mx, quayTopY + 3.05, mz - mD / 2 - 0.20)
  signMesh.rotation.y = Math.PI
  g.add(signMesh)

  // Crushed-ice fish display counter (-X half) with streamlined fish bodies, forked tails & tilted scallops
  j.box([mx - 1.8, quayTopY + 0.56, mz], 3.1, 0.88, 1.35, 0, timber)
  j.box([mx - 1.8, quayTopY + 1.03, mz], 2.95, 0.12, 1.22, 0, 0xd8eff5) // ice base
  // Undulating crushed-ice mounds
  const iceMoundGeo = trackGeo(d, new SphereGeometry(0.32, 10, 7))
  const iceMoundMat = trackMat(d, new MeshStandardMaterial({ color: 0xeaf7fb, roughness: 0.28, metalness: 0.08 }))
  for (let i = 0; i < 6; i++) {
    const mound = new Mesh(iceMoundGeo, iceMoundMat)
    mound.position.set(mx - 2.95 + i * 0.48, quayTopY + 1.06, mz + (i % 2 === 0 ? -0.18 : 0.16))
    mound.scale.set(1.25, 0.28, 1.1)
    g.add(mound)
  }
  // Sculpted streamlined fish bodies + forked tail fins at natural diagonal angles
  const fishBodyGeo = trackGeo(d, new SphereGeometry(0.11, 10, 8))
  fishBodyGeo.scale(0.62, 0.42, 2.65)
  const tailGeo = trackGeo(d, new ConeGeometry(0.09, 0.16, 4))
  tailGeo.rotateX(Math.PI / 2)
  tailGeo.scale(0.32, 1.1, 1.0)
  const fishSpots: [number, number, number, number, number][] = [
    [-2.85, -0.16, 0.22, 0x9ab3c7, 1.08], // mackerel silver-blue
    [-2.35, -0.12, -0.18, 0xe06d57, 0.96], // red sea bream (真鯛)
    [-1.85, -0.18, 0.28, 0xc9d6e0, 1.05], // silver bream
    [-1.35, -0.10, -0.25, 0xe3785f, 0.92], // red snapper
    [-0.85, -0.16, 0.16, 0x7f9fb8, 1.02], // mackerel
  ]
  for (const [ox, oz, yaw, fHex, sc] of fishSpots) {
    const fg = new Group()
    fg.position.set(mx + ox, quayTopY + 1.13, mz + oz)
    fg.rotation.set(0.05, yaw, 0.12)
    fg.scale.setScalar(sc)
    const fMat = trackMat(d, new MeshStandardMaterial({ color: fHex, roughness: 0.28, metalness: 0.32 }))
    const body = new Mesh(fishBodyGeo, fMat)
    const tail = new Mesh(tailGeo, fMat)
    tail.position.z = -0.31
    fg.add(body, tail)
    g.add(fg)
  }
  // Tilted ridged scallop shells scattered on front ice edge
  const scallopGeo = trackGeo(d, new SphereGeometry(0.09, 9, 6))
  scallopGeo.scale(1.1, 0.28, 1.0)
  const scallopMat = trackMat(d, new MeshStandardMaterial({ color: 0xf4e6d2, roughness: 0.55 }))
  for (let s = 0; s < 5; s++) {
    const sc = new Mesh(scallopGeo, scallopMat)
    sc.position.set(mx - 2.75 + s * 0.46, quayTopY + 1.12, mz + 0.36 + (s % 2) * 0.06)
    sc.rotation.set(-0.28, s * 0.7, 0.14)
    g.add(sc)
  }
  // Wooden price tag placard (真鯛 / イカ焼き / サザエ)
  const priceTex = trackTex(d, makeMarketPriceTagTexture())
  const priceMat = trackMat(d, new MeshStandardMaterial({ map: priceTex, roughness: 0.6 }))
  const priceSign = new Mesh(trackGeo(d, new PlaneGeometry(1.75, 0.42)), priceMat)
  priceSign.position.set(mx - 1.8, quayTopY + 1.48, mz - 0.56)
  priceSign.rotation.y = Math.PI
  g.add(priceSign)

  // Fluttering indigo & cream noren curtains (朝市 / 浜焼) hung beneath eaves
  const norenA = trackTex(d, makeNorenTexture('朝市', true))
  const norenB = trackTex(d, makeNorenTexture('浜焼', false))
  const norenGeo = trackGeo(d, new PlaneGeometry(0.72, 1.05))
  const norenMatA = trackMat(d, new MeshStandardMaterial({ map: norenA, side: DoubleSide, roughness: 0.88 }))
  const norenMatB = trackMat(d, new MeshStandardMaterial({ map: norenB, side: DoubleSide, roughness: 0.88 }))
  for (let i = 0; i < 4; i++) {
    const nm = new Mesh(norenGeo, i % 2 === 0 ? norenMatA : norenMatB)
    nm.position.set(mx - 2.25 + i * 1.5, quayTopY + 2.38, mz - mD / 2 - 0.18)
    nm.rotation.y = Math.PI
    g.add(nm)
  }

  // A-frame chalkboard menu (本日水揚げ) beside stall entrance
  const bbX = mx - 4.1
  const bbZ = mz - 0.2
  j.box([bbX, quayTopY + 0.62, bbZ], 0.14, 1.24, 0.78, 0.22, timberDark)
  const bbTex = trackTex(d, makeBlackboardTexture())
  const bbMat = trackMat(d, new MeshStandardMaterial({ map: bbTex, roughness: 0.68 }))
  const bbFace = new Mesh(trackGeo(d, new PlaneGeometry(0.72, 1.08)), bbMat)
  bbFace.position.set(bbX - 0.08, quayTopY + 0.64, bbZ)
  bbFace.rotation.y = -Math.PI / 2 + 0.22
  g.add(bbFace)

  // 2 outdoor harbor eating tables (upturned beer crates + stools + grilled squid skewers + teacups)
  for (const [tx, tz] of [[mx - 1.2, mz + 4.4], [mx + 2.8, mz + 4.4]] as const) {
    // Upturned red/yellow beer crate table base + wood plank top
    j.box([tx, quayTopY + 0.34, tz], 0.72, 0.68, 0.72, 0.1, tx < 0 ? 0xc94532 : 0xd9a83b)
    j.box([tx, quayTopY + 0.71, tz], 1.15, 0.07, 1.15, 0.1, 0xb88652)
    // Grilled squid skewer & ceramic teacup on table
    j.rod([tx - 0.22, quayTopY + 0.76, tz], [tx + 0.18, quayTopY + 0.76, tz + 0.12], 0.045, 0xd8a86e)
    j.rod([tx + 0.24, quayTopY + 0.75, tz - 0.18], [tx + 0.24, quayTopY + 0.88, tz - 0.18], 0.06, 0x3b6e7d)
    // 2 wooden stools flanking table
    for (const sx of [-0.95, 0.95]) {
      j.rod([tx + sx, quayTopY, tz], [tx + sx, quayTopY + 0.44, tz], 0.18, timberDark)
      j.rod([tx + sx, quayTopY + 0.44, tz], [tx + sx, quayTopY + 0.48, tz], 0.22, 0xc28f5a)
    }
  }

  // Stacked yellow/wood fish crates + coiled orange trawl rope + red-white lifebuoy
  j.box([mx + 4.2, quayTopY + 0.21, mz + 0.9], 0.92, 0.42, 0.62, 0.2, 0xd9a83b)
  j.box([mx + 4.2, quayTopY + 0.63, mz + 0.9], 0.92, 0.42, 0.62, -0.15, 0xb88a54)
  const orangeRopeGeo = trackGeo(d, new TorusGeometry(0.38, 0.065, 8, 20))
  const orangeRopeMat = trackMat(d, new MeshStandardMaterial({ color: 0xe06d2e, roughness: 0.9 }))
  const oRope = new Mesh(orangeRopeGeo, orangeRopeMat)
  oRope.rotation.x = Math.PI / 2
  oRope.position.set(mx + 4.4, quayTopY + 0.08, mz - 0.5)
  g.add(oRope)
  const ringGeo = trackGeo(d, new TorusGeometry(0.38, 0.095, 10, 24))
  const ringMat = trackMat(d, new MeshStandardMaterial({ color: 0xd9432e, roughness: 0.45 }))
  const ring = new Mesh(ringGeo, ringMat)
  ring.position.set(mx + mW / 2 - 0.12, quayTopY + 1.55, mz + mD / 2 - 0.22)
  ring.rotation.y = Math.PI / 2
  g.add(ring)

  // Charcoal Hamayaki grill (+X half): dark-ash bed, subtle glowing charcoal lumps, iron wire grate, squid skewers & light smoke
  j.box([mx + 1.8, quayTopY + 0.56, mz], 2.7, 0.88, 1.25, 0, 0x3b3532)
  j.box([mx + 1.8, quayTopY + 1.01, mz], 2.38, 0.08, 0.96, 0, 0x242120) // dark ash bed
  const emberMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x3d221c,
      emissive: 0xb83818,
      emissiveIntensity: 0.52,
      roughness: 0.86,
    }),
  )
  const lumpGeo = trackGeo(d, new DodecahedronGeometry(0.085, 0))
  for (let k = 0; k < 10; k++) {
    const lump = new Mesh(lumpGeo, emberMat)
    lump.position.set(
      mx + 0.92 + (k % 5) * 0.44 + (k >= 5 ? 0.16 : -0.06),
      quayTopY + 1.06,
      mz + (k >= 5 ? 0.18 : -0.18),
    )
    lump.scale.set(1.25, 0.55, 0.95)
    g.add(lump)
  }
  // Fine dark-iron wire grill grate
  for (let r = 0; r < 9; r++) {
    j.rod([mx + 0.65 + r * 0.28, quayTopY + 1.13, mz - 0.46], [mx + 0.65 + r * 0.28, quayTopY + 1.13, mz + 0.46], 0.011, 0x1a1e22)
  }
  for (let c = 0; c < 4; c++) {
    j.rod([mx + 0.62, quayTopY + 1.13, mz - 0.36 + c * 0.24], [mx + 2.95, quayTopY + 1.13, mz - 0.36 + c * 0.24], 0.011, 0x1a1e22)
  }
  // 3 bamboo-skewered grilled squid resting on grate
  for (const sx of [1.15, 1.82, 2.48]) {
    j.rod([mx + sx - 0.08, quayTopY + 1.16, mz - 0.38], [mx + sx + 0.06, quayTopY + 1.16, mz + 0.36], 0.012, 0xcab07c)
    j.box([mx + sx, quayTopY + 1.18, mz - 0.04], 0.22, 0.055, 0.42, 0.18, 0xd4a26a)
  }
  // Soft rising translucent smoke wisps above grill
  const smokeMat = trackMat(
    d,
    new MeshBasicMaterial({
      color: 0xeaf0f2,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  )
  const smokeGeo = trackGeo(d, new SphereGeometry(0.28, 8, 6))
  for (let s = 0; s < 3; s++) {
    const wisp = new Mesh(smokeGeo, smokeMat)
    wisp.position.set(mx + 1.45 + s * 0.35, quayTopY + 1.48 + s * 0.36, mz + (s % 2 === 0 ? -0.1 : 0.1))
    wisp.scale.set(1.2 + s * 0.25, 0.8 + s * 0.15, 1.1)
    g.add(wisp)
  }

  // 6 hanging red paper lanterns (赤提灯) glowing warmly along eaves
  const chouchinGeo = trackGeo(d, new CylinderGeometry(0.16, 0.16, 0.42, 12))
  for (const lz of [mz - mD / 2 - 0.35, mz + mD / 2 + 0.35]) {
    for (const dx of [-2.6, 0, 2.6]) {
      const cMat = trackMat(
        d,
        new MeshStandardMaterial({
          color: 0xe64532,
          emissive: 0xff6232,
          emissiveIntensity: 0.35,
          roughness: 0.5,
        }),
      )
      const lantern = new Mesh(chouchinGeo, cMat)
      lantern.position.set(mx + dx, quayTopY + 2.48, lz)
      g.add(lantern)
      const halo = new Sprite(haloMat)
      halo.position.set(mx + dx, quayTopY + 2.48, lz)
      halo.scale.set(2.0, 2.0, 1)
      halo.renderOrder = 7
      g.add(halo)
      lamps.push({ bulbMat: cMat, halo, baseScale: 2.0, baseIntensity: 1.9 })
    }
  }

  // 4 fluttering Tairyo-bata (大漁旗) on angled bamboo poles flanking stall
  const tairyoFlags: { mesh: Mesh; basePositions: Float32Array; phase: number }[] = []
  const flagAnchors: [number, number, number][] = [
    [mx - 4.35, mz - 1.95, 0.18],
    [mx + 4.35, mz - 1.95, -0.18],
    [mx - 4.35, mz + 1.95, 0.22],
    [mx + 4.35, mz + 1.95, -0.22],
  ]
  for (let i = 0; i < flagAnchors.length; i++) {
    const [fx, fz, lean] = flagAnchors[i]
    j.rod([fx, quayTopY, fz], [fx + lean * 2.2, quayTopY + 5.6, fz], 0.055, 0xb59c64)
    const fTex = trackTex(d, makeTairyoFlagTexture(i))
    const fGeo = trackGeo(d, new PlaneGeometry(1.95, 1.22, 8, 2))
    const basePositions = new Float32Array(fGeo.attributes.position.array)
    const fMat = trackMat(
      d,
      new MeshStandardMaterial({
        map: fTex,
        side: DoubleSide,
        roughness: 0.78,
      }),
    )
    const fMesh = new Mesh(fGeo, fMat)
    fMesh.position.set(fx + lean * 2.1 + 0.95, quayTopY + 4.75, fz)
    g.add(fMesh)
    tairyoFlags.push({ mesh: fMesh, basePositions, phase: i * 1.3 })
  }

  // Dynamic rotating bamboo squid-drying carousel (イカ回転干し) at (4.6, quayTopY, 24.4)
  const sqX = 4.6
  const sqZ = 24.4
  j.rod([sqX, quayTopY, sqZ], [sqX, quayTopY + 2.9, sqZ], 0.09, timberDark)
  j.box([sqX, quayTopY + 0.12, sqZ], 1.15, 0.24, 1.15, 0, 0x8d938c)
  const squidPivot = new Group()
  squidPivot.position.set(sqX, quayTopY + 2.75, sqZ)
  g.add(squidPivot)
  const sqJ = joinery()
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const ex = Math.cos(a) * 1.55
    const ez = Math.sin(a) * 1.55
    sqJ.rod([0, 0, 0], [ex, 0, ez], 0.036, 0xc2aa6c)
    // Hanging dried squid along each bamboo arm
    for (const r of [0.65, 1.05, 1.42]) {
      const sx = Math.cos(a) * r
      const sz = Math.sin(a) * r
      sqJ.rod([sx, 0, sz], [sx, -0.26, sz], 0.01, 0xc9b898)
      sqJ.box([sx, -0.46, sz], 0.24, 0.42, 0.045, -a, 0xf2e6cc)
      sqJ.box([sx, -0.76, sz], 0.14, 0.22, 0.038, -a, 0xe8d4ae)
    }
  }
  const sqMesh = sqJ.build(squidPivot, 'Squid_Carousel_Spinner')
  trackGeo(d, sqMesh.geometry)
  if (sqMesh.material instanceof Material) trackMat(d, sqMesh.material)

  const built = j.build(g, 'MorningMarket_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { signMat, emberMat, tairyoFlags, squidPivot }
}

function buildLighthouseObservationDeck(d: Disposables, group: Group, quayTopY: number) {
  const g = new Group()
  g.name = 'Port_Lighthouse_ObservationDeck'
  group.add(g)
  const j = joinery()

  // Elevated timber deck beside lighthouse plinth at (12.2, quayTopY, 24.8) with PBR warmCedar maps
  const dx = 12.2
  const dz = 24.8
  const deckY = quayTopY + 1.15
  const obsCedar = getWoodPlankMaps('warmCedar')
  const obsDeckMat = trackMat(
    d,
    applySeasonalSurface(
      new MeshStandardMaterial({
        map: obsCedar.map,
        bumpMap: obsCedar.bumpMap,
        bumpScale: 0.06,
        roughnessMap: obsCedar.roughnessMap,
        roughness: 0.8,
      }),
      'solid',
    ),
  )
  const obsDeckMesh = new Mesh(trackGeo(d, new BoxGeometry(4.6, 0.20, 4.2)), obsDeckMat)
  obsDeckMesh.position.set(dx, deckY - 0.1, dz)
  obsDeckMesh.castShadow = obsDeckMesh.receiveShadow = true
  g.add(obsDeckMesh)
  for (const cx of [-2.0, 2.0]) {
    for (const cz of [-1.8, 1.8]) {
      j.box([dx + cx, quayTopY + 0.55, dz + cz], 0.22, 1.1, 0.22, 0, 0x5c3e27)
    }
  }
  // Wooden steps on -X side down to flagstone quay
  for (let i = 0; i < 4; i++) {
    j.box([dx - 2.55 - i * 0.34, deckY - 0.25 - i * 0.24, dz], 0.38, 0.18, 1.8, 0, 0x8f643e)
  }
  // Cedar railings on seaward (+Z) & outer edges
  for (const a of [[dx - 2.2, dz + 2.0, dx + 2.2, dz + 2.0], [dx + 2.2, dz - 2.0, dx + 2.2, dz + 2.0]] as const) {
    j.rod([a[0], deckY + 1.0, a[1]], [a[2], deckY + 1.0, a[3]], 0.05, 0x5c3e27)
    j.rod([a[0], deckY + 0.52, a[1]], [a[2], deckY + 0.52, a[3]], 0.032, 0x6e4a2f)
  }

  // 2 brass coin-operated binocular telescopes facing the strait
  const brass = 0xd9a84e
  for (const bx of [dx - 1.05, dx + 0.95]) {
    j.rod([bx, deckY, dz + 1.35], [bx, deckY + 1.38, dz + 1.35], 0.07, 0x2a3942)
    j.rod([bx, deckY + 1.42, dz + 1.15], [bx, deckY + 1.48, dz + 1.65], 0.095, brass)
    j.rod([bx - 0.07, deckY + 1.44, dz + 1.4], [bx - 0.07, deckY + 1.48, dz + 1.68], 0.055, brass)
    j.rod([bx + 0.07, deckY + 1.44, dz + 1.4], [bx + 0.07, deckY + 1.48, dz + 1.68], 0.055, brass)
  }

  // Bronze compass rose plaque (方位盤) on stone pedestal
  j.rod([dx, deckY, dz - 0.25], [dx, deckY + 0.95, dz - 0.25], 0.26, 0xa8afa7)
  const compTex = trackTex(d, makeCompassRoseTexture())
  const compGeo = trackGeo(d, new CylinderGeometry(0.46, 0.46, 0.06, 24))
  const compMat = trackMat(d, new MeshStandardMaterial({ map: compTex, metalness: 0.45, roughness: 0.4 }))
  const comp = new Mesh(compGeo, compMat)
  comp.position.set(dx, deckY + 0.98, dz - 0.25)
  g.add(comp)

  // Spinning metal cup anemometer on NE corner mast
  j.rod([dx + 1.9, deckY, dz - 1.6], [dx + 1.9, deckY + 3.4, dz - 1.6], 0.05, 0x3b4852)
  const anemoPivot = new Group()
  anemoPivot.position.set(dx + 1.9, deckY + 3.45, dz - 1.6)
  g.add(anemoPivot)
  const anJ = joinery()
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    anJ.rod([0, 0, 0], [Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48], 0.018, 0xd0d6d8)
    anJ.box([Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48], 0.14, 0.14, 0.14, -a, 0xd94b36)
  }
  const anMesh = anJ.build(anemoPivot, 'Anemometer_Spinner')
  trackGeo(d, anMesh.geometry)
  if (anMesh.material instanceof Material) trackMat(d, anMesh.material)

  const built = j.build(g, 'ObservationDeck_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return { anemoPivot }
}

function buildFestiveStringLights(
  d: Disposables,
  group: Group,
  haloMat: SpriteMaterial,
  quayTopY: number,
  lamps: LampEntry[],
) {
  const g = new Group()
  g.name = 'Port_Festive_StringLights'
  group.add(g)
  const j = joinery()
  const bulbGeo = trackGeo(d, new SphereGeometry(0.11, 8, 6))

  const spans: [Vector3, Vector3][] = [
    [new Vector3(15.2, quayTopY + 17.8, 22.8), new Vector3(9.5, quayTopY + 4.4, 12.6)],
    [new Vector3(15.2, quayTopY + 17.8, 23.4), new Vector3(16.5, quayTopY + 4.4, 34.8)],
  ]
  for (const [p0, p1] of spans) {
    const segs = 10
    let prev = p0
    for (let i = 1; i <= segs; i++) {
      const t = i / segs
      const cur = new Vector3().lerpVectors(p0, p1, t)
      cur.y -= Math.sin(t * Math.PI) * 1.45
      j.rod([prev.x, prev.y, prev.z], [cur.x, cur.y, cur.z], 0.018, 0x262e34)
      if (i < segs) {
        const bMat = trackMat(
          d,
          new MeshStandardMaterial({
            color: 0xfff6d4,
            emissive: 0xffc864,
            emissiveIntensity: 0.35,
            roughness: 0.2,
          }),
        )
        const b = new Mesh(bulbGeo, bMat)
        b.position.copy(cur)
        g.add(b)
        if (i % 2 === 0) {
          const halo = new Sprite(haloMat)
          halo.position.copy(cur)
          halo.scale.set(1.6, 1.6, 1)
          halo.renderOrder = 7
          g.add(halo)
          lamps.push({ bulbMat: bMat, halo, baseScale: 1.6, baseIntensity: 2.0 })
        }
      }
      prev = cur
    }
  }
  const built = j.build(g, 'StringLights_Cables')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)
}

function buildBoatDavitCrane(d: Disposables, group: Group, quayTopY: number) {
  const g = new Group()
  g.name = 'Port_Teal_Davit_Crane'
  group.add(g)
  const j = joinery()
  // Vintage teal manual boat davit crane beside floating pontoon pier
  const cx = 22.8
  const cz = 36.2
  const teal = 0x1e8a8e
  const steel = 0x2a363e
  j.box([cx, quayTopY + 0.08, cz], 0.92, 0.16, 0.92, 0, steel)
  j.rod([cx, quayTopY + 0.16, cz], [cx, quayTopY + 3.4, cz], 0.14, teal)
  j.rod([cx, quayTopY + 3.4, cz], [cx, quayTopY + 3.85, cz + 2.4], 0.11, teal)
  j.rod([cx, quayTopY + 2.1, cz], [cx, quayTopY + 3.6, cz + 1.5], 0.075, teal)
  // Winch drum, hand crank & cable + hook
  j.rod([cx - 0.25, quayTopY + 1.35, cz + 0.18], [cx + 0.25, quayTopY + 1.35, cz + 0.18], 0.16, steel)
  j.rod([cx + 0.26, quayTopY + 1.35, cz + 0.18], [cx + 0.42, quayTopY + 1.62, cz + 0.18], 0.025, 0xd9a84e)
  j.rod([cx, quayTopY + 3.82, cz + 2.38], [cx, quayTopY + 1.25, cz + 2.38], 0.02, 0xcad0d2)
  j.box([cx, quayTopY + 1.15, cz + 2.38], 0.16, 0.24, 0.16, 0, 0xd9a84e)

  const built = j.build(g, 'BoatDavit_Crane_Structure')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)
}

// ---------------------------------------------------------------------------
// 11. Wave 9: Authentic Showa enamel signs, shop boards, backlit case & safety posts
// ---------------------------------------------------------------------------

type FramedSign = ReturnType<typeof buildFramedSign>

function buildPortSignage(group: Group, quayTopY: number) {
  const signs: FramedSign[] = []
  const FACE_STATION = Math.PI // poster front faces local -Z (toward SK03 platform)
  const place = (
    id: PosterId,
    style: SignStyle,
    width: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    extra: { postHeight?: number } = {},
  ) => {
    const s = buildFramedSign({ id, style, width, ...extra })
    s.group.position.set(x, y, z)
    s.group.rotation.y = yaw
    group.add(s.group)
    signs.push(s)
    return s
  }

  // Morning market: A-frame easel in front + menu board on the east front post
  const mx = -1.2
  const mz = 23.0
  place('shop-asaichi-hamayaki', 'shopAFrame', 0.68, -3.8, quayTopY, 19.6, FACE_STATION)
  place('shop-shirasu-don', 'shopBoard', 0.82, mx + 3.45, quayTopY + 1.9, mz - 1.78, FACE_STATION)

  // Seaside tea kiosk (海風茶屋) east wall: weathered Showa enamel signs facing the market (+X)
  place('enamel-tackle', 'enamel', 0.72, -12.085, quayTopY + 1.72, 21.55, Math.PI / 2)
  place('enamel-local-miso', 'enamel', 0.72, -12.085, quayTopY + 1.72, 24.15, Math.PI / 2)

  // Backlit glass display case for the lighthouse-port poster on two timber posts
  const pj = joinery()
  for (const px of [8.45, 9.95]) pj.rod([px, quayTopY, 29.6], [px, quayTopY + 2.3, 29.6], 0.06, 0x5c3e27)
  const pm = pj.build(group, 'Port_DisplayCase_Posts')
  const postGeo = pm.geometry
  const postMat = pm.material as Material
  place('poster-lighthouse-port', 'glassCase', 0.92, 9.2, quayTopY + 1.58, 29.45, FACE_STATION)

  // Safety posts: harbor caution beside the davit crane, tsunami evacuation beside SK03 stairs
  place('safety-harbor-caution', 'safetyPost', 0.84, 24.6, quayTopY, 35.3, FACE_STATION)
  place('safety-tsunami-evac', 'safetyPost', 0.8, -5.4, quayTopY, 8.3, FACE_STATION)

  return {
    signs,
    updateDaylight(daylight: number) {
      for (const s of signs) s.updateDaylight(daylight)
    },
    dispose() {
      for (const s of signs) s.dispose()
      postGeo.dispose()
      postMat.dispose()
    },
  }
}

// ---------------------------------------------------------------------------
// Main Export
// ---------------------------------------------------------------------------

export function buildPortDistrict(haloMat: SpriteMaterial): PortDistrictController {
  const d: Disposables = { geos: [], mats: [], texs: [] }
  const lamps: LampEntry[] = []

  const group = new Group()
  group.name = 'Archipelago_SK03_Port'

  const st = stations.find((s) => s.id === 'SK03')
  if (st) {
    group.position.set(st.pos[0], 0, st.pos[2])
    group.rotation.y = st.yaw
  }

  const { quayTopY, quayZ1 } = buildHarborQuay(d, group)
  const { pennants } = buildHarborProps(d, group, haloMat, quayTopY, quayZ1, lamps)
  const breakwater = buildBreakwaterAndRedLighthouse(d, group)
  const pontoon = buildFloatingPontoonAndBoats(d, group, haloMat)
  buildUmiShibauraParkAndGarden(d, group, haloMat, quayTopY, lamps)
  const market = buildMorningMarketAndSquidCarousel(d, group, haloMat, quayTopY, lamps)
  const obsDeck = buildLighthouseObservationDeck(d, group, quayTopY)
  buildFestiveStringLights(d, group, haloMat, quayTopY, lamps)
  buildBoatDavitCrane(d, group, quayTopY)
  const signage = buildPortSignage(group, quayTopY)

  // Lighthouse on the seaward-east corner overlooking the strait
  const lighthouse = buildLighthouse(d, haloMat)
  lighthouse.group.position.set(17.5, quayTopY, 21.5)
  lighthouse.group.rotation.y = Math.PI * 0.22
  group.add(lighthouse.group)

  // Keeper's cottage tucked on landward side beside the lighthouse
  const cottage = buildKeepersCottage(d, haloMat, lamps)
  cottage.group.position.set(22.2, quayTopY, 13.8)
  cottage.group.rotation.y = -Math.PI * 0.14
  group.add(cottage.group)

  // Double-deck mail ferry (碧風丸 / HEKIFU MARU) moored beside the front quay wall
  const ferry = buildFerry(d)
  ferry.group.position.set(-4.5, 0.04, 42.6)
  ferry.group.rotation.y = Math.PI / 2
  group.add(ferry.group)

  // Boarding gangway connecting quay coping to ferry main deck
  const gj = joinery()
  gj.box([-4.5, 1.32, 38.0], 2.2, 0.14, 2.8, 0, 0x9c6e44)
  gj.rod([-5.5, 0.44, 36.8], [-5.5, 2.15, 39.2], 0.045, 0x2c3c46)
  gj.rod([-3.5, 0.44, 36.8], [-3.5, 2.15, 39.2], 0.045, 0x2c3c46)
  gj.rod([-5.5, 1.34, 36.8], [-5.5, 2.95, 39.2], 0.04, 0x2c3c46)
  gj.rod([-3.5, 1.34, 36.8], [-3.5, 2.95, 39.2], 0.04, 0x2c3c46)
  const gangwayMesh = gj.build(group, 'Ferry_Gangway')
  trackGeo(d, gangwayMesh.geometry)
  if (gangwayMesh.material instanceof Material) trackMat(d, gangwayMesh.material)

  // Seaside tea & dagashiya kiosk (海風茶屋・粗点心)
  const kiosk = buildDagashiyaKiosk(d, haloMat, lamps)
  kiosk.group.position.set(-15.5, quayTopY, 22.8)
  kiosk.group.rotation.y = -Math.PI * 0.5
  group.add(kiosk.group)

  const flagBase = new Float32Array(kiosk.iceFlag.geometry.attributes.position.array)

  return {
    group,
    update(elapsed: number, daylight: number, _cameraPos: Vector3) {
      const night = Math.max(0, Math.min(1, 1 - daylight * 1.35))
      signage.updateDaylight(daylight)

      // Lighthouse rotation + organic volumetric beam intensity
      lighthouse.beamPivot.rotation.y = elapsed * 0.52
      lighthouse.lensPivot.rotation.y = elapsed * 0.52
      lighthouse.beamMat.uniforms.uOpacity.value = 0.08 + night * 0.92
      lighthouse.glassMat.emissiveIntensity = 0.25 + night * 1.4
      lighthouse.lensMat.emissiveIntensity = 0.7 + night * 2.1
      lighthouse.halo.scale.setScalar(4.0 + night * 9.5)

      // Blinking red breakwater lighthouse marine beacon
      const blink = Math.sin(elapsed * 3.1) > 0.15 ? 1.0 : 0.22
      breakwater.beaconMat.emissiveIntensity = (0.35 + night * 2.2) * blink
      breakwater.redHalo.scale.setScalar((1.6 + night * 6.0) * (0.45 + 0.55 * blink))

      // Moored fishing boats gentle bobbing & warm cabin night lamps
      for (const b of pontoon.boats) {
        b.group.position.y = 0.04 + Math.sin(elapsed * 1.15 + b.phase) * 0.065
        b.group.rotation.z = Math.sin(elapsed * 0.78 + b.phase) * 0.028
        b.winMat.emissiveIntensity = 0.14 + night * 1.65
        b.halo.scale.setScalar(0.5 + night * 2.0)
      }

      // Keeper's cottage warm window glow
      cottage.winMat.emissiveIntensity = 0.08 + night * 1.35

      // Ferry gentle sea-swell bobbing & radar sweep
      ferry.group.position.y = 0.04 + Math.sin(elapsed * 0.85) * 0.09
      ferry.group.rotation.z = Math.sin(elapsed * 0.52 + 0.6) * 0.018
      ferry.group.rotation.x = Math.cos(elapsed * 0.64) * 0.008
      ferry.winMat.emissiveIntensity = 0.12 + night * 1.45
      ferry.radarBar.rotation.y = elapsed * 2.2

      // Kiosk signs & lighting
      kiosk.signMat.emissiveIntensity = 0.08 + night * 1.0
      kiosk.glowMat.emissiveIntensity = 0.16 + night * 1.55
      kiosk.vmMat.emissiveIntensity = 0.22 + night * 1.25

      // Fluttering 氷 flag
      const fPos = kiosk.iceFlag.geometry.attributes.position as Float32BufferAttribute
      for (let i = 0; i < fPos.count; i++) {
        const bx = flagBase[i * 3]
        const by = flagBase[i * 3 + 1]
        const v = (0.51 - by) / 1.02
        const wave = Math.sin(elapsed * 4.2 + by * 6.0 + bx * 3.0) * 0.085 * v
        fPos.setZ(i, wave)
      }
      fPos.needsUpdate = true

      // Maritime signal pennants waving in sea breeze
      for (const p of pennants) {
        const attr = p.mesh.geometry.attributes.position as Float32BufferAttribute
        for (let i = 0; i < attr.count; i++) {
          const bx = p.basePositions[i * 3]
          const u = (bx + 0.525) / 1.05
          attr.setZ(i, Math.sin(elapsed * 5.2 + u * 5.5 + p.phase) * 0.09 * u)
        }
        attr.needsUpdate = true
      }

      // Wave 6: Market sign, charcoal embers, fluttering 大漁旗, spinning squid carousel & anemometer
      market.signMat.emissiveIntensity = 0.1 + night * 1.1
      market.emberMat.emissiveIntensity = (0.38 + night * 0.58) * (0.88 + 0.12 * Math.sin(elapsed * 4.2))
      market.squidPivot.rotation.y = elapsed * 0.85
      obsDeck.anemoPivot.rotation.y = elapsed * 3.8
      for (const f of market.tairyoFlags) {
        const attr = f.mesh.geometry.attributes.position as Float32BufferAttribute
        for (let i = 0; i < attr.count; i++) {
          const bx = f.basePositions[i * 3]
          const u = (bx + 0.975) / 1.95
          attr.setZ(i, Math.sin(elapsed * 3.8 + u * 4.5 + f.phase) * 0.14 * u)
        }
        attr.needsUpdate = true
      }

      // Harbor lamp posts & porch sconces
      for (const l of lamps) {
        l.bulbMat.emissiveIntensity = 0.18 + night * l.baseIntensity
        const sc = l.baseScale * (0.28 + night * 0.85)
        l.halo.scale.set(sc, sc, 1)
      }
    },
    dispose() {
      signage.dispose()
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      for (const t of d.texs) t.dispose()
    },
  }
}
