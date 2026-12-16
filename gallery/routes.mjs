// Camera coordinates in metres, with the sea at the bottom of the chart.
const $=s=>document.querySelector(s)
const X=x=>+(554+x*5).toFixed(2), Y=z=>+(650-z*5).toFixed(2)
const stamp=(x,z)=>'translate('+X(x)+' '+Y(z)+')'
const line=p=>'M'+p.map(([x,z])=>X(x)+' '+Y(z)).join('L')
const paths={
  loop:{title:'神社折返',dye:'#af432b',wash:'#f8e6db',start:2,
    brief:'由站台东侧绕到山脚，沿仲见世通登高。在神社前折返，从站房西侧回到站台。',
    stops:[
      ['站台黄线','背向海面，沿站台向轨道尽头走。在站房东侧转进小巷，绕到车站背面。'],
      ['山脚鸟居','从广场的绿色鸟居穿过，沿石板路拾级而上。'],
      ['商店街','两侧的蓝色暖帘和灯笼下摆着陶器、茶罐与饮料。顺着街巷的弧度继续上山。'],
      ['朱红鸟居','走过坡顶的红色鸟居。面对石墙左转，沿墙上行。到尽头再连续右转两次。'],
      ['神社眺望台','从樱树旁回望，两排屋脊之间一路通向蓝海。下山后经过站房西侧的小巷回到站台。'],
    ]},
  coast:{title:'渔港灯塔',dye:'#105d94',wash:'#ddebf3',start:1,
    brief:'穿过候车厅，先逛东港渔摊。沿原路折回广场，越过西港，再从林间的土路登塔下平台。',
    stops:[
      ['检票口','从站房木门进入候车厅，经检票口走到广场。走出检票口，面朝山地左转，沿海往东。'],
      ['东港泊位','穿过轻卡和蓝色鱼箱之间的空隙，到渔船旁的红白摊棚。掉头沿海走回广场。'],
      ['西港岔路','沿站房背面继续西行。在进公园的木坡前转向山里，寻找灯塔路牌。'],
      ['林间小径','穿过住宅之间的坡道，循着碎石土路上山。树冠后面露出的白塔就是终点。'],
      ['白色灯塔','在塔脚回望走过的山径。此路线止于塔下平台，回站可原路下山或按 R。'],
    ]},
  park:{title:'海滨夜行',dye:'#745093',wash:'#eee6f4',start:4,
    brief:'晚八点半从亮灯的站房出发，经西港进入临海公园。顺着灯光走到步道尽头，再回到渔港。',
    stops:[
      ['夜间候车厅','背向电车，穿过木门和发光的检票口。出站面朝山地右转，沿站房外墙往西走。'],
      ['海边木坡','经过西港的摊位与木箱，走上低矮的木坡。沿栏杆与路灯的方向前进。'],
      ['临海栏杆','转向海面，亮着车灯的电车沿水上轨道往返。列车每 77 秒完成一趟。'],
      ['路灯下的长椅','从长椅的外侧沿弯道前进。灯光会照亮路面和椅脚。'],
      ['步道尽头','沿灯光折返西港，路过鱼箱与民居后可见候车厅。此段记录止于西港。'],
    ]},
}
// Looking inland (+Z), the camera's right axis is -X. Mirror the traced plan,
// keeping lettering and markers upright. Small-screen callouts stay tethered to
// their actual sample; the route, house footprints and distances never move.
const offsets={
  loop:[[-91,0],[33,-34],[0,0],[-72,6],[25,-8]],
  coast:[[0,0],[23,-18],[0,-13],[0,0],[-8,13]],
  park:[[0,0],[-49,-14],[8,-4],[26,-60],[0,0]],
}
const ink=['#e4edcb','#d6e7be','#c8e0b1','#b9d8a8','#afd0a1','#9dc99b','#91bf93','#82b58b','#75ab88']
const trees=['#629e7c','#78ae78','#5f9874','#89b779','#a5c679']
const roofs=['#637e86','#58717d','#6c948f','#887f78','#7197a3']

