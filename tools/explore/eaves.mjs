// Exact edge/triangle crossings, testing both directions to catch short ribs
// completely surrounded by a large roof face. Axis-aligned boxes reject distant pairs.
import { Box3, Ray, Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { load } from './load.mjs'
import { pathToFileURL } from 'node:url'

export function examine(world,target=o=>o.name.startsWith('Enoshima_Town_Roofs'),
  candidate=o=>/^Enoshima_(Woods_|Shrubs|AccentSakura_)/.test(o.name)){
  const triangles=(mesh,callback)=>{
    const v=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const tri=new Triangle()
    for(let i=0;i<(idx?.count??v.count);i+=3){
      tri.a.fromBufferAttribute(v,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld)
      tri.b.fromBufferAttribute(v,idx?idx.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld)
      tri.c.fromBufferAttribute(v,idx?idx.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld)
      callback(tri)
    }
  }
  const cells=new Map(),box=new Box3(),ray=new Ray(),hit=new Vector3(),d=new Vector3()
  const groups={},points=[],counts={}
  function edge(a,b,t) {
    const length=d.subVectors(b,a).lengthSq()
    ray.set(a,d)
    return ray.intersectTriangle(t.a,t.b,t.c,false,hit)!==null&&hit.distanceToSquared(a)<length
  }
  function match(t,s){return edge(t.a,t.b,s)||edge(t.b,t.c,s)||edge(t.c,t.a,s)}
  function bounds(t){return box.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c)}
  function bins(b,callback){
    for(let z=Math.floor(b.min.z/5);z<=Math.floor(b.max.z/5);z++)
      for(let x=Math.floor(b.min.x/5);x<=Math.floor(b.max.x/5);x++)callback(x+200*z)
  }
  world.updateMatrixWorld(true)
  world.traverse(o=>{
    if(!o.isMesh||!target(o))return
    triangles(o,t=>{
      const face={tri:t.clone(),box:bounds(t).clone()}
      bins(face.box,k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(face)})
    })
  })
  let tests=0,total=0
  world.traverse(o=>{
    if(!o.isMesh||!candidate(o))return
    triangles(o,t=>{
      let found=false
      const b=bounds(t)
      bins(b,k=>{
        if(found||!cells.has(k))return
        for(const f of cells.get(k)){
          if(!b.intersectsBox(f.box))continue
          tests++
          if(!match(t,f.tri)&&!match(f.tri,t))continue
          total++
          points.push(hit.toArray().map(v=>+v.toFixed(3)))
          const key=Math.round(hit.x/8)*8+','+Math.round(hit.z/8)*8
          groups[key]=(groups[key]??0)+1
          counts[o.name]=(counts[o.name]??0)+1
          found=true;break
        }
      })
    })
  })
  return {total,counts,groups,tests,points}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {world}=await load()
  const {points,...counts}=examine(world)
  if(process.argv.includes('--json'))console.log(JSON.stringify({...counts,points}))
  else console.log(counts)
}
