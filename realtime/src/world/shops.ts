import {
  BufferAttribute, DoubleSide, MeshDepthMaterial, RGBADepthPacking,
  type Scene, type WebGLProgramParametersWithUniforms,
} from 'three'
import { gold, cream, red, navy, green, paper, seaside } from './paper'
import { windowDisplay } from './display'

export const shops=[
  ['汐見茶屋','煎　茶',green],['波音珈琲','珈　琲',navy],
  ['浜の食堂','海鮮丼',red],['菓匠　椿','和菓子','#9e4245'],
  ['花見庵','桜　餅','#af514d'],['海辺青果','蜜　柑','#b16721'],
  ['民芸あお','陶　器',navy],['港の台所','しらす',green],
  ['三日月堂','団　子','#784232'],['松風軒','蕎　麦',navy],
  ['あじさい','抹　茶',green],['岬書房','古　本','#85512b'],
  ['空と雲','手拭い','#206584'],['貝の小屋','工　芸','#98671e'],
  ['石段茶房','甘　味','#863448'],['坂の上','御　守','#9e3627'],
]

export function market() {
  const main=paper()
  const display=Array.from({length:8},(_,i)=>main.draw(512,264,p=>windowDisplay(p,i)))
  const signs=shops.map(([name,,color])=>main.draw(128,448,({rect,text,circle,g})=>{
    rect(0,0,400,600,color);rect(10,5,380,590,cream)
    rect(30,14,340,571,color);rect(36,18,328,564,cream)
    g.scale(1,.47)
    const s=name.replace('　','')
    const step=870/s.length
    ;[...s].forEach((char,i)=>text(char,200,80+step*(i+.5),Math.min(238,step*.89),color,250,700,'serif'))
    circle(200,1095,97,red);text('海',200,1095,130,cream)
  }))
  const menus=shops.map(([name,product,color],i)=>main.draw(128,220,({text,rect,circle,path})=>{
    const filled=i%3===1||i===8||i===15
    const bg=filled?color:cream,fg=filled?cream:color
    rect(0,0,400,600,bg)
    rect(8,12,384,576,fg)
    rect(18,20,364,560,bg)
    text(name,200,91,63,fg,330)
    circle(200,250,107,fg)
    if([0,1,10,14].includes(i)) {
      circle(253,248,36,bg);circle(253,248,23,fg)
      path(bg,[134,218,242,218,238,266,221,291,160,291,137,261])
      rect(125,298,147,12,bg)
      for(let j=0;j<3;j++)path(bg,[169+j*19,203,163+j*19,186,171+j*19,173],6)
    } else if([3,4,5,8].includes(i)) {
      path(bg,[145,322,253,183],6)
      for(let j=0;j<3;j++)circle(159+j*42,298-49*j,29,[gold,'#d37768','#49876e'][j])
    } else if([2,7,9].includes(i)) {
      path(bg,[115,227,285,227,267,272,242,292,158,292,132,272])
      rect(163,294,74,11,bg)
      path(bg,[182,216,288,175],6);path(bg,[190,219,292,188],5)
    } else text(product[0],200,252,144,bg,153,700,'serif')
    text(product,200,423,72,fg,337)
    text([6,11,12,15].includes(i)?'営 業 中':'￥'+(320+(i%5)*50),200,519,58,filled?gold:red)
  }))
  const adverts=['潮風の旅','春のお茶','汐見の夕べ','島さんぽ'].map((name,i)=>
    main.draw(256,384,p=>seaside(p,name,['By the Sea','Green Tea','Afterglow','Island Walk'][i],i%2===0)))
  const machines=[navy,red].map((col,i)=>main.draw(512,384,({g,rect,text})=>{
    g.scale(1,1.5)
    rect(0,0,400,400,'#cee4e9')
    rect(0,0,400,45,col)
    text(i?'浜辺のコーヒー':'潮風サイダー',200,22,24,cream)
    for(let j=0;j<3;j++){
      const y=146+j*113
      for(let k=0;k<8;k++){
        const x=21+47*k,color=[navy,'#cf4141','#ee913c',green,'#2685ac'][(j*2+k)%5]
        rect(x,y-84,27,64,color);rect(x-2,y-87,31,5,'#efeff3')
        rect(x+3,y-81,3,60,'#fff6');rect(x,y-69,27,24,cream)
        rect(x-2,y-23,31,4,'#829da4')
        rect(x-6,y-18,39,10,'#fbf7e7')
        text('¥'+(120+10*((j+k)%5)),x+13,y-13,9,navy,35)
        text(['潮','豆','橙','茶','水'][(j*2+k)%5],x+13,y-58,20,color)
        rect(x+3,y-7,21,9,j===2?red:'#206aaf')
        rect(x+5,y-6,17,2,'#ffffff99')
      }
      rect(2,y+6,396,8,'#3d546d')
    }
  }))
  const plate=main.draw(192,416,({rect,text})=>{
    rect(0,0,400,600,'#8e622e');rect(14,9,372,582,gold);rect(33,22,334,556,navy)
    ;[...'汐見神社'].forEach((v,i)=>text(v,200,100+i*134,125,cream,185,700,'serif'))
  })
  const grate=main.draw(196,432,({rect,circle})=>{
    rect(0,0,400,600,'#424c4e');rect(9,3,382,594,'#798287')
    for(let i=0;i<14;i++) {
      rect(42,18+i*41,316,27,'#2e3536')
      rect(42,45+i*41,316,4,'#9da7a9')
    }
    for(const x of [27,373])for(const y of [28,572])circle(x,y,11,'#4a5149')
  },0)
  const fan=main.draw(256,300,({rect,circle,path,g})=>{
    g.scale(1,1.5)
    rect(0,0,400,400,'#dbdbcb')
    circle(200,200,194,'#727d85');circle(200,200,177,'#394858')
    for(let i=0;i<6;i++){
      g.save();g.translate(200,200);g.rotate(i*Math.PI/3)
      path('#758088',[0,0,-55,-130,-18,-163,33,-90,12,0])
      g.restore()
    }
    circle(200,200,48,'#99a0a2')
    for(let i=-8;i<=8;i++){
      const len=Math.sqrt(167**2-(19*i)**2)
      path('#b6bec1',[200-len,200+i*19,200+len,200+i*19],6)
    }
    path('#afb8bb',[200,30,200,370],8)
  },0)
  const paint=main.draw(512,300,({rect,text,g})=>{
    rect(0,0,400,600,cream);rect(14,20,372,560,red);rect(19,30,362,540,cream)
    g.scale(1,2)
    text('海岸通り',200,103,66,navy)
    text('SEASIDE  STREET',200,185,34,navy,325)
    text('← 漁港　　 駅 →',200,239,27,red)
  },.17)
  display.push(main.draw(512,264,p=>windowDisplay(p,8)))
  return {draw:main.draw,display,signs,menus,adverts,machines,plate,grate,fan,paint,install:main.install}
}

