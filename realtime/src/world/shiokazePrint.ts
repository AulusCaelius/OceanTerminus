import type {Group} from 'three'
import { paper, type Ink, cream, navy, gold, red, green } from './paper'

const stops=['海辺終着駅','汐見浜','帆波町','潮ヶ丘','北鎌倉']
// Wide-format original poster on the shared 400 x 600 drawing grid.
function trip({g,rect,text,circle,path}:Ink,sunset:boolean){
  const blue=sunset?'#663c62':'#11578b', sea=sunset?'#776ca2':'#1a91b8'
  rect(0,0,400,600,cream)
  rect(6,20,388,560,red);rect(8,26,384,548,cream)
  g.save()
  g.translate(241,48);g.scale(.36,.84)
  const sky=g.createLinearGradient(0,0,0,450)
  sky.addColorStop(0,sunset?'#ef9675':'#3994d5')
  sky.addColorStop(1,sunset?'#ffcf87':'#ade3eb')
  g.fillStyle=sky;g.fillRect(0,0,400,600)
  circle(272,218,75,'#fff2b2')
  path(blue,[0,336,64,284,128,304,219,245,231,259,274,264,325,314,400,298,400,399,0,399])
  rect(0,344,400,256,sea)
  for(let i=0;i<16;i++)rect(258+25*Math.sin(i*5),351+i*15,34+18*Math.cos(i),4,'#ffedbb')
  path(cream,[86,437,157,309,157,437]);path(red,[167,342,200,437,167,437])
  path(navy,[69,442,217,442,192,467,90,467])
  for(let i=0;i<3;i++)path(blue,[50+i*46,130-i*17,66+i*46,143-i*17,85+i*46,125-i*17],4)
  g.restore()
  g.save();g.translate(12,0);g.scale(.53,1.68)
  text(sunset?'夕凪の海へ':'汐電沿線の旅',209,124,67,blue,387)
  text('海と、風と、君を乗せて。',209,201,25,green,376)
  rect(24,237,366,3,red)
  text('SHIOKAZE    /    COAST LINE',209,272,24,red,378,700,'Georgia')
  g.restore()
}
export function railwayPrint(root:Group){
  const {draw,install}=paper()
  const posters=[false,true].map(w=>draw(768,244,art=>trip(art,w)))
  const map=draw(1152,180,({rect,text,circle,g})=>{
    rect(0,0,400,600,cream)
    rect(3,16,85,568,green)
    g.scale(1,6)
    text('汐風海岸線',45,39,14,cream,78)
    text('SHIOKAZE LINE',45,65,8,cream,76)
    rect(116,46,254,6,green)
    stops.forEach((name,i)=>{
      const x=116+63*i
      circle(x,49,7,i?green:red);circle(x,49,3,cream)
      text(name,x,24,11,navy,52)
      text('SK  0'+(i+1),x,73,9,navy)
    })
  })
  const stripe=draw(768,96,({g,rect,text})=>{
    rect(0,0,400,600,cream);g.scale(1,8)
    text('ドアにご注意ください   /   WATCH YOUR STEP',200,37,16,red,372)
  })
  const logo=draw(576,100,({g,text,circle,path})=>{
    g.scale(1,5.75);circle(43,35,29,cream);circle(43,35,25,green)
    for(let i=0;i<2;i++)path(cream,[24,31+i*9,34,27+i*9,52,33+i*9,62,29+i*9],4)
    text('汐 風 電 鉄',145,36,29,cream,132)
    text('SHIOKAZE RAILWAY',303,36,16,cream,164,600,'Georgia')
  })
  for(const s of [-1,1]){
    const yaw=s*Math.PI/2
    const num=s>0?'307':'357'
    const number=draw(256,100,({text,g})=>{
      g.scale(1,2.5);text(num,200,117,202,'#fffbdf',373,700,'Georgia')
    })
    const board=draw(640,144,({rect,text,g})=>{
      rect(0,0,400,600,'#163f71');g.scale(1,4.42)
      text(s>0?'海 辺 終 着 駅':'北　鎌　倉',200,48,64,'#fffbe9',370)
      text(s>0?'O C E A N   T E R M I N U S':'K I T A - K A M A K U R A',200,105,22,cream,359)
    })
    board(11.838*s,1.765,-1.34,.78,.176,yaw)
    number(11.825*s,1.485,-1.34,.40,.16,yaw)
    map(10.372*s,3.052,-1.34,1.88,.28,-yaw)
    for(const d of [-1,1]){
      logo(5.5*s,1.51,-1.34+1.258*d,.87,.15,d===1?0:Math.PI)
      number(7.9*s,1.5,-1.34+1.258*d,.285,.114,d===1?0:Math.PI)
      for(const x of [1.55,9.45])stripe(x*s,3.126,-1.34+d*1.113,.96,.064,d===1?Math.PI:0)
      for(const [i,x] of [3.43,8.33].entries())posters[(i+(d===1?1:0))%2](x*s+d*.006,3,-1.34,.96,.305,d*Math.PI/2)
    }
  }
  return install(root,'汐電 • 沿線の旅')
}
