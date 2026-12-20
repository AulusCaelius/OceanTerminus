import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Texture,
} from 'three'
import type { CabState } from './trainDrive'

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

// ---------------------------------------------------------------------------
// Procedural CanvasTextures for analog gauges & driver timetable card
// ---------------------------------------------------------------------------

function makeAnalogDialTexture(
  title: string,
  unit: string,
  minV: number,
  maxV: number,
  stepMajor: number,
  warnStart?: number,
): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const cx = 128
  const cy = 128

  // Warm ivory enamel dial face
  g.fillStyle = '#f5efd9'
  g.beginPath()
  g.arc(cx, cy, 122, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#2e2922'
  g.lineWidth = 8
  g.stroke()

  const aStart = Math.PI * 0.75
  const aSpan = Math.PI * 1.5

  if (warnStart !== undefined) {
    const tW = (warnStart - minV) / (maxV - minV)
    g.strokeStyle = '#c83e2e'
    g.lineWidth = 10
    g.beginPath()
    g.arc(cx, cy, 98, aStart + tW * aSpan, aStart + aSpan)
    g.stroke()
  }

  g.strokeStyle = '#222'
  g.fillStyle = '#1e1b18'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 20px sans-serif'

  const steps = Math.round((maxV - minV) / stepMajor)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = aStart + t * aSpan
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(cx + cos * 88, cy + sin * 88)
    g.lineTo(cx + cos * 108, cy + sin * 108)
    g.stroke()
    const val = Math.round(minV + t * (maxV - minV))
    g.fillText(String(val), cx + cos * 68, cy + sin * 68)
  }

  g.font = 'bold 18px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillStyle = '#333'
  g.fillText(title, cx, 168)
  g.font = 'bold 16px sans-serif'
  g.fillStyle = '#555'
  g.fillText(unit, cx, 192)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeTimetableStaffTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 384
  const g = c.getContext('2d')!
  g.fillStyle = '#faf5e4'
  g.fillRect(0, 0, 256, 384)
  g.fillStyle = '#1e4b4f'
  g.fillRect(0, 0, 256, 54)
  g.fillStyle = '#fff5da'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 22px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  g.fillText('汐風環島線 運転時刻', 128, 28)

  const rows: [string, string, string][] = [
    ['SK01', '桜海終着', '00:00'],
    ['SK02', '白砂松湾', '00:35'],
    ['SK03', '望海灯台港', '01:09'],
    ['SK04', '風鈴花見ヶ丘', '01:55'],
    ['SK05', '浮波海境', '02:41'],
  ]
  g.font = 'bold 20px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  rows.forEach(([code, name, time], i) => {
    const y = 92 + i * 56
    g.fillStyle = i % 2 === 0 ? '#efe8d0' : '#faf5e4'
    g.fillRect(10, y - 22, 236, 44)
    g.fillStyle = '#c8482e'
    g.textAlign = 'left'
    g.fillText(code, 20, y)
    g.fillStyle = '#1e2c30'
    g.fillText(name, 78, y)
    g.textAlign = 'right'
    g.fillStyle = '#2c5458'
    g.fillText(time, 238, y)
  })
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function makeBulkhead(
  parent: Group,
  x: number,
  d: Disposables,
  walnutMat: MeshStandardMaterial,
  glassMat: MeshStandardMaterial,
  brassMat: MeshStandardMaterial,
) {
  // Centerline z = -1.34, floor y = 1.10, ceiling y = 3.25
  const zC = -1.34
  // Left & right walnut partition panels leaving wide clear doorway (z ∈ [-1.78, -0.90])
  for (const s of [-1, 1]) {
    const lower = new Mesh(trackGeo(d, new BoxGeometry(0.06, 0.92, 0.56)), walnutMat)
    lower.position.set(x, 1.56, zC + s * 0.72)
    parent.add(lower)

    const pane = new Mesh(trackGeo(d, new BoxGeometry(0.025, 1.02, 0.44)), glassMat)
    pane.position.set(x, 2.54, zC + s * 0.72)
    parent.add(pane)

    const post = new Mesh(trackGeo(d, new BoxGeometry(0.075, 2.15, 0.08)), walnutMat)
    post.position.set(x, 2.18, zC + s * 0.46)
    parent.add(post)

    const rail = new Mesh(trackGeo(d, new CylinderGeometry(0.014, 0.014, 0.44, 8)), brassMat)
    rail.rotation.x = Math.PI / 2
    rail.position.set(x - 0.04, 2.02, zC + s * 0.72)
    parent.add(rail)
  }
  const header = new Mesh(trackGeo(d, new BoxGeometry(0.075, 0.24, 1.98)), walnutMat)
  header.position.set(x, 3.13, zC)
  parent.add(header)
}

