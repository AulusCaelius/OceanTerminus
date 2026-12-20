import { randomStream } from './field'
import {
  CanvasTexture, CircleGeometry, Mesh, MeshStandardMaterial, SRGBColorSpace, type Scene
} from 'three'
import { paper, ink, navy, red, gold, cream, green, seaside, type Ink } from './paper'
import { buildFramedSign, paintPosterIntoPaper } from './posterLibrary.ts'

export function timetable({rect,text,path,circle}:Ink,holiday=false) {
  const band=holiday?red:green
  rect(0,0,400,600,'#f5efd9');rect(0,0,400,70,band)
  text('桜海終着駅　発車時刻表',200,27,27,cream)
  text('SAKURAMI TERMINUS    /    DEPARTURES',200,53,14,cream)
  text(holiday?'土曜・休日　　海岸線 上り':'平 日　　　海岸線 上り',195,100,22,band)
  rect(18,123,362,405,band)
  for(let j=0;j<14;j++){
    const y=126+j*28.5
    rect(77,y,300,27,j%2===0?'#d2dfd7':cream)
    text(String(j+6),48,y+14,19,cream)
    text(j%3===0?'03    19    35    51    58':holiday?'08    23    38    53':'05    20    35    50',222,y+14,19,navy,278,500)
  }
  path(band,[35,555,365,555],4)
  ;['桜海終着駅','白砂松湾','望海灯台港','風鈴花見ヶ丘','浮波海境'].forEach((v,i)=>{
    circle(42+i*79,555,9,band);circle(42+i*79,555,5,cream)
    text(v,42+i*79,578,14,navy)
  })
}

function stationClock(scene:Scene) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')!,{circle,text}=ink(ctx)
  const face=new CanvasTexture(canvas)
  face.colorSpace=SRGBColorSpace;face.anisotropy=4
  const finish=new MeshStandardMaterial({map:face,roughness:.39,emissiveMap:face,emissive:0xffffff,emissiveIntensity:.06})
  const mesh=new Mesh(new CircleGeometry(.365,64),finish)
  mesh.rotation.y=Math.PI
  mesh.position.set(3.25,2.55,3.584)
  mesh.receiveShadow=true
  mesh.name='Ocean Railway • station clock'
  scene.add(mesh)
  let last=-1
  return {
    update(hour:number,day:number) {
      finish.emissiveIntensity=.055+.57*(1-day)
      const minute=Math.round(hour*60)
      if(minute===last) return
      last=minute
      ctx.save()
      ctx.translate(256,256)
      circle(0,0,380,'#fcf1d7');circle(0,0,246,navy);circle(0,0,242,cream)
      for(let i=0;i<60;i++){
        const a=i*Math.PI/30
        ctx.save();ctx.rotate(a);ctx.fillStyle=navy
        if(i%5===0)ctx.fillRect(-5,-241,10,23)
        else ctx.fillRect(-1.5,-242,3,11)
        ctx.restore()
        if(i%5===0)text(String(i/5||12),Math.sin(a)*185,-Math.cos(a)*185,41,navy,72,600,'Georgia')
      }
      text('汐 風 電 鉄',0,-102,17,navy)
      text('SHIOKAZE',0,125,13,navy)
      const hand=(angle:number,length:number,width:number,color:string)=>{
        ctx.save();ctx.rotate(angle)
        ctx.fillStyle=color;ctx.fillRect(-width/2,-length,width,length+37);ctx.restore()
      }
      hand(minute*Math.PI/360,136,16,navy)
      hand(minute*Math.PI/30,206,9,navy)
      circle(0,0,17,'#ac782c');circle(0,0,8,gold)
      const glass=ctx.createLinearGradient(-200,-200,240,200)
      glass.addColorStop(0,'#cfebff00');glass.addColorStop(.39,'#cff1ff49');glass.addColorStop(.4,'#cfebff13')
      glass.addColorStop(1,'#4e6a960d')
      ctx.fillStyle=glass;ctx.fillRect(-256,-256,512,512)
      ctx.restore()
      face.needsUpdate=true
    },
    dispose:()=>face.dispose()
  }
}

