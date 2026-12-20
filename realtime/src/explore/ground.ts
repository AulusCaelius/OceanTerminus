import { Mesh, Vector3, type Object3D } from 'three'
import { ENTERABLE_ROOMS, inRoomFootprint, inRoomShellCutout, worldToRoomLocal } from '../world/enterableSpec.ts'

// All dimensions in metres, Y up. A 46 cm wide person fits the ticket lanes and train doors.
const radius = 0.23
const cellSize = 2
export const lowFoliage=new WeakMap<Mesh,Uint8Array>()
type Rect = [number, number, number, number] // minX, maxX, minZ, maxZ

// Retain the original facade when the optional interior is not mounted.
// In the open hall, seating and the ticket counter enclose a 1.99 m aisle.
const closedHall: Rect[] = [[-1.19, 3.81, 3.78, 8.69], [.10, 3.52, 8.54, 8.79]]
const openHall: Rect[] = [
  [-1.19,.18,3.78,8.69], [2.17,3.81,3.78,8.69],
  [.18,.88,3.94,4.14], [1.72,2.17,3.94,4.14],
  [.10,.60,8.45,8.79], [2,3.52,8.45,8.79],
]
const station: Rect[] = [
  [-7.36, -1.1, 4.32, 8.08], [3.7, 6.75, 3.75, 7.67],
  [2.78, 3.72, 3.56, 4.03], [3.46, 3.83, 3.60, 4], [4.12, 6.17, 3.31, 3.52], [6.15, 7.06, 3.56, 5.68],
  [7.32, 9.18, 3.40, 5.69], [6.72, 7.06, 7.55, 7.83],
  [-8.86, -7.24, 3.94, 4.47], [9.84, 11.46, 3.94, 4.47], [-3.42, -1.74, 4, 4.58],
  [-6.23, -5.07, 3.85, 4.6], [-4.86, -4.01, 4, 4.54], [-1.75, -1.08, 3.70, 4.03],
  [-11.08, -9.22, 3.70, 4.40], [7.22, 7.48, 1.44, 1.74],
  [15.72, 15.88, 1.68, 3.49], [-15.92, -15.8, .80, 8.53], [-15.35, -15.05, 8.1, 8.4], [14.7, 15.0, 8.1, 8.4],
  [-5.15, -1.70, 10.5, 12.2], [4.3, 7.75, 10.5, 12.2], [4.98, 6.83, 9.39, 9.72],
  [-7.83, -5.68, 9.6, 11.39],
]
for (const x of [-10.5, -4.2, 11.5, 15.8]) station.push([x-.16, x+.16, 1.50, 1.80])
for (const x of [-7.2, -4.6, -2, -.48, 3.08, 4.8, 7.6, 9.4]) station.push([x-.10, x+.10, 12.47, 12.69])
for (const [x, z] of [[-1.15,10.90],[3.75,10.90],[-6.60,11.65],[8.20,11.65]]) {
  station.push([x-.14, x+.14, z-.14, z+.14])
}

function clearance(x: number, z: number, box: Rect) {
  const dx = Math.max(box[0]-x, 0, x-box[1])
  const dz = Math.max(box[2]-z, 0, z-box[3])
  return dx*dx + dz*dz >= radius*radius-1e-9
}

interface Face {
  x: number, z: number, y: number
  ux: number, uz: number, uy: number
  vx: number, vz: number, vy: number
  inv: number
  lo: number, clearAbove: number, steep: boolean
}
interface Cell { floors: Face[], walls: Face[], boxes: Rect[] }

function faceAt(f: Face, x: number, z: number) {
  if (!f.inv) return -Infinity
  const dx = x-f.x, dz = z-f.z
  const u = (dx*f.vz-dz*f.vx)*f.inv
  const v = (dz*f.ux-dx*f.uz)*f.inv
  if (u < -1e-5 || v < -1e-5 || u+v > 1.00001) return -Infinity
  return f.y+u*f.uy+v*f.vy
}

function nearEdge(dx: number, dz: number, ux: number, uz: number) {
  const len2 = ux*ux+uz*uz
  const t = len2 ? Math.min(1, Math.max(0, (dx*ux+dz*uz)/len2)) : 0
  return (dx-ux*t)**2 + (dz-uz*t)**2 < radius*radius
}

function touches(f: Face, x: number, y: number, z: number) {
  if (y>=f.clearAbove || f.lo > y+1.78) return false
  const dx = x-f.x, dz = z-f.z
  return faceAt(f,x,z) !== -Infinity
    || nearEdge(dx,dz,f.ux,f.uz) || nearEdge(dx,dz,f.vx,f.vz)
    || nearEdge(dx-f.ux,dz-f.uz,f.vx-f.ux,f.vz-f.uz)
}

