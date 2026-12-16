import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,Vector2,Vector3,type Group,type Object3D} from 'three'
import {joinery} from './kit.ts'
import type { Point } from '../cameras'

// The old eastern wall crossed the inner basin and the west wall followed
// a narrower island. Anchor the outer arm by each block's 12-vertex core.
// Translate entire four-foot units, keeping normal and baked vertex order.
const eastArm=[
  [45.34,2.67],[46.79,2.26],[48.42,2.67],[45.41,4.32],[46.91,3.95],[48.60,4.52],
  [49.98,3.33],[50.5,5.02],[46.46,5.72],[47.87,6.23],[49.94,6.65],[51.56,6.22],
  [52.32,7.89],[50.51,8.17],[49.15,7.56],[51.32,9.63],[52.89,9.45],
  [49.56,9.65],[50.19,11.15],[52.42,11.17],[53.89,11.66],[51.35,12.62],[53.14,13.25],
  [49.87,12.96],[50.43,14.75],[52.37,15.15],[53.77,14.89],[51.69,16.82],[53.72,17.13],[52.85,18.45],
]
export function waterline(model:Object3D){
  function align(name:string,stride:number,expected:number,begin:number,groups:number[][]) {
    const mesh=model.getObjectByName('Enoshima_'+name)
    if(!(mesh instanceof Mesh))throw Error('缺少港湾部件 '+name)
    const p=mesh.geometry.attributes.position
    if(p.count!==expected)throw Error('港湾部件版本不符 '+name)
    let i=begin*stride
    for(const [count,x,z,nx=x,nz=z] of groups) {
      for(let j=0;j<count;j++){
        let sx=0,sz=0
        for(let k=i;k<i+12;k++){sx+=p.getX(k);sz+=p.getZ(k)}
        if(Math.hypot(sx/12-x,sz/12-z)>4)throw Error('海岸构件顺序不符 '+name)
        const anchor=name==='Tetrapods'?eastArm[i/stride]:undefined
        const dx=anchor?anchor[0]-sx/12:nx-x,dz=anchor?anchor[1]-sz/12:nz-z
        let floor=-.12
        if(name==='Tetrapods'){
          floor=Infinity
          for(let k=i;k<i+stride;k++)floor=Math.min(floor,p.getY(k))
        }
        const dy=Math.min(0,-.12-floor)
        for(let k=i;k<i+stride;k++)p.setXYZ(k,p.getX(k)+dx,p.getY(k)+dy,p.getZ(k)+dz)
        i+=stride
      }
    }
    if(i!==p.count)throw Error('港口组合数量不符')
    p.needsUpdate=true
    mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox()
  }
  align('Tetrapods',68,6256,0,[
    [6,36.6,3.2],[6,36.8,6.5],[5,39.5,8.8],[6,45.2,9.2],[7,49.5,13.5],
    [7,55.5,22],[6,60.5,34],[5,61,48],
    [6,-45.5,16.8,-50.37,16.63],[7,-52.5,22.2,-53.5,17.3],[7,-60.5,29,-61,20.55],
    [7,-69,36.5,-70,22.5],[6,-77.5,45.5,-80.95,28.61],[6,-85,56,-91,37.7],[5,-88,68,-96,53.7],
  ])
  align('SeaRocks',36,504,6,[
    [1,-48.5,19,-49.78,15.65],[1,-56.5,25.2,-56.5,17.8],[1,-65,32.8,-66,20.8],[1,-74,41.5,-76,26.05],
    [1,-82.5,51.5,-86,30.45],[1,-89.5,62,-94,41.4],[1,-91.5,74,-95.4,71.3],[1,-84,94,-87.4,94],
  ])
  // Close the open front edge of the source heightfield down to the seabed.
  const terrain=model.getObjectByName('Enoshima_Terrain') as Mesh
  const v=terrain.geometry.attributes.position
  const rim:Point[]=[],band:number[]=[]
  for(let i=0;i<v.count;i++){
    if(Math.abs(v.getZ(i)-8.6)<.001)rim.push([v.getX(i),v.getY(i),v.getZ(i)])
  }
  rim.sort((a,b)=>a[0]-b[0])
  for(let i=1;i<rim.length;i++){
    const a=rim[i-1],b=rim[i]
    if(a[1]<-.6&&b[1]<-.6||a[0]>-34&&b[0]<46.9)continue
    const c:Point=[a[0],-1.85,a[2]-.83],d:Point=[b[0],-1.85,b[2]-.83]
    band.push(...a,...b,...c,...c,...b,...d)
  }
  surface(model,'Enoshima_SeaRocks_Lip','Mat_Eno_SeaRock',band,0x746e60)
}

function surface(model:Object3D,name:string,material:string,p:number[],color:number) {
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.computeVertexNormals()
  const m=new MeshStandardMaterial({color,roughness:.85})
  m.name=material
  const mesh=new Mesh(g,m)
  mesh.name=name
  model.add(mesh)
}

