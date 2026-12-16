import {BufferGeometry,Float32BufferAttribute,IcosahedronGeometry,Mesh,MeshStandardMaterial,Vector3,type Object3D} from 'three'
import { randomStream } from './field.ts'
import type { TreeSite } from '../explore/forest.ts'

// Append unbaked geometry to the matching render batches. The GLB and its
// indices remain pristine, including the table of baked visibility weights.
function cluster(model:Object3D,prefix:string,palette:number[],faceted=false){
  const seed=new IcosahedronGeometry(1,0)
  const unit=seed.getAttribute('position')
  const buckets=palette.map(()=>({p:[] as number[],normal:[] as number[]}))
  const n=new Vector3()
  function add(k:number,x:number,y:number,z:number,w:number,h:number,d:number,angle:number,shear:number,phase:number) {
    const {p,normal}=buckets[k],c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<unit.count;i++){
      const a=unit.getX(i),b=unit.getY(i),e=unit.getZ(i)
      const shape=1+.135*Math.sin(4.2*a+2.3*b-1.8*e+phase)+.075*Math.cos(7*e-b*3.4+phase)
      const u=(a+shear*b)*w*shape,v=e*d*shape
      const high=faceted&&b>.3?.6*b+.27:b
      p.push(x+c*u-s*v,y+h*high*shape,z+s*u+c*v)
      if(!faceted){
        n.set(c*a/w-s*e/d,(b-shear*a)/h,s*a/w+c*e/d).normalize()
        normal.push(n.x,n.y,n.z)
      }
    }
  }
  function finish(){
    let count=0
    buckets.forEach(({p,normal},i)=>{
      if(!p.length)return
      count+=p.length/(unit.count*3)
      const g=new BufferGeometry()
      g.setAttribute('position',new Float32BufferAttribute(p,3))
      if(faceted)g.computeVertexNormals()
      else g.setAttribute('normal',new Float32BufferAttribute(normal,3))
      const m=new MeshStandardMaterial({color:palette[i],roughness:.88})
      m.name=faceted?'Mat_Eno_SeaRock':'Mat_Eno_Foliage'
      const mesh=new Mesh(g,m)
      mesh.name=prefix+i
      model.add(mesh)
    })
    seed.dispose()
    return count
  }
  return {add,finish}
}

// Tessellate only the tidal edge. Each little outcrop spans the waterline,
// so the wave mask and the walker's physical boundary agree with the rock.
export function reefs(model:Object3D) {
  const rng=randomStream(917),rocks=cluster(model,'Enoshima_SeaRocks_Rim_',[0x505a65,0x636979,0x747976,0x867f76],true)
  const terrain=model.getObjectByName('Enoshima_Terrain')
  if(!(terrain instanceof Mesh))return 0
  const pos=terrain.geometry.getAttribute('position'),index=terrain.geometry.index!
  const n=terrain.geometry.getAttribute('normal')
  const seen=new Set<number>()
  const p=new Vector3(),q=new Vector3(),normal=new Vector3()
  function ledge(x:number,z:number,r:number,dir:number) {
    const h=r*(.38+rng()*.62),w=r*(.91+rng()*.55)
    rocks.add(Math.floor(rng()*4),x,h*(.08+rng()*.19),z,w,h,r*(.48+rng()*.44),dir,.34*rng(),rng()*17)
  }
  for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
    const a=index.getX(i+j),b=index.getX(i+(j+1)%3)
    if((pos.getY(a)>0)===(pos.getY(b)>0))continue
    const edge=Math.min(a,b)*pos.count+Math.max(a,b)
    if(seen.has(edge))continue
    seen.add(edge)
    p.fromBufferAttribute(pos,a);q.fromBufferAttribute(pos,b)
    const t=p.y/(p.y-q.y)
    p.lerp(q,t)
    if(p.z<22||Math.abs(p.x)<46&&p.z<70)continue
    const exposure=.52+.32*Math.cos(.25*p.z+.14*p.x)+.25*Math.sin(.42*p.x-.15*p.z)
    if(rng()>exposure)continue
    normal.fromBufferAttribute(n,a).lerp(q.fromBufferAttribute(n,b),t);normal.y=0;normal.normalize()
    const dir=Math.atan2(normal.z,normal.x)
    const r=.36+.88*rng()*exposure
    for(let k=0;k<3+Math.floor(4*exposure);k++){
      const off=(rng()-.15)*4*r,along=(rng()-.5)*3.9
      ledge(p.x+off*normal.x-along*normal.z,p.z+off*normal.z+along*normal.x,
        k===0?r:r*(.18+rng()*.48),dir+.57*(rng()-.5))
    }
  }
  // Dark stones along the exposed apron of the western harbour.
  for(let i=0;i<35;i++){
    const x=-48.10+i*.384
    const size=.22+rng()*.44
    ledge(x,8.34-rng()*.45,size,-.32+rng()*.39)
    if(i%2===0)ledge(x+.19,7.53+rng()*.44,size*.59,-.37)
  }
  const old=model.getObjectByName('Enoshima_SeaRocks')
  if(old instanceof Mesh){
    const v=old.geometry.getAttribute('position')
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getZ(i)
      if(v.getY(i)<.38||rng()>.67||z<13)continue
      ledge(x+rng()*2.8-1.4,z+rng()*2.8-1.4,.52+1.27*rng(),1.93+.65*rng())
    }
  }
  return rocks.finish()
}

