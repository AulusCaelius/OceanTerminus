import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedMesh, Mesh, MeshLambertMaterial, Object3D, PlaneGeometry, Sphere, SRGBColorSpace, Vector3, Vector4,
  type Group, type Scene
} from 'three'
import { randomStream } from './field'
import type { Quality } from '../atmosphere'

// A little branch, with buds, sepals, notched petals and the fine filaments in the centre.
// Drawn once, locally. Mesh normals and cutouts avoid having to sort the flowers at runtime.
function flowerSpray() {
  const surface=document.createElement('canvas')
  surface.width=surface.height=384
  const c=surface.getContext('2d')!, rnd=randomStream(330)
  c.fillStyle='rgba(250,192,219,0.008)'
  c.fillRect(0,0,384,384)
  c.lineCap='round'
  function ellipse(x:number,y:number,a:number,b:number,rot:number,fill:string) {
    c.fillStyle=fill
    c.beginPath(); c.ellipse(x,y,a,b,rot,0,2*Math.PI);c.fill()
  }
  const flowers=[[113,78,50],[175,134,43],[308,158,31],[83,184,46],[160,236,51],[253,237,57],[194,323,37],[283,74,37],[225,103,48],[67,276,28]]
  for (const [x,y] of flowers) {
    c.strokeStyle='#865849';c.lineWidth=3.8
    c.beginPath();c.moveTo(154,285);c.quadraticCurveTo(160,171,x,y);c.stroke()
    if (rnd()>.35) ellipse(x-36,y+25,22,7,rnd()*Math.PI,'#9f854c')
  }
  for (const [x,y,r] of flowers) {
    c.save();c.translate(x,y);c.rotate(rnd()*Math.PI);c.scale(.79+.21*rnd(),1)
    for(let j=0;j<5;j++) {
      c.rotate(Math.PI*.4)
      const grad=c.createLinearGradient(0,0,0,-r)
      grad.addColorStop(0,'#ce557c')
      grad.addColorStop(.28,'#f6abc2')
      grad.addColorStop(.88,rnd()>.5?'#fff8f4':'#ffe7f0')
      grad.addColorStop(1,'#ffffff')
      c.beginPath();c.moveTo(0,2)
      c.bezierCurveTo(-r*.74,-r*.42,-r*.44,-r*1.17,-r*.1,-r)
      c.lineTo(0,-r*.85);c.lineTo(r*.1,-r)
      c.bezierCurveTo(r*.6,-r*1.1,r*.55,-r*.36,0,2)
      c.fillStyle=grad;c.fill()
    }
    for(let j=0;j<11;j++){
      c.rotate(.57119)
      const l=r*(.13+rnd()*.25)
      c.lineWidth=1.25;c.strokeStyle='#fff4da'
      c.beginPath();c.moveTo(0,0);c.lineTo(l,1);c.stroke()
      ellipse(l,1,1.95,1.95,0,'#ffbf62')
    }
    c.restore()
  }
  const map=new CanvasTexture(surface)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  map.name='Yoshino • petal spray'
  return map
}

