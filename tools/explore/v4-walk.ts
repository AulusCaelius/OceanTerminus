import type { Vector3 } from 'three'
import type { buildGround } from '../../realtime/src/explore/ground.ts'

// Coordinates in the untranslated train frame. A narrower bridge connects
// the two car aisles, clear of the end bulkheads and hanging grips.
export const doors = [-11.30, -6.94, -5.16, -.80] as const
function atDoor(x:number) {
  for (const centre of doors) if (Math.abs(x-centre) <= .245) return true
  return false
}

const bridgeX=-6.025
const bridgeHalf=.435
const aisleZ=-.9
const freeHalf=.11

function inside(x:number,z:number) {
  if (x< -11.59 || x>-.51 || z< -1.085 || z>-.36) return false
  if (Math.abs(x-bridgeX)<=bridgeHalf) return Math.abs(z-aisleZ)<=freeHalf+1e-8
  return z<=-.715 || atDoor(x)
}

const step = (n: number) => { const u=Math.min(1,Math.max(0,n)); return u*u*(3-2*u) }
const eyeHeight = 1.56
const edge = .23
const sill = -.11

// A person facing along the aisle naturally draws their shoulders in at the
// 70 cm portal. Ease at most 7.5 cm towards the centreline, without changing
// view direction or overriding deliberate sideways input towards a seat.
function guidedSide(x:number,z:number,dx:number,dz:number) {
  if (!dx || Math.abs(dz)>.60*Math.abs(dx) || Math.abs(z-aisleZ)>.20) return dz
  const distance=Math.abs(x+dx-bridgeX)
  if (distance>.92 || (distance>bridgeHalf && distance>Math.abs(x-bridgeX))) return dz
  const half=freeHalf+.075*step((distance-bridgeHalf)/.18)
  const next=Math.min(aisleZ+half,Math.max(aisleZ-half,z+dz))
  const limit=.66*Math.abs(dx)
  return Math.min(limit,Math.max(-limit,next-z))
}

// The retractable step starts at Z=.228 and ends at -.095. Ease the eye
// through its two rises, allowing a small duck through the 1.655 m opening.
function boardingEyeBase(z:number) {
  return .6 + .145*step((.228-z)/.26) + .175*step((-.03-z)/.34)
}

export function createWalk(ground: ReturnType<typeof buildGround>, pos: Vector3) {
  let footY=.6
  let riding=false, previousX=0

  function place() {
    riding=false
    // Resolve an invalid film/fly position once, never skip through walls during movement.
    const x=pos.x,z=pos.z
    for (let i=0; i<=24; i++) {
      const count = Math.max(1, i*6)
      for (let k=0;k<count;k++) {
        const angle=k*2*Math.PI/count
        const nx=x+i*.25*Math.cos(angle), nz=z+i*.25*Math.sin(angle)
        const floor=ground.stand(nx,nz)
        if (Number.isFinite(floor)) {
          pos.set(nx,floor+eyeHeight,nz)
          footY=floor
          return
        }
      }
    }
    footY=.6
    pos.set(2.4,footY+eyeHeight,1.55)
  }

  function advance(x:number,z:number,trainX:number,open:boolean) {
    if (z>=edge) {
      const floor=ground.stand(x,z,footY)
      if (!Number.isFinite(floor)) return false
      footY=floor
    } else {
      const local=x-trainX
      if (z>-.36 ? !(open && atDoor(local)) : !inside(local,z)) return false
      // At the sill the floor rises by 50.5 cm and the passenger ducks under the header.
      const duck=.04*step((bridgeHalf+.32-Math.abs(local-bridgeX))/.32)
      footY=boardingEyeBase(z)-duck
    }
    pos.x=x
    pos.z=z
    riding=z<sill
    return true
  }

  function move(dt:number,dx:number,dz:number,trainX:number,doorOpen:number) {
    if (riding) pos.x+=trainX-previousX
    previousX=trainX
    const open=doorOpen>=.95 && Math.abs(trainX)<.01
    let travel=0
    if (!open && pos.z<edge && pos.z>-.36) {
      // Don't leave the eye inside a closing leaf, even after a timeline seek.
      const target=riding ? -.38 : .25
      const nudge=doorOpen<.75 ? 1 : 1-Math.exp(-dt*30)
      pos.z+=(target-pos.z)*nudge
      footY=boardingEyeBase(pos.z)
    } else if (dx || dz) {
      const startX=pos.x,startZ=pos.z
      // Bound travel per collision test even at 10 FPS. Resolve the free axis
      // separately at a collision to let diagonal movement slide along walls.
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(riding ? .044 : .055)))
      const sx=dx/n, sz=dz/n
      for (let i=0;i<n;i++) {
        const side=riding ? guidedSide(pos.x-trainX,pos.z,sx,sz) : sz
        if (advance(pos.x+sx,pos.z+side,trainX,open)) continue
        if (sx && advance(pos.x+sx,pos.z,trainX,open)) continue
        if (side) advance(pos.x,pos.z+side,trainX,open)
      }
      travel=Math.hypot(pos.x-startX,pos.z-startZ)
    }
    pos.y+=(footY+eyeHeight-pos.y)*(1-Math.exp(-dt*15))
    return travel
  }

  return { place, move, get boarded() { return riding } }
}
