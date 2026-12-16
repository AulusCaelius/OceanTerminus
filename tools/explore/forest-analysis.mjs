// Read-only grouping of disconnected GLB canopy lobes and supporting branches.
// Reports how much a rigid raise per tree would cost in silhouette height.
import { load } from './load.mjs'
const {world,ground}=await load(false)
const start=performance.now()
function components(mesh) {
  const p=mesh.geometry.attributes.position, idx=mesh.geometry.index
  const parent=Int32Array.from({length:p.count},(_,i)=>i)
  const root=i=>parent[i]===i ? i : parent[i]=root(parent[i])
  for(let i=0;i<idx.count;i+=3) {
    const a=root(idx.getX(i)), b=root(idx.getX(i+1)), c=root(idx.getX(i+2))
    parent[b]=a
    parent[c]=a
  }
  const lists=new Map()
  for(let i=0;i<p.count;i++) {
    const id=root(i)
    if(!lists.has(id))lists.set(id,[])
    lists.get(id).push(i)
  }
  return [...lists.values()].map(points=>{
    let x=0,y=0,z=0,min=Infinity,max=-Infinity,clearance=Infinity
    for(const i of points) {
      const X=p.getX(i), Y=p.getY(i), Z=p.getZ(i)
      x+=X;y+=Y;z+=Z
      min=Math.min(min,Y)
      max=Math.max(max,Y)
      const h=ground.height(X,Z)
      if(h>.08) clearance=Math.min(clearance,Y-h)
    }
    return {count:points.length,x:x/points.length,y:y/points.length,z:z/points.length,min,max,clearance}
  })
}

const trunks=components(world.getObjectByName('Enoshima_Woods_Trunks')).filter(t=>t.max-t.min>1.7)
const crowns=['CamphorLit','PineDark','SunOlive'].flatMap(name=>components(world.getObjectByName('Enoshima_Woods_'+name)))
for (const t of trunks) t.crowns=[]
for(const c of crowns) {
  let best=Infinity, support
  for (const t of trunks) {
    const d=(t.x-c.x)**2+(t.z-c.z)**2+((t.count===12?t.max+.6:t.max-1)-c.y)**2*.6
    if(d<best) {best=d;support=t}
  }
  support.crowns.push(c)
}
const sorted=trunks.map(t=>{
  const min=Math.min(...t.crowns.map(c=>c.clearance))
  return {x:t.x,z:t.z,kind:t.count===12?'tree':'pine',n:t.crowns.length,min,rise:Math.max(0,2.05-min)}
}).sort((a,b)=>a.rise-b.rise)
console.log('tree supports',trunks.length,'crowns',crowns.length,'sufficient',sorted.filter(t=>!t.rise).length)
console.log('estimated group counts',sorted.reduce((a,b)=>{a[b.n]=(a[b.n]||0)+1;return a},{}))
console.log('raise required, median/75%/90%/max',...[.5,.75,.9,1].map(p=>sorted[Math.floor((sorted.length-1)*p)].rise.toFixed(2)))
for (const limit of [.6,1,1.4,1.8,2.2,2.6]) {
  const limits=trunks.map(t=>Math.min(limit,Math.max(0,2.05-Math.min(...t.crowns.map(c=>c.clearance)))))
  console.log('raise limit',limit,'trees with <1.90m clearance',trunks.filter((t,i)=>t.crowns.some(c=>c.clearance+limits[i]<1.90)).length,'lobes with <1.90m',trunks.map((t,i)=>t.crowns.filter(c=>c.clearance+limits[i]<1.90).length).reduce((a,b)=>a+b),'average rise',(limits.reduce((a,b)=>a+b)/trunks.length).toFixed(2))
}
console.log('worst offenders',sorted.slice(-6))
console.log('group and clearance scan, ms', (performance.now()-start).toFixed(1))
