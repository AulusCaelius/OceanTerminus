// Recreate v4's replacement waterfront props, including instances. Only atlas
// painting is skipped: the marker face uses the same dimensions and rotation.
import { registerHooks } from 'node:module'
import { Matrix4, Mesh, PlaneGeometry, Scene, Triangle, Vector3 } from '../../realtime/node_modules/three/build/three.module.js'
import { loadAsset } from './load.mjs'

export async function waterfront(world,ground) {
  const hooks=registerHooks({
    resolve(spec,context,next) {
      if(context.parentURL?.includes('/realtime/src/world/') && /^\.\/[a-z-]+$/.test(spec))
        return next(spec+'.ts',context)
      return next(spec,context)
    },
  })
  const scene=new Scene(),boxes=[]
  try {
    const { joinery }=await import('../../realtime/src/world/kit.ts')
    const { trail,trailMarkers }=await import('../../realtime/src/world/trail.ts')
    const { harbour }=await import('../../realtime/src/world/harbour.ts')
    const { fishBoxes }=await import('../../realtime/src/world/crates.ts')
    const trim=joinery()
    function sign() {
      return (x,y,z,w,h,yaw)=>{
        const geo=new PlaneGeometry(w,h).rotateY(yaw).translate(x,y,z)
        const label=new Mesh(geo)
        label.name='Marker face'
        scene.add(label)
        return geo
      }
    }
    trailMarkers(sign,trim,{height:ground.height,addBox:(...coords)=>boxes.push(coords)})
    trim.build(scene,'Trail posts')
    harbour(scene,await loadAsset('harbour.glb'))
    const crates=fishBoxes(scene,world)
    scene.updateWorldMatrix(true,true)
    const attach=e=>{for(const box of boxes)e.addBox(...box)}
    return {scene,attach,crates,markers:boxes.length,path:trail.map(v=>v.toArray())}
  } finally {
    hooks.deregister()
  }
}

export function coastSurvey(world,scene,samples) {
  const margin=.45,cells=new Map(),cell=(x,z)=>x+2048*z
  for(const [x,floor,z] of samples) {
    const k=cell(Math.floor(x),Math.floor(z))
    if(!cells.has(k))cells.set(k,[])
    for(const y of [.42,1.12,1.56])cells.get(k).push(new Vector3(x,floor+y,z))
  }
  const tri=new Triangle(),nearest=new Vector3(),instance=new Matrix4()
  let pairs=0,minimum=margin,closest=''
  function check(mesh,transform) {
    const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
    const read=(v,k)=>v.fromBufferAttribute(pos,idx?idx.getX(k):k).applyMatrix4(transform)
    for(let i=0;i<(idx?.count??pos.count);i+=3){
      const {a,b,c}=tri
      read(a,i);read(b,i+1);read(c,i+2)
      const x0=Math.min(a.x,b.x,c.x)-margin,x1=Math.max(a.x,b.x,c.x)+margin
      const z0=Math.min(a.z,b.z,c.z)-margin,z1=Math.max(a.z,b.z,c.z)+margin
      if(x1< -74||x0>43||z1<8||z0>87)continue
      const y0=Math.min(a.y,b.y,c.y)-margin,y1=Math.max(a.y,b.y,c.y)+margin
      if(y1<.5||y0>18)continue
      for(let z=Math.floor(z0);z<=z1;z++)for(let x=Math.floor(x0);x<=x1;x++){
        const points=cells.get(cell(x,z))
        if(!points)continue
        for(const p of points){
          if(p.x<x0||p.x>x1||p.z<z0||p.z>z1||p.y<y0||p.y>y1)continue
          pairs++
          const d=tri.closestPointToPoint(p,nearest).distanceTo(p)
          if(d<minimum){
            minimum=d
            closest=mesh.name+' at '+p.toArray().map(n=>n.toFixed(3)).join(',')
          }
        }
      }
    }
  }
  world.traverse(mesh=>{
    if(!mesh.isMesh)return
    let root=mesh
    while(root.parent && root.parent!==world)root=root.parent
    if(!/^(Station_|Sakura_|Enoshima_)/.test(root.name))return
    if(/^(Station_Plaza_Bikes|Station_Main_InteriorGlow|Enoshima_Harbor_(Boats|KeiTruck)|Enoshima_ShoreFoam|Enoshima_Town_Noren)$/.test(root.name))return
    if(mesh.material.name.endsWith('FishCrateBlue'))return
    check(mesh,mesh.matrixWorld)
  })
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return
    if(!mesh.isInstancedMesh)check(mesh,mesh.matrixWorld)
    else for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,instance)
      check(mesh,instance.premultiply(mesh.matrixWorld))
    }
  })
  return {pairs,minimum,closest}
}
