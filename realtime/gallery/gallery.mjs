const $=s=>document.querySelector(s)
const pad=n=>String(n).padStart(2,'0')
const timecode=seconds=>pad(Math.floor(seconds/60))+':'+pad(seconds%60)
const periods={dawn:['清晨',6.25],day:['午后',15],evening:['夕照',17.45],night:['夜晚',20.5]}
const captions={
  platform:'沿着水面望向木造站房。两节绿皮电车停在樱树下，远处的白帆正从车尾经过。',
  train:'汐風電鉄的 307 和 357 号车停在站台边。车头蓝牌指向海辺終着駅，沿站台的绿色标记可以上车。',
  salon:'坐在深绿色长椅上，隔着吊环看海。点「坐进车厢」随车往返，按 F 起身，沿木地板穿过两节车厢。',
  entrance:'穿过木门，候车厅里有售票窗、雨伞架与长椅。两侧检票口通往山脚的广场。',
  end:'沿轨道走到红白车挡，浅海在脚下渐渐变蓝。右手是港口，远处的风帆沿海面移动。',
  sakura:'在站台东侧的树荫里回看电车。枝头的花瓣随风掠过电线，散落在长椅和路边。',
  street:'沿石阶上行，走过暖帘、橱窗和灯笼。穿过山坡上的鸟居，从回廊转角还能看见海。',
  island:'商店街从车站延伸到山顶。西边的渔港与林地由一条小径相连，尽头是白色灯塔。',
  walk:'站在黄线内，面向发车方向。沿左侧可穿过候车厅，沿右侧能走进电车，随车往返。'
}
const status=$('#waiting')
async function start(){
  const res=await fetch('media/collection.json')
  if(!res.ok)throw Error('未找到本机影集')
  const {scenes,chapters,width,height,fps}=await res.json()
  const stage=$('#stage'),range=$('#divider input'),video=$('video')
  const photo=$('#photo'),motion=$('#motion'),download=$('#download')
  const compare=$('#compare'),fit=$('#fit')
  let index=0,sky='day',split=false,lastSky='day',expanded=false
  const show=(n,when,compare=false)=>{
    const {id}=scenes[(n+scenes.length)%scenes.length]
    history.replaceState(null,'','#'+id+'/'+(compare?'compare':when))
    draw()
  }
  const step=by=>show(index+by,sky,split)
  const thumbs=scenes.map((s,i)=>{
    const b=document.createElement('button'),img=new Image(352,198)
    img.src='media/'+s.id+'-thumb.jpg';img.alt='';img.loading='lazy'
    b.append(img,s.name);b.onclick=()=>show(i,sky,split)
    b.setAttribute('aria-label',pad(i+1)+' '+s.name)
    $('#strip').append(b)
    return b
  })
  const times=Array.from($('#hours').children)
  times.forEach(b=>b.onclick=()=>show(index,b.dataset.sky))
  $('#prev').onclick=()=>step(-1)
  $('#next').onclick=()=>step(1)
  compare.onclick=()=>{
    if(!split)lastSky=sky
    show(index,lastSky,!split)
  }
  function divider(){
    const p=+range.value
    $('#divider').style.setProperty('--split',p+'%')
    range.setAttribute('aria-valuetext','基础渲染 '+p+'%，实时画面 '+(100-p)+'%')
    $('#divider .cap').hidden=p<20
    $('#divider .after').hidden=p>80
  }
  range.oninput=divider
  divider()
  function enlarge(active){
    expanded=active
    stage.classList.toggle('expanded',active)
    fit.setAttribute('aria-pressed',String(active))
    fit.setAttribute('aria-label',active?'退出大图':'切换大图')
    fit.querySelector('path').setAttribute('d',active?'M5 5l14 14M5 19 19 5':'M3 10V3h7M14 3h7v7M3 14v7h7M14 21h7v-7')
    document.querySelectorAll('header,#photo> :not(#stage)').forEach(el=>el.inert=active)
    fit.focus({preventScroll:true})
  }
  fit.onclick=()=>enlarge(!expanded)
  let anchor
  stage.addEventListener('pointerdown',e=>{
    anchor=(!split&&e.isPrimary&&e.target.id==='full')?[e.clientX,e.clientY]:null
  })
  stage.addEventListener('pointerup',e=>{
    if(!anchor)return
    const x=e.clientX-anchor[0],y=e.clientY-anchor[1]
    if(Math.abs(x)>40&&Math.abs(x)>Math.abs(y)*1.5)step(x<0?1:-1)
    anchor=null
  })
  stage.addEventListener('pointercancel',()=>{anchor=null})
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||photo.hidden)return
    if(e.key==='Escape'&&expanded)enlarge(false)
    if(e.target===range)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
    if(/^[1-9]$/.test(e.key))show(+e.key-1,sky,split)
  })

  $('#spec').textContent='01:17　·　'+width+' × '+height+'　·　'+fps+' fps'
  const marks=chapters.map(c=>{
    const b=document.createElement('button'),time=document.createElement('small')
    time.textContent=timecode(c.t)
    b.append(time,c.scene)
    b.onclick=()=>{video.currentTime=c.t;video.play().catch(()=>{})}
    $('#chapters').append(b)
    return b
  })
  let cut=-1
  function locate(){
    const i=chapters.findLastIndex(c=>c.t<=video.currentTime)
    if(i===cut||i===-1)return
    cut=i;$('#cut').textContent=pad(i+1)+'　'+chapters[i].scene
    marks.forEach((b,n)=>b.setAttribute('aria-current',String(i===n)))
  }
  video.ontimeupdate=locate
  locate()
  function draw(){
    const [key,value]=location.hash.slice(1).split('/')
    const movie=key==='film'
    if(expanded&&movie)enlarge(false)
    photo.hidden=movie;motion.hidden=!movie
    $('#album').setAttribute('aria-current',movie?'false':'page')
    $('#cinema').setAttribute('aria-current',movie?'page':'false')
    if(movie) {
      if(!video.hasAttribute('poster'))video.poster=video.dataset.poster
      document.title='从午后到晚灯 · 海边终着站'
      $('#live').firstChild.textContent='电影巡游'
      $('#live').href='../?film'
      return
    }
    video.pause()
    index=Math.max(0,scenes.findIndex(s=>s.id===key))
    sky=Object.hasOwn(periods,value)?value:'day'
    const {id,name,jp}=scenes[index]
    const cabin=id==='salon'
    split=!cabin&&value==='compare'
    compare.hidden=cabin
    const [label,hour]=periods[sky]
    const current='media/'+id+'-'+sky+'.webp'
    $('#album').href='#'+id+'/'+(split?'compare':sky)
    $('#live').firstChild.textContent=cabin?'坐进车厢':'第一人称'
    $('#live').href=cabin?'../?ride&hour='+hour:'../?bodycam&view='+id+'&hour='+hour
    $('#number').textContent=pad(index+1)
    $('#name').textContent=name
    $('#kana').textContent=jp
    $('#counter').textContent=pad(index+1)+' / '+pad(scenes.length)
    const alt=name+' · '+label
    document.title=alt+' · 海边终着站'
    const full=$('#full')
    full.src=current;full.alt=alt
    download.href=current
    download.download='OceanTerminus-'+id+'-'+sky+'.webp'
    download.setAttribute('aria-label','下载'+alt+' WebP 原图')
    if(split)$('#before').src='media/'+id+'-base.png'
    $('#divider').hidden=!split
    compare.setAttribute('aria-pressed',String(split))
    compare.querySelector('span').textContent=split?'退出对比':'对比旧版'
    times.forEach(b=>b.setAttribute('aria-pressed',String(sky===b.dataset.sky)))
    thumbs.forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
    $('#caption').textContent=split?'左右拖动分界线。左侧为早期 v4 基础模型，右侧是新版的午后实景。列车尺寸和部分取景已调整。':captions[id]
  }
  window.addEventListener('hashchange',draw)
  draw()
  status.hidden=true
}
start().catch(e=>{status.textContent='无法载入影集，请用本地启动器打开。';console.error(e)})
