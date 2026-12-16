import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedMesh, MeshLambertMaterial, Object3D, Sphere, Vector3, type Scene,
} from 'three'

/** A small flock of black-tailed gulls. Local +Z is the beak, the X axis spans the wings. */
export function addGulls(scene:Scene) {
  const pts:number[]=[],cols:number[]=[]
  const white=0xf7fbfd, slate=0x99b1cd, ink=0x263650
  type V=[number,number,number]
  function tri(a:V,b:V,c:V,hex=white){
    const color=new Color(hex)
    pts.push(...a,...b,...c)
    for(let i=0;i<3;i++) cols.push(color.r,color.g,color.b)
  }
  function body(x:number,y:number,z:number,w:number,h:number,d:number,col:number){
    const ring=(a:number,b:number):V=>[x+w*Math.sin(a)*Math.sin(b),y+h*Math.cos(b),z+d*Math.cos(a)*Math.sin(b)]
    for(let j=0;j<5;j++) for(let i=0;i<8;i++) {
      const a=i*Math.PI*.25,b=j*Math.PI*.2,da=Math.PI*.25,db=Math.PI*.2
      if(j>0) tri(ring(a,b),ring(a+da,b),ring(a,b+db),col)
      if(j<4) tri(ring(a+da,b),ring(a+da,b+db),ring(a,b+db),col)
    }
  }
  body(0,0,0,.073,.071,.23,white)
  body(0,.036,.17,.052,.058,.077,white)
  body(0,.027,.25,.019,.016,.075,0xf7b04b)
  const wing=[[.035,.016,.097,-.14],[.23,.094,.09,-.125],[.365,.097,.066,-.116],
    [.495,.060,.029,-.106],[.61,.018,-.024,-.111],[.732,-.044,-.144,-.147]]
  for(const sign of [1,-1]) {
    for(let i=1;i<wing.length;i++) {
      const [x,y,z,w]=wing[i-1],[X,Y,Z,W]=wing[i]
      const a:V=[sign*x,y,z],b:V=[sign*X,Y,Z],c:V=[sign*X,Y-.022,W],d:V=[sign*x,y-.018,w]
      tri(a,b,c,i>=5?ink:slate);tri(a,c,d,i>=4?ink:white)
    }
    tri([0,0,-.1],[sign*.107,.024,-.315],[0,.027,-.30])
    tri([sign*.107,.024,-.315],[0,.027,-.30],[sign*.08,.025,-.352],ink)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pts,3))
  geometry.setAttribute('color',new Float32BufferAttribute(cols,3))
  geometry.computeVertexNormals()
  const seconds={value:5}
  const mat=new MeshLambertMaterial({vertexColors:true,side:DoubleSide,emissive:0x94a1b8,emissiveIntensity:.1})
  mat.onBeforeCompile=s=>{
    s.uniforms.uTime=seconds
    s.vertexShader=`uniform float uTime;
      attribute float aFlight;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float t=uTime+aFlight;
      float effort=smoothstep(.12,.87,sin(t*1.06));
      float bend=sin(t*10.3)*.48*effort+.082*sin(t*1.92);
      float feather=smoothstep(.27,.74,abs(position.x));
      float a=bend+feather*.19*effort*sin(t*10.3-.58);
      float wing=max(0.,abs(position.x)-.075);
      transformed.x-=sign(position.x)*wing*(1.-cos(a));
      transformed.y+=sin(a)*wing;
    `)
  }
  const flight=[
    // centre, horizontal radii, height, phase at the fixed review frame, angular velocity
    [-9,0,18,11,8.05,1.71,.162],[-10,1,19,11,8.46,1.88,.158],[-10,-1,19,12,8.14,1.57,.152],
    [-26,5,19,12,11.6,.59,.14],[-18,2,21,14,10.1,2.52,.131],
    [19,-13,16,10,4.55,.12,-.179],[21,-11,19,10,5.42,.18,-.158],[23,-14,21,12,6.21,.014,-.19],
    [-34,-14,25,8,4.3,3.2,.15],[-33,-11,28,14,5.74,3.54,.128],
  ]
  const flock=new InstancedMesh(geometry,mat,flight.length)
  geometry.setAttribute('aFlight',new InstancedBufferAttribute(Float32Array.from(flight,(_,i)=>i*7.5),1))
  flock.name='Black-tailed gulls • harbour'
  flock.boundingSphere=new Sphere(new Vector3(-8,9,0),67)
  scene.add(flock)
  const bodyFrame=new Object3D()
  return function animateBirds(t:number,day:number) {
    seconds.value=t
    mat.emissiveIntensity=day*.28
    for(let i=0;i<flight.length;i++){
      const [x,z,r,rz,h,a,omega]=flight[i]
      const theta=a+(t-5)*omega
      const sin=Math.sin(theta),cos=Math.cos(theta)
      bodyFrame.position.set(x+r*cos,h+.64*Math.sin(theta*2.1+i),z+rz*sin)
      bodyFrame.rotation.set(-.035*Math.cos(t*.83+i),Math.atan2(-r*sin*omega,rz*cos*omega),-.18*Math.sign(omega)+.121*Math.sin(t*.78+i),'YXZ')
      bodyFrame.scale.setScalar(.82+.13*(i%3))
      bodyFrame.updateMatrix()
      flock.setMatrixAt(i,bodyFrame.matrix)
    }
    flock.instanceMatrix.needsUpdate=true
    flock.visible=day>.14
  }
}
