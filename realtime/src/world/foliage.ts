import {
  CanvasTexture, Color, DoubleSide, InstancedMesh, Mesh, MeshLambertMaterial,
  Object3D, PlaneGeometry, SRGBColorSpace, Vector3, Vector4, type Scene,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { createExplorer } from '../explore'
import type { Quality } from '../atmosphere'
import { onTrail } from './trail'
import { centre } from './town'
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
      g.strokeStyle='rgba(76,106,59,.6)';g.lineWidth=.65
      g.beginPath();g.moveTo(0,0);g.lineTo(l*.86,0);g.stroke();g.restore()
    }
    const count=branch?13:7
    for(let j=0;j<count;j++){
      const a=tau*j/count+r()*.32,dx=Math.cos(a),dy=Math.sin(a),length=61+r()*43
      const startX=121+r()*15,startY=121+r()*15
      g.strokeStyle='#b4a668';g.lineWidth=1.3;g.beginPath()
      g.moveTo(startX,startY);g.lineTo(128+dx*length,128+dy*length);g.stroke()
      for(let k=0;k<12;k++){
        const t=(k+.7)/13
        const x=startX+t*dx*length,y=startY+t*dy*length
        small(x,y,a+(k%2?1:-1)*(.56+r()*.96))
      }
      small(128+dx*length,128+dy*length,a)
    }
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=2;texture.name='Coast • '+kind
  return texture
}

function foliageLayer(kind:Kind,count:number,scene:Scene){
  const grass=kind==='grass'
  const image=foliageTexture(kind)
  const mat=new MeshLambertMaterial({map:image,side:DoubleSide,alphaTest:.38})
  const wind={value:0},range={value:1},light={value:1},windScale={value:1}
  const season={value:new Vector4(1,0,0,0)}
  mat.customProgramCacheKey=()=>'foliage-v2-'+kind
  mat.onBeforeCompile=s=>{
    s.uniforms.uTime=wind;s.uniforms.uReach=range;s.uniforms.uLight=light
    s.uniforms.uFolWind=windScale;s.uniforms.uFolSeason=season
    s.vertexShader='uniform float uTime; uniform float uReach; uniform float uFolWind;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec3 anchor=instanceMatrix[3].xyz;
      float d=length(anchor-cameraPosition);
      float fade=1.-smoothstep(uReach*.65,uReach,d);
      float near=smoothstep(.22,.76,d);
      float wave=sin(anchor.x*.87+anchor.z*.59+uTime*1.71)+.37*sin(anchor.z*3.18+uTime*3.87);
      float weight=${grass?'uv.y':'(.55+.45*uv.y)'};
      float gust=wave*${grass?'.032':'.028'}*weight*max(0.6,uFolWind);
      vec4 mvPosition=instanceMatrix*vec4(transformed*fade*near,1.);
      mvPosition.xyz+=vec3(gust,.34*gust,.48*gust);
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;
    `)
    s.fragmentShader='uniform float uLight; uniform vec4 uFolSeason;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 fSpring=outgoingLight;
      vec3 fSummer=outgoingLight*vec3(0.86,1.08,0.88);
      vec3 fAutumn=outgoingLight*vec3(1.18,0.82,0.44);
      vec3 fWinter=mix(outgoingLight*vec3(0.76,0.82,0.88),vec3(0.82,0.87,0.93),0.45);
      outgoingLight=fSpring*uFolSeason.x+fSummer*uFolSeason.y+fAutumn*uFolSeason.z+fWinter*uFolSeason.w;
      outgoingLight+=diffuseColor.rgb*(.036+.23*uLight);
      #include <opaque_fragment>`)
  }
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
    update(t:number,day:number,eye:Vector3,quality:Quality,env?:{seasonMix?:Vector4;wetness?:number;snow?:number;wind?:number}) {
      wind.value=t; light.value=day
      if(env){
        if(env.seasonMix)season.value.copy(env.seasonMix)
        if(env.wind!==undefined)windScale.value=env.wind
      }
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
    const pos=mesh.geometry.getAttribute('position'),normals=mesh.geometry.getAttribute('normal')
    const shrub=name.endsWith('Shrubs')
    for(let pass=0;pass<2;pass++){
      for(let j=0;j<amount*(pass===0?1:1.84);j++){
        const k=Math.floor(rand()*pos.count)
        n.fromBufferAttribute(normals,k).normalize()
        o.position.fromBufferAttribute(pos,k)
        const face=n.y*.5+.5
        // Most sprays follow the contour. Keep hanging tips out of the walking envelope.
        const clearance=o.position.y-visitor.height(o.position.x,o.position.z)
        if(!shrub&&clearance<2.11)continue
        const small=!shrub&&clearance<2.5
        const size=(pass===0?.61+rand()*.94:.24+rand()*.31)*(shrub?.49:small?.36:1)
        o.position.addScaledVector(n,(shrub?.04:.148)*rand())
        n.x+=rand()*.9-.45;n.y+=rand()*.75-.28;n.z+=rand()*.86-.43
        o.quaternion.setFromUnitVectors(front,n.normalize());o.rotateZ(rand()*tau)
        o.scale.set(size,size*(.58+rand()*.59),size)
        color.setHex(tint).multiplyScalar((.65+rand()*.41)*(.72+.65*face))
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
        o.rotation.set(0,rand()*tau,0)
        color.setHex(meadow[Math.floor(rand()*meadow.length)]).multiplyScalar(.81+rand()*.33)
        if(!onTrail(x,z))layers[2].add(o,color)
      }
    }
  }
  const counts=layers.map(layer=>layer.finish())
  return {counts,update(t:number,day:number,eye:Vector3,quality:Quality,env?:{seasonMix?:Vector4;wetness?:number;snow?:number;wind?:number}){
    for(const layer of layers)layer.update(t,day,eye,quality,env)
  },dispose(){layers.forEach(layer=>layer.dispose())}}
}