export function printStation(scene:Scene) {
  const clock=stationClock(scene)
  const {draw,install}=paper()
  const schedule=draw(512,896,pen=>timetable(pen))
  schedule(-1.42,1.592,3.811,.436,.776)
  schedule(-10.49,1.7,3.985,.59,.91)
  schedule(3.09,1.158,3.932,.21,.316)
  draw(512,896,pen=>timetable(pen,true))(2.83,1.158,3.932,.21,.316)
  draw(512,896,({rect,text,circle,path})=>{
    rect(0,0,400,600,'#8dcedb')
    path('#fbefd6',[45,245,122,135,203,89,299,125,373,251,345,390,264,486,173,498,105,451,45,339])
    path('#76a377',[73,206,197,109,279,136,340,219,294,338,145,365,78,300])
    path('#fbefd6',[196,578,202,460,257,402],20)
    path('#f6d59c',[0,457,142,441,277,426,390,467],22)
    path(red,[193,451,182,330,211,268,205,205,184,175],6)
    for(const [i,[x,y]] of [[196,451],[184,346],[207,268],[183,175],[303,388]].entries()){
      circle(x,y,16,red)
      text(String(i+1),x,y,19,cream)
      const tx=x>240?x-70:x+73
      rect(tx-52,y-15,104,31,cream)
      text(['現在地','商店街','鳥居','神社','漁港'][i],tx,y,19,navy)
    }
    rect(0,0,400,65,navy);text('島 内 散 策 マ ッ プ',200,32,32,cream)
    rect(0,530,400,70,cream); text('桜海終着駅  →  仲見世通り  →  神社',200,561,19,navy)
  })(-9.81,1.7,3.985,.59,.91)
  draw(512,896,p=>seaside(p,'潮 風 サ イ ダ ー','Shio Soda'))(-5.079,1.56,4.23,.57,1.23,Math.PI/2)

  draw(512,768,({text,rect,path,circle})=>{
    const chalk='#f2ecd5'
    rect(0,0,400,600,'#223e3a')
    text('珈 琲　潮 騒',200,77,43,chalk)
    path(gold,[40,120,360,120],3)
    const rows=['海風ブレンド　 450','アイスラテ　　 520','桜のソーダ　　 550','プリン　　　 　380']
    rows.forEach((v,j)=>text(v,200,171+j*57,29,chalk,315))
    circle(255,447,32,chalk);circle(255,447,24,'#223e3a')
    rect(134,430,121,52,chalk);circle(194,461,57,chalk)
    path(chalk,[106,513,273,513],7)
    text('Open  8 — 18',200,555,27,gold)
  })(6.42,1.10,3.610,.366,.643)
  draw(512,768,p=>seaside(p,'春、島へ。','To the island',true))(-5.46,1.24,3.864,.44,.24)
  const canColours=['#116faf','#38875a','#ed873b','#ca443c','#e7b83f','#4699a7']
  const cans=canColours.map((color,i)=>draw(110,172,({text,rect})=>{
    rect(0,0,400,600,color)
    text(['潮','茶','橙','豆','檸','水'][i],200,220,270,cream)
    text(['SODA','TEA','MIKAN','COFFEE','LEMON','WATER'][i],200,447,74,cream,370)
  }))
  for(let r=0;r<3;r++) for(let i=0;i<8;i++){
    cans[(i+2*r)%6](-6.06+i*.117,1.68+.20*r,3.896,.042,.074)
  }
  draw(320,128,({rect,text})=>{
    rect(0,0,400,600,'#f8f8ec')
    text('潮 風 サ イ ダ ー    /    SHIO SODA',200,302,253,'#005287',370)
  })(-5.65,2.33,3.865,.68,.077)
  for (const [i,x] of [-4.64,-4.22].entries()){
    draw(224,116,({rect,text})=>{
      rect(0,0,400,600,i===0?'#1c659f':red)
      text(i===0?'カン・ビン':'もえるごみ',200,220,147,cream,354)
      text(i===0?'CANS + BOTTLES':'BURNABLE',200,431,83,cream,296)
    })(x,1.1,4.006,.275,.162)
  }
  draw(224,208,({rect,text})=>{
    rect(0,0,400,600,cream);rect(0,0,400,156,red)
    text('取 集 時 刻',200,83,75,cream,315)
    text('10 : 15',200,268,112,navy)
    text('15 : 30',200,471,112,navy)
  })(3.64,1.21,3.644,.09,.082)
  // A front-facing indicator is visible to passengers looking down at their boarding point.
  const marker=draw(352,144,({rect,text,path})=>{
    rect(0,0,400,600,green)
    text('乗 車 口',167,198,184,cream,236)
    text('BOARD HERE',166,417,133,cream,225)
    path(cream,[335,91,295,298,322,298,322,481,347,481,347,298,373,298])
  })
  ;[-9.45,-1.55,1.55,9.45].forEach(x=>marker(x,.604,.78,.48,.158,0,-Math.PI/2))
  const atlas=install(scene,'Station • timetables and posters')
  const ctx=(atlas.map.image as HTMLCanvasElement).getContext('2d')
  if(ctx){
    // Replace '潮風サイダー' (slot 3: 1536,0,512,896) and '春、島へ。' (slot 5: 512,896,512,768).
    paintPosterIntoPaper(ctx,'enamel-ramune',1536,0,512,896,()=>{atlas.map.needsUpdate=true})
    paintPosterIntoPaper(ctx,'poster-island-loop',512,896,512,768,()=>{atlas.map.needsUpdate=true})
  }
  const yellowLineSign=buildFramedSign({id:'safety-yellow-line',style:'enamel',width:0.74})
  yellowLineSign.group.position.set(1.65,1.56,3.58)
  yellowLineSign.group.rotation.y=Math.PI
  scene.add(yellowLineSign.group)
  return {
    update(hour:number,day:number) {
      clock.update(hour,day)
      atlas.material.emissiveIntensity=.064+.26*(1-day)
    },
    dispose:()=>{yellowLineSign.dispose();atlas.map.dispose();clock.dispose()}
  }
}