function crown(model:Group,seconds:{value:number},season:{value:Vector4}) {
  const map=flowerSpray()
  const mat=new MeshLambertMaterial({map,side:DoubleSide,alphaTest:.36})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uWind=seconds
    shader.uniforms.uSpringSeason=season
    shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec3 p=instanceMatrix[3].xyz;
      float gust=sin(.78*p.x+.52*p.z+uWind*1.48)+.46*sin(p.x*1.63-.33*p.z+uWind*2.36);
      float fade=1.-smoothstep(22.,43.,distance(cameraPosition,p));
      transformed*=fade;
      vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
      mvPosition.xyz+=vec3(1.,.31,.48)*(.025*gust+.008*sin(4.24*uWind+p.z*5.3+p.y*4.));
      mvPosition=modelViewMatrix*mvPosition;
      gl_Position=projectionMatrix*mvPosition;
    `)
    shader.fragmentShader='uniform vec4 uSpringSeason;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 scSpring=diffuseColor.rgb;
      vec3 scSummer=vec3(0.30,0.58,0.29);
      vec3 scAutumn=vec3(0.86,0.40,0.16);
      vec3 scWinter=vec3(0.88,0.92,0.97);
      vec3 seasonalTint=scSpring*uSpringSeason.x+scSummer*uSpringSeason.y+scAutumn*uSpringSeason.z+scWinter*uSpringSeason.w;
      float lumaMix=uSpringSeason.y+uSpringSeason.z+uSpringSeason.w;
      outgoingLight=mix(outgoingLight,seasonalTint*(0.55+0.45*min(1.,length(ambientLightColor)+length(reflectedLight.indirectDiffuse))),lumaMix*0.85);
      outgoingLight+=.24*seasonalTint*min(1.,length(ambientLightColor)+.25+length(reflectedLight.indirectDiffuse));
      #include <opaque_fragment>`)
  }
  const rand=randomStream(343), dummy=new Object3D(), color=new Color()
  const plusZ=new Vector3(0,0,1),normal=new Vector3()
  const configs=[
    ['Sakura_FG_Blossoms_Shadow',2150,0xffb5cf],
    ['Sakura_FG_Blossoms_Mid',2860,0xffd9e6],
    ['Sakura_FG_Blossoms_Highlight',2480,0xfffcf5],
    ['Sakura_FG_Canopy_Core',1440,0xffc6dc],
    ['Sakura_BG_FloretCards',4290,0xffdbee],
    ['Enoshima_AccentSakura_Blossoms',6100,0xffcee4],
    ['Enoshima_AccentSakura_Core',2600,0xffdaea],
  ] as const
  const cards=new InstancedMesh(new PlaneGeometry(1,1),mat,configs.reduce((sum,c)=>sum+c[1],0))
  let idx=0
  for(const [name,num,base] of configs) {
    const mesh=model.getObjectByName(name)
    if (!(mesh instanceof Mesh)) continue
    const pos=mesh.geometry.getAttribute('position'), N=mesh.geometry.getAttribute('normal')
    for(let i=0;i<num;i++) {
      const at=Math.floor(rand()*pos.count)
      normal.fromBufferAttribute(N,at).normalize()
      dummy.position.fromBufferAttribute(pos,at).addScaledVector(normal,.025+rand()*.097)
      dummy.position.y+=(rand()-.5)*.095
      dummy.position.z+=(rand()-.67)*.098
      normal.x+=rand()-.5;normal.y+=rand()*.98-.44;normal.z+=rand()-.46
      dummy.quaternion.setFromUnitVectors(plusZ,normal.normalize())
      dummy.rotateZ(rand()*6.2832)
      const size=(name.includes('FG')?.16:.23)+rand()*.163
      dummy.scale.set(size,size*(.81+rand()*.28),size)
      dummy.updateMatrix()
      cards.setMatrixAt(idx,dummy.matrix)
      cards.setColorAt(idx++,color.set(base).multiplyScalar(.92+rand()*.18))
    }
  }
  cards.count=idx
  cards.computeBoundingSphere()
  cards.boundingSphere!.radius+=.3
  cards.name='Sakura • blossom detail'
  cards.receiveShadow=true
  return {map,cards}
}

function petalGeometry() {
  const geo=new BufferGeometry()
  const rim=[[-.03,-.62],[-.29,-.29],[-.39,.14],[-.3,.44],[-.105,.53],[0,.38],[.15,.51],[.33,.33],[.35,-.03],[.22,-.36]]
  const verts=[0,0,0], index:number[]=[]
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i]
    verts.push(x,.053+x*x*.48,z)
    index.push(0,1+i,(i+1)%rim.length+1)
  }
  geo.setAttribute('position',new Float32BufferAttribute(verts,3))
  geo.setIndex(index);geo.computeVertexNormals()
  return geo
}