function cartography({contours,houses,woodland,routes}){
  const rings=c=>c.map(p=>line(p)+'Z').join('')
  const sea=rings(contours[0])
  let paper=`<defs>
    <pattern id="tide" width="84" height="69" patternUnits="userSpaceOnUse">
      <path d="M8 10q6 5 12 0t12 0 M50 44q5 4 10 0t10 0" stroke="#f5fef9" fill="none" stroke-width="1.55" opacity=".62"/>
    </pattern>
    <pattern id="rail" width="9" height="12" patternUnits="userSpaceOnUse">
      <rect x="2" y="0" width="2.5" height="12" fill="#54757a"/>
    </pattern>
    <symbol id="sloop" viewBox="0 0 35 42">
      <path d="M1 33H34L29 39H6Z" fill="#426573"/>
      <path d="M14 2V31H2Z" fill="#fff9e5"/><path d="M17 5V31H32Z" fill="#fffef4"/>
      <path d="M17 15H23L25 19H17Z" fill="#d47653"/>
    </symbol>
  </defs>
  <rect width="920" height="755" fill="url(#tide)"/>
  <g transform="translate(920 0)scale(-1 1)">
  <path d="${sea}" stroke="#c0ece7" stroke-width="53"/>
  <path d="${sea}" stroke="#f8f3d8" stroke-width="14"/>
  ${contours.map((c,i)=>`<path class="contour" d="${rings(c)}" fill="${ink[i]}"/>`).join('')}
  <use href="#sloop" x="833" y="208" width="35" height="42"/>
  <use href="#sloop" x="140" y="594" width="29" height="34"/>
  <use href="#sloop" x="723" y="70" width="22" height="27"/>`
  for(const [j,[x,z,r]]of woodland.entries()){
    const size=Math.min(14,r*3.35)
    paper+=`<g transform="${stamp(x,z)}" opacity=".86"><circle cy="2" r="${size}" fill="#609371"/><circle r="${size}" fill="${trees[j%5]}"/><path d="M-4 -4l4 -4 4 4" fill="none" stroke="#eef5ca" opacity=".57" stroke-width="1.8"/></g>`
  }
  // A harbour apron, the central station and a scale in real metres.
  paper+=`<path fill="#f2e9d7" stroke="#afb5a7" d="M382 573h407v34h-58v30h-56v-30H382Z"/>
    <path fill="#fff3da" stroke="#aab6a4" d="M474 607h160v42H474Z"/>
    <path fill="url(#rail)" d="M0 648h637v12H0Z"/>
    <path stroke="#496573" stroke-width="2" d="M0 651h637 M0 657h637 M636 647v16"/>
    <path fill="#557d74" d="M517 605h79v23h-79Z"/>
    <path stroke="#f6f3d4" stroke-width="2" d="M517 616h79"/>
    <path stroke="#fff3d7" stroke-width="14" fill="none" d="M559 606Q563 575 541 487T533 309"/>
    <path stroke="#dbb985" stroke-width="5" stroke-dasharray="1 7" fill="none" d="M557 584Q554 544 541 487T533 309"/>`
  for(const [i,[x,z,w,h,a]] of houses.entries()){
    const W=w*4.63,H=h*4.63
    paper+=`<g transform="${stamp(x,z)}rotate(${a})">
    <rect x="${-W/2}" y="${-H/2}" width="${W}" height="${H}" fill="${roofs[i%5]}" stroke="#faf3dc" stroke-width="2"/>
    <path d="M${-W/2} 0H${W/2}V${H/2-1}H${-W/2}Z" fill="#fff" opacity=".22"/>
    <path d="M${-W/2} 0H${W/2}" stroke="#e4ddca" stroke-width="1.5"/></g>`
  }
  paper+=`<g transform="translate(165 190)" stroke="#345b5b" stroke-width="2.8">
    <path d="M-12 12L-7 -18H7L12 12Z" fill="#fffdf4"/>
    <path d="M-10 -18V-31H10V-18Z" fill="#ffe291"/>
    <path d="M-15 -31L0 -41L15 -31ZM-14 -19H14" fill="#c34b37"/>
  </g>
  <g transform="translate(534 263)" stroke="#b84c35" stroke-width="6" fill="none">
    <path d="M-23 -15Q0 -11 23 -15M-17 -3H17M-11 -12L-13 16M11 -12L13 16"/>
    <path d="M-25 -20Q0 -16 25 -20" stroke="#305350" stroke-width="4"/>
  </g>
  </g>
  <path d="M727 705v8h100v-8m-50 0v8" fill="none" stroke="#396e76" stroke-width="2.4"/>
  <text x="777" y="697" class="key">20 m</text>
  <g transform="translate(83 87)">
    <path d="M0 -19L9 13L0 7L-9 13Z" fill="#426f71"/>
    <path d="M0 -19V7L-9 13Z" fill="#fff8df"/>
    <text x="0" y="38" class="key">山側</text>
  </g>`
  // Quiet for the two other itineraries. Active track is repainted on top.
  paper+='<g transform="translate(920 0)scale(-1 1)">'
  for(const r of routes)paper+=`<path class="track inactive" style="--dye:${paths[r.key].dye}" d="${line(r.path)}"/>`
  paper+='<path id="border" stroke="#fffcea" fill="none" stroke-width="11"/><path class="track" id="current"/></g><g id="leaders"/>'
  for(const [label,x,y]of [
    ['灯塔',111,180],['神社',601,270],['仲见世通',694,445],['林间小径',183,333],
    ['海滨公园',178,519],['西港',355,650],['东港',793,645],['海边终着站',555,718],
  ]) paper+=`<text x="${920-x}" y="${y}">${label}</text>`
  return paper
}