export function blossomExpress({rect,text,circle,path}:Ink) {
  const random=randomStream(41)
  rect(0,0,400,600,'#fbe3c7')
  circle(197,287,161,'#ea8c73')
  path('#73989b',[0,280,76,252,135,299,189,306,302,268,400,278,400,395,0,395])
  rect(0,331,400,132,'#2e7b86')
  for(let i=0;i<19;i++)rect(random()*400,333+random()*94,random()*62,1+random()*3,'#bde1db')
  path(navy,[0,394,400,432,400,464,0,464])
  rect(162,287,247,110,green)
  rect(161,287,250,62,cream)
  rect(154,282,250,9,navy)
  rect(161,357,239,4,gold)
  for(let i=0;i<7;i++)rect(169+i*36,299,27,42,navy)
  for(let i=0;i<2;i++)circle(190+i*164,402,12,navy)
  path(navy,[-15,26,63,139,140,186,208,183],11)
  path(navy,[14,62,36,178,82,235],8)
  for(let i=0;i<138;i++){
    const angle=random()*Math.PI*2,r=random()**.45
    const x=61+151*r*Math.cos(angle),y=174+60*r*Math.sin(angle)+x*.15
    circle(x,y,2+random()*14,['#c3544c','#fb9c99','#ffccb3','#fff3db'][i%4])
  }
  for(let i=0;i<32;i++)circle(248*random(),215+random()*158,1.6+random()*2.8,'#ffd0ba')
  text('桜 と 海 の 春',220,64,45,navy,323)
  text('SPRING BY THE SEA',200,500,29,navy,344,700,'Georgia')
  rect(34,528,332,2,red)
  text('汐 風 電 鉄  ・  春 の 一 日 乗 車 券',200,555,16,green,340)
}
