import './interface.css'
import { views } from './cameras'
import type { Quality } from './atmosphere'
import type { Service } from './world/rail'

export type Mode='view'|'walk'|'fly'|'film'
export type Action='home'|'next'|'previous'|'choose'|'settings'|'quiet'|'stats'|'sound'|'day'|'walk'|'film'|'fly'|'motion'|'train'|'exit'|'lock'|'photo'|'seat'|'crouch'
type Controls={action:(a:Action)=>void,choose:(i:number)=>void,time:(v:number)=>void,quality:(q:Quality)=>void,water:(q:Quality)=>void,auto:(v:boolean)=>void,compact:(v:boolean)=>void,canPack:boolean}
interface Status {
  index:number; mode:Mode; hour:number; sound:boolean; stopped:boolean; running:boolean; train:Service
  seated:boolean; crouched:boolean; riding:boolean; sceneName:string; stats:boolean; fps:number; width:number; height:number; calls:number
  quality:Quality; reflection:Quality; auto:boolean; compact:boolean
}
const shapes={
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon:'<path d="M21 13a9 9 0 0 1-10-10 9.3 9.3 0 1 0 10 10Z"/>',
  volume:'<path d="M3 9v6h4l5 4V5L7 9H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute:'<path d="M3 9v6h4l5 4V5L7 9H3Zm13 1 5 5m-5 0 5-5"/>',
  settings:'<path d="M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  next:'<path d="m9 5 7 7-7 7"/>',previous:'<path d="m15 5-7 7 7 7"/>',
  film:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
  walk:'<circle cx="14" cy="4" r="2"/><path d="m6 22 4-5 1-5m-6 1 1-3 6-3 3 5 4 1m-7-6-1 7 4 3 1 5"/>',
  exit:'<path d="M5 5l14 14M5 19 19 5"/>',
  train:'<rect x="5" y="2" width="14" height="16" rx="3"/><path d="M5 11h14m-7-8v8M9 18l-3 4m9-4 3 4M8 15h1m6 0h1"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  play:'<path d="M6 4v16l14-8Z" fill="currentColor"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M16 8 14 14 8 16 10 10Z"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  save:'<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
}
const icon=(name:keyof typeof shapes)=>`<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`
const crest=`<svg class="crest" viewBox="0 0 55 55" aria-hidden="true"><circle cx="27.5" cy="27.5" r="25" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="27" cy="20" r="8.5" fill="#ffdb97"/><path d="M9 29q5-4 12 0t13 0 12 0M10 35q5-4 11 0t13 0 11 0M16 40q5 4 12 2t11-2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`
const btn=(name:Action,label:string,content:string,style='round')=>`<button type="button" data-do="${name}" class="${style}" aria-label="${label}" title="${label}">${content}</button>`
const levels='<option value="high">高</option><option value="medium">中</option><option value="low">低</option>'
const pad=(v:number)=>String(v).padStart(2,'0')
const clock=(v:number)=>pad(Math.floor(Math.round(v*60)/60)%24)+':'+pad(Math.round(v*60)%60)

