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
    // centreX, centreZ, rx, rz, height, phase, omega
    // 1. SK01 harbour & approach (6)
    [-9,0,18,11,8.05,1.71,.162],[-10,1,19,11,8.46,1.88,.158],[-10,-1,19,12,8.14,1.57,.152],
    [-26,5,19,12,11.6,.59,.14],[-18,2,21,14,10.1,2.52,.131],[19,-13,16,10,4.55,.12,-.179],
    // 2. SK02 白砂松湾 bay (5)
    [-108,-18,22,12,6.8,.4,.155],[-115,-22,25,14,8.2,1.9,.142],[-102,-14,18,11,5.9,3.1,-.168],
    [-124,-10,20,13,9.5,4.3,.138],[-96,-26,16,10,7.2,5.1,-.149],
    // 3. SK03 望海灯台港 lighthouse port (6)
    [-254,102,24,18,11.2,.25,.145],[-262,112,28,22,14.5,1.6,.126],[-245,118,20,16,9.4,2.9,-.155],
    [-250,92,19,14,7.8,4.0,.162],[-268,94,22,15,12.8,5.3,-.134],[-238,108,26,20,15.6,.95,.118],
    // 4. SK04 風鈴花見ヶ丘 flower hill (5)
    [-24,162,28,18,16.8,.6,.132],[-16,170,24,16,18.2,2.1,.144],[-32,156,22,14,14.5,3.4,-.148],
    [-10,152,26,18,15.4,4.8,.125],[-20,180,20,12,13.6,1.2,-.156],
    // 5. SK05 浮波海境 sea pavilion & east cove (6)
    [138,88,24,18,8.6,.3,.152],[146,96,26,20,11.4,1.7,.135],[132,76,20,14,7.2,3.0,-.164],
    [152,108,22,16,10.1,4.2,.148],[108,124,28,18,12.5,5.0,-.129],[124,62,22,16,9.0,2.4,.141],
    // 6. Distant south reef flock (z ≈ -135) (6)
    [-145,-130,34,20,16.5,.4,.118],[-138,-136,28,18,19.2,1.9,-.112],[38,-148,36,22,17.8,3.1,.124],
    [46,-142,30,19,21.0,4.5,-.108],[172,-118,32,20,18.4,2.2,.115],[164,-126,26,16,15.6,5.2,-.121],
    // 7. Distant north archipelago flock (z ≈ 300) (6)
    [-55,302,42,24,22.0,.7,.105],[-40,308,36,22,25.5,2.3,-.102],[-68,295,30,20,19.8,3.8,.112],
    [118,305,40,24,24.2,1.1,.108],[132,298,34,20,27.0,4.2,-.098],[102,312,32,18,21.6,5.4,.116],
  ]
  const flock=new InstancedMesh(geometry,mat,flight.length)
  geometry.setAttribute('aFlight',new InstancedBufferAttribute(Float32Array.from(flight,(_,i)=>i*7.5),1))
  flock.name='Black-tailed gulls • archipelago flocks'
  flock.boundingSphere=new Sphere(new Vector3(0,18,90),520)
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