function petalField(seconds:{value:number}) {
  const rnd=randomStream(97),dummy=new Object3D(),c=new Color()
  const mat=new MeshLambertMaterial({side:DoubleSide,emissive:0xffc9dc})
  const still=petalGeometry(),drift=still.clone()
  const fallen=new InstancedMesh(still,mat,1370)
  fallen.name='Petals • drifts against the curb'
  fallen.receiveShadow=true
  const spots=[[7.5,3.27],[7.17,2.46],[5.64,3.30],[2.98,3.44],[1.9,2.06],[4.9,1.58],[8.51,3.32],[3.2,.85],[6.25,2.6],[-1.45,3.12],[7.3,2.85]]
  const pink=()=>c.set([0xffb5d2,0xfca1b8,0xffdbec,0xffdae9,0xea7ca5,0xffefef][Math.floor(rnd()*6)])
  for(let i=0;i<fallen.count;i++){
    const [px,pz]=spots[i%spots.length]
    const theta=rnd()*6.283,r=rnd()**1.85
    const x=px+Math.sin(theta)*r*3.12,z=Math.min(3.65,Math.max(.055,pz+Math.cos(theta)*r*1.41))
    dummy.position.set(x,((z>.275&&z<.57)?.609:.6015)+rnd()*.0023,z)
    dummy.scale.setScalar(.021+rnd()*.032)
    dummy.rotation.set(rnd()*.14,rnd()*Math.PI*2,rnd()*.08)
    dummy.updateMatrix();fallen.setMatrixAt(i,dummy.matrix)
    fallen.setColorAt(i,pink().multiplyScalar(.78+rnd()*.24))
  }
  const windMat=mat.clone(), count=372
  const petals=new InstancedMesh(drift,windMat,count)
  petals.name='Petals • coastal current'
  const attributes=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const spray=i%6===1,openAir=i%7===0
    const x=spray?-14+rnd()*6:2.2+rnd()*7.5
    dummy.position.set(x,3.84+rnd()*2.22-.24*Math.max(x-6,0),spray?11.4+rnd():2.36+rnd()*.84)
    dummy.scale.setScalar(.024+rnd()*.036)
    dummy.rotation.set(0,0,0);dummy.updateMatrix()
    petals.setMatrixAt(i,dummy.matrix);petals.setColorAt(i,pink())
    attributes.set([rnd(),.084+rnd()*.082,1.74+rnd()*5.7,openAir?5.6+rnd()*4.4:.28+rnd()*2.07],i*4)
  }
  drift.setAttribute('phase',new InstancedBufferAttribute(attributes,4))
  windMat.onBeforeCompile=shader=>{
    shader.uniforms.uSeconds=seconds
    shader.vertexShader=`uniform float uSeconds;
      attribute vec4 phase;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    `+shader.vertexShader.replace('#include <project_vertex>',`
      float t=fract(uSeconds*phase.y+phase.x);
      float k=phase.z*8.+uSeconds;
      float coast=step(4.,phase.w);
      float floorY=mix(.61,.042,coast);
      vec3 origin=instanceMatrix[3].xyz;
      vec3 p=origin;
      p.x-=phase.z*t+.45*sin(k*1.28+t*6.)+.21*cos(t*15.+k*.7);
      p.z-=phase.w*t+.17*sin(2.*k+t*6.);
      p.y=mix(origin.y,floorY,t)+(.17*sin(t*19.+k)+.17)*t*(1.-t)*3.;
      float ai=smoothstep(.0,.063,t)*(1.-smoothstep(.93,1.,t));
      transformed.xz=turn(k*2.7)*transformed.xz;
      transformed.xy=turn(.5+k*.72)*transformed.xy;
      transformed.yz=turn(k*.43)*transformed.yz;
      ai*=smoothstep(.23,.94,distance(cameraPosition,p));
      vec4 mvPosition=modelViewMatrix*vec4(p+transformed*instanceMatrix[0][0]*ai,1.);
      gl_Position=projectionMatrix*mvPosition;`)
  }
  petals.boundingSphere=new Sphere(new Vector3(-5,3,2),26)
  petals.receiveShadow=true
  return {petals,fallen,mat,windMat}
}

export function createSpring(scene:Scene,model:Group) {
  const seconds={value:0}
  const season={value:new Vector4(1,0,0,0)}
  const {map,cards}=crown(model,seconds,season)
  const {petals,fallen,mat,windMat}=petalField(seconds)
  scene.add(cards,petals,fallen)
  return {
    update(t:number,daylight:number,pos:Vector3,q:Quality,seasonMix?:Vector4) {
      seconds.value=t
      if(seasonMix)season.value.copy(seasonMix)
      const springAmt=season.value.x
      const radius=Math.hypot(pos.x-1,pos.y-3,pos.z-5)
      cards.visible=radius<125
      petals.visible=radius<85 && springAmt>0.12
      fallen.visible=radius<85 && springAmt>0.25
      petals.count=q==='low'?180:q==='medium'?286:372
      mat.emissiveIntensity=(.025+.065*daylight)*springAmt
      windMat.emissiveIntensity=(.04+.33*daylight)*springAmt
    },
    dispose:()=>map.dispose()
  }
}