export function createHud(canvas:HTMLCanvasElement,controls:Controls,hidden:boolean) {
  const hud=document.getElementById('hud')!
  hud.innerHTML=`
    <header>
      <button class="brand" data-do="home" aria-label="海边终着站，回到主站台" title="回到主站台 · R">
        ${crest}<span>海边终着站<small>OCEAN TERMINUS</small></span>
      </button>
      <nav aria-label="环境设置">
        ${btn('day','切换时间 · T',icon('sun')+'<span>15:00</span>','pill')}
        ${btn('sound','开启环境声 · M',icon('mute'))}
        ${btn('settings','画质和操作说明',icon('settings'))}
      </nav>
    </header>
    <div class="bottom">
      <nav class="travel" aria-label="选择机位">
        ${btn('previous','上一个机位',icon('previous'))}
        <button class="location" data-do="choose" aria-label="查看全部机位" aria-haspopup="dialog">
          <span class="eyebrow">01 / 08</span><span class="place" aria-live="polite">海边站台</span>${icon('up')}
        </button>
        ${btn('next','下一个机位',icon('next'))}
      </nav>
      <div class="compass"><b></b><small></small></div>
      <div class="actions">
        ${btn('motion','暂停动态 · 空格',icon('pause'))}
        ${btn('film','电影巡游 · C',icon('film')+'<span>电影巡游</span>','pill')}
        ${btn('walk','第一人称 · W',icon('walk')+'<span>第一人称</span>','pill primary')}
        ${btn('exit','退出漫游或电影',icon('exit')+'<span>返回站台</span>','pill')}
      </div>
    </div>
    <div class="rail">${btn('train','开始运行电车',icon('train')+'<span>运行电车</span>','pill')}</div>
    <output class="notice" role="status"></output>
    <div class="metrics" hidden></div>
    <i class="reticle"></i>

    <dialog aria-labelledby="settings-heading" id="options">
      <div class="paper">
        <button class="close" aria-label="关闭设置">${icon('exit')}</button>
        <h2 id="settings-heading">环境与操作</h2>
        <div class="time"><label for="hour">当地时间</label><output id="hhmm" for="hour"></output></div>
        <input id="hour" type="range" min="0" max="23.98333333" step="0.0833333333">
        <div class="periods"><button data-time="6.25">清晨</button><button data-time="15">午后</button><button data-time="17.45">夕照</button><button data-time="20.5">夜晚</button></div>
        <div class="grid">
          <label>画质<select id="quality">${levels}</select></label>
          <label>水面反射<select id="reflection">${levels}</select></label>
        </div>
        <label class="auto"><input type="checkbox" id="auto">自动调整分辨率 <small id="resolution"></small></label>
        <label class="auto" id="packing" hidden><input type="checkbox" id="compact">节省显存 <small>略降色彩精度</small></label>
        <div class="options-row">${btn('crouch','下蹲或站起 · X','下蹲 / 站起','plain')}${btn('seat','入座或起身 · F','入座 / 起身','plain')}</div>
        <hr><h3>探索小岛</h3>
        <p><kbd>WASD</kbd> 移动，按住 <kbd>Shift</kbd> 快走。鼠标、拖动或方向键环顾，<kbd>Esc</kbd> 释放鼠标。</p>
        <p>朝绿色标记走，开门时可上车。穿过候车厅，顺石阶上山到神社，或从西港沿小径去灯塔。</p>
        <p class="touch-hint">触屏时左半屏滑动行走，右半屏拖动看风景。</p>
        <p><kbd>1–8</kbd> 机位　<kbd>V</kbd> 飞行　<kbd>Q / E</kbd> 升降<br><kbd>R</kbd> 回站　<kbd>H</kbd> 隐藏界面　<kbd>G</kbd> 拍照　<kbd>P</kbd> 帧率</p>
        <div class="options-row">
          ${btn('fly','飞行模式 · V',icon('compass')+'飞行','plain')}
          ${btn('quiet','隐藏界面 · H','隐藏界面','plain')}
          ${btn('photo','保存无界面截图',icon('save')+'拍照','plain')}
        </div>
      </div>
    </dialog>
    <dialog aria-labelledby="views-heading" id="sights">
      <div class="paper">
        <button class="close" aria-label="关闭机位列表">${icon('exit')}</button>
        <h2 id="views-heading">沿线风景</h2>
        <div class="list">${views.map((v,i)=>`<button data-view="${i}"><small>${pad(i+1)}</small>${v.name}<span lang="ja">${v.jp}</span></button>`).join('')}</div>
      </div>
    </dialog>`

  hud.hidden=hidden
  const find=<T extends HTMLElement=HTMLElement>(q:string)=>hud.querySelector<T>(q)!
  const key=(a:Action)=>find<HTMLButtonElement>('[data-do="'+a+'"]')
  const button=(a:Action)=>key(a).querySelector('span')!
  const dialog=find<HTMLDialogElement>('#options'),sights=find<HTMLDialogElement>('#sights')
  const hour=find<HTMLInputElement>('#hour'),quality=find<HTMLSelectElement>('#quality')
  const reflection=find<HTMLSelectElement>('#reflection'),auto=find<HTMLInputElement>('#auto')
  const compact=find<HTMLInputElement>('#compact')
  find('#packing').hidden=!controls.canPack
  const notice=find('.notice'),metrics=find('.metrics')
  const media=matchMedia('(pointer:coarse)')
  const events=new AbortController()
  const options={signal:events.signal}
  let quiet=false,timeout=0,inactivity=0,lastScene='',lastMode:Mode='view'
  function notify(s:string,delay=2800) {
    notice.textContent=s
    clearTimeout(timeout)
    timeout=window.setTimeout(()=>notice.textContent='',delay)
  }
  function reveal() {
    clearTimeout(inactivity)
    hud.classList.remove('faded')
    if(lastMode==='film' || lastMode==='fly'|| lastMode==='walk') {
      inactivity=window.setTimeout(()=>{
        if(!dialog.open&&!sights.open&&!hud.matches(':focus-within'))hud.classList.add('faded')
      },4300)
    }
  }
  function close(){
    if(dialog.open)dialog.close()
    if(sights.open)sights.close()
    reveal()
  }
  function action(a:Action) {
    if(a==='settings'||a==='choose') {
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      ;(a==='settings'?dialog:sights).showModal()
      return
    }
    if(a==='quiet') {
      close()
      quiet=!quiet
      hud.classList.toggle('quiet',quiet)
      if(quiet)canvas.focus()
      return
    }
    if(dialog.open||sights.open)close()
    if(a==='home'||a==='exit') {
      quiet=false
      hud.classList.remove('quiet')
    }
    controls.action(a)
    reveal()
  }
  for(const d of [dialog,sights]) {
    d.addEventListener('click',event=>{if(event.target===d)d.close()})
    d.addEventListener('close',reveal)
    d.querySelector('button.close')?.addEventListener('click',()=>d.close())
  }
  hud.addEventListener('click',event=>{
    const target=(event.target as Element)?.closest('button')
    if(!target)return
    const {do:a,view,time}=target.dataset
    if(a)action(a as Action)
    if(view!==undefined){close();controls.choose(Number(view))}
    if(time!==undefined)controls.time(Number(time))
    if(event.detail)target.blur()
  },options)
  hour.oninput=()=>controls.time(Number(hour.value))
  quality.onchange=()=>controls.quality(quality.value as Quality)
  reflection.onchange=()=>controls.water(reflection.value as Quality)
  auto.onchange=()=>controls.auto(auto.checked)
  compact.onchange=()=>controls.compact(compact.checked)
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.isComposing)return
    if(dialog.open || sights.open)return
    const focused=e.target instanceof HTMLElement?e.target:null
    if(focused?.closest('input,select,textarea,[contenteditable=true]'))return
    if(e.code==='Space'&&focused?.closest('button'))return
    if(e.code==='Tab') {if(quiet)action('quiet');reveal();return}
    if(e.code==='Escape'){
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      if(quiet)action('quiet')
      else if(lastMode==='film')action('exit')
      else reveal()
      return
    }
    if(/^Digit[1-8]$/.test(e.code)) {
      controls.choose(Number(e.code.slice(-1))-1)
      reveal();e.preventDefault()
      return
    }
    const map:Record<string,Action>={
      KeyX:'crouch',KeyF:'seat',KeyM:'sound', KeyH:'quiet', KeyP:'stats', KeyT:'day', KeyV:'fly', KeyC:'film',
      Space:'motion',KeyR:'home',KeyG:'photo',
    }
    if(lastMode==='view'||lastMode==='film'){
      for(const k of ['KeyW','KeyA','KeyD','KeyS']) map[k]='walk'
      map.ArrowLeft='previous';map.ArrowRight='next'
    }
    if(e.code in map){
      e.preventDefault()
      action(map[e.code])
    }
  },{...options,capture:true})
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement!==canvas)reveal()
    hud.classList.toggle('locked',document.pointerLockElement===canvas)
  },options)
  window.addEventListener('pointermove',e=>{
    if(!document.pointerLockElement&&e.buttons===0&&hud.classList.contains('faded'))reveal()
  },options)
  canvas.addEventListener('pointerdown',()=>{
    if(quiet&&(media.matches||lastMode==='view'||lastMode==='film'))action('quiet')
    reveal()
  },options)
  function setSymbol(el:HTMLElement,name:keyof typeof shapes) {
    if(el.dataset.symbol!==name) {
      const svg=el.querySelector('svg')
      if(svg)svg.outerHTML=icon(name)
      el.dataset.symbol=name
    }
  }
  function label(a:Action,title:string) {
    if(key(a).title!==title) {
      key(a).title=title
      key(a).setAttribute('aria-label',title)
    }
  }
  const copy=(el:Element,v:string)=>{if(el.textContent!==v)el.textContent=v}
  function update(s:Status) {
    if(hidden)return
    const time=clock(s.hour)
    const platform=s.mode==='view'
    const name=views[s.index].name
    if(s.mode!==lastMode||lastScene!==name) {
      if(lastMode!==s.mode){clearTimeout(timeout);notice.textContent=''}
      lastScene=name
      lastMode=s.mode
      hud.dataset.mode=s.mode
      copy(find('.place'),name)
      copy(find('.eyebrow'),pad(s.index+1)+'  /  08')
      sights.querySelectorAll('button[data-view]').forEach((e,i)=>e.setAttribute('aria-current',String(i===s.index)))
      if(s.mode==='walk'&&s.seated)notify(media.matches?'拖动画面环顾 · 在设置里选择起身':'点击画面环顾 · F 起身 · M 开启声音',4200)
      else if(s.mode==='walk')notify(media.matches?'左侧移动 · 右侧环顾':document.pointerLockElement===canvas?'WASD 移动 · Esc 释放鼠标 · X 下蹲 · F 入座':'WASD 移动 · 点击锁定鼠标 · X 下蹲 · F 入座',4200)
      if(s.mode==='fly')notify('WASD 飞行 · Q 降低 · E 升高 · V 落地')
      reveal()
    }
    copy(find('.compass b'),s.mode==='film'?s.sceneName:s.mode==='fly'?'自由飞行':s.seated?'已入座':s.crouched?'下蹲':s.riding?'车厢内':'第一人称')
    copy(find('.compass small'),s.mode==='film'?'电影巡游':s.mode==='fly'?'Q / E　升降':s.seated?'F 起身':s.riding?'F 入座':'X 下蹲 / 站起')
    copy(button('film'),s.mode==='film'?'退出巡游':'电影巡游')
    label('film',s.mode==='film'?'退出巡游 · C':'电影巡游 · C')
    label('motion',s.stopped?'继续动态 · 空格':'暂停动态 · 空格')
    setSymbol(key('motion'),s.stopped?'play':'pause')
    setSymbol(key('sound'),s.sound?'volume':'mute')
    key('sound').setAttribute('aria-pressed',String(s.sound))
    label('sound',s.sound?'关闭环境声 · M':'开启环境声 · M')
    setSymbol(key('day'),s.hour<6||s.hour>=18.5?'moon':'sun')
    copy(button('day'),time)
    const rail=!s.running?'运行电车':s.train.state+' · '+s.train.next+' 秒'
    copy(button('train'),rail)
    label('train',!s.running?'运行电车':(s.train.t<25?'距发车 ':'距到站 ')+s.train.next+' 秒')
    key('train').disabled=s.running
    const res=s.width+' × '+s.height
    copy(find('#resolution'),res)
    if(!hour.matches(':active')) hour.value=String(s.hour)
    copy(find('#hhmm'),time)
    quality.value=s.quality;reflection.value=s.reflection;auto.checked=s.auto;compact.checked=s.compact
    metrics.hidden=!s.stats
    if(s.stats)copy(metrics,s.fps.toFixed(1)+' FPS    '+res+'    '+s.calls+' calls')
    hud.classList.toggle('stopped',s.stopped)
    if(s.stopped&&!platform)hud.classList.remove('faded')
  }
  return {notify,update,dispose(){
    clearTimeout(timeout);clearTimeout(inactivity);events.abort();close()
    hud.innerHTML=''
  }}
}
