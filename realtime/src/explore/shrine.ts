import {
  BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3,
  type Scene,
} from 'three'
import type { createExplorer } from './controls.ts'

type LandingMap=Pick<ReturnType<typeof createExplorer>,'height'|'addStep'|'addBox'>
type Point=[number,number,number]

// The existing torii stands on the last step at 13.51 m. The sanctuary is on
// a separate 19.53 m terrace with only 1.3 m of clear depth in front of it.
// Two short flights turn the stair along that wall, keeping the torii clear.
export function addShrineSteps(scene:Scene,explorer:LandingMap) {
  const start=explorer.height(-4.2,68.05), end=explorer.height(-4.2,70.02)
  if (!Number.isFinite(start+end) || end-start<4) throw Error('神社台基标高与石阶不匹配。')
  const rise=(end-start)/30
  const level=(step:number)=>start+rise*step
  const group=new Group()
  group.name='Hetsumiya · stone approach'
  const solids:{matrix:Matrix4,colour:Color}[]=[], lamps:{matrix:Matrix4,colour:Color}[]=[]
  const point=new Vector3(), scale=new Vector3(), axis=new Vector3(1,0,0)
  const wood=0x983925, dark=0x58332b, cap=0x344340
  const steps=[0xaaa492,0xbab29f,0xb5b1a0,0xaaa697,0xb8b3a1]
  const blocks=[0x736f66,0x7e8075,0x878477,0x807b70,0x777870,0x6b706a]
  function box(x:number,y:number,z:number,w:number,h:number,d:number,colour:number,rotation=new Quaternion(),light=false) {
    const matrix=new Matrix4().compose(point.set(x,y,z),rotation,scale.set(w,h,d))
    const items=light?lamps:solids
    items.push({matrix,colour:new Color(colour)})
  }
  function beam(a:Point,b:Point,width:number,colour:number) {
    const v=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=v.length()
    box((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,length+.019,width,width,
      colour,new Quaternion().setFromUnitVectors(axis,v.normalize()))
  }
  function guard(points:Point[]) {
    for(let i=0;i<points.length;i++) {
      const [x,y,z]=points[i]
      box(x,y+.085,z,.145,.17,.145,0x868375)
      box(x,y+.525,z,.083,.825,.083,wood)
      box(x,y+.976,z,.112,.075,.112,cap)
      box(x,y+1.019,z,.081,.017,.081,0xb69a59)
      if(i===0) continue
      const [px,py,pz]=points[i-1]
      for(const h of [.48,.88]) beam([px,py+h,pz],[x,y+h,z],h>.5 ? .066 : .044,h>.5 ? dark : wood)
      explorer.addBox(Math.min(px,x)-.05,Math.max(px,x)+.05,Math.min(pz,z)-.05,Math.max(pz,z)+.05)
    }
  }
  function lantern(x:number,y:number,z:number) {
    box(x,y+.12,z,.38,.24,.38,0x77776e)
    box(x,y+.45,z,.19,.54,.19,0x8f8c80)
    box(x,y+.735,z,.43,.108,.43,0x616861)
    box(x,y+.966,z,.27,.37,.27,0xffdda0,new Quaternion(),true)
    for(const dx of [-.145,.145]) for(const dz of [-.145,.145])
      box(x+dx,y+.966,z+dz,.033,.387,.033,dark)
    for(let i=0;i<4;i++) box(x,y+1.17+i*.041,z,.52-i*.102,.047,.52-i*.102,cap)
    box(x,y+1.365,z,.077,.098,.077,0x7f8479)
    explorer.addBox(x-.26,x+.26,z-.26,z+.26)
  }
  function tread(x0:number,x1:number,z0:number,z1:number,step:number) {
    const y=level(step),x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
    // A continuous rubble core reaches beneath the natural ground. Capstones
    // use a thin recessed mortar bed so the risers remain legible at eye level.
    const base=11.5
    box(x,(base+y-.09)/2,z,w,y-base-.09,d,0x757369)
    box(x,y-.071,z,w-.002,.045,d-.002,0x595b52)
    box(x,y-.026,z,w-.005,.052,d-.005,steps[(step*7+2)%steps.length])
    explorer.addStep(x0,x1,z0,z1,y)
  }
  function masonry(from:number,to:number,z:number,top:(x:number)=>number,alongZ=false) {
    for(let j=0;j<22;j++) {
      const bottom=12.43+j*.327
      let x=from,i=0
      while(x<to-.001) {
        let w=.64+.13*((i*17+j*29)%4)
        if(!i && j%2) w*=.5
        if(to-x-w<.18) w=to-x
        const h=Math.min(.316,top(x)-bottom-.10)
        if(h>.06) {
          const tint=blocks[(i*13+j*43+(i%3)*j)%blocks.length]
          if(alongZ) box(z+.018,bottom+h*.5,x+w/2,.045,h,w-.013,tint)
          else box(x+w/2,bottom+h*.5,z-.018,w-.013,h,.045,tint)
        }
        x+=w
        i++
      }
    }
  }

  // v4 has five columns, white plaster walls and a continuous hipped roof.
  // All infill aligns to the measured 2.20 m bays. Keep the outer aisle free.
  function sanctuary() {
    const cedar=0x86462e, red=0xa73b25, ebony=0x392b2b, gold=0xc49649, bronze=0x3c504c
    const front=(x:number,y:number,z:number,w:number,h:number,d:number,colour:number)=>
      box(x,end+y,z,w,h,d,colour)
    const face=-4.2
    // Dressed stone sill and lower rails share the height of the top landing.
    front(face,.076,71.512,10.49,.152,.217,0x858176)
    front(face,.185,71.507,10.48,.068,.202,ebony)
    for(const h of [.245,.775,2.242]) front(face,h,71.50,10.46,.065,.181,cedar)
    for(let bay=0;bay<4;bay++) {
      const centre=-7.5+2.2*bay, inside=bay===1||bay===2
      const stain=inside ? wood : dark
      for(const side of [-1,1]) {
        const x=centre+side*.447
        front(x,1.237,71.558,.885,1.971,.099,stain)
        // Recessed lower panel, thin inner beading and a brass finger pull.
        front(x,.513,71.491,.738,.382,.056,inside ? 0x8c3522 : 0x69412d)
        for(const sign of [-1,1]) {
          front(x+.418*sign,1.242,71.47,.064,1.977,.095,stain)
          front(x+.362*sign,.515,71.45,.026,.388,.04,cedar)
          front(x,.515+.19*sign,71.449,.74,.021,.04,cedar)
        }
        front(x-side*.404,1.075,71.412,.042,.155,.027,gold)
        front(x-side*.404,1.075,71.396,.021,.114,.012,ebony)
        front(x,1.478,71.501,.77,1.337,.027,inside ? 0xe7c893 : 0xcdc1a3)
        for(let i=-2;i<=2;i++)front(x+.127*i,1.48,71.467,.024,1.35,.046,stain)
        for(let i=-4;i<=4;i++)front(x,1.48+.15*i,71.475,.779,.021,.03,stain)
        for(const h of [.817,2.146])front(x,h,71.464,.789,.048,.067,cedar)
      }
      front(centre,2.363,71.482,1.917,.204,.096,ebony)
      for(let j=-8;j<=8;j++)front(centre+.104*j,2.363,71.43,.04,.194,.023,red)
    }
    explorer.addBox(-9.445,1.045,71.39,71.61)

    // Layered tie beams, closely spaced exposed rafters and gilded fascia.
    front(face,2.501,71.315,10.72,.185,.317,red)
    front(face,2.614,71.303,10.92,.046,.358,ebony)
    front(face,2.699,71.29,11.12,.129,.394,cedar)
    front(face,2.752,69.886,12.79,.135,.134,ebony)
    front(face,2.818,69.83,12.81,.034,.086,gold)
    front(face,2.773,70.892,12.32,.119,.148,red)
    for(let i=-26;i<=26;i++) {
      const x=face+i*.24
      front(x,2.829,70.73,.088,.093,1.847,dark)
      front(x,2.828,69.807,.093,.095,.027,cedar)
    }
    for(let i=-2;i<=2;i++) {
      const x=face+i*2.2
      front(x,.082,71.3,.412,.164,.414,0x8a877d)
      front(x,.183,71.3,.37,.054,.37,bronze)
      front(x,.223,71.3,.344,.029,.344,gold)
      explorer.addBox(x-.21,x+.21,71.09,71.51)
      for(let j=0;j<4;j++) {
        const width=.38+j*.146
        front(x,2.353+j*.109,71.233-j*.067,width,.11,.433+j*.17,j%2 ? red : dark)
        front(x,2.353+j*.109,71.012-j*.152,width*.33,.076,.022,j%2 ? gold : bronze)
      }
      front(x,2.627,70.535,.17,.18,1.40,wood)
      front(x,2.623,69.866,.183,.149,.041,gold)
      // Rectangular votive lanterns suspended beneath the cross beam.
      const z=70.941
      front(x,2.453,z,.028,.193,.028,ebony)
      front(x,2.365,z,.163,.071,.163,bronze)
      front(x,2.309,z,.279,.045,.279,bronze)
      front(x,2.282,z,.243,.021,.243,gold)
      box(x,end+2.122,z,.203,.306,.203,0xffe2a6,new Quaternion(),true)
      for(const a of [-1,1]) for(const b of [-1,1])
        front(x+.104*a,2.122,z+.104*b,.021,.312,.021,ebony)
      for(const h of [1.969,2.033,2.212]) front(x,h,z,.222,.017,.222,ebony)
      front(x,1.943,z,.251,.039,.251,bronze)
      front(x,1.909,z,.147,.034,.147,gold)
      front(x,1.874,z,.046,.055,.046,ebony)
    }

    // Plinths and timber shutters wrap around the sides and rear of the hall.
    for(const side of [-1,1]) {
      const x=face+5.2*side
      for(const h of [.098,.671,2.409,2.752])front(x,h,75,.188,.193,6.93,h<.2 ? 0x77776e : dark)
      for(let j=-2;j<=2;j++)front(x,1.48,75+1.675*j,.193,2.62,.149,wood)
      for(let j=-1;j<=1;j+=2) {
        front(x+side*.022,1.648,75+j*.837,.088,1.039,1.394,ebony)
        for(let k=-6;k<=6;k++)front(x+side*.074,1.648,75+j*.837+k*.101,.051,1.074,.043,cedar)
      }
      explorer.addBox(x-.102,x+.102,71.54,78.47)
    }
    for(const h of [.093,.681,2.394,2.739])front(face,h,78.412,10.52,.14,.16,h<.2 ? 0x737670 : dark)
    for(let k=-3;k<=3;k++)front(face+1.48*k,1.39,78.416,.126,2.718,.135,cedar)
    explorer.addBox(-9.46,1.06,78.38,78.50)
  }

  // Fill the former gap under the original foundation without covering its rim.
  box(-4.2,13.68,74.5,12.99,4.56,9.58,0x66675f)
  explorer.addBox(-10.7,2.30,69.655,69.704)
  masonry(-10.69,-5.04,69.70,()=>end)
  masonry(-5.04,2.30,69.702,()=>end)

  // Short flight through the torii and first landing.
  tread(-5.04,-3.6,68.10,68.34,1)
  tread(-5.04,-3.6,68.34,68.58,2)
  tread(-5.04,-3.6,68.58,69.72,3)
  guard([[-4.99,level(1),68.18],[-4.99,level(3),68.75],[-4.99,level(3),69.59]])

  // Two runs of twelve risers with a rest below the roof overhang.
  const run=(3.36+3.6-.78)/24
  const south:Point[]=[]
  const fronts:{x:number,y:number}[]=[]
  let x=-3.60
  for(let i=0;i<24;i++) {
    if(i===12) {
      tread(x,x+.78,68.58,69.72,15)
      south.push([x,level(15),68.63],[x+.78,level(15),68.63])
      x+=.78
    }
    tread(x,x+run,68.58,69.72,i+4)
    fronts.push({x,y:level(i+4)})
    if (i%4===0 && i!==12) south.push([x+.04,level(i+4),68.63])
    x+=run
  }
  south.push([3.36,level(27),68.63],[4.5,level(27),68.63])
  masonry(-3.60,4.55,68.58,at=>{
    let top=level(4)
    for(const f of fronts) if(f.x<=at+.001) top=f.y
    return top
  })

  // Return at the eastern corner onto the original stone apron.
  tread(3.36,4.55,68.58,69.38,27)
  for(let i=0;i<3;i++) tread(3.36,4.55,69.38+i*.24,69.62+i*.24,i+28)
  tread(3.36,4.55,70.10,70.93,30)
  tread(2.30,3.36,69.72,70.93,30)
  masonry(68.58,70.93,4.55,z=>z<69.4?level(27):z<70.1?level(28):end,true)
  guard([...south,[4.5,level(27),69.35],[4.5,end,70.12],[4.5,end,70.88],[3.45,end,70.88],[2.4,end,70.88]])
  // The front of the sanctuary is a six-metre drop above the gate. Rails
  // on both levels leave the centre of each landing open.
  guard(Array.from({length:13},(_,i)=>[-10.60+i*(3.31+10.60)/12,end,69.79]))
  lantern(-5.35,start,68)
  lantern(1.78,end,71.11)
  sanctuary()

  const cube=new BoxGeometry(1,1,1)
  for(const items of [solids,lamps]) {
    const material=new MeshStandardMaterial(items===lamps
      ? {color:0xffffff,emissive:0xffb858,emissiveIntensity:1.18}
      : {roughness:.91,metalness:.025})
    const mesh=new InstancedMesh(cube,material,items.length)
    mesh.name=items===lamps?'Stone lantern lenses':'Granite, cedar and bronze'
    items.forEach(({matrix,colour},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colour)})
    mesh.castShadow=items===solids
    mesh.receiveShadow=true
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  scene.add(group)
  return group
}