// Keep exact world-space triangles for the island, not the render meshes. The
// render graph may subsequently be batched, hidden by LOD, or reparented.
export function buildGround(world: Object3D, floorsOnly = false) {
  const cells = new Map<number, Cell>()
  let hallActive=false, hallDoor=0
  const doorway:Rect=[.88,1.72,4.016,4.057]
  const left:Rect=[.84,1.29,4.016,4.057], right:Rect=[1.31,1.76,4.016,4.057]
  const roomDoors=ENTERABLE_ROOMS.map(()=>0)

  function setRoomDoors(targets:number[], traveller?:Pick<Vector3,'x'|'z'>) {
    for (let i=0;i<ENTERABLE_ROOMS.length;i++) {
      const room=ENTERABLE_ROOMS[i]
      const raw=Number.isFinite(targets[i]) ? Math.min(1,Math.max(0,targets[i])) : 0
      let crossing=false
      if (traveller) {
        const loc=worldToRoomLocal(room,traveller.x,room.y,traveller.z)
        crossing=Math.abs(loc.d-room.halfD)<.42 && Math.abs(loc.u)<room.doorHalfW+.15
      }
      roomDoors[i]=Math.min(1,crossing ? Math.max(roomDoors[i],raw) : raw)
    }
    return roomDoors.slice()
  }

  function setHall(open:number, traveller?:Pick<Vector3,'x'|'z'>) {
    hallActive=Number.isFinite(open) && open>=0
    if (!hallActive) {
      hallDoor=0
      return 0
    }
    // A traveller standing in the doorway may let the panels slide further
    // apart, but never close onto their shoulders. Return the same fraction
    // that the renderer uses, even if the animation was told to snap shut.
    const crossing=traveller && !clearance(traveller.x,traveller.z,doorway)
    hallDoor=Math.min(1,crossing ? Math.max(hallDoor,open) : open)
    const slide=.41*hallDoor
    left[0]=.84-slide
    left[1]=1.29-slide
    right[0]=1.31+slide
    right[1]=1.76+slide
    return hallDoor
  }

  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  const key = (i: number, j: number) => j*1024+i
  const cell = (x: number, z: number) => cells.get(key(Math.floor(x/cellSize), Math.floor(z/cellSize)))

  function bucket(i:number,j:number) {
    const k=key(i,j)
    let bin=cells.get(k)
    if (!bin) {
      bin={floors:[],walls:[],boxes:[]}
      cells.set(k,bin)
    }
    return bin
  }

  function addBox(xMin:number,xMax:number,zMin:number,zMax:number) {
    const box:Rect=[xMin,xMax,zMin,zMax]
    const i0=Math.floor((xMin-radius)/cellSize), i1=Math.floor((xMax+radius)/cellSize)
    const j0=Math.floor((zMin-radius)/cellSize), j1=Math.floor((zMax+radius)/cellSize)
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) bucket(i,j).boxes.push(box)
  }

  function add(floor: boolean, solidFootprint = false, stepHeight=.16) {
    const ux=b.x-a.x, uz=b.z-a.z, vx=c.x-a.x, vz=c.z-a.z
    const det = ux*vz-uz*vx
    if ((floor || solidFootprint) && Math.abs(det) < 1e-7) return
    const f: Face = {
      x:a.x, z:a.z, y:a.y, ux, uz, uy:b.y-a.y, vx, vz, vy:c.y-a.y,
      inv: Math.abs(det)>1e-7 ? 1/det : 0,
      // Terrain steeper than about 51° is a cliff. Rejecting it by slope
      // keeps passability independent of speed and frame size.
      steep:floor && Math.hypot((b.y-a.y)*vz-(c.y-a.y)*uz,ux*(c.y-a.y)-vx*(b.y-a.y)) > Math.abs(det)*1.24,
      lo:solidFootprint ? -2 : Math.min(a.y,b.y,c.y),
      clearAbove:solidFootprint ? 35 : Math.max(a.y,b.y,c.y)-stepHeight,
    }
    const r = floor ? .001 : radius
    const i0=Math.floor((Math.min(a.x,b.x,c.x)-r)/cellSize)
    const i1=Math.floor((Math.max(a.x,b.x,c.x)+r)/cellSize)
    const j0=Math.floor((Math.min(a.z,b.z,c.z)-r)/cellSize)
    const j1=Math.floor((Math.max(a.z,b.z,c.z)+r)/cellSize)
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const bin=bucket(i,j)
      const faces = floor ? bin.floors : bin.walls
      faces.push(f)
    }
  }

  world.updateWorldMatrix(true,true)
  world.traverse((obj) => {
    if (!(obj instanceof Mesh)) return
    let src: Object3D | null = obj
    while (src && !/^(Enoshima_|Sakura_|Station_RearGate_Lanes)/.test(src.name)) src=src.parent
    if (!src) return
    const name=src.name
    const terrain=name.startsWith('Enoshima_Terrain')
    const stairs=name.startsWith('Enoshima_Nakamise_Street')
    const harbor=name.startsWith('Enoshima_Breakwater_Harbor')
    const park=name.startsWith('Enoshima_CoastalPark')
    const shrine=name.startsWith('Enoshima_Shrine_Hetsumiya')
    if (floorsOnly && !terrain && !park && !shrine) return
    const low=lowFoliage.get(obj)
    const foundation=name.startsWith('Enoshima_Town_Foundations')
    if (!terrain && !stairs && !harbor && !park && !shrine && !foundation && !low &&
        !/^(Enoshima_(Bronze_Torii|Town_(TimberDetails|ACUnits|Noren|PolesWires|MetalBalconies|Roofs|LanternsRed|SolarPanels)|Nakamise_Vending|Harbor_KeiTruck|Woods_Trunks|AccentSakura_(Trunks|Core|Blossoms)|Shrubs|SeaCandle|SeaRocks|Tetrapods)|Sakura_(FG|BG)_Trunk|Station_RearGate_Lanes)/.test(name)) return

    const material = Array.isArray(obj.material) ? '' : obj.material.name
    const geom = obj.geometry, pos=geom.attributes.position, idx=geom.index
    const count = idx ? idx.count : pos.count
    const read = (p: Vector3, i: number) => p.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(obj.matrixWorld)
    for (let i=0; i<count; i+=3) {
      if (low && !low[idx ? idx.getX(i) : i]) continue
      read(a,i)
      read(b,i+1)
      read(c,i+2)
      if (Math.max(a.y,b.y,c.y)<.03) continue
      if (terrain || name==='Enoshima_CoastalPark_Ramp') { add(true); continue }
      if(name==='Enoshima_SeaRocks_Foundation'){add(false,false,.49);continue}
      if (floorsOnly && !park && !shrine) continue
      const lo = Math.min(a.y,b.y,c.y), hi = Math.max(a.y,b.y,c.y)
      const horizontal = hi-lo < .001
      const area = Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z))
      if (foundation) {
        const cx=(a.x+b.x+c.x)/3, cz=(a.z+b.z+c.z)/3
        if (inRoomFootprint(cx,cz,.25)) continue
        // A closed building blocks its entire footprint, including a teleport from above.
        if (horizontal && area>2) add(false,true)
        continue
      }
      if (name==='Enoshima_Town_TimberDetails') {
        const cx=(a.x+b.x+c.x)/3, cy=(a.y+b.y+c.y)/3, cz=(a.z+b.z+c.z)/3
        if (inRoomShellCutout(cx,cy,cz)) continue
      }
      if (name.startsWith('Station_RearGate_Lanes') && /PlazaCurb|StonePlinth/.test(material)) {
        if (horizontal) add(true)
        continue
      }
      if ((stairs && /NakamisePave|Eno_Stone/.test(material)) ||
          (park && /ParkWalkway|QuayCoping/.test(material)) ||
          (harbor && /Seawall/.test(material))) {
        // Along the low side of a raised path, head height can coincide with
        // the slab edge. Keep its risers solid except when actually climbable.
        if (horizontal) {
          if (!harbor || hi>.4) add(true)
        } else if (!floorsOnly) add(false,false,.5)
        continue
      }
      if (shrine && /WallWhite/.test(material) && horizontal && area>12) {
        add(false,true)
        continue
      }
      if (shrine && /Eno_Stone/.test(material) && area>12 && horizontal) {
        add(true)
        continue
      }
      if (name.startsWith('Sakura_FG_') && lo>2.33) continue
      add(false)
    }
  })

  function height(x: number,z: number,firm=false) {
    let steep=false
    let y = (x>=-16 && x<=16 && z>=0 && z<=8.6)
      || (x>=-8.64 && x<=10.64 && z>=8.6 && z<=12.94) ? .6 : -Infinity
    if (hallActive && x>=-1.15 && x<=3.75 && z>=3.77 && z<9.72) {
      // Respect the two stone risers in front of the sliding track. Extend
      // the landing to its bevels so the foot never dips between slabs.
      if (z>=4.134 && z<8.467 && x>=-.96 && x<=3.56) y=.82
      else if (z>=3.95 && z<4.134 && x>=.38 && x<=2.22) y=.815
      else if (z>=8.467 && z<8.67 && x>=.16 && x<=2.44) y=.81
      else if (z>=3.95 && z<8.65) y=.78
      else if (z<3.95 && x>=.36 && x<=2.24) y=z>=3.86 ? .77 : .70
      else if (z>=8.65 && x>=-.08 && x<=2.74) y=z<9.56 && x>=.08 && x<=2.58 ? .77 : .69
    }
    const faces=cell(x,z)?.floors
    if (faces) for (const f of faces) {
      const top=faceAt(f,x,z)
      if (top>y) { y=top; steep=f.steep }
    }
    for (const room of ENTERABLE_ROOMS) {
      const { u, d } = worldToRoomLocal(room,x,room.y,z)
      if (Math.abs(u)<=room.halfW-.12 && Math.abs(d)<=room.halfD-.12) {
        const ry=room.raisedTatamiZ!==undefined && d<room.raisedTatamiZ ? room.raisedTatamiY! : room.floorY
        if (ry>y) { y=ry; steep=false }
      } else if (Math.abs(u)<=room.doorHalfW+.32 && d>room.halfD-.12 && d<=room.halfD+1.05) {
        const t=Math.min(1,Math.max(0,(d-(room.halfD-.12))/1.17))
        const ry=room.floorY+(room.streetY-room.floorY)*t
        if (ry>y) { y=ry; steep=false }
      }
    }
    return firm && steep ? NaN : y
  }

  function stand(x: number, z: number, from?: number) {
    const y=height(x,z,true)
    if (!Number.isFinite(y) || y<.09 || (from!==undefined && Math.abs(y-from)>.5)) return NaN
    if (z<radius || (z<8.6 && Math.abs(x)>16-radius && Math.abs(x)<16.5)) return NaN
    if (z>=8.6 || Math.abs(x)>16) {
      // Keep the supporting foot on land. A broad enough ledge also permits
      // the 37 cm final stair risers and 50 cm park curbs.
      const lower=Math.max(.015,y-.55)
      if (height(x+.15,z)<lower || height(x-.15,z)<lower || height(x,z+.15)<lower || height(x,z-.15)<lower) return NaN
    }
    if (z<13 && Math.abs(x)<16.5) {
      for (const box of station) if (!clearance(x,z,box)) return NaN
      for (const box of hallActive ? openHall : closedHall) if (!clearance(x,z,box)) return NaN
      if (hallActive && (!clearance(x,z,left) || !clearance(x,z,right))) return NaN
    }
    const bin=cell(x,z)
    if (bin) {
      for (const box of bin.boxes) if (!clearance(x,z,box)) return NaN
      for (const f of bin.walls) if (touches(f,x,y,z)) return NaN
    }
    for (let i=0;i<ENTERABLE_ROOMS.length;i++) {
      const room=ENTERABLE_ROOMS[i]
      const { u, d } = worldToRoomLocal(room,x,room.y,z)
      if (Math.abs(u)<=room.halfW+.5 && Math.abs(d)<=room.halfD+.5) {
        const inside=Math.abs(u)<room.halfW+.15 && d<room.halfD+.15
        if (inside) {
          if (u<-room.halfW+.18+radius) return NaN
          if (u>room.halfW-.18-radius) return NaN
          if (d<-room.halfD+.18+radius) return NaN
        }
        if (Math.abs(d-room.halfD)<.12+radius) {
          if (Math.abs(u)>room.doorHalfW-radius) return NaN
          const openHalfW=.04+(room.doorHalfW-.04)*roomDoors[i]
          if (openHalfW<radius || Math.abs(u)>openHalfW-radius+.12) return NaN
        }
        // Keep furniture aisles generous (>= 1.6m central corridor) while preventing clipping through counters.
        if (i===0 && u<-.98 && d<room.halfD-.45 && d>-room.halfD+.75) return NaN
        if (i===1 && u<-1.08 && d<room.halfD-.5 && d>-room.halfD+.6) return NaN
        if (i===2 && u<-1.08 && d<room.halfD-.45 && d>-room.halfD+.6) return NaN
        if (i===3 && u<-1.05 && d>-.1 && d<room.halfD-.45) return NaN
      }
    }
    return y
  }

  function addStep(x0:number,x1:number,z0:number,z1:number,top:number) {
    a.set(x0,top,z0)
    b.set(x1,top,z0)
    c.set(x0,top,z1)
    add(true)
    a.set(x1,top,z1)
    add(true)
  }

  return { stand, height, addStep, addBox, setHall, setRoomDoors }
}
