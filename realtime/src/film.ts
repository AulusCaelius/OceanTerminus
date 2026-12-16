import { MathUtils, type PerspectiveCamera } from 'three'
import { interpolate, type Point, type View } from './cameras'
import { cycleLength, service } from './world/rail'

function lens(eye:Point,aim:Point,fov:number):View {
  return {id:'film',name:'',jp:'',eye,aim,fov}
}
type Shot=[number,string,View,View,boolean?]
const first=lens([13.8,3.08,-10.1],[-.38,2.58,.31],34)
// Shot boundaries follow the 77 s shuttle cycle. In the tracking shots the dolly rides with the train.
export const film:Shot[]=[
  [0,'海边站台',first,lens([10.9,2.15,-9.22],[.99,2.85,1.31],36)],
  [7,'木造站房',lens([4.38,2.17,.59],[2.81,2.64,3.88],56),lens([3.09,2.05,.4],[1.83,2.78,3.95],65)],
  [11,'候车厅',lens([1.47,2.34,7.17],[1.22,2.12,4.10],70),lens([1.28,2.32,4.81],[.29,2.00,.2],59)],
  [16,'发车铃',lens([1.92,1.74,1.57],[-1.2,1.97,-.49],57),lens([2.89,2.13,1.2],[-1.82,1.88,-.49],53)],
  [21,'出发',lens([3.25,1.35,-5.18],[-1.68,1.99,-.96],45),lens([1.04,2.64,-6.84],[-11,2.49,-.7],49)],
  [29,'海风',lens([10.41,2.23,1.07],[16.28,1.39,-.96],53),lens([11.98,1.72,.62],[16.62,1.37,-1.42],51)],
  [35,'樱树下',lens([9.66,1.85,3.2],[6,3.11,2.54],67),lens([8.61,2.21,2.83],[5.9,2.99,2.47],66)],
  [41,'沿街而上',lens([-1.75,4.69,27.10],[-3.4,6.3,32.2],63),lens([-3.43,6.22,34.5],[-4.3,7.82,39.6],63)],
  [48,'半岛',lens([79,66,-92],[-13.5,3.8,49],39),lens([51,52,-86],[-8,4,50],42)],
  [53,'车窗',lens([-.98,2.39,-.85],[-4.2,2.12,-.94],75),lens([-2.63,2.24,-.85],[-4.35,2.04,-2.18],71),true],
  [58,'归途',lens([16,6.71,-15],[-5,2.3,-1],29),lens([7,3.91,-13],[-5.34,2.45,-.84],34),true],
  [62,'进站',lens([8.55,1.98,-5.33],[-2.37,1.76,-.59],35),lens([4.12,1.63,-4.21],[-.8,1.99,-.69],43),true],
  [69,'终着站',lens([16.78,3.81,-11.43],[-1.37,2.39,.32],33),first],
]
const dolly=new Map(film.map(([at,,a,b])=>[at,[structuredClone(a),structuredClone(b)]]))

export function filmFrame(camera:PerspectiveCamera,seconds:number) {
  const t=MathUtils.euclideanModulo(seconds,cycleLength)
  let index=0
  for(let i=1;i<film.length;i++)if(t>=film[i][0])index=i
  const [at,name,a,b,moving]=film[index]
  const u=(t-at)/((film[index+1]?.[0]??cycleLength)-at)
  const eased=.59*u+.41*u*u*(3-2*u)
  const [from,to]=dolly.get(at)!
  if(moving){
    const x=service(t+5).x
    from.eye[0]=a.eye[0]+x;to.eye[0]=b.eye[0]+x
    from.aim[0]=a.aim[0]+x;to.aim[0]=b.aim[0]+x
  }
  interpolate(camera,from,to,eased)
  return {index,name,t}
}
