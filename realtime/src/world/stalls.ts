import {
  CylinderGeometry, LatheGeometry, Matrix4, MeshStandardMaterial, SphereGeometry,
  Vector2, Vector3, type BufferGeometry, type Scene,
} from 'three'
import type { Point } from '../cameras'
import { joinery, type origin } from './kit'
import { randomStream } from './field'
import { isEnterableShop } from './enterableSpec'
import type { createExplorer } from '../explore'

type Batch=ReturnType<typeof joinery>

// All shelves are cantilevered from the original wall. A shop's plinth
// finishes above or below the next tread, so legs would often hang in air.
export function stalls(trim:Batch,explorer:ReturnType<typeof createExplorer>){
  const lamps=joinery()
  const tube=new CylinderGeometry(1,1,1,12),hoop=new CylinderGeometry(1,1,1,14,1,true)
  const pot=new CylinderGeometry(1,.71,1,10),round=new SphereGeometry(1,8,5)
  const profile=new LatheGeometry([
    [.111,-.218],[.136,-.181],[.156,-.123],[.165,-.052],[.165,.052],[.156,.123],[.136,.181],[.111,.218]
  ].map(([x,y])=>new Vector2(x,y)),14)
  const matrix=new Matrix4(),scale=new Vector3()
  function stamp(batch:Batch,shape:BufferGeometry,point:Point,r:number,h:number,c:number,yaw=0,depth=r){
    batch.stamp(shape,matrix.makeRotationY(yaw).scale(scale.set(r,h,depth)).setPosition(...point),c)
  }
  function installShop(index:number,p:ReturnType<typeof origin>,D:number,w:number,yaw:number){
    const tint=[0xffdac3,0xe45533,0xf36842,0xf9c891,0xbd3d34][index%5]
    const light=(height:number)=>p(-.42*w,2.08+height,D+.36)
    stamp(lamps,profile,light(0),1,1,tint)
    for(let i=-4;i<=4;i++){
      const v=i*.042
      const r=.168-1.03*Math.pow(Math.max(0,Math.abs(v)-.022),2)
      stamp(trim,hoop,light(v),r,.0065,0x90442f)
    }
    for(const side of [-1,1])stamp(trim,tube,light(side*.215),.115,.048,0x393239)
    stamp(trim,tube,light(-.259),.025,.056,0x9f5831)
    const rng=randomStream(69+index)
    const enterable=isEnterableShop(index)
    const u=enterable?w*.36:w*.252
    const shelfW=enterable?.72:1.015
    const place=(a:number,b:number,d=.324)=>p(u+a,b,D+d)
    const plank=(a:number,b:number,d:number,width:number,h:number,depth:number,col:number)=>
      trim.box(place(a,b,d),width,h,depth,yaw,col)
    const crate=[3,4,5,8,14].includes(index)
    // A small changing display on the opposite side from the A-frame menu.
    const y=crate?.554:.655
    plank(0,y,.292,shelfW,.052,.377,0x91513a)
    plank(0,y+.015,.292,shelfW+.019,.026,.394,0xbd7745)
    const dxLim=enterable?.26:.367
    for(const dx of [-dxLim,dxLim]){
      plank(dx,y-.153,.138,.054,.324,.056,0x63351f)
      trim.rod(place(dx,y-.29,.131),place(dx,y-.049,.411),.022,0x674436)
    }
    if(crate){
      const colours=index===5?[0xe87818,0xfbae22,0xf6c258]:[0xf6d3d6,0xfbebbc,0x9ea54e]
      for(let j=-1;j<=1;j+=2){
        const x=j*.241
        for(const s of [-1,1]){
          plank(x,y+.081,.31+s*.122,.455,.116,.018,0xce925b)
          plank(x+s*.219,y+.09,.313,.021,.128,.242,0xaa7343)
        }
        for(let k=0;k<4;k++)for(let q=0;q<2;q++){
          const v=colours[(q+k+index)%3],a=x+(k-1.5)*.095
          stamp(trim,round,place(a,y+.132,.263+q*.099),.05,.049,v)
          if(q&&k<3)stamp(trim,round,place(a+.044,y+.192,.32),.046,.047,v)
        }
      }
    }else if([0,1,6,10,13].includes(index)){
      for(let i=-2;i<=2;i++){
        const v=[0x2f7856,0xeaeba4,0xbf7028,0x215368,0x364656][(i+2+index)%5],x=i*.174
        const h=.12+.09*rng()
        stamp(trim,pot,place(x,y+.028+h/2),.078,h,v)
        stamp(trim,tube,place(x,y+.035+h),.079,.017,0xf0c880)
        stamp(trim,tube,place(x,y+.11),.078,.042,0xfbf2d0)
        if(index===6||index===13)stamp(trim,tube,place(x,y+.045+h),.065,.009,0x3d4d53)
      }
    }else if(index===11||index===12||index===15){
      for(let j=-1;j<=1;j++)for(let k=0;k<4;k++){
        const c=[0xcf9975,0x47596c,0xad5438,0x658552,0xefda91][Math.floor(rng()*5)]
        plank(j*.31,y+.053+k*.06,.321,.264,.045,.195,0xfce8cb)
        plank(j*.31,y+.078+k*.06,.324,.27,.011,.205,c)
        plank(j*.31,y+.053+k*.06,.42,.274,.057,.018,c)
      }
    }else{
      plank(0,y+.097,.328,.911,.141,.244,0x465d5c)
      for(const j of [-1,0,1]) {
        const x=j*.27
        stamp(trim,round,place(x,y+.184,.35),.113,.041,0x719db0,yaw,.057)
        stamp(trim,round,place(x,y+.192,.365),.099,.033,0xe9e7d5,yaw,.053)
        stamp(trim,round,place(x-.062,y+.216,.366),.009,.007,0x273e4f)
      }
    }
    const halfSpan=enterable?.37:.513
    const points=[place(-halfSpan,y,.106),place(halfSpan,y,.106),place(-halfSpan,y,.495),place(halfSpan,y,.495)]
    const xs=points.map(q=>q[0]),zs=points.map(q=>q[2])
    explorer.addBox(Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs))
  }

  function build(scene:Scene){
    for(const g of [tube,hoop,pot,round,profile])g.dispose()
    const material=new MeshStandardMaterial({vertexColors:true,roughness:.93})
    const intensity={value:.43}
    material.onBeforeCompile=s=>{
      s.uniforms.uGlow=intensity
      s.fragmentShader='uniform float uGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance+=diffuseColor.rgb*uGlow;')
    }
    const set=lamps.build(scene,'Nakamise • paper lanterns',material)
    set.castShadow=false
    return (day:number)=>intensity.value=.41+(1-day)*1.77
  }
  return {installShop,build}
}
