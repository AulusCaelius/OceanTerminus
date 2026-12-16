import { randomStream } from './field'
import { cream, gold, green, navy, red, type Ink } from './paper'

// The illuminated section behind the timber rails spans pixels 109–272.
// Lettering, product scale, shelf heights and layouts follow each shop type.
export const cases=[0,1,2,3,3,4,5,2,3,8,0,7,6,5,3,6]
export function windowDisplay({g,rect,path,circle,text}:Ink,type:number) {
  const random=randomStream(1902+type*39)
  const goods=['#efd198','#c65433','#c3b16a','#244649','#608871','#a14c30','#275d6b',cream]
  const choose=()=>goods[Math.floor(random()*goods.length)]
  const timber='#724129',dark='#412b2b'
  const titles=['新 茶','COFFEE','旬 の 魚','季 節 菓 子','み か ん','器 と 暮 ら し','手 し ご と','古 書']
  g.scale(.5,1.5)
  rect(0,0,800,400,dark)
  const shade=g.createLinearGradient(0,55,0,308)
  shade.addColorStop(0,'#7f4425');shade.addColorStop(.52,type===7?'#b97a50':'#ffd699');shade.addColorStop(1,'#85472d')
  g.fillStyle=shade;g.fillRect(0,0,800,300)
  for(let i=0;i<19;i++)rect(i*44,33,4,280,'#57302c52')
  rect(0,0,800,82,'#542c1c')
  for(let i=0;i<6;i++){
    const x=41+142*i
    rect(x,0,4,120,dark);circle(x,118,25,'#ffd778');circle(x,120,19,'#fff6cc')
    path(timber,[x-34,116,x-20,91,x+20,91,x+34,116])
  }
  function shelf(y:number){
    rect(0,y,800,11,dark);rect(0,y,800,6,'#9b542a');rect(0,y,800,2,'#e9bc80')
  }
  function placard(x:number,y:number,w:number,h:number,label:string,bg=green) {
    rect(x-w*.5-3,y-h/2-3,w+6,h+6,timber)
    rect(x-w*.5,y-h/2,w,h,bg)
    text(label,x,y+1,h*.57,cream,w-14)
  }
  function jar(x:number,y:number,h:number,r:number,c:string,colour:string){
    rect(x-r,y-h,2*r,h,c)
    rect(x-r-1,y-h-4,2*r+2,6,colour)
    rect(x-r,y-h*.76,2*r,.41*h,cream)
    rect(x-r+4,y-h*.61,r*2-8,.08*h,colour)
    rect(x-r+3,y-h+1,r*.4,h-5,'#ffffff45')
  }
  if(type===0||type===1){
    const tea=type===0
    for(let j=0;j<2;j++){
      const y=204+j*70
      for(let i=0;i<17;i++){
        if(i>=6&&i<=10)continue
        const x=25+i*47
        const c=tea?[green,'#a58a27',red][(4*i+j)%3]:['#8b4526',navy,'#cfa563'][(i%4)%3]
        jar(x,y,33+Math.floor(random()*22),17,c,tea?gold:'#703323')
      }
      shelf(y)
    }
    placard(400,165,208,57,titles[type],tea?green:dark)
    rect(273,201,257,77,timber)
    for(let i=0;i<4;i++){
      const x=313+i*59,y=241+(i%2)*12
      if(!tea) {circle(x+20,y-19,10,cream);circle(x+20,y-19,6,timber)}
      path(tea?'#c6d390':cream,[x-21,y-33,x+21,y-33,x+17,y-5,x+9,y,x-9,y,x-17,y-5])
      rect(x-20,y-33,40,5,tea?'#506219':'#784837')
      rect(x-29,y+2,58,4,'#e5ba91')
    }
  }else if(type===2||type===8){
    const noodle=type===8
    const menu=noodle?['ざる','天ぷら','かけ','月見','冷やし','つけ麺','山菜','とろろ','きつね']:['あじ','しらす','特選','鯛','刺身','定食','大漁','いか','まぐろ']
    rect(56,136,686,66,'#4c372b')
    for(let i=0;i<9;i++){
      const x=62+i*75
      rect(x,141,68,56,cream)
      text(menu[i],x+34,157,18,navy,60)
      text('¥'+(380+i*50),x+34,183,14,red)
    }
    for(const x of [13,787]){
      circle(x,166,37,red);rect(x-27,130,54,9,dark);rect(x-27,197,54,10,dark)
      text(noodle?'麺':'魚',x,167,39,cream)
    }
    for(let i=0;i<8;i++){
      const x=49+100*i
      path(i%2?navy:red,[x-43,237,x+43,237,x+20,273,x-20,273])
      rect(x-38,243,76,5,cream)
      circle(x,232,23,'#fdf4ce')
      if(noodle){
        for(let j=0;j<4;j++){
          const y=214+5*j
          path('#c39253',[x-31,y,x-19,y-6,x+4,y+2,x+21,y-4,x+31,y],4)
        }
        circle(x-5,210,10,cream);circle(x-5,210,6,'#f6a432')
        path(dark,[x+8,220,x+42,188,x+13,221])
      }else for(let k=0;k<4;k++){
        const u=x-33+k*16
        path(k%2?'#d75639':'#f2885e',[u,219,u+19,217,u+23,234,u+4,235])
        rect(u+8,221,3,14,'#fcc895')
      }
      path(green,[x+18,218,x+23,197,x+34,221])
    }
  }else if(type===3 || type===4){
    const fruit=type===4
    for(let j=0;j<2;j++){
      const y=200+j*72
      for(let i=0;i<5;i++){
        const x=12+i*159
        rect(x,y-36,136,34,fruit?'#ba7b41':'#5b3729')
        for(let k=0;k<6;k++)circle(x+14+k*22,y-46,13,fruit?'#d97416':[cream,'#ca6173','#668543'][i%3])
        for(let k=0;k<6;k++){
          const u=x+14+k*22
          const tone=fruit?['#ffad2c','#f4871f','#ffca23'][k%3]:['#ec9d8f',cream,'#91ac6f'][(k+j)%3]
          circle(u,y-27,13,tone)
          circle(u-4,y-31,3,'#fff4b78c')
          if(fruit)path(green,[u,y-37,u+7,y-45,u+16,y-42,u+6,y-37])
        }
        rect(x,y-16,136,16,fruit?'#e7b673':'#841e1e')
        rect(x+2,y-15,132,3,'#ffddb3')
        if(i%2===0)placard(x+70,y-24,64,21,fruit?'甘 い':'手 作 り',red)
      }
      shelf(y)
    }
  }else {
    for(let j=0;j<3;j++){
      const y=165+j*53
      for(let x=5;x<785;){
        const c=choose()
        if(type===5){
          const r=18+random()*13
          const n=1+Math.floor(random()*3)
          for(let i=0;i<n;i++){
            const v=y-9*i
            path(c,[x,v-22,x+2*r,v-22,x+r*1.65,v-7,x+r*1.38,v,x+r*.62,v,x+r*.35,v-7])
            rect(x+2,v-22,2*r-4,3,cream)
            rect(x+8,v-16,2*r-16,3,navy)
          }
          x+=2*r+4
        }else if(type===6){
          const w=44+random()*34
          for(let m=0;m<3;m++){
            const y0=y-14*(m+1)
            rect(x,y0,w,12,choose())
            rect(x+w*.45,y0,12,12,cream)
          }
          x+=w+6
        }else{
          const h=24+random()*20,w=6+random()*15
          rect(x,y-h,w,h,c);rect(x+3,y-h+4,2,h-12,gold)
          rect(x+2,y-9,w-4,5,cream)
          x+=w+2
        }
      }
      shelf(y)
    }
    placard(590,175,138,41,titles[type],type===7?timber:navy)
  }
  shelf(275)
  for(let i=0;i<40;i++)rect(i*20,311,2,89,'#301e22')
  for(let i=0;i<8;i++)rect(i*100,0,7,327,'#503325')
  path('#96cbdb2c',[0,81,204,117,120,278,0,312])
  path('#ffefdc29',[450,0,559,0,419,287,347,278])
  rect(0,0,800,400,'#10294417')
}
