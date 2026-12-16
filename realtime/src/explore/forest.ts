import { Mesh, type Object3D, type BufferAttribute, type InterleavedBufferAttribute } from 'three'
import { buildGround, lowFoliage } from './ground.ts'

type Position=BufferAttribute | InterleavedBufferAttribute
type Part={ p:Position, ids:number[], x:number,y:number,z:number,lo:number,hi:number }
type Support={ stem:Part, crown:Part[], limbs:Part[], pine:boolean }
export interface TreeSite {
  x:number
  y:number
  z:number
  radius:number
  top:number
}
interface Forest { trees:TreeSite[], raised:number, maxLift:number }
const prepared = new WeakMap<Object3D,Forest>()

// Every crown lobe is a connected surface, while one exported mesh can contain
// hundreds of disconnected lobes. Work with index sets, never re-index the bake.
function parts(mesh:Mesh) {
  const p=mesh.geometry.attributes.position, idx=mesh.geometry.index
  if (!idx) return []
  const ids=Int32Array.from({length:p.count},(_,i)=>i)
  function root(i:number):number {
    while (ids[i]!==i) { ids[i]=ids[ids[i]]; i=ids[i] }
    return i
  }
  for(let i=0;i<idx.count;i+=3) {
    const a=root(idx.getX(i)),b=root(idx.getX(i+1)),c=root(idx.getX(i+2))
    ids[b]=a
    ids[c]=a
  }
  const groups=new Map<number,Part>()
  for(let i=0;i<p.count;i++) {
    const key=root(i), y=p.getY(i)
    let part=groups.get(key)
    if(!part) {
      part={p,ids:[],x:0,y:0,z:0,lo:y,hi:y}
      groups.set(key,part)
    }
    part.ids.push(i)
    part.x+=p.getX(i)
    part.y+=y
    part.z+=p.getZ(i)
    part.lo=Math.min(part.lo,y)
    part.hi=Math.max(part.hi,y)
  }
  for (const part of groups.values()) {
    part.x/=part.ids.length
    part.y/=part.ids.length
    part.z/=part.ids.length
  }
  return [...groups.values()]
}

function nearest(part:Part,trees:Support[],pineOnly=false) {
  let best=Infinity, support=trees[0]
  for (const tree of trees) {
    if (pineOnly && !tree.pine) continue
    const t=tree.stem
    const d=(t.x-part.x)**2+(t.z-part.z)**2+.72*(t.hi+(tree.pine ? -1 : .6)-part.y)**2
    if(d<best) { best=d; support=tree }
  }
  return support
}

function shiftPart(part:Part, amount:number, stem=false) {
  if (!amount) return
  const {p,ids,lo}=part
  for (const i of ids) {
    const y=p.getY(i)
    const t=stem ? Math.max(0,Math.min(1,(y-lo-.16)/1.28)) : 1
    p.setY(i,y+amount*t*t*(3-2*t))
  }
  p.needsUpdate=true
}

// The exported retaining walls have separate, flat-shaded caps. Their short
// edge is 84 cm, with a length of at least 10 m. Match by position on the
// cap centreline, never by shrub or triangle order in the occlusion bake.
function seatShrubs(model:Object3D,ground:ReturnType<typeof buildGround>) {
  const shrubs=model.getObjectByName('Enoshima_Shrubs')
  const walls=model.getObjectByName('Enoshima_Town_Foundations')
  if (!(shrubs instanceof Mesh) || !(walls instanceof Mesh)) return
  const caps=[]
  for (const {ids,p,x,y,z} of parts(walls)) {
    const i=ids[0]
    if (ids.length!==4 || walls.geometry.attributes.normal.getY(i)<.999) continue
    const distance=(j:number)=>Math.hypot(p.getX(j)-p.getX(i),p.getZ(j)-p.getZ(i))
    const j=ids.find(k=>Math.abs(distance(k)-.84)<.002)
    if (j===undefined) continue
    const half=Math.min(...ids.filter(k=>k!==i && k!==j).map(distance))/2
    if (half<5) continue
    caps.push({x,y,z,half,nx:(p.getX(j)-p.getX(i))/.84,nz:(p.getZ(j)-p.getZ(i))/.84})
  }
  for (const part of parts(shrubs)) {
    const {x,z,p,ids}=part
    const cap=caps.find(c=>Math.hypot(x-c.x,z-c.z)<c.half &&
      Math.abs((x-c.x)*c.nx+(z-c.z)*c.nz)<.04)
    if (cap) {
      shiftPart(part,cap.y-part.lo-.1)
      continue
    }
    // Check the uphill edge too: the centroid alone overestimates the gap
    // on steep ground. Only settle bushes whose entire base is visibly clear.
    let gap=Infinity
    for (const i of ids) gap=Math.min(gap,p.getY(i)-ground.height(p.getX(i),p.getZ(i)))
    if (Number.isFinite(gap) && gap>.05) shiftPart(part,-gap-.1)
  }
  shrubs.geometry.computeBoundingBox()
  shrubs.geometry.computeBoundingSphere()
}