function makeGaugeCluster(
  parent: Group,
  d: Disposables,
  tex: CanvasTexture,
  x: number,
  y: number,
  z: number,
  radius: number,
  brassMat: MeshStandardMaterial,
  needleColor: number,
  secondaryNeedleColor?: number,
  facingSign: 1 | -1 = 1,
) {
  const g = new Group()
  g.position.set(x, y, z)
  // facingSign=1 faces +X (toward driver at x=-10.56); facingSign=-1 faces -X (toward conductor at x=+10.56)
  g.rotation.y = (Math.PI / 2) * facingSign
  g.rotation.x = -0.34
  parent.add(g)

  const bezel = new Mesh(trackGeo(d, new TorusGeometry(radius * 1.02, radius * 0.09, 8, 24)), brassMat)
  g.add(bezel)

  const dialMat = trackMat(
    d,
    new MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffdf9e,
      emissiveIntensity: 0.14,
      roughness: 0.4,
    }),
  )
  const face = new Mesh(trackGeo(d, new CircleGeometry(radius, 24)), dialMat)
  face.position.z = 0.004
  g.add(face)

  const makeNeedle = (hex: number, lenMul: number) => {
    const p = new Group()
    p.position.z = 0.012
    const geo = trackGeo(d, new BoxGeometry(radius * 0.08, radius * lenMul, 0.006))
    geo.translate(0, radius * lenMul * 0.42, 0)
    const mesh = new Mesh(geo, trackMat(d, new MeshBasicMaterial({ color: hex })))
    p.add(mesh)
    g.add(p)
    return p
  }

  const needle = makeNeedle(needleColor, 0.8)
  const needle2 = secondaryNeedleColor !== undefined ? makeNeedle(secondaryNeedleColor, 0.68) : null
  const cap = new Mesh(trackGeo(d, new CylinderGeometry(radius * 0.11, radius * 0.11, 0.012, 10)), brassMat)
  cap.rotation.x = Math.PI / 2
  cap.position.z = 0.016
  g.add(cap)

  return { dialMat, needle, needle2 }
}

// ---------------------------------------------------------------------------
// Public entry point: buildCabInteriors
// ---------------------------------------------------------------------------