// Surveyed centre, elevation and half-width, in metres. The first three
// stations bridge the old raised kerb. The remaining spans meet at a miter.
export const promenade=[
  [-33.25,.635,11.15,.94],[-33.79,.887,11.15,.94],[-34.95,.887,11.15,.94],
  [-37.11,.704,11.15,1.42],[-39,.78,12.1,1.91],[-45.3,1.22,18.8,1.91],
  [-51.4,1.769,25.5,1.91],[-57.8,1.816,32.6,1.91],[-63.8,1.795,40.7,1.91],[-68.75,1.59,48.5,1.91],
]
export function connectPark(model:Group) {
  const old=model.getObjectByName('Enoshima_CoastalPark')
  if(!old||old.children.length!==5)throw Error('海滨步道模型不匹配')
  old.removeFromParent()
  old.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
  const profiles=promenade.map(([x,,z])=>new Vector2(x,z))
  const normals=profiles.map((p,i)=>{
    const a=p.clone().sub(profiles[i-1]||p).normalize()
    const b=(profiles[i+1]||p).clone().sub(p).normalize()
    const t=a.clone().add(b).normalize()
    return new Vector2(-t.y,t.x).divideScalar(t.dot(i?a:b))
  })
  const top:number[]=[],base:number[]=[]
  const trim=joinery(),lights=joinery(),sconces:Vector3[]=[]
  const iron=0x325254,paint=0x42756b,cedar=0xad6338,edge=0xb0aaa1
  for(let i=1;i<promenade.length;i++){
    const [ax,ay,az,aw]=promenade[i-1],[bx,by,bz,bw]=promenade[i]
    const a=normals[i-1],b=normals[i],len=Math.hypot(bx-ax,bz-az)
    const at=(t:number,u:number,h=0):Point=>[
      ax+(bx-ax)*t+u*(a.x*aw*(1-t)+b.x*bw*t),ay+(by-ay)*t+h,
      az+(bz-az)*t+u*(a.y*aw*(1-t)+b.y*bw*t)]
    // Top faces alone define the ramp. Vertical foundation faces skirt
    // both sides down to solid earth, separate from seats and handrails.
    const quad=(p:number[],a:Point,b:Point,c:Point,d:Point)=>p.push(...a,...b,...c,...a,...c,...d)
    quad(top,at(0,-1),at(0,1),at(1,1),at(1,-1))
    if(i===1||i===promenade.length-1){
      const f=i===1?0:1
      quad(base,at(f,-1),at(f,1),at(f,1,-1.51),at(f,-1,-1.51))
    }
    for(const u of [-1,1]){
      quad(base,at(0,u),at(1,u),at(1,u,-1.55),at(0,u,-1.55))
      trim.rod(at(0,u,-.035),at(1,u,-.035),.081,edge)
    }
    if(i<5)continue
    const yaw=Math.atan2(az-bz,bx-ax)
    for(let j=0;j<6;j++){
      const t=j/6
      trim.rod(at(t,.957,-.09),at(t,.957,.97),.035,paint)
      trim.rod(at(t,.957,.02),at(t,.957,.11),.071,iron)
    }
    if(i===promenade.length-1)trim.rod(at(1,.957),at(1,.957,.97),.035,paint)
    for(const h of [.28,.59,.96])trim.rod(at(0,.957,h),at(1,.957,h),h>.8?.042:.014,h>.8?paint:0x7e8585)
    // Facing out to sea, five cedar benches with cast frames.
    const seat=(t:number,u:number,h:number):Point=>{
      const p=at(t,u)
      p[1]=(ay+by)*.5+h
      return p
    }
    for(const t of [.5-.76/len,.5+.76/len]){
      for(const u of [-.887,-.685])trim.rod(at(t,u,-.06),seat(t,u,.436),.035,iron)
      trim.rod(seat(t,-.932,.39),seat(t,-.64,.39),.04,iron)
      trim.rod(seat(t,-.925,.34),seat(t,-.981,.914),.033,iron)
    }
    for(let j=0;j<5;j++)trim.box(seat(.5,-.891+j*.056,.451),1.96,.058,.09,yaw,j%2?cedar:0x97522f)
    for(let j=0;j<3;j++)trim.box(seat(.5,-.914-j*.014,.602+j*.128),1.96,.107,.057,yaw,j===1?cedar:0x97522f)
    const light=(h:number)=>at(.145,-.855,h)
    trim.rod(light(-.1),light(2.658),.049,iron)
    trim.rod(light(.008),light(.25),.103,iron)
    trim.rod(light(2.53),light(2.64),.165,iron)
    lights.rod(light(2.64),light(2.966),.147,0xffdd93)
    const centre=new Vector3().fromArray(light(2.8))
    sconces.push(centre)
    for(const dx of [-.103,.103])for(const dz of [-.103,.103]){
      const x=centre.x+dx,z=centre.z+dz
      trim.rod([x,centre.y-.171,z],[x,centre.y+.176,z],.013,iron)
    }
    trim.rod(light(2.966),light(3.02),.222,iron)
    trim.rod(light(3.02),light(3.103),.111,iron)
  }
  surface(model,'Enoshima_CoastalPark_Ramp','Mat_Eno_ParkWalkway',top,0xb2a79a)
  surface(model,'Enoshima_SeaRocks_Foundation','Mat_Eno_SeaRock',base,0x80796d)
  trim.build(model,'Enoshima_CoastalPark_Furniture').material.name='Mat_Eno_ParkMetal'
  lights.build(model,'Enoshima_CoastalPark_Lanterns').material.name='Mat_Eno_WarmLamp'
  return sconces
}
