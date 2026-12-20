import { MeshStandardMaterial, type Group } from 'three'
import { joinery } from './kit'
import { cream, gold, green, navy, paper, red, seaside, type Ink } from './paper'
import { blossomExpress } from './print'
import { paintPosterIntoPaper, type PosterId } from './posterLibrary.ts'

// Both end walls belong to the train transform. An open bellows lets the
// rider change cars while the platform doors are locked.
function routeMap({rect,text,path,circle}:Ink) {
  rect(0,0,400,600,cream)
  rect(0,0,400,142,green)
  text('海 岸 電 鉄   /   S E A S I D E   L I N E',200,77,94,cream,320)
  path(green,[35,309,365,309],38)
  ;['桜海終着駅','白砂松湾','望海灯台港','風鈴花見ヶ丘','浮波海境'].forEach((stop,i)=>{
    const x=36+i*82
    rect(x-7,218,14,177,i?green:red)
    rect(x-4.5,246,9,121,cream)
    circle(x,306,2.5,i?navy:red)
    text(stop,x,481,104,navy,60)
  })
}
function soda({rect,text,path,circle}:Ink) {
  rect(0,0,400,600,'#287b95')
  for(let i=0;i<28;i++)circle(185+190*Math.sin(i*5.3),274+159*Math.cos(i*7),22-i*.59,'#f8ffed59')
  circle(200,323,140,'#bce8cf')
  circle(298,391,57,gold);circle(293,395,52,'#ffeca9')
  path(navy,[129,441,129,282,177,211,177,129,224,129,224,211,271,282,271,441])
  rect(172,116,56,18,cream);rect(129,288,142,105,cream)
  text('潮',200,343,74,red)
  text('潮 風 サ イ ダ ー',200,66,41,cream,356)
  text('SHIO SODA',200,521,48,cream,336,700,'Georgia')
}

export function fitCarriages(train:Group) {
  const trim=joinery()
  const {draw,install}=paper(1024)
  const posters=[
    draw(256,384,blossomExpress),
    draw(256,384,p=>seaside(p,'海辺の休日','Along the coast')),
    draw(256,384,soda),
    draw(256,384,p=>seaside(p,'夕暮れの岬','The last crossing',true)),
  ]
  const map=draw(768,142,routeMap)
  const cab=draw(256,112,({rect,text})=>{
    rect(0,0,400,600,'#543b2a')
    text('乗 務 員 室',200,228,189,cream,338)
    text('CREW ONLY',200,426,112,'#ebc474',286)
  })
  const brass=0xc89f58,alum=0xd2d8cf,rubber=0x36434b,cedar=0x713c27
  const center=-6.025
  for(const side of [-1,1]){
    // The original exterior bellows is preserved. Scalloped inner lining on
    // both sides and across the top seals the opening around the bridge.
    trim.box([center,1.88,-.9+side*.406],.298,1.65,.095,0,rubber)
    for(let i=0;i<7;i++){
      const x=center+.035*(i-3)
      trim.box([x,1.88,-.9+side*.357],.017,1.55,.014,0,0x182227)
      if(side===1)trim.box([x,2.66,-.9],.017,.018,.708,0,0x1b2329)
    }
  }
  trim.box([center,2.687,-.9],.30,.05,.918,0,rubber)
  trim.box([center,1.104,-.9],.404,.012,.70,0,0x858f8a)
  for(let i=-7;i<=7;i++)trim.box([center+.025*i,1.111,-.9],.005,.002,.681,0,0x485452)
  for(const [i,[x,cabX,side]] of [[-5.84,-.24,1],[-6.21,-11.86,-1]].entries()) {
    const yaw=side*Math.PI/2
    const arch=x+side*.007
    for(const [j,sign] of [-1,1].entries()){
      const z=-.9+sign*.566
      trim.box([arch,1.882,-.9+sign*.367],.021,1.536,.028,0,alum)
      trim.box([x+side*.001,1.883,-.9+sign*.396],.011,1.54,.015,0,cedar)
      trim.box([arch,2.275,z],.021,.466,.304,0,cedar)
      trim.box([x+side*.018,2.275,z],.004,.445,.285,0,brass)
      posters[i*2+j](x+side*.022,2.275,z,.264,.421,yaw)
      const grabZ=-.9+sign*.462
      for(const y of [1.497,1.874])trim.rod([x,y,grabZ],[x+side*.066,y,grabZ],.016,brass)
      trim.rod([x+side*.066,1.497,grabZ],[x+side*.066,1.874,grabZ],.013,alum)
    }
    trim.box([arch,2.652,-.9],.021,.023,.751,0,alum)
    trim.box([arch,2.76,-.9],.02,.176,.904,0,cedar)
    map(x+side*.019,2.76,-.9,.878,.15,yaw)
    trim.box([x+side*.032,1.108,-.9],.035,.006,.70,0,brass)
    const number=draw(240,100,({rect,text})=>{
      rect(0,0,400,600,green)
      text((i+1)+' 号車  ・  '+(i?'355':'305'),200,305,223,cream,344)
    })
    number(x+side*.014,2.76,-.9+side*.578,.224,.089,yaw)
    map(cabX-side*.033,2.76,-.9,.878,.15,-yaw)
    cab(cabX-side*.03,1.697,-.90,.24,.096,-yaw)
    for(const z of [-.722,-1.078])trim.box([cabX-side*.028,1.49,z],.008,.76,.023,0,0x59372b)
    const axis=i?-9.13:-2.97
    for(const s of [1,-1]){
      // Slim metal racks follow the window cornice. Keep the centre aisle clear.
      const z=-.9+s*.603
      for(let j=-2;j<=2;j++){
        const v=z+s*j*.045
        trim.rod([axis-1.525,2.683,v],[axis+1.525,2.683,v],.008,j===-2?brass:alum)
      }
      for(let j=-1;j<=1;j++){
        const a=axis+1.505*j
        trim.rod([a,2.684,z-s*.091],[a,2.684,z+s*.141],.008,alum)
        trim.rod([a,2.684,z-s*.091],[a,2.846,z+s*.109],.011,alum)
      }
    }
  }
  const alloy=new MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.42})
  alloy.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.31,.218,.126);')
  }
  const fittings=trim.build(train,'305 + 355 • vestibule & luggage racks',alloy)
  fittings.castShadow=false
  const atlas=install(train,'Carriage maps and seasonal posters')
  const ctx=(atlas.map.image as HTMLCanvasElement).getContext('2d')
  if(ctx){
    const realIds:PosterId[]=['poster-island-loop','poster-lighthouse-port','enamel-ramune','poster-hanami-hill']
    realIds.forEach((id,i)=>{
      paintPosterIntoPaper(ctx,id,i*256,0,256,384,()=>{atlas.map.needsUpdate=true})
    })
  }
  return {
    update(day:number){
      atlas.material.emissiveIntensity=.25+.44*(1-day)
    },
    dispose:()=>atlas.map.dispose(),
  }
}