// Irregular upper silhouettes anchored to actual vertices of the high
// crowns. Reject overhangs that could enter a visitor's head space.
export function upperCanopy(model:Object3D,sites:TreeSite[],height:(x:number,z:number)=>number,clearance:(x:number,z:number)=>number){
  const rng=randomStream(837)
  const tops=cluster(model,'Enoshima_Woods_Top_',[0x326a48,0x357d51,0x478953,0x62a45c,0x81ad55,0x94b860])
  const sources=['PineDark','CamphorLit','SunOlive'].map(n=>model.getObjectByName('Enoshima_Woods_'+n))
  const anchors=sources.map(o=>{
    const points:Vector3[]=[]
    if(o instanceof Mesh){
      const p=o.geometry.getAttribute('position'),n=o.geometry.getAttribute('normal')
      for(let i=0;i<p.count;i++)if(n.getY(i)>.32)points.push(new Vector3().fromBufferAttribute(p,i))
    }
    return points
  })
  for(const site of sites) {
    const {x,z,radius,top}=site
    if(z<22 || radius<1 || rng()<.12)continue
    const family=anchors.map((points,k)=>({k,points:points.filter(p=>Math.abs(p.y-top)<1.72&&
      (p.x-x)**2+(p.z-z)**2<radius**2)})).sort((a,b)=>b.points.length-a.points.length)[0]
    if(!family.points.length)continue
    const level=family.k*2
    const tall=family.k===1&&rng()<.65
    const extent=Math.min(radius,4.1)*(.34+rng()*.17)
    for(let i=0,count=3+Math.floor(rng()*6);i<count;i++){
      const p=family.points[Math.floor(rng()*family.points.length)]
      const r=Math.min(extent*(.52+rng()*.62),clearance(p.x,p.z)*.69)
      if(r<.27)continue
      const h=r*(family.k===0?.46:tall?.97:.64)*(.81+rng()*.45)
      const y=p.y+.32*h
      let ground=height(p.x,p.z)
      for(let j=0;j<12;j++){
        const a=Math.PI*j/6
        ground=Math.max(ground,height(p.x+r*Math.cos(a),p.z+r*Math.sin(a)))
      }
      if(y-1.15*h<ground+2.28)continue
      const tint=Math.max(0,Math.min(5,level+Math.floor(rng()*3)-1))
      tops.add(tint,p.x,y,p.z,r,h,r*(.56+rng()*.48),rng()*6,.18,rng()*17)
    }
  }
  return tops.finish()
}