// The flat top of each real house plinth gives us an oriented courtyard.
// Keep a separating plane between the roof edge and any nearby tree.
export function roofGarden(model:Object3D) {
  const base=model.getObjectByName('Enoshima_Town_Foundations')
  if(!(base instanceof Mesh))throw Error('缺少町屋地基')
  const courts:{x:number,z:number,c:number,s:number,u:number,v:number}[]=[]
  for(const {ids,p,x,z} of parts(base)){
    if(ids.length!==4||base.geometry.attributes.normal.getY(ids[0])<.99)continue
    const a=ids[0]
    const edges=ids.slice(1).map(i=>{
      const dx=p.getX(i)-p.getX(a),dz=p.getZ(i)-p.getZ(a)
      return {dx,dz,d:Math.hypot(dx,dz)}
    }).sort((a,b)=>a.d-b.d)
    if(edges[0].d<3)continue // short retaining wall cap
    const {dx,dz,d}=edges[0],c=dx/d,s=dz/d
    courts.push({x,z,c,s,u:d*.5+.61,v:edges[1].d*.5+.61})
  }
  if(courts.length!==41)throw Error('沿街建筑数量不符')
  function borders(x:number,z:number,reach:number){
    const planes=[]
    for(const box of courts){
      const dx=x-box.x,dz=z-box.z
      if(Math.abs(dx)>reach+6||Math.abs(dz)>reach+6)continue
      const du=dx*box.c+dz*box.s,dv=dz*box.c-dx*box.s
      const a=du-Math.max(-box.u,Math.min(box.u,du)),b=dv-Math.max(-box.v,Math.min(box.v,dv))
      const d=Math.hypot(a,b)
      if(d<reach)planes.push({d,nx:(a*box.c-b*box.s)/(d||1),nz:(a*box.s+b*box.c)/(d||1)})
    }
    return planes
  }
  return {borders,clearance:(x:number,z:number)=>Math.min(5,...borders(x,z,5).map(p=>p.d))}
}

// Selected free ground, recorded against the v4 plinths. Move the complete
// support, including pine arms, before recalculating uphill clearance.
const transplants=[
  [5.63,74.70,10.5,74.55],[-44.85,26.46,-40.4,19.05],[-48.48,30.44,-49.75,31.5],[-40.8,32.53,-38.25,32.25],
  [-29.62,51.51,-28.25,52],[11.59,53.41,11.25,55.75],[19.42,39.67,22.25,45.25],
  [18.61,25.18,19.5,22.5],[27.01,46.61,26.5,44.5],[41.34,41.66,43,41.25],
]
function fitTree(tree:Support,garden:ReturnType<typeof roofGarden>,height:(x:number,z:number)=>number) {
  const s=tree.stem
  const to=transplants.find(([x,z])=>Math.hypot(x-s.x,z-s.z)<.025)
  const dx=to?to[2]-s.x:0,dz=to?to[3]-s.z:0
  const dy=to?height(to[2],to[3])-height(s.x,s.z):0
  const planes=garden.borders(s.x+dx,s.z+dz,7)
  if(!to&&!planes.length)return
  const x=s.x+dx,z=s.z+dz
  for(const part of [s,...tree.limbs,...tree.crown]){
    const p=part.p
    for(const k of part.ids) {
      let u=p.getX(k)+dx,v=p.getZ(k)+dz
      // Taper the tips progressively towards the house. Preserve the
      // outer silhouette on the side that faces open ground.
      for(const {nx,nz,d} of planes){
        const reach=(x-u)*nx+(z-v)*nz
        const limit=Math.max(.14,d-.14)
        const flex=limit*.39
        if(reach>limit-flex){
          const trim=reach-limit+flex*Math.exp(-(reach-limit+flex)/flex)
          u+=nx*trim;v+=nz*trim
        }
      }
      p.setXYZ(k,u,p.getY(k)+dy,v)
    }
    part.x+=dx;part.y+=dy;part.z+=dz
    part.lo+=dy;part.hi+=dy
    p.needsUpdate=true
  }
}

