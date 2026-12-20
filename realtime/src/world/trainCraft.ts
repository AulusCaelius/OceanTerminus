import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Texture,
} from 'three'
import { doors } from '../explore/walk'
import { joinery } from './kit'
import type { CabState } from './trainDrive'

export interface TrainExteriorCraftController {
  update(elapsed: number, daylight: number, cab: CabState): void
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

const CENTER_Z = -1.34
const END_X = 11.86

function makeHeadmarkTexture(): CanvasTexture {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.translate(128, 128)

  // Cream & ocean-blue vintage enamel round headmark
  g.fillStyle = '#0d5648'
  g.beginPath()
  g.arc(0, 0, 124, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#f8f2dc'
  g.beginPath()
  g.arc(0, 0, 108, 0, Math.PI * 2)
  g.fill()

  // Coastal sky & wave motif
  g.save()
  g.beginPath()
  g.arc(0, 0, 96, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = '#bfe8ef'
  g.fillRect(-100, -100, 200, 120)
  g.fillStyle = '#e85d3f'
  g.beginPath()
  g.arc(0, -12, 34, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#136b7d'
  g.fillRect(-100, 22, 200, 80)
  g.strokeStyle = '#fff8e2'
  g.lineWidth = 6
  g.beginPath()
  g.moveTo(-100, 28)
  g.bezierCurveTo(-40, 10, 40, 46, 100, 24)
  g.stroke()
  g.restore()

  g.fillStyle = '#0e4239'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 34px "Yu Mincho","Hiragino Mincho ProN",serif'
  g.fillText('汐風環島線', 0, -48)

  g.fillStyle = '#fff6dc'
  g.font = 'bold 20px Georgia, serif'
  g.fillText('SHIOKAZE', 0, 62)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeVolumetricHeadlightMaterial(d: Disposables, beamLen: number): ShaderMaterial {
  return trackMat(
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
          vAlong = clamp(abs(position.x) / uBeamLen, 0.0, 1.0);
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
          float axial = pow(max(1.0 - vAlong, 0.0), 1.75) * smoothstep(0.0, 0.08, vAlong);
          float radial = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.55);
          float alpha = uOpacity * axial * radial * 0.42;
          vec3 col = mix(vec3(1.0, 0.96, 0.80), vec3(1.0, 0.86, 0.56), vAlong);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  )
}

export function buildTrainExteriorCraft(root: Group): TrainExteriorCraftController {
  const d: Disposables = { geos: [], mats: [], texs: [] }
  const group = new Group()
  group.name = 'Train_Exterior_Craft'
  root.add(group)

  const j = joinery()
  const brass = 0xd6a64c
  const chrome = 0xd2d8da
  const darkIron = 0x262d31
  const rubber = 0x1b1e20
  const porcelain = 0xeff2ec
  const copper = 0xba6b40
  const bodyGreen = 0x1c4a3e

  // -------------------------------------------------------------------------
  // 1. Headlights, Taillights & Volumetric Beam Cones (both ends)
  // -------------------------------------------------------------------------
  const beamLen = 24
  const beamGeo = trackGeo(d, new ConeGeometry(3.4, beamLen, 24, 12, true))
  // Orient apex at x=0 extending along +X (then mirror for -X lead end)
  beamGeo.translate(0, -beamLen / 2, 0)
  beamGeo.rotateZ(Math.PI / 2)

  const leadBeamMat = makeVolumetricHeadlightMaterial(d, beamLen)
  const rearBeamMat = makeVolumetricHeadlightMaterial(d, beamLen)

  const leadBeam = new Mesh(beamGeo, leadBeamMat)
  leadBeam.position.set(-END_X - 0.14, 2.98, CENTER_Z)
  leadBeam.rotation.y = Math.PI
  group.add(leadBeam)

  const rearBeam = new Mesh(beamGeo, rearBeamMat)
  rearBeam.position.set(END_X + 0.14, 2.98, CENTER_Z)
  group.add(rearBeam)

  const headLensGeo = trackGeo(d, new CylinderGeometry(0.14, 0.14, 0.06, 16))
  headLensGeo.rotateZ(Math.PI / 2)
  const leadLensMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe6a3, emissiveIntensity: 0.4, roughness: 0.15 }),
  )
  const rearLensMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe6a3, emissiveIntensity: 0.2, roughness: 0.15 }),
  )
  const tailLensGeo = trackGeo(d, new CylinderGeometry(0.075, 0.075, 0.04, 12))
  tailLensGeo.rotateZ(Math.PI / 2)
  const leadTailMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xc92a22, emissive: 0xff2818, emissiveIntensity: 0.15, roughness: 0.2 }),
  )
  const rearTailMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xc92a22, emissive: 0xff2818, emissiveIntensity: 1.4, roughness: 0.2 }),
  )

  const headmarkTex = trackTex(d, makeHeadmarkTexture())
  const headmarkMat = trackMat(d, new MeshStandardMaterial({ map: headmarkTex, roughness: 0.36, metalness: 0.15 }))
  const headmarkGeo = trackGeo(d, new CylinderGeometry(0.32, 0.32, 0.035, 24))
  headmarkGeo.rotateZ(Math.PI / 2)

  // Slim dual windshield wipers pivoted at lower sill (parked flat at bottom-side edge when off)
  const wipersLead: Group[] = []
  const wipersRear: Group[] = []
  const armGeo = trackGeo(d, new BoxGeometry(0.008, 0.40, 0.008))
  armGeo.translate(0, 0.20, 0)
  const bladeGeo = trackGeo(d, new BoxGeometry(0.008, 0.44, 0.011))
  const wiperMat = trackMat(d, new MeshStandardMaterial({ color: 0x22262a, metalness: 0.65, roughness: 0.35 }))

  for (const dir of [-1, 1] as const) {
    const xFace = dir * END_X
    const outX = xFace + dir * 0.06

    // Brass-rimmed upper headlight housing & lens
    j.rod([xFace - dir * 0.16, 2.98, CENTER_Z], [outX + dir * 0.08, 2.98, CENTER_Z], 0.19, brass)
    const lens = new Mesh(headLensGeo, dir < 0 ? leadLensMat : rearLensMat)
    lens.position.set(outX + dir * 0.08, 2.98, CENTER_Z)
    group.add(lens)

    // Lower ruby taillights
    for (const sz of [-0.72, 0.72]) {
      j.rod([xFace, 1.38, CENTER_Z + sz], [outX, 1.38, CENTER_Z + sz], 0.10, darkIron)
      const tl = new Mesh(tailLensGeo, dir < 0 ? leadTailMat : rearTailMat)
      tl.position.set(outX + dir * 0.01, 1.38, CENTER_Z + sz)
      group.add(tl)
    }

    // Round vintage enamel headmark (汐風環島線)
    const hm = new Mesh(headmarkGeo, headmarkMat)
    hm.position.set(outX + dir * 0.04, 1.54, CENTER_Z)
    hm.rotation.y = dir < 0 ? Math.PI : 0
    group.add(hm)
    const hmRimGeo = trackGeo(d, new TorusGeometry(0.32, 0.022, 8, 24))
    const hmRim = new Mesh(hmRimGeo, trackMat(d, new MeshStandardMaterial({ color: brass, metalness: 0.7, roughness: 0.3 })))
    hmRim.position.set(outX + dir * 0.04, 1.54, CENTER_Z)
    hmRim.rotation.y = Math.PI / 2
    group.add(hmRim)

    // Dual slim windshield wipers parked near lower-side windshield sill
    for (const wz of [-0.56, 0.56]) {
      const wp = new Group()
      wp.position.set(outX + dir * 0.02, 1.98, CENTER_Z + wz)
      const arm = new Mesh(armGeo, wiperMat)
      const blade = new Mesh(bladeGeo, wiperMat)
      blade.position.set(dir * 0.008, 0.36, 0)
      wp.add(arm, blade)
      group.add(wp)
      if (dir < 0) wipersLead.push(wp)
      else wipersRear.push(wp)
    }

    // -----------------------------------------------------------------------
    // 2. End Heavy Mechanical Details (Tightlock coupler, hoses, jumpers, handrails)
    // -----------------------------------------------------------------------
    // Tightlock cast-iron coupler
    j.box([xFace + dir * 0.34, 0.88, CENTER_Z], 0.52, 0.24, 0.34, 0, darkIron)
    j.box([xFace + dir * 0.56, 0.88, CENTER_Z], 0.18, 0.32, 0.40, 0, 0x3b4246)
    // Anti-climber ribbed plate
    j.box([xFace + dir * 0.12, 1.06, CENTER_Z], 0.20, 0.12, 1.48, 0, darkIron)
    for (let r = -2; r <= 2; r++) {
      j.box([xFace + dir * 0.22, 1.06 + r * 0.018, CENTER_Z], 0.04, 0.012, 1.44, 0, 0x454c50)
    }
    // Curved brake hoses & multi-pin jumper cables
    for (const hz of [-0.52, 0.52]) {
      const hoseCurve = new CatmullRomCurve3([
        new Vector3(xFace + dir * 0.06, 0.96, CENTER_Z + hz),
        new Vector3(xFace + dir * 0.28, 0.62, CENTER_Z + hz * 0.85),
        new Vector3(xFace + dir * 0.14, 0.56, CENTER_Z + hz * 0.55),
      ])
      const hGeo = trackGeo(d, new TubeGeometry(hoseCurve, 10, 0.028, 6, false))
      group.add(new Mesh(hGeo, trackMat(d, new MeshStandardMaterial({ color: rubber, roughness: 0.9 }))))
    }
    // Corner metal grab handrails & crew boarding steps
    for (const side of [-1, 1]) {
      j.rod([xFace - dir * 0.06, 1.15, CENTER_Z + side * 1.12], [xFace - dir * 0.06, 2.38, CENTER_Z + side * 1.12], 0.022, chrome)
      j.box([xFace - dir * 0.10, 0.72, CENTER_Z + side * 1.02], 0.28, 0.05, 0.22, 0, darkIron)
    }
  }

  // -------------------------------------------------------------------------
  // 3. Roof Electromechanical Details (Air horns, insulators, bus line, resistors)
  // -------------------------------------------------------------------------
  for (const hx of [-10.85, 10.85]) {
    for (const hz of [-0.28, 0.28]) {
      j.rod([hx, 3.44, CENTER_Z + hz], [hx + (hx < 0 ? -0.58 : 0.58), 3.52, CENTER_Z + hz], 0.055, chrome)
      j.rod([hx + (hx < 0 ? -0.56 : 0.56), 3.52, CENTER_Z + hz], [hx + (hx < 0 ? -0.68 : 0.68), 3.53, CENTER_Z + hz], 0.09, chrome)
    }
  }
  // White porcelain insulator banks & copper HV busbar conduit
  for (const ix of [-6.8, -5.2, 5.2, 6.8]) {
    for (const iz of [-0.52, 0.52]) {
      j.rod([ix, 3.40, CENTER_Z + iz], [ix, 3.62, CENTER_Z + iz], 0.075, porcelain)
      j.rod([ix, 3.50, CENTER_Z + iz], [ix, 3.54, CENTER_Z + iz], 0.105, porcelain)
    }
  }
  j.rod([-6.8, 3.64, CENTER_Z - 0.52], [6.8, 3.64, CENTER_Z - 0.52], 0.032, copper)
  j.rod([-6.8, 3.64, CENTER_Z + 0.52], [6.8, 3.64, CENTER_Z + 0.52], 0.032, copper)
  // Louvered resistor grid boxes & ventilators
  for (const rx of [-3.4, 3.4]) {
    j.box([rx, 3.52, CENTER_Z], 2.2, 0.24, 0.96, 0, bodyGreen)
    j.box([rx, 3.65, CENTER_Z], 2.0, 0.04, 0.84, 0, darkIron)
  }
  for (const vx of [-8.4, -1.2, 1.2, 8.4]) {
    j.rod([vx, 3.40, CENTER_Z], [vx, 3.62, CENTER_Z], 0.24, 0x3b4846)
    j.rod([vx, 3.62, CENTER_Z], [vx, 3.68, CENTER_Z], 0.29, 0x4e5c59)
  }

  // -------------------------------------------------------------------------
  // 4. Bogie Reinforcement & Underframe Equipment (x = -9.6, 0, +9.6)
  // -------------------------------------------------------------------------
  const springGeo = trackGeo(d, new CylinderGeometry(0.11, 0.11, 0.34, 10))
  const springMat = trackMat(d, new MeshStandardMaterial({ color: darkIron, metalness: 0.65, roughness: 0.45 }))
  for (const bx of [-9.6, 0, 9.6]) {
    for (const side of [-1, 1]) {
      const sz = CENTER_Z + side * 0.86
      // Side frame beam & axlebox covers
      j.box([bx, 0.68, sz], 2.35, 0.18, 0.14, 0, darkIron)
      for (const ax of [-0.79, 0.79]) {
        j.box([bx + ax, 0.62, sz + side * 0.06], 0.32, 0.32, 0.12, 0, 0x3a4246)
        j.rod([bx + ax * 0.58, 0.52, sz], [bx + ax * 0.42, 0.30, sz], 0.024, 0x5c6468) // sand pipe
      }
      // Coil springs
      for (const sx of [-0.24, 0.24]) {
        const sp = new Mesh(springGeo, springMat)
        sp.position.set(bx + sx, 0.82, sz)
        group.add(sp)
      }
    }
  }
  // Underframe air reservoir cylinders, battery box & compressor box
  for (const tx of [-5.4, 5.4]) {
    j.rod([tx - 0.85, 0.72, CENTER_Z - 0.48], [tx + 0.85, 0.72, CENTER_Z - 0.48], 0.22, 0x323b3f)
    j.box([tx, 0.72, CENTER_Z + 0.45], 1.65, 0.44, 0.72, 0, 0x262e32)
  }
  j.box([-3.2, 0.72, CENTER_Z], 1.4, 0.42, 1.15, 0, darkIron)

  // -------------------------------------------------------------------------
  // 5. Exterior Side Door Indicator Lamps (側灯 — glow amber when doors open)
  // -------------------------------------------------------------------------
  const sideLampMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0x6b4d2a,
      emissive: 0xffa832,
      emissiveIntensity: 0.0,
      roughness: 0.25,
    }),
  )
  const sideLampGeo = trackGeo(d, new BoxGeometry(0.16, 0.08, 0.05))
  for (const dx of doors) {
    for (const side of [-1, 1]) {
      const sl = new Mesh(sideLampGeo, sideLampMat)
      sl.position.set(dx, 2.98, CENTER_Z + side * 1.19)
      group.add(sl)
    }
  }

  const built = j.build(group, 'Train_Exterior_Joinery')
  trackGeo(d, built.geometry)
  if (built.material instanceof Material) trackMat(d, built.material)

  return {
    update(_elapsed: number, _daylight: number, cab: CabState) {
      const forwardLead = cab.reverser >= 0
      const hl = cab.headlightIntensity

      // Front/rear headlight beams & lenses swap based on reverser direction
      leadBeamMat.uniforms.uOpacity.value = forwardLead ? hl : 0
      rearBeamMat.uniforms.uOpacity.value = forwardLead ? 0 : hl
      leadLensMat.emissiveIntensity = forwardLead ? 0.35 + hl * 2.1 : 0.1
      rearLensMat.emissiveIntensity = forwardLead ? 0.1 : 0.35 + hl * 2.1

      // Ruby taillights illuminate on opposite end
      leadTailMat.emissiveIntensity = forwardLead ? 0.12 : 1.65
      rearTailMat.emissiveIntensity = forwardLead ? 1.65 : 0.12

      // Dual windshield wipers: rest flat along lower-side sill when off, sweep glass when on
      const leadPark = cab.wiperOn ? 0 : 1.38
      const rearPark = cab.wiperOn ? 0 : -1.38
      wipersLead[0].rotation.x = cab.wiperOn ? cab.wiperAngle : -leadPark
      wipersLead[1].rotation.x = cab.wiperOn ? cab.wiperAngle : leadPark
      wipersRear[0].rotation.x = cab.wiperOn ? -cab.wiperAngle : rearPark
      wipersRear[1].rotation.x = cab.wiperOn ? -cab.wiperAngle : -rearPark

      // Amber side door indicator lamps glow when doors are open
      sideLampMat.emissiveIntensity = cab.door > 0.05 ? 1.8 : 0.0
    },
    dispose() {
      root.remove(group)
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      for (const t of d.texs) t.dispose()
    },
  }
}
