import { Box3, CylinderGeometry, Matrix4, MeshStandardMaterial, type Group, type Scene } from 'three'
import { doors } from '../explore/walk'
import { joinery } from './kit'
import { cream, gold, green, navy, paper, red, seaside } from './paper'

/** Additional fixtures on the original platform. All locations in metres, Y up.
 * Keep the two solid batches separate so the floor never casts a shadow on itself.
 */
export function stationV2(scene:Scene,model:Group) {
  const deck=model.getObjectByName('Platform_Deck')
  const floor=deck?new Box3().setFromObject(deck).max.y:.6
  const paving=joinery(), fittings=joinery()
  const {box,rod,stamp}=fittings
  const {draw,install}=paper(1024)
  const iron=0x3e4b50, zinc=0x91a09f, copper=0x507e77, ivory=0xe4dfc9
  const brass=0xc69c59, ink=0x28383e, enamel=0x14625b

  // The source mesh already has 104 × 16 studs. Add the platform-side
  // directional rib, preserving the 4 mm tile joints and clear door approaches.
  function strip(x:number,z:number,w:number,d:number,top:number,color:number,yaw=0) {
    paving.box([x,floor+top/2,z],w,top,d,yaw,color)
  }
  for(let i=0;i<104;i++) {
    const x=-15.45+i*.3
    strip(x,.601,.296,.078,.0032,i%7===1?0xe9b538:0xf2c23c)
    strip(x,.601,.252,.031,.0082,0xffd44b)
  }
  for(let x=-15.5;x<16;x++) {
    strip(x,.092,.98,.046,.0025,0xb2ada0)
    strip(x,.094,.977,.028,.0035,0xf5efdc)
  }
  for(const x of doors) {
    for(const side of [-1,1]) {
      const a=x+side*.51
      strip(a,.855,.043,.34,.0028,ivory)
      strip(a-side*.068,1.002,.099,.045,.0028,ivory)
      strip(a,.753,.044,.118,.0036,enamel)
    }
  }
  // Recesses are represented by the dark bed below each flush grille.
  function drain(x:number,z:number,w:number,d:number) {
    strip(x,z,w+.04,d+.04,.0015,0x99978c)
    strip(x,z,w,d,.003,iron)
    const n=Math.ceil(w/.036)
    for(let i=0;i<n;i++)strip(x-w/2+(i+.5)*w/n,z,.015,d-.026,.0049,0x86908d)
    for(const side of [-1,1])strip(x,z+side*(d/2-.006),w,.014,.005,zinc)
    strip(x,z,w,.011,.0054,0x667674)
  }
  for(const x of [-12.3,-7.12,-1.16,6.72,11.6])drain(x,3.294,.59,.184)
  for(const x of [-4.16,4.75,10.42]){
    const z=2.51
    strip(x,z,.441,.441,.0015,0xa29f95)
    strip(x,z,.42,.42,.003,iron)
    strip(x,z,.394,.394,.0045,0x7a8384)
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)
      strip(x+.051*a,z+.05*b,.037,.009,.006,0x98a09e,(a+b)%2?.71:-.71)
    for(const side of [-1,1])strip(x+side*.182,z,.014,.062,.006,ink)
  }

  // Drain the rear wing eave into the channel at the outer timber column.
  const px=-7.12,pz=4.248
  box([px,2.879,4.28],.152,.117,.149,0,copper)
  box([px,2.92,4.28],.169,.018,.166,0,0x72a298)
  rod([px,2.831,4.28],[px,2.753,pz],.043,copper)
  rod([px,2.76,pz],[px,.738,pz],.039,copper)
  rod([px,.744,pz],[px,.659,4.114],.039,copper)
  drain(px,4.05,.214,.191)
  for(const y of [.85,1.48,2.19,2.735]){
    rod([px,y-.018,pz],[px,y+.018,pz],.047,iron)
    box([px,y,4.317],.021,.024,.075,0,iron)
    box([px,y,4.353],.091,.052,.027,0,zinc)
  }

  // Porcelain conduit saddles and the PA feed beneath the roof truss.
  for(const y of [2.846,2.883])rod([-7.04,y,4.316],[-2.28,y,4.316],.011,iron)
  for(let i=0;i<10;i++) {
    const x=-6.91+i*.492
    box([x,2.865,4.354],.039,.086,.09,0,iron)
    box([x,2.865,4.299],.022,.089,.022,0,ivory)
  }
  const bell=new CylinderGeometry(.148,.044,.211,18,1,true)
  const throat=new CylinderGeometry(.043,.138,.188,18,1,true)
  for(const x of [-6.58,-2.68]){
    box([x,2.739,4.344],.148,.206,.131,0,iron)
    rod([x,2.74,4.29],[x,2.74,4.108],.072,0xb5b5a5)
    rod([x,2.74,4.154],[x,2.74,4.106],.085,iron)
    stamp(bell,new Matrix4().makeRotationX(-Math.PI/2).setPosition(x,2.74,4.008),ivory)
    stamp(throat,new Matrix4().makeRotationX(Math.PI/2).setPosition(x,2.74,3.997),0x777a72)
    rod([x,2.74,4.096],[x,2.74,3.938],.039,iron)
    rod([x,2.74,3.94],[x,2.74,3.927],.034,ivory)
  }
  bell.dispose();throat.dispose()
  // Enamel railway route board and two seasonal travel posters.
  box([-4.46,2.681,4.351],1.71,.286,.098,0,iron)
  box([-4.46,2.829,4.326],1.763,.025,.171,0,zinc)
  draw(704,128,({rect,text,path})=>{
    rect(0,0,400,600,green)
    rect(7,32,55,536,cream)
    text('1',34,309,480,green,43)
    text('汐見浜・帆波町 方面',207,201,205,cream,259)
    text('FOR SHIOMIHAMA  &  HONAMICHO',207,429,98,cream,260)
    path(gold,[349,300,387,300,371,199,387,300,371,401],6)
  })(-4.46,2.681,4.298,1.666,.259)
  for(const [i,x] of [-3.729,-3.082].entries()) {
    box([x,2.102,4.369],.46,.665,.088,0,0x694d39)
    draw(304,432,p=>seaside(p,i?'海辺の夕日':'春 の 海 岸 線',i?'SUNSET EXPRESS':'SHIOKAZE RAILWAY',!!i))(x,2.102,4.322,.426,.629)
  }

  // Small enamel asset plates on the seaward and landward mast flanges.
  const plates=[-10.5,-4.2,11.5,15.8]
  for(const [i,x] of plates.entries()){
    const place=draw(96,172,({rect,text})=>{
      rect(0,0,400,600,cream);rect(0,0,400,167,green)
      text('汐 風',200,87,113,cream)
      text('0'+(4-i),200,354,272,navy,348)
      text('海辺構内',200,523,73,green)
    })
    for(const side of [-1,1]){
      box([x,2.056,1.65+side*.103],.158,.289,.022,0,iron)
      place(x,2.056,1.65+side*.116,.145,.272,side>0?0:Math.PI)
      for(const y of [1.14,1.22,1.3])box([x,y,1.65+side*.097],.169,.043,.01,0,0xe3b34d)
    }
  }

  // A folded local paper and vacuum flask resting on the cedar bench.
  const bx=10.474,bz=4.173
  box([bx,1.052,bz],.322,.014,.233,-.14,0xbfb7a4)
  draw(336,240,({rect,text,path,circle})=>{
    rect(0,0,400,600,'#e7dfc7')
    text('海 辺 新 聞',200,69,85,navy,313)
    path(navy,[13,124,387,124],6)
    rect(15,147,187,215,'#8da8a8');circle(141,201,28,cream)
    path(green,[15,330,54,264,97,242,150,310,202,282,202,362,15,362])
    text('桜、満開へ',301,180,51,red,169)
    for(let i=0;i<19;i++)rect(14+i*20,i<10?378:222,11,i<10?184:337,navy)
  })(bx,1.061,bz,.315,.228,-.14,-Math.PI/2)
  const flask=(lo:number,hi:number,r:number,c:number)=>rod([10.84,lo,4.197],[10.84,hi,4.197],r,c)
  flask(1.045,1.065,.044,zinc);flask(1.065,1.245,.043,enamel)
  flask(1.245,1.255,.042,brass);flask(1.255,1.303,.044,ivory)

  const ground=paving.build(scene,'Platform • guide ribs, ironwork and edge paint')
  ground.castShadow=false
  fittings.build(scene,'Station • conductor fittings and waiting benches',
    new MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.54}))
  const signs=install(scene,'Station • enamel and paper')
  return {
    update(_hour:number,day:number) { signs.material.emissiveIntensity=.04+.16*(1-day) },
    dispose(){signs.map.dispose()}
  }
}
