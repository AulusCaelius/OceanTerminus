import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

export const SEED=54201
export function randomStream(seed=SEED) {
  let n=seed>>>0
  return () => {
    n = Math.imul(1664525,n)+1013904223 >>> 0
    return n / 4294967296
  }
}

/** Four tileable fields used for fine aggregate, stains, grain, and pits. Linear data, not colour. */
export function makePatina() {
  const size=512, count=size*size
  const data=new Uint8Array(count*4), rand=randomStream(76)
  const noise=new Float32Array(count)
  for(let i=0;i<count;i++) noise[i]=rand()
  const ease=(x:number)=>x*x*(3-2*x)
  function value(x:number,y:number,w:number,h=w) {
    const u=x*w, v=y*h, ix=Math.floor(u), iy=Math.floor(v)
    const a=ix&(w-1), b=(ix+1)&(w-1), c=(iy&(h-1))*size, d=((iy+1)&(h-1))*size
    const fx=ease(u-ix),fy=ease(v-iy)
    return (noise[c+a]*(1-fx)+noise[c+b]*fx)*(1-fy)+(noise[d+a]*(1-fx)+noise[d+b]*fx)*fy
  }
  for(let i=0;i<count;i++) {
    const x=(i%size)/size,y=Math.floor(i/size)/size
    const mid=value(x,y,32)
    const clouds=value(x,y,4)*.49+value(x,y,8)*.265+value(x,y,16)*.135+mid*.07+value(x,y,64)*.04
    const p=y+.025*value(x,y,4,16)+.006*value(x,y,8,32)
    const rings=.5+.5*Math.sin(p*2*Math.PI*42+value(x,p,4,8)*5.3)
    const timber=.44*value(x,p,8,128)+.2*rings+.23*value(x,p,16,256)+.13*value(x,p,4,32)
    data[i*4]=255*(.62*noise[i]+.25*value(x,y,128)+.13*mid)
    data[i*4+1]=255*clouds
    data[i*4+2]=255*timber
    data[i*4+3]=255*(.6*value(x,y,128)+.4*value(x,y,256))
  }
  const map=new DataTexture(data,size,size,RGBAFormat)
  map.wrapS=map.wrapT=RepeatWrapping
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

// A tileable field of compound leaves. Lightness encodes the distance from leaf to canopy.
export function leafLitter(){
  const sheet=document.createElement('canvas')
  const size=512,rnd=randomStream(193)
  sheet.width=sheet.height=size
  const g=sheet.getContext('2d')!
  g.fillStyle='#48484a';g.fillRect(0,0,size,size)
  function leaf(x:number,y:number,angle:number,value:number){
    const w=6+rnd()*7,h=w*(.31+.31*rnd())
    const grey=(v:number)=>'rgb('+v+' '+v+' '+v+')'
    g.save();g.translate(x,y);g.rotate(angle)
    g.fillStyle=grey(value*.86);g.beginPath()
    g.ellipse(1,2,w,h,0,0,Math.PI*2);g.fill()
    g.fillStyle=grey(value);g.beginPath()
    g.ellipse(0,0,w,h,0,0,Math.PI*2);g.fill()
    g.fillStyle=grey(value*1.12);g.beginPath()
    g.ellipse(0,0,w,h,0,0,Math.PI);g.fill();g.restore()
  }
  for(let j=0;j<520;j++){
    const x=rnd()*size,y=rnd()*size
    const angle=rnd()*6.283,tone=86+rnd()*89
    for(let i=0;i<7;i++){
      const a=angle+Math.PI*i*.78
      const u=(x+14*Math.cos(a)+size)%size,v=(y+14*Math.sin(a)+size)%size
      const value=tone+rnd()*60
      leaf(u,v,a,value)
      if(u<17||u>size-17)leaf(u+(u<17?size:-size),v,a,value)
      if(v<17||v>size-17)leaf(u,v+(v<17?size:-size),a,value)
    }
  }
  const data=new Uint8Array(g.getImageData(0,0,size,size).data.buffer)
  const map=new DataTexture(data,size,size,RGBAFormat)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true
  return map
}