// Continuous embroidered panels. The top row of vertices never moves away from its wood rail.
export function curtains(){
  const atlas=paper(1024)
  const panels=shops.map(([,product,col])=>atlas.draw(512,128,({rect,text,g,circle,path})=>{
    g.scale(.8,5)
    rect(0,0,500,120,col)
    for(let i=0;i<5;i++){
      const x=i*100+50
      rect(x-50,5,100,2,'#ffefc06e')
      rect(x-50,106,100,5,'#f5e7cbac')
      if(i===0||i===4){
        circle(x,56,29,cream);circle(x,56,26,col);circle(x,52,13,cream)
        path(cream,[x-20,66,x-10,63,x,66,x+10,63,x+19,66],3)
      }else text(product[i-1],x,57,62,cream,79,700,'serif')
      // Stitched bottom hem and a dye fold across the weft. Painted on the
      // same atlas so the highlights move with the individual cloth panels.
      const folds=g.createLinearGradient(x-50,0,x+50,0)
      folds.addColorStop(0,'#170c2940')
      folds.addColorStop(.28,'#fff6dd13')
      folds.addColorStop(.61,'#1b1e2c18')
      folds.addColorStop(.84,'#ffefd617')
      folds.addColorStop(1,'#140e2038')
      g.fillStyle=folds;g.fillRect(x-50,0,100,120)
      rect(x-50,10,100,2,'#0e16274a')
      for(let k=-42;k<44;k+=7)rect(x+k,112,4,.96,'#ffedd572')
    }
  }))
  function hang(index:number,i:number,place:[number,number,number],width:number,yaw:number) {
    const panel=panels[index](...place,width,.68,yaw,0,5,8)
    const uv=panel.getAttribute('uv')
    const info=new Float32Array(uv.count*4)
    const left=uv.getX(0)
    for(let k=0;k<uv.count;k++){
      const u=(k%6)/5,t=Math.floor(k/6)/8
      uv.setX(k,left+((2-i)+u)*(506/1024)/5)
      info.set([t,u,Math.sin(yaw),Math.cos(yaw)],4*k)
    }
    panel.setAttribute('sway',new BufferAttribute(info,4))
  }
  const time={value:0}
  function wind(s:WebGLProgramParametersWithUniforms){
    s.uniforms.uWind=time
    s.vertexShader='attribute vec4 sway; uniform float uWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float phase=.78*position.x+.52*position.z+uWind*1.48;
      float strong=.5+.5*sin(.38*position.z+uWind*.83);
      float fold=sin(sway.y*9.+sway.x*1.9+phase)*.014;
      float reach=sway.x*(.037+.075*strong+.039*sin(phase)+.022*sin(phase*2.2-.9*sway.x))+fold*sway.x;
      transformed.xz+=sway.zw*reach;
      transformed.y+=reach*reach*.79;
    `)
  }
  function install(scene:Scene) {
    const set=atlas.install(scene,'Nakamise • dyed cotton')
    set.material.side=DoubleSide
    set.material.onBeforeCompile=wind
    set.material.roughness=.98
    const depth=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide})
    depth.onBeforeCompile=wind
    set.mesh.customDepthMaterial=depth
    set.mesh.castShadow=true
    return {update(t:number,day:number) {
      time.value=t
      set.material.emissiveIntensity=.056+.276*(1-day)
    },dispose(){set.map.dispose();depth.dispose()}}
  }
  return {hang,install}
}
