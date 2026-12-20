import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTrainDrive } from '../../realtime/src/world/trainDrive.ts'
import { service } from '../../realtime/src/world/rail.ts'
import { stations } from '../../realtime/src/world/loopRoute.ts'

test('Door interlock blocks traction while doors are open or opening', () => {
  const drive = createTrainDrive()
  const s0 = service(5) // parked at SK01 with door=1
  drive.setManual(true, s0)
  assert.equal(drive.getState().doorTarget, 1)
  drive.setBrake(0)
  drive.setNotch(3)
  assert.equal(drive.getState().notch, 0, 'notch must stay 0 when doors are open')
  assert.equal(drive.getState().pilotDoorsClosed, false)

  // Close doors and wait until fully shut
  drive.toggleDoors()
  for (let i = 0; i < 40; i++) drive.step(0.05, s0, 1)
  assert.equal(drive.getState().door, 0)
  assert.equal(drive.getState().pilotDoorsClosed, true)

  drive.setNotch(2)
  assert.equal(drive.getState().notch, 2, 'notch should engage after doors close')
  assert.equal(drive.getState().pilotPowered, true)
})

test('Power P1-P4 accelerates and B1-B5/EB decelerates; cannot open doors while moving', () => {
  const drive = createTrainDrive()
  const s0 = service(0)
  drive.setManual(true, s0)
  drive.setBrake(0)
  drive.setNotch(4)
  for (let i = 0; i < 100; i++) drive.step(0.05, s0, 1) // 5s at P4
  const afterAccel = drive.getState()
  assert.ok(afterAccel.speed > 5.0, `Expected speed > 5 m/s, got ${afterAccel.speed}`)
  assert.ok(afterAccel.motorAmps > 150, 'motorAmps should climb under traction')

  // Attempt to open doors while moving -> blocked
  drive.toggleDoors()
  assert.equal(drive.getState().doorTarget, 0, 'doors must stay closed while moving')

  // Attempt to change reverser while moving -> blocked
  drive.setReverser(-1)
  assert.equal(drive.getState().reverser, 1, 'reverser must stay locked while moving')

  // Emergency brake stops train briskly
  drive.emergencyBrake()
  assert.equal(drive.getState().brake, 6)
  assert.equal(drive.getState().notch, 0)
  assert.equal(drive.getState().pilotEmergency, true)
  for (let i = 0; i < 80; i++) drive.step(0.05, s0, 1) // 4s EB
  assert.equal(drive.getState().speed, 0, 'EB must stop the train')
  assert.ok(drive.getState().bcKpa > 420, 'BC pressure should climb toward 480 kPa')

  // Now stopped, reverser & doors unlock
  drive.setReverser(0)
  assert.equal(drive.getState().reverser, 0)
  drive.toggleDoors()
  assert.equal(drive.getState().doorTarget, 1)
})

test('Neutral reverser blocks powering', () => {
  const drive = createTrainDrive()
  drive.setManual(true, service(0))
  drive.setBrake(0)
  drive.setReverser(0)
  drive.setNotch(2)
  assert.equal(drive.getState().notch, 0, 'neutral reverser must prevent traction')
})

test('Station stop grading evaluates accuracy when halting near SK02', () => {
  const stops = []
  const drive = createTrainDrive({
    onStationStop: (name, offset, grade) => stops.push({ name, offset, grade }),
  })
  const sk02 = stations[1]
  // Start moving 20m ahead of SK02
  const startS = sk02.s - 18
  const base = service(0)
  drive.setManual(true, { ...base, s: startS, speed: 4.5, door: 0 })
  drive.setBrake(3)
  for (let i = 0; i < 200; i++) drive.step(0.05, base, 1)
  assert.equal(drive.getState().speed, 0)
  assert.ok(stops.length === 1, 'should emit one stop grade event')
  assert.equal(stops[0].name, sk02.name)
  assert.ok(['完美停靠', '精准停靠', '良好停靠', '停车偏移'].includes(stops[0].grade))
})

test('Auto mode mirrors autopilot Service into CabState', () => {
  const drive = createTrainDrive()
  const moving = service(30) // departing SK01 -> SK02
  const out = drive.step(0.05, moving, 0.2)
  assert.equal(out, moving)
  const st = drive.getState()
  assert.equal(st.manual, false)
  assert.ok(Math.abs(st.distanceS - moving.s) < 1e-6)
  assert.ok(Math.abs(st.speed - moving.speed) < 1e-6)
  assert.ok(st.headlightIntensity > 0.8, 'auto headlight should brighten at low daylight')
})
