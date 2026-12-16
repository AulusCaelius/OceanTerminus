// Attached to the same local building frames as the displays. All fittings
// are batched with the existing trim, with no separate materials or lights.
import { IcosahedronGeometry, Matrix4, type BufferGeometry } from 'three'
import { origin, type joinery } from './kit'

type Frame=ReturnType<typeof origin>
type Batch=ReturnType<typeof joinery>
const iron=0x3b4146, zinc=0x70797c, bronze=0xa37c50, ivory=0xd6d0ba, cedar=0x513525

// On the shop's downhill return, old drainpipes, wall saddles and a service
// box sit clear of the framed seaside poster and the corner lattice.
export function shopFittings(trim:Batch,p:Frame,yaw:number,w:number,D:number,i:number,tall:boolean){
  const side=i%2?1:-1
  const angle=yaw-side*Math.PI/2
  const wall=origin(...p(side*w*.5,0,0),angle)
  const pipe=-side*(D-.14)
  const finish=[0x64837a,0x545559,0x90684f,0x767877][i%4]
  const eave=tall?2.54:2.61
  trim.rod(wall(pipe,.102,.074),wall(pipe,eave,.074),.043,finish)
  const bend=pipe-side*(tall?.32:.55)
  trim.rod(wall(pipe,eave,.074),wall(bend,eave,.074),.045,finish)
  if(!tall)trim.rod(wall(bend,eave,.074),wall(bend,eave+.16,.074),.043,finish)
  for(const h of [.38,2.06]){
    trim.box(wall(pipe,h,.049),.134,.049,.103,angle,iron)
    trim.rod(wall(pipe,h-.024,.074),wall(pipe,h+.024,.074),.051,zinc)
  }
  // The unadvertised bays have a timber framed vent instead of a poster.
  const bare=i!==0 && i%3===0
  if(bare){
    trim.box(wall(.47,1.79,.016),1.05,.58,.062,angle,0x2a292a)
    for(let k=0;k<6;k++)trim.box(wall(.47,1.55+.091*k,.071),1.012,.048,.083,angle,cedar)
    trim.box(wall(.47,2.128,.11),1.18,.063,.261,angle,iron)
  }
  if(bare || i%4===1){
    const u=-.96
    trim.box(wall(u,1.39,.066),.35,.53,.147,angle,0x868783)
    trim.box(wall(u,1.39,.146),.317,.496,.029,angle,ivory)
    trim.box(wall(u,1.5,.164),.207,.1,.013,angle,iron)
    trim.box(wall(u,1.504,.171),.166,.048,.006,angle,0x779288)
    for(let j=0;j<3;j++)trim.box(wall(u,1.21+j*.034,.164),.164,.011,.013,angle,zinc)
    trim.rod(wall(u,1.63,.068),wall(u,2.43,.068),.018,zinc)
    trim.rod(wall(u,2.43,.068),wall(u+.43,2.43,.068),.019,zinc)
    trim.rod(wall(u+.43,2.43,.068),wall(u+.43,2.43,-.03),.019,zinc)
  }

  // Pole sockets and the folded metal edge under the hisashi.
  for(const s of [-1,1]){
    const x=.368*w*s
    trim.box(p(x,2.20,D+.19),.048,.056,.28,yaw,iron)
    trim.rod(p(x,2.06,D+.105),p(x,2.20,D+.24),.013,iron)
    trim.box(p(x,2.20,D+.327),.058,.069,.017,yaw,bronze)
    if(tall){
      trim.box(p(x,2.494,D+.54),.068,.08,.814,yaw,cedar)
      trim.rod(p(x,2.273,D+.141),p(x,2.47,D+.69),.03,cedar)
    }
  }
  if(tall){
    trim.box(p(0,2.555,D+.927),w+.58,.045,.056,yaw,zinc)
    trim.box(p(0,3.242,.92*D+.042),w*.76,.04,.214,yaw,cedar)
    for(const s of [-1,1])trim.box(p(s*w*.32,3.805,.92*D-.03),.081,1.16,.16,yaw,cedar)
  }
  if(i%3!==2){
    const s=side*.31*w
    trim.box(p(s,2.386,D+.127),.136,.237,.086,yaw,iron)
    trim.rod(p(s,2.29,D+.137),p(s,2.39,D+.62),.019,iron)
    for(const k of [.72,1.28])trim.box(p(s,2.423,D+k),.074,.019,.079,yaw,bronze)
  }
}

export function balconyFoliage(){
  // The trim batch expects an index, even for low-poly leaf clusters.
  const clump=new IcosahedronGeometry(1)
  clump.setIndex(Array.from({length:clump.attributes.position.count},(_,k)=>k))
  return clump
}

export function homeFittings(trim:Batch,clump:BufferGeometry,p:Frame,a:number,w:number,D:number,floors:number,id:number){
  // Soffit brackets under existing ground floor rain hoods.
  for(const s of [-1,1]){
    const centre=.21*w*s
    trim.box(p(centre,1.949,D+.464),w*.404,.035,.039,a,iron)
    for(const f of [-1,1]){
      const x=centre+.139*w*f
      trim.rod(p(x,1.787,D+.08),p(x,1.954,D+.392),.014,iron)
    }
    if(floors===2){
      const u=.485*w*s
      for(const h of [.56,2.32])trim.box(p(u,h,D+.055),.104,.051,.119,a,zinc)
    }
  }
  if(floors!==2)return
  // Top and bottom rails overlap the sides of the existing shoji. The
  // external condenser sits at the opposite end of the balcony.
  for(const h of [3.11,4.23])trim.box(p(0,h,.92*D-.023),w*.654,.055,.073,a,cedar)
  if(id%4<2)return
  const x=-w*.21
  const v=.92*D+.313
  // Shallow planters sit on the deck inside the railing, well above street level.
  trim.box(p(x,2.75,v),.826,.18,.237,a,id%2?0x985640:0xb69467)
  trim.box(p(x,2.842,v),.863,.043,.264,a,0xb77e57)
  trim.box(p(x,2.867,v),.789,.022,.206,a,0x463629)
  const m=new Matrix4()
  for(let k=-2;k<3;k++){
    const j=(k+id+3)%3
    const h=.127+.036*j
    m.makeScale(.142,h,.162).setPosition(...p(x+.137*k,2.88+.22*h,v))
    trim.stamp(clump,m,[0x657743,0x485d3b,0x728550][j])
  }
}