export function buildCabInteriors(root: Group): {
  update(elapsed: number, daylight: number, cab: CabState): void
  dispose(): void
} {
  const d: Disposables = { geos: [], mats: [], texs: [] }
  const group = new Group()
  group.name = 'Shiokaze_CabInteriors'
  root.add(group)

  const zC = -1.34
  const floorY = 1.10

  // Shared materials
  const tealDeskMat = trackMat(d, new MeshStandardMaterial({ color: 0x2c4b4e, roughness: 0.56, metalness: 0.25 }))
  const darkSteelMat = trackMat(d, new MeshStandardMaterial({ color: 0x222c30, roughness: 0.48, metalness: 0.5 }))
  const brassMat = trackMat(d, new MeshStandardMaterial({ color: 0xd9a84c, roughness: 0.28, metalness: 0.82 }))
  const walnutMat = trackMat(d, new MeshStandardMaterial({ color: 0x5c3c26, roughness: 0.64 }))
  const leatherMat = trackMat(d, new MeshStandardMaterial({ color: 0x1e4234, roughness: 0.72 }))
  const redMat = trackMat(d, new MeshStandardMaterial({ color: 0xc93528, roughness: 0.42 }))
  const glassMat = trackMat(
    d,
    new MeshStandardMaterial({
      color: 0xdceef2,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      depthWrite: false,
      side: DoubleSide,
    }),
  )
  const visorMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x3b2d22, transparent: true, opacity: 0.45, roughness: 0.2 }),
  )

  // =========================================================================
  // 1. Lead 357 Driver's Cab (x ∈ [-11.78, -10.38], facing -X)
  //    Camera eye at x=-10.56, y=2.30, z=-1.52 -> keep desk y <= 1.88!
  // =========================================================================
  const leadCab = new Group()
  leadCab.name = 'Cab_357_Lead'
  group.add(leadCab)

  makeBulkhead(leadCab, -10.38, d, walnutMat, glassMat, brassMat)

  // Wooden slatted floor mat
  for (let i = 0; i < 6; i++) {
    const slat = new Mesh(trackGeo(d, new BoxGeometry(0.95, 0.02, 0.16)), walnutMat)
    slat.position.set(-10.88, floorY + 0.01, zC - 0.55 + i * 0.22)
    leadCab.add(slat)
  }

  // Main teal-green steel control desk (top strictly <= 1.84m!)
  const deskBase = new Mesh(trackGeo(d, new BoxGeometry(0.6, 0.62, 1.84)), tealDeskMat)
  deskBase.position.set(-11.42, floorY + 0.31, zC)
  leadCab.add(deskBase)

  // Sloped upper instrument console
  const deskTop = new Mesh(trackGeo(d, new BoxGeometry(0.56, 0.12, 1.86)), tealDeskMat)
  deskTop.position.set(-11.4, floorY + 0.68, zC)
  deskTop.rotation.z = -0.26
  leadCab.add(deskTop)

  // Rounded edge trim rail
  const lip = new Mesh(trackGeo(d, new CylinderGeometry(0.025, 0.025, 1.88, 10)), brassMat)
  lip.rotation.x = Math.PI / 2
  lip.position.set(-11.12, floorY + 0.66, zC)
  leadCab.add(lip)

  // --- Left-hand animated Master Controller (Mascon) ---
  const masconGroup = new Group()
  masconGroup.position.set(-11.24, floorY + 0.72, zC - 0.58)
  leadCab.add(masconGroup)
  const masconBox = new Mesh(trackGeo(d, new BoxGeometry(0.24, 0.18, 0.28)), darkSteelMat)
  masconBox.position.y = -0.02
  masconGroup.add(masconBox)
  const masconArc = new Mesh(trackGeo(d, new TorusGeometry(0.09, 0.014, 6, 16, Math.PI * 0.7)), brassMat)
  masconArc.rotation.y = Math.PI / 2
  masconArc.rotation.z = 0.35
  masconArc.position.y = 0.06
  masconGroup.add(masconArc)
  const masconPivot = new Group()
  masconPivot.position.y = 0.06
  const masconStem = new Mesh(trackGeo(d, new CylinderGeometry(0.012, 0.014, 0.18, 8)), brassMat)
  masconStem.position.y = 0.09
  const masconHandle = new Mesh(trackGeo(d, new CylinderGeometry(0.022, 0.022, 0.14, 10)), darkSteelMat)
  masconHandle.rotation.x = Math.PI / 2
  masconHandle.position.y = 0.18
  masconPivot.add(masconStem, masconHandle)
  masconGroup.add(masconPivot)

  // --- Right-hand animated Brass Air Brake Valve ---
  const brakeGroup = new Group()
  brakeGroup.position.set(-11.24, floorY + 0.72, zC + 0.24)
  leadCab.add(brakeGroup)
  const brakeBody = new Mesh(trackGeo(d, new CylinderGeometry(0.095, 0.11, 0.14, 14)), brassMat)
  brakeBody.position.y = 0.02
  brakeGroup.add(brakeBody)
  const brakePivot = new Group()
  brakePivot.position.y = 0.09
  const brakeArm = new Mesh(trackGeo(d, new BoxGeometry(0.22, 0.024, 0.032)), brassMat)
  brakeArm.position.x = 0.1
  const brakeGrip = new Mesh(trackGeo(d, new CylinderGeometry(0.024, 0.024, 0.11, 10)), darkSteelMat)
  brakeGrip.position.set(0.2, 0.04, 0)
  brakePivot.add(brakeArm, brakeGrip)
  brakeGroup.add(brakePivot)

  // --- Brass Reverser Key ---
  const revPivot = new Group()
  revPivot.position.set(-11.26, floorY + 0.75, zC - 0.34)
  const revKey = new Mesh(trackGeo(d, new BoxGeometry(0.11, 0.022, 0.018)), brassMat)
  revKey.position.x = 0.045
  revPivot.add(revKey)
  leadCab.add(revPivot)

  // --- 4 Live Backlit Analog Gauges ---
  const speedTex = trackTex(d, makeAnalogDialTexture('速度計', 'km/h', 0, 60, 10, 45))
  const pressTex = trackTex(d, makeAnalogDialTexture('圧力計', 'kPa', 0, 900, 150, 750))
  const ampTex = trackTex(d, makeAnalogDialTexture('電流計', 'A', 0, 450, 75, 380))
  const voltTex = trackTex(d, makeAnalogDialTexture('電圧計', 'V', 500, 650, 30))

  const speedGauge = makeGaugeCluster(leadCab, d, speedTex, -11.38, floorY + 0.84, zC - 0.16, 0.088, brassMat, 0xd83226)
  const pressGauge = makeGaugeCluster(leadCab, d, pressTex, -11.38, floorY + 0.84, zC + 0.04, 0.074, brassMat, 0xd83226, 0xd9a84c)
  const ampGauge = makeGaugeCluster(leadCab, d, ampTex, -11.46, floorY + 0.84, zC - 0.35, 0.062, brassMat, 0xc93b28)
  const voltGauge = makeGaugeCluster(leadCab, d, voltTex, -11.46, floorY + 0.84, zC + 0.42, 0.062, brassMat, 0x226688)

  // --- 4 Pilot Indicator Lamps (戸閉, 通電, 非常, ATS) ---
  const makePilot = (zOff: number, colorHex: number) => {
    const mat = trackMat(
      d,
      new MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.08,
        roughness: 0.2,
      }),
    )
    const bulb = new Mesh(trackGeo(d, new CylinderGeometry(0.018, 0.018, 0.016, 10)), mat)
    bulb.rotation.z = Math.PI / 2 - 0.26
    bulb.position.set(-11.20, floorY + 0.76, zC + zOff)
    leadCab.add(bulb)
    return mat
  }
  const pilotDoorsMat = makePilot(-0.08, 0x2ce07a) // 戸閉 (green)
  const pilotPowerMat = makePilot(-0.02, 0xffb832) // 通電 (amber)
  const pilotEmergMat = makePilot(0.04, 0xff3628) // 非常 (red)
  const pilotAtsMat = makePilot(0.10, 0x3ec8ff) // ATS (cyan/alert)

  // --- Physical Toggle Switches (headlight, wiper, doors) ---
  const swPivots: Group[] = []
  for (let i = 0; i < 3; i++) {
    const swP = new Group()
    swP.position.set(-11.2, floorY + 0.75, zC + 0.48 + i * 0.08)
    const lever = new Mesh(trackGeo(d, new CylinderGeometry(0.006, 0.006, 0.045, 6)), brassMat)
    lever.position.y = 0.02
    swP.add(lever)
    leadCab.add(swP)
    swPivots.push(swP)
  }

  // --- Driver Timetable Holder (スタフ差し) + Brass Pocket Watch ---
  const staffTex = trackTex(d, makeTimetableStaffTexture())
  const staffBoard = new Mesh(
    trackGeo(d, new BoxGeometry(0.014, 0.28, 0.19)),
    trackMat(d, new MeshStandardMaterial({ map: staffTex, roughness: 0.5 })),
  )
  staffBoard.position.set(-11.5, floorY + 0.85, zC + 0.66)
  staffBoard.rotation.z = -0.25
  leadCab.add(staffBoard)

  const watchRim = new Mesh(trackGeo(d, new CylinderGeometry(0.036, 0.036, 0.014, 16)), brassMat)
  watchRim.rotation.z = Math.PI / 2 - 0.25
  watchRim.position.set(-11.46, floorY + 0.84, zC + 0.83)
  leadCab.add(watchRim)

  // --- Driver Stool, Fire Extinguisher, Radio Handset, High Sun-Visor & Mirror ---
  const stoolTop = new Mesh(trackGeo(d, new CylinderGeometry(0.16, 0.16, 0.06, 16)), leatherMat)
  stoolTop.position.set(-10.82, floorY + 0.54, zC - 0.18)
  const stoolPost = new Mesh(trackGeo(d, new CylinderGeometry(0.028, 0.032, 0.52, 8)), darkSteelMat)
  stoolPost.position.set(-10.82, floorY + 0.26, zC - 0.18)
  leadCab.add(stoolTop, stoolPost)

  const ext = new Mesh(trackGeo(d, new CylinderGeometry(0.055, 0.055, 0.34, 10)), redMat)
  ext.position.set(-10.52, floorY + 0.17, zC + 0.72)
  leadCab.add(ext)

  const radioBody = new Mesh(trackGeo(d, new BoxGeometry(0.14, 0.06, 0.08)), darkSteelMat)
  radioBody.position.set(-11.52, floorY + 0.75, zC - 0.68)
  leadCab.add(radioBody)

  // Tinted sun-visor tucked neatly high at y=2.98 (completely clear of driver sightline y=2.30!)
  const visor = new Mesh(trackGeo(d, new BoxGeometry(0.014, 0.2, 0.72)), visorMat)
  visor.position.set(-11.62, 2.98, zC - 0.18)
  visor.rotation.z = 0.22
  leadCab.add(visor)

  // Angled brass rear-view mirror mounted high on the side frame
  const mirrorFrame = new Mesh(trackGeo(d, new BoxGeometry(0.03, 0.14, 0.22)), brassMat)
  mirrorFrame.position.set(-11.35, 2.86, zC + 0.65)
  mirrorFrame.rotation.y = 0.45
  leadCab.add(mirrorFrame)

  // =========================================================================
  // 2. Rear 307 Conductor Cab (x ∈ [+10.38, +11.78], facing +X)
  // =========================================================================
  const rearCab = new Group()
  rearCab.name = 'Cab_307_Conductor'
  group.add(rearCab)

  makeBulkhead(rearCab, 10.38, d, walnutMat, glassMat, brassMat)

  const rearDesk = new Mesh(trackGeo(d, new BoxGeometry(0.54, 0.68, 1.76)), tealDeskMat)
  rearDesk.position.set(11.44, floorY + 0.34, zC)
  rearCab.add(rearDesk)

  // Sloped rear upper console + brass edge lip rail
  const rearDeskTop = new Mesh(trackGeo(d, new BoxGeometry(0.50, 0.10, 1.78)), tealDeskMat)
  rearDeskTop.position.set(11.42, floorY + 0.70, zC)
  rearDeskTop.rotation.z = 0.24
  rearCab.add(rearDeskTop)
  const rearLip = new Mesh(trackGeo(d, new CylinderGeometry(0.022, 0.022, 1.80, 10)), brassMat)
  rearLip.rotation.x = Math.PI / 2
  rearLip.position.set(11.16, floorY + 0.68, zC)
  rearCab.add(rearLip)

  // Conductor-side analog speed & pressure mini-gauges (facing -X toward conductor eye at x=+10.56)
  const rearSpeedGauge = makeGaugeCluster(rearCab, d, speedTex, 11.40, floorY + 0.84, zC + 0.10, 0.072, brassMat, 0xd83226, undefined, -1)
  const rearPressGauge = makeGaugeCluster(rearCab, d, pressTex, 11.40, floorY + 0.84, zC + 0.28, 0.068, brassMat, 0xd83226, 0xd9a84c, -1)

  // Conductor door-control box with dual pilot lamps (戸閉 / 非常) + brass door key switch
  const doorBox = new Mesh(trackGeo(d, new BoxGeometry(0.18, 0.22, 0.28)), darkSteelMat)
  doorBox.position.set(11.24, floorY + 0.76, zC + 0.56)
  rearCab.add(doorBox)
  const rearDoorLampMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0x2ce07a, emissive: 0x2ce07a, emissiveIntensity: 0.2, roughness: 0.2 }),
  )
  const rearDoorLamp = new Mesh(trackGeo(d, new CylinderGeometry(0.022, 0.022, 0.02, 10)), rearDoorLampMat)
  rearDoorLamp.position.set(11.18, floorY + 0.88, zC + 0.52)
  const rearEmergLampMat = trackMat(
    d,
    new MeshStandardMaterial({ color: 0xff3628, emissive: 0xff3628, emissiveIntensity: 0.06, roughness: 0.2 }),
  )
  const rearEmergLamp = new Mesh(trackGeo(d, new CylinderGeometry(0.018, 0.018, 0.02, 10)), rearEmergLampMat)
  rearEmergLamp.position.set(11.18, floorY + 0.88, zC + 0.60)
  const doorKeyBase = new Mesh(trackGeo(d, new CylinderGeometry(0.028, 0.032, 0.025, 12)), brassMat)
  doorKeyBase.rotation.z = Math.PI / 2
  doorKeyBase.position.set(11.15, floorY + 0.78, zC + 0.56)
  const doorKeyBit = new Mesh(trackGeo(d, new BoxGeometry(0.055, 0.016, 0.038)), brassMat)
  doorKeyBit.position.set(11.13, floorY + 0.78, zC + 0.56)
  rearCab.add(rearDoorLamp, rearEmergLamp, doorKeyBase, doorKeyBit)

  // Red emergency conductor brake valve (車掌弁)
  const cValve = new Mesh(trackGeo(d, new CylinderGeometry(0.04, 0.04, 0.16, 10)), redMat)
  cValve.position.set(11.3, floorY + 0.76, zC - 0.55)
  const cHandle = new Mesh(trackGeo(d, new BoxGeometry(0.18, 0.028, 0.032)), redMat)
  cHandle.position.set(11.24, floorY + 0.84, zC - 0.55)
  rearCab.add(cValve, cHandle)

  // PA handset, wooden trip-log clipboard & crew stool
  const paMic = new Mesh(trackGeo(d, new BoxGeometry(0.1, 0.05, 0.14)), darkSteelMat)
  paMic.position.set(11.32, floorY + 0.75, zC - 0.16)
  const clipboard = new Mesh(trackGeo(d, new BoxGeometry(0.24, 0.016, 0.18)), walnutMat)
  clipboard.position.set(11.36, floorY + 0.75, zC - 0.36)
  clipboard.rotation.y = 0.18
  const clipSheet = new Mesh(
    trackGeo(d, new BoxGeometry(0.20, 0.008, 0.14)),
    trackMat(d, new MeshStandardMaterial({ map: staffTex, roughness: 0.6 })),
  )
  clipSheet.position.set(11.36, floorY + 0.764, zC - 0.36)
  clipSheet.rotation.y = 0.18
  const clipClamp = new Mesh(trackGeo(d, new BoxGeometry(0.06, 0.018, 0.028)), brassMat)
  clipClamp.position.set(11.46, floorY + 0.772, zC - 0.38)
  clipClamp.rotation.y = 0.18
  const rearStool = new Mesh(trackGeo(d, new CylinderGeometry(0.15, 0.15, 0.06, 14)), leatherMat)
  rearStool.position.set(10.82, floorY + 0.52, zC + 0.18)
  const rearPost = new Mesh(trackGeo(d, new CylinderGeometry(0.026, 0.03, 0.5, 8)), darkSteelMat)
  rearPost.position.set(10.82, floorY + 0.25, zC + 0.18)
  rearCab.add(paMic, clipboard, clipSheet, clipClamp, rearStool, rearPost)

  // Map dial range [minV, maxV] to needle Z angle (matching CanvasTexture 0.75π .. 2.25π)
  function dialAngle(val: number, minV: number, maxV: number): number {
    const t = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)))
    return Math.PI * 0.75 - t * Math.PI * 1.5
  }

  function update(elapsed: number, daylight: number, cab: CabState) {
    const night = Math.max(0, Math.min(1, 1 - daylight))
    const dialGlow = 0.08 + Math.pow(night, 1.2) * 0.92

    speedGauge.dialMat.emissiveIntensity = dialGlow
    pressGauge.dialMat.emissiveIntensity = dialGlow
    ampGauge.dialMat.emissiveIntensity = dialGlow
    voltGauge.dialMat.emissiveIntensity = dialGlow
    rearSpeedGauge.dialMat.emissiveIntensity = dialGlow
    rearPressGauge.dialMat.emissiveIntensity = dialGlow

    // Live analog needle rotations
    speedGauge.needle.rotation.z = dialAngle(cab.speedKmh, 0, 60)
    pressGauge.needle.rotation.z = dialAngle(cab.bcKpa, 0, 900)
    if (pressGauge.needle2) pressGauge.needle2.rotation.z = dialAngle(cab.mrKpa, 0, 900)
    ampGauge.needle.rotation.z = dialAngle(cab.motorAmps, 0, 450)
    voltGauge.needle.rotation.z = dialAngle(cab.lineVoltage, 500, 650)
    rearSpeedGauge.needle.rotation.z = dialAngle(cab.speedKmh, 0, 60)
    rearPressGauge.needle.rotation.z = dialAngle(cab.bcKpa, 0, 900)
    if (rearPressGauge.needle2) rearPressGauge.needle2.rotation.z = dialAngle(cab.mrKpa, 0, 900)

    // Animated physical levers
    masconPivot.rotation.z = -0.35 + (cab.notch / 4) * 1.15
    brakePivot.rotation.y = -0.45 + (cab.brake / 6) * 1.35
    revPivot.rotation.y = cab.reverser * 0.55

    // Physical pilot lamps
    pilotDoorsMat.emissiveIntensity = cab.pilotDoorsClosed ? 1.4 : 0.05
    pilotPowerMat.emissiveIntensity = cab.pilotPowered ? 1.3 : 0.05
    pilotEmergMat.emissiveIntensity = cab.pilotEmergency ? 1.8 : 0.04
    const atsFlash = cab.atsAlert && Math.sin(elapsed * 9.0) > 0
    pilotAtsMat.emissiveIntensity = atsFlash ? 2.0 : 0.05

    rearDoorLampMat.color.setHex(cab.pilotDoorsClosed ? 0x2ce07a : 0xff5a3c)
    rearDoorLampMat.emissive.setHex(cab.pilotDoorsClosed ? 0x2ce07a : 0xff5a3c)
    rearDoorLampMat.emissiveIntensity = cab.pilotDoorsClosed ? 1.2 : 1.6
    rearEmergLampMat.emissiveIntensity = cab.pilotEmergency ? 1.8 : 0.05
    doorKeyBit.rotation.x = cab.pilotDoorsClosed ? 0.0 : 0.85

    // Toggle switches reflecting live state
    swPivots[0].rotation.z = cab.headlightIntensity > 0.1 ? 0.45 : -0.45
    swPivots[1].rotation.z = cab.wiperOn ? 0.45 : -0.45
    swPivots[2].rotation.z = cab.doorTarget === 1 ? 0.45 : -0.45
  }

  return {
    update,
    dispose: () => {
      root.remove(group)
      for (const g of d.geos) g.dispose()
      for (const m of d.mats) m.dispose()
      for (const t of d.texs) t.dispose()
    },
  }
}
