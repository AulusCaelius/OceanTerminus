import {
  CanvasTexture, Color, InstancedMesh, Mesh,
  Object3D, PlaneGeometry, SRGBColorSpace, Vector3, type Scene,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { createExplorer } from '../explore'
import type { Quality } from '../atmosphere'
import { onTrail } from './trail'
import { centre } from './town'
import { plantMaterial, surfaceSampler } from './canopy'
import { randomStream } from './field'

type Visitor=ReturnType<typeof createExplorer>
type Kind='grass'|'sprigs'|'branches'
const tau=2*Math.PI

function foliageTexture(kind:Kind) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d')!,r=randomStream(kind==='grass'?2003:3608)
  g.fillStyle='#72894e03';g.fillRect(0,0,256,256)
  if(kind==='grass'){
    for(let i=0;i<64;i++){
      const x=48+r()*160
      const X=x+(r()-.5)*79+(x-128)*.21,Y=17+r()*159
      const curve=(X-x)*.71+9
      const grad=g.createLinearGradient(x,237,X,Y)
      grad.addColorStop(0,'#596448');grad.addColorStop(.7,r()>.75?'#d5e5ae':'#a5bc8b')
      grad.addColorStop(1,'#fffadb')
      g.fillStyle=grad;g.beginPath();g.moveTo(x,263);g.quadraticCurveTo(x+curve*.3,137,X,Y)
      g.quadraticCurveTo(x+curve*.26,142,x-4-r()*6,263);g.fill()
      if(i%15===0) {
        g.fillStyle='#f1e3ac'
        g.beginPath();g.ellipse(X,Y+7,2.1,12,.15*Math.sin(i),0,tau);g.fill()
      }
    }
  } else {
    const branch=kind==='branches'
    const small=(x:number,y:number,a:number)=>{
      const l=(branch?8:13)+r()*(branch?13:17)
      g.save();g.translate(x,y);g.rotate(a)
      const grad=g.createLinearGradient(-6,0,l,0)
      grad.addColorStop(0,'#77955b');grad.addColorStop(.58,'#e0edcb')
      grad.addColorStop(1,r()>.5?'#ffffb9':'#d7e9b0')
      g.fillStyle=grad
      g.beginPath();g.moveTo(-2,0);g.quadraticCurveTo(l*.43,-l*.62,l,0)
      g.quadraticCurveTo(l*.40,l*.48,-2,0);g.fill()
      g.fillStyle='rgba(67,107,62,.26)'
      g.beginPath();g.moveTo(-2,0);g.quadraticCurveTo(l*.43,-l*.62,l,0);g.fill()
      g.strokeStyle='rgba(76,106,59,.6)';g.lineWidth=.65
      g.beginPath();g.moveTo(0,0);g.lineTo(l*.86,0);g.stroke();g.restore()
    }
    // Alternate leaves on curved lateral shoots. A darker vein and a
    // narrow band of light across the fold keep the leaf legible up close.
    const count=branch?9:5
    for(let j=0;j<count;j++){
      let a=tau*(j+.6*r())/count
      const turn=(r()-.5)*.18,steps=branch?10:8,step=(64+r()*36)/steps
      let x=124+8*r(),y=124+8*r()
      for(let k=0;k<steps;k++){
        a+=turn+(r()-.5)*.32
        g.strokeStyle=k<4?'#867451':'#b3b568';g.lineWidth=2.7-k*.2
        g.beginPath();g.moveTo(x,y)
        x+=step*Math.cos(a);y+=step*Math.sin(a)
        g.lineTo(x,y);g.stroke()
        const side=k%2?1:-1
        small(x,y,a+side*(.56+r()*.95))
        if(branch && (k===3||k===7)){
          const angle=a-side*.84
          const tx=x+26*Math.cos(angle),ty=y+26*Math.sin(angle)
          g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()
          small((x+tx)*.5,(y+ty)*.5,angle-side)
          small(tx,ty,angle+side*.75);small(tx,ty,angle-.24*side)
        }
      }
      small(x,y,a)
    }
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=2;texture.name='Coast • '+kind
  return texture
}

function foliageLayer(kind:Kind,count:number,scene:Scene){
  const grass=kind==='grass'
  const image=foliageTexture(kind)
  const {mat,wind,range,light}=plantMaterial(image,kind)
  const plane=new PlaneGeometry(1,1)
  if(grass)plane.translate(0,.46,0)
  const geometry=grass?mergeGeometries([plane,plane.clone().rotateY(Math.PI*.5)]):plane
  const mesh=new InstancedMesh(geometry,mat,count)
  mesh.receiveShadow=true
  mesh.name='Woodland • '+kind
  scene.add(mesh)
  let used=0
  const base=kind==='grass'?29:kind==='sprigs'?36:126
  return {
    add(dummy:Object3D,color:Color) {
      if(used>=count)return
      dummy.updateMatrix();mesh.setMatrixAt(used,dummy.matrix);mesh.setColorAt(used++,color)
    },
    finish(){
      mesh.count=used;mesh.computeBoundingSphere()
      if(mesh.boundingSphere) mesh.boundingSphere.radius+=.24
      return used
    },
    update(t:number,day:number,eye:Vector3,quality:Quality) {
      wind.value=t; light.value=day
      range.value=base*(quality==='low'?.62:quality==='medium'?.83:1)
      mesh.visible=eye.y<range.value+29
    },
    dispose:()=>image.dispose(),
  }
}

// Tree volumes and their shadows stay visible at all distances. The near layers grow from
// actual GLB samples, not a fixed band in front of the review camera.
export function undergrowth(scene:Scene,model:Object3D,visitor:Visitor) {
  const rand=randomStream(37349)
  const layers=[foliageLayer('branches',17800,scene),foliageLayer('sprigs',32800,scene),foliageLayer('grass',21000,scene)]
  const o=new Object3D(),n=new Vector3(),front=new Vector3(0,0,1),color=new Color()
  const plants=[
    ['Enoshima_Woods_PineDark',0x3b8159,5230],
    ['Enoshima_Woods_CamphorLit',0x65a753,4600],
    ['Enoshima_Woods_SunOlive',0x86b763,4340],
    ['Enoshima_Shrubs',0x6ca950,3480],
  ] as const
  for(const [name,tint,amount] of plants){
    const mesh=model.getObjectByName(name)
    if(!(mesh instanceof Mesh))continue
    const shrub=name.endsWith('Shrubs')
    const core=surfaceSampler(mesh.geometry,rand)
    const tips:ReturnType<typeof surfaceSampler>[]=[]
    // Match the six tint buckets in upperCanopy, from pines to sunlit olives.
    if(!shrub){
      const first=name.endsWith('PineDark')?0:name.endsWith('CamphorLit')?2:4
      for(let k=first;k<first+2;k++){
        const top=model.getObjectByName('Enoshima_Woods_Top_'+k)
        if(top instanceof Mesh)tips.push(surfaceSampler(top.geometry,rand))
      }
    }
    for(let pass=0;pass<2;pass++){
      const total=Math.ceil(amount*(pass===0?1:1.84))
      const topCount=tips.length?Math.floor(total*(pass===0?.22:.12)/tips.length):0
      const baseCount=total-topCount*tips.length
      for(let j=0;j<total;j++){
        if(j<baseCount)core(o.position,n,j,baseCount)
        else tips[Math.floor((j-baseCount)/topCount)](o.position,n,(j-baseCount)%topCount,topCount)
        const face=n.y*.5+.5
        // Most sprays follow the contour. Keep hanging tips out of the walking envelope.
        const clearance=o.position.y-visitor.height(o.position.x,o.position.z)
        if(!shrub&&clearance<2.11)continue
        const small=!shrub&&clearance<2.5
        const size=(pass===0?.77+rand()*1.18:.31+rand()*.46)*(shrub?.49:small?.36:1)
        o.position.addScaledVector(n,(shrub?.056:small?.07:.224)*(.22+.78*rand()))
        n.x+=rand()*.9-.45;n.y+=rand()*.75-.28;n.z+=rand()*.86-.43
        o.quaternion.setFromUnitVectors(front,n.normalize());o.rotateZ(rand()*tau)
        o.scale.set(size,size*(.58+rand()*.59),size)
        const flush=.5+.5*Math.sin(o.position.x*1.51+o.position.y*2.4+o.position.z*.89)
        color.setHex(tint).multiplyScalar((.72+rand()*.39)*(.71+.65*face))
        color.r*=.85+.52*flush; color.b*=1.14-.31*flush
        layers[pass].add(o,color)
      }
    }
  }
  const terrain=model.getObjectByName('Enoshima_Terrain')
  if(terrain instanceof Mesh) {
    const pos=terrain.geometry.getAttribute('position'),index=terrain.geometry.index!
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),P=new Vector3()
    const meadow=[0x71a465,0x80b568,0x89b669,0x669d59,0xa7bf68]
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(pos,index.getX(i))
      b.fromBufferAttribute(pos,index.getX(i+1)).sub(a)
      c.fromBufferAttribute(pos,index.getX(i+2)).sub(a)
      const area=Math.abs(b.x*c.z-c.x*b.z)*.5
      const count=Math.floor(area*2.41+rand())
      for(let k=0;k<count;k++){
        let u=rand(),v=rand()
        if(u+v>1){u=1-u;v=1-v}
        P.copy(a).addScaledVector(b,u).addScaledVector(c,v)
        const {x,y,z}=P
        if (y<.22||(z<13&&x>-16&&x<16)||(z<69&&Math.abs(x-centre(z))<3.32)) continue
        if (Math.abs(visitor.height(x,z)-y)>.008 ||!Number.isFinite(visitor.stand(x,z)))continue
        const growth=Math.sin(x*1.82+z*.47)+Math.sin(z*.82-x*.79)
        if(growth<-.68)continue
        const size=(.22+.33*rand())*(1+growth*.26)
        o.position.set(x,y-.014,z)
        o.scale.set(size*1.74,size*.5,size*1.74)
        o.rotation.set(.07*growth,rand()*tau,(rand()-.5)*.21)
        color.setHex(meadow[Math.floor(rand()*meadow.length)]).multiplyScalar(.81+rand()*.33)
        if(!onTrail(x,z))layers[2].add(o,color)
      }
    }
  }
  const counts=layers.map(layer=>layer.finish())
  return {counts,update(t:number,day:number,eye:Vector3,quality:Quality){
    for(const layer of layers)layer.update(t,day,eye,quality)
  },dispose(){layers.forEach(layer=>layer.dispose())}}
}