// Run once after GLTFLoader and before creating colliders or render batches.
// The verified v4 export stores all island vertices directly in world metres.
export function prepareForest(model:Object3D,garden?:ReturnType<typeof roofGarden>): Forest {
  const existing=prepared.get(model)
  if(existing) return existing
  const result:Forest={trees:[],raised:0,maxLift:0}
  const trunks=model.getObjectByName('Enoshima_Woods_Trunks')
  if (!(trunks instanceof Mesh)) return result
  const ground=buildGround(model,true)
  seatShrubs(model,ground)
  const pieces=parts(trunks)
  const supports:Support[]=pieces.filter(p=>p.hi-p.lo>1.7)
    .map(stem=>({stem,crown:[],limbs:[],pine:stem.ids.length>12}))
  if (!supports.length) return result
  for(const p of pieces) if(p.hi-p.lo<=1.7) nearest(p,supports,true).limbs.push(p)
  const masks=new Map<Position,Uint8Array>()
  const crowns:Mesh[]=[]
  for(const suffix of ['PineDark','CamphorLit','SunOlive']) {
    const mesh=model.getObjectByName('Enoshima_Woods_'+suffix)
    if(!(mesh instanceof Mesh)) continue
    crowns.push(mesh)
    const pos=mesh.geometry.attributes.position
    const mask=new Uint8Array(pos.count)
    lowFoliage.set(mesh,mask)
    masks.set(pos,mask)
    for(const part of parts(mesh)) nearest(part,supports).crown.push(part)
  }

  for (const tree of supports) {
    if(garden)fitTree(tree,garden,ground.height)
    const {stem,limbs,crown}=tree
    const gaps=crown.map(({p,ids})=>{
      let gap=Infinity
      for(const i of ids) {
        const h=ground.height(p.getX(i),p.getZ(i))
        if (h>.08) gap=Math.min(gap,p.getY(i)-h)
      }
      return gap
    })
    // Lifting an entire crown to clear a cliff edge can make it metres too
    // tall. Raise the tree modestly, then block the remaining low overhangs.
    const lift=Math.min(1.35,Math.max(0,2.05-Math.min(...gaps)))
    if (lift>0) result.raised++
    result.maxLift=Math.max(result.maxLift,lift)
    shiftPart(stem,lift,true)
    for(const limb of limbs) shiftPart(limb,lift)
    const y=ground.height(stem.x,stem.z)
    const site={x:stem.x,y:Number.isFinite(y)?y:stem.lo+.5,z:stem.z,radius:0,top:stem.hi+lift}
    for(let n=0;n<crown.length;n++) {
      const part=crown[n], p=part.p
      shiftPart(part,lift)
      site.top=Math.max(site.top,part.hi+lift)
      const mask=masks.get(p)!
      for(const i of part.ids) {
        site.radius=Math.max(site.radius,Math.hypot(p.getX(i)-site.x,p.getZ(i)-site.z))
        if(gaps[n]+lift<1.99) mask[i]=1
      }
    }
    result.trees.push(site)
  }
  // The two hilltop cherries are rooted below the shrine terrace. Lift their
  // crowns to clear the new walk, stretching only the woody part above the soil.
  const terrace=ground.height(-4.2,70.1)
  for(const suffix of ['Trunks','Core','Blossoms']) {
    const mesh=model.getObjectByName('Enoshima_AccentSakura_'+suffix)
    if (!(mesh instanceof Mesh) || !Number.isFinite(terrace)) continue
    for (const part of parts(mesh)) {
      if (part.z<66) continue
      const low=part.x>0 ? 18.53 : 20.46
      shiftPart(part,Math.max(0,terrace+2.18-low),suffix==='Trunks')
    }
    crowns.push(mesh)
  }
  for(const mesh of [trunks,...crowns]) {
    mesh.geometry.computeBoundingBox()
    mesh.geometry.computeBoundingSphere()
  }
  prepared.set(model,result)
  return result
}