async function show(){
  const result=await fetch('media/routes.json')
  if(!result.ok)throw Error(result.statusText)
  const atlas=await result.json(),box=$('#atlas')
  box.querySelector('svg').innerHTML=cartography(atlas)
  const routes=atlas.routes
  const paint=(element,style)=>{
    element.style.setProperty('--dye',style.dye)
    element.style.setProperty('--wash',style.wash)
  }
  const tabs=routes.map((r,i)=>{
    const style=paths[r.key],btn=document.createElement('button')
    btn.innerHTML='<i></i>'+style.title
    btn.onclick=()=>select(i,style.start)
    paint(btn,style)
    $('#paths').append(btn)
    return btn
  })
  let pins=[],stops=[],active=-1
  function anchorPins(){
    if(active<0||!box.clientWidth)return
    const route=routes[active]
    const spread=Math.max(0,Math.min(1,(735-box.clientWidth)/441))
    let links=''
    route.points.forEach(({x,z},j)=>{
      const ax=920-X(x),ay=Y(z)
      const [dx,dy]=offsets[route.key][j]
      const tx=ax+dx*spread,ty=ay+dy*spread
      pins[j].style.left=tx/9.2+'%'
      pins[j].style.top=ty/7.55+'%'
      if(spread===0||(!dx&&!dy))return
      links+=`<path d="M${ax} ${ay}L${tx} ${ty}" stroke="#fffdf0" stroke-width="7"/><path d="M${ax} ${ay}L${tx} ${ty}" stroke="var(--dye)" stroke-width="3"/><circle cx="${ax}" cy="${ay}" r="5" fill="var(--dye)" stroke="#fffdf0" stroke-width="2"/>`
    })
    $('#leaders').innerHTML=links
  }
  new ResizeObserver(anchorPins).observe(box)
  function select(i,n){
    const route=routes[i],style=paths[route.key]
    const p=route.points[n]
    if(i!==active){
      active=i
      paint($('main'),style)
      tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
      $('#trail').textContent=style.title
      $('#distance').textContent=route.metres.toFixed(1)+' m'
      $('#brief').textContent=style.brief
      $('#live').href='../?bodycam&view=walk&hour='+(route.key==='park'?'20.5':'15')
      for(const key of ['#border','#current'])$(key).setAttribute('d',line(route.path))
      pins.forEach(pin=>pin.remove())
      $('#stops').replaceChildren()
      pins=[];stops=[]
      route.points.forEach(({s},j)=>{
        const pin=document.createElement('button'),b=document.createElement('button'),title=style.stops[j][0]
        pin.textContent=j+1
        pin.className='pin'
        pin.setAttribute('aria-label','第 '+(j+1)+' 站 '+title)
        pin.title=title
        pin.onclick=b.onclick=()=>select(i,j)
        b.innerHTML='<b>'+(j+1)+'</b>'+title+'<small>'+s.toFixed(1)+' m</small>'
        box.append(pin)
        $('#stops').append(b)
        pins.push(pin);stops.push(b)
      })
      anchorPins()
    }
    for(const group of [pins,stops])group.forEach((b,j)=>b.setAttribute('aria-pressed',n===j))
    const [title,desc]=style.stops[n]
    $('#mark').textContent=title
    $('#direction').textContent=desc
    $('#phase').textContent=(route.key==='park'?'20:30':'15:00')+'　·　第 '+(n+1)+' 站'
    $('#landmark img').alt=title+'步行视角'
    $('#landmark img').src='media/'+p.name
    history.replaceState(null,'','#'+route.key+'/'+(n+1))
  }
  function sync(){
    const [name,n]=location.hash.slice(1).split('/')
    const i=Math.max(0,routes.findIndex(r=>r.key===name))
    select(i,/^[1-5]$/.test(n)?+n-1:paths[routes[i].key].start)
  }
  window.addEventListener('hashchange',sync)
  sync()
  $('#waiting').hidden=true
  $('article').hidden=false
  anchorPins()
}
show().catch(e=>{
  $('#waiting').textContent='无法展开地图。请通过本机预览访问完整版，并检查地图文件。'
  console.error(e)
})
