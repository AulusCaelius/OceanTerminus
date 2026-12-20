import type {Group} from 'three'
import {joinery} from './kit'
import { paper, type Ink, cream, navy, gold, red, green } from './paper'
import { paintPosterIntoPaper, type PosterId } from './posterLibrary.ts'

const stops=['桜海終着駅','白砂松湾','望海灯台港','風鈴花見ヶ丘','浮波海境']
// Wide-format original poster on the shared 400 x 600 drawing grid.
const ads=[
  ['汐電沿線の旅','海と、風と、君を乗せて。','#11578b'],
  ['夕凪の海へ','海岸線で出会う、夕暮れ。','#663c62'],
  ['春の桜まつり','白砂松湾駅から、歩いて五分。','#ad5260'],
  ['灯台さんぽ','海の見える丘へ。','#275c65'],
  ['海辺の花火','八月の夜、望海灯台港にて。','#263866'],
  ['潮風サイダー','夏をひとくち、仲見世通り。','#16819a'],
  ['海の写真展','駅舎ギャラリー・入場無料','#465363'],
  ['花見ヶ丘温泉','日帰り湯と、海の幸。','#885232'],
]
function trip({g,rect,text,circle,path}:Ink,index:number){
  const [title,subtitle,ink]=ads[index],sunset=index%2===1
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
  if(index===2){
    for(let i=0;i<38;i++)circle(60+Math.sin(i*7)*118,112+Math.cos(i*3)*98,27,i%2?'#ffa2ae':'#ffcbd2')
  }else if(index===3){
    path(cream,[222,326,239,137,288,137,309,326])
    rect(228,141,70,24,red);rect(237,101,52,39,navy);rect(249,109,28,22,gold)
    path(red,[225,101,262,74,300,101])
  }else if(index===4){
    rect(0,0,400,322,ink)
    for(let i=0;i<42;i++)for(let j=1;j<6;j++)circle(201+25*j*Math.cos(i*.15),163+25*j*Math.sin(i*.15),4,j%2?gold:cream)
  }else if(index===5){
    rect(0,0,400,600,ink);rect(167,85,67,150,cream);rect(125,210,150,302,cream)
    rect(125,301,150,112,red);text('汐風',200,356,53,cream)
    for(let i=0;i<17;i++)circle(i%2?65:336,50+31*i,7+i%9,'#8ecfdb')
  }else if(index===6){
    rect(39,175,322,222,navy);rect(135,140,130,46,navy);circle(200,282,97,cream);circle(200,282,77,blue);circle(175,255,24,cream)
  }else if(index===7){
    rect(0,0,400,600,ink);circle(200,300,162,cream);text('ゆ',200,286,247,red)
  }
  g.restore()
  g.save();g.translate(12,0);g.scale(.53,1.68)
  text(title,209,124,67,ink,387)
  text(subtitle,209,201,25,green,376)
  rect(24,237,366,3,red)
  text('SHIOKAZE    /    COAST LINE',209,272,24,red,378,700,'Georgia')
  g.restore()
}
export function railwayPrint(root:Group){
  const {draw,install}=paper()
  const posters=ads.map((_,i)=>draw(512,164,art=>trip(art,i)))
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
  const hands:((hour:number,speed:number)=>void)[]=[]
  const dial=(unit:string,max:number)=>draw(192,192,({g,circle,path,text})=>{
    g.scale(1,1.5)
    circle(200,200,199,navy);circle(200,200,182,cream)
    const count=max?40:60
    for(let i=0;i<=count;i++){
      const angle=max?(-.75+1.5*i/count)*Math.PI:i*Math.PI/30
      const point=(r:number)=>[200+r*Math.sin(angle),200-r*Math.cos(angle)]
      path(navy,[...point(172),...point(i%5?157:145)],i%5?3:6)
      if(i%5===0)text(String(max?i*max/count:i/5||12),point(117)[0],point(117)[1],30,navy)
    }
    text(unit,200,264,27,red)
  })
  const faces=[dial('km/h',80),dial('bar',8),dial('汐電',0)]
  const hand=(x:number,y:number,z:number,s:number,r:number,col:number,angle:(h:number,v:number)=>number)=>{
    const kit=joinery()
    kit.box([0,r*.39,0],.002,r*1.22,r*.093,0,col)
    const mesh=kit.build(root,'Instrument pointer')
    mesh.position.set(x*s,y,z);mesh.castShadow=false
    hands.push((h,v)=>{mesh.rotation.x=angle(h,v)*s})
  }
  const notice=draw(288,208,({rect,text,g})=>{
    rect(0,0,400,600,cream);rect(0,0,400,140,green)
    g.scale(1,2);text('お客様へのお願い',200,35,35,cream,368)
    text('車内は終日禁煙です',200,121,32,red)
    text('携帯電話はマナーモードに',200,182,26,navy)
    text('SHIOKAZE   /   乗車案内',200,254,22,green)
  })
  const lost=draw(288,208,({rect,text,g})=>{
    rect(0,0,400,600,cream);rect(0,0,400,140,navy)
    g.scale(1,2);text('お忘れ物のご案内',200,35,35,cream,368)
    text('降りる前にもう一度',200,121,31,green)
    text('お荷物をご確認ください',200,182,26,navy)
    text('汐風電鉄   /   LOST & FOUND',200,254,21,navy)
  })
  const sos=draw(192,60,({rect,text,g})=>{
    rect(0,0,400,600,red);g.scale(1,3);text('非常通報器',200,100,57,cream)
  })
  const priority=draw(320,96,({rect,text,g})=>{
    rect(0,0,400,600,'#23577a');g.scale(1,3.33);text('優先席',200,56,74,cream);text('PRIORITY  SEAT',200,132,32,cream)
  })
  for(const s of [-1,1]){
    const yaw=s*Math.PI/2
    const num=s>0?'307':'357'
    const number=draw(256,100,({text,g})=>{
      g.scale(1,2.5);text(num,200,117,202,'#fffbdf',373,700,'Georgia')
    })
    const board=draw(640,144,({rect,text,g})=>{
      rect(0,0,400,600,'#163f71');g.scale(1,4.42)
      text(s>0?'桜 海 終 着 駅':'環　島　観　光',200,48,64,'#fffbe9',370)
      text(s>0?'S A K U R A M I   T E R M I N U S':'I S L A N D   L O O P',200,105,22,cream,359)
    })
    board(11.838*s,1.765,-1.34,.78,.176,yaw)
    number(11.825*s,1.485,-1.34,.40,.16,yaw)
    number(10.367*s,3.04,-1.34+.999*s,.16,.067,-yaw)
    faces[2](10.366*s,3.052,-1.34-1.047*s,.19,.19,-yaw)
    hand(10.361,3.052,-1.34-1.047*s,s,.052,0x122f37,h=>h*Math.PI/6)
    hand(10.357,3.052,-1.34-1.047*s,s,.076,0xb53720,h=>h*2*Math.PI)
    for(const d of [-1,1]){
      ;(d===1?notice:lost)(10.369*s,1.702,-1.34+s*d*.714,.315,.225,-yaw)
      sos(.67*s,1.867,-1.34+d*1.112,.142,.044,d>0?Math.PI:0)
      priority(2.79*s,2.184,-1.34+d*1.168,.342,.102,d>0?Math.PI:0)
    }
    map(10.372*s,3.052,-1.34,1.88,.28,-yaw)
    for(const d of [-1,1]){
      logo(5.5*s,1.51,-1.34+1.258*d,.87,.15,d===1?0:Math.PI)
      number(7.9*s,1.5,-1.34+1.258*d,.285,.114,d===1?0:Math.PI)
      for(const x of [1.55,9.45])stripe(x*s,3.126,-1.34+d*1.113,.96,.064,d===1?Math.PI:0)
      for(const [i,x] of [3.43,8.33].entries())posters[i+(s===1?0:4)+(d===1?2:0)](x*s+d*.006,3,-1.34,.96,.305,d*Math.PI/2)
    }
  }
  // Keep the warning decals on their respective leaves throughout the slide.
  const leaves=[-1,1].map(dir=>{
    const sheet=paper(512)
    const sticker=sheet.draw(448,136,({rect,text,path,g})=>{
      rect(0,0,400,600,cream);rect(0,0,78,600,'#dd632f')
      g.scale(1,3.3)
      path(cream,[38,30,70,133,7,133])
      text('!',39,102,60,red)
      text('ドアにご注意',236,63,43,navy,298)
      text('指をはさまないように',236,125,25,red,297)
    })
    for(const s of [-1,1]){
      const x=(dir===s?1.55:9.45)*s
      sticker(x,1.78,-1.34+1.166,.236,.072,Math.PI)
    }
    return {...sheet.install(root,'乗降口'),dir}
  })
  const atlas=install(root,'汐電 • 沿線の旅')
  const ctx=(atlas.map.image as HTMLCanvasElement).getContext('2d')
  if(ctx){
    const realIds:PosterId[]=[
      'poster-island-loop','poster-lighthouse-port','poster-hanami-hill','poster-train-manners',
      'enamel-ramune','shop-shirasu-don','shop-matcha-dango','enamel-railway-pass',
    ]
    realIds.forEach((id,i)=>{
      const sx=(i%4)*512, sy=Math.floor(i/4)*164
      paintPosterIntoPaper(ctx,id,sx,sy,512,164,()=>{atlas.map.needsUpdate=true})
    })
  }
  return {...atlas,
    dispose(){for(const leaf of leaves)leaf.map.dispose()},
    update(h:number,v:number,slide:number,out:number){
      hands.forEach(fn=>fn(h,v))
      for(const l of leaves)l.mesh.position.set(l.dir*slide,0,out)
    }}

}
