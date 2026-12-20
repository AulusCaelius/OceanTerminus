import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  LinearFilter,
  SRGBColorSpace,
  SpriteMaterial,
  type Scene,
  type Vector3,
} from 'three'
import type { Quality } from '../atmosphere'
import { buildFlowerHill, buildStraitLandmarks } from './flowerHill'
import { buildPortDistrict } from './portDistrict'
import { buildDistantArchipelago } from './distantArchipelago'
import { buildInnerBayDetails } from './innerBayDetails'

export interface ArchipelagoController {
  update(elapsed: number, daylight: number, cameraPos: Vector3, quality: Quality): void
  dispose(): void
}

function makeHaloTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,252,235,1)')
  grad.addColorStop(0.14, 'rgba(255,232,164,0.75)')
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

export function createArchipelago(scene: Scene): ArchipelagoController {
  const root = new Group()
  root.name = 'Archipelago'
  scene.add(root)

  const haloTex = makeHaloTexture()
  const haloMat = new SpriteMaterial({
    map: haloTex,
    color: 0xffd27a,
    blending: AdditiveBlending,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  })

  // Compose upgraded Wave 2 landmark modules:
  // - SK03 望海灯塔港 (lighthouse, keeper's cottage, ferry 碧風丸, kiosk 海風茶屋・粗点心)
  // - SK04 風鈴花見ヶ丘 (sculpted hill, stone stairs, 3 machiya cottages, shrine 花見海神社, meadow, fireflies)
  // - Strait sea stacks & blinking navigation buoys
  const port = buildPortDistrict(haloMat)
  const hill = buildFlowerHill(haloMat)
  const strait = buildStraitLandmarks(haloMat)
  const distant = buildDistantArchipelago(haloMat)
  const innerBay = buildInnerBayDetails(haloMat)

  root.add(port.group, hill.group, strait.group, distant.group, innerBay.group)

  function update(elapsed: number, daylight: number, cameraPos: Vector3, quality: Quality) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const glow = Math.pow(night, 1.3)
    haloMat.opacity = 0.06 + glow * 0.68

    port.update(elapsed, daylight, cameraPos)
    hill.update(elapsed, daylight, cameraPos, quality)
    strait.update(elapsed, daylight)
    distant.update(elapsed, daylight)
    innerBay.update(elapsed, daylight)
  }

  function dispose() {
    scene.remove(root)
    port.dispose()
    hill.dispose()
    strait.dispose()
    distant.dispose()
    innerBay.dispose()
    haloMat.dispose()
    haloTex.dispose()
  }

  return { update, dispose }
}
