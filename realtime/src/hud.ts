import './interface.css'
import { views } from './cameras'
import type { Quality, Season, Weather } from './atmosphere'
import type { Service } from './world/rail'
import type { CabState } from './world/trainDrive'

export type Mode='view'|'walk'|'fly'|'film'|'follow'|'window'|'drive'
export type Action='home'|'next'|'previous'|'choose'|'settings'|'manual'|'climate'|'quiet'|'stats'|'sound'|'day'|'walk'|'film'|'fly'|'motion'|'train'|'exit'|'lock'|'photo'|'seat'|'crouch'|'follow'|'window'|'drive'|'guide'|'speed'|'cabNotchUp'|'cabNotchDown'|'cabBrakeUp'|'cabBrakeDown'|'cabEmergency'|'cabDoor'|'cabHorn'|'cabBell'|'cabLight'|'cabWiper'|'cabReverser'|'cabManual'|'cabEnd'
export interface StationCard {
  id: string
  name: string
  jp: string
  kana?: string
  en?: string
  subtitle: string
  accent: string
}
type Controls={
  action:(a:Action)=>void
  choose:(i:number)=>void
  station:(id:string)=>void
  time:(v:number)=>void
  season:(s:Season)=>void
  weather:(w:Weather)=>void
  wave:(v:number)=>void
  quality:(q:Quality)=>void
  water:(q:Quality)=>void
  auto:(v:boolean)=>void
  autoTime:(v:boolean)=>void
  compact:(v:boolean)=>void
  canPack:boolean
  stations?:StationCard[]
}
interface Status {
  index:number; mode:Mode; hour:number; sound:boolean; stopped:boolean; running:boolean; train:Service
  seated:boolean; crouched:boolean; riding:boolean; sceneName:string; stats:boolean; fps:number; width:number; height:number; calls:number
  quality:Quality; reflection:Quality; auto:boolean; autoTime:boolean; compact:boolean
  playbackRate:number; stationCode:string; nextStation:string; cab?:CabState
  season:Season; weather:Weather; waveScale:number
}
const defaultStations:StationCard[]=[
  {id:'SK01',name:'樱海终着站',jp:'桜海終着駅',kana:'さくらうみしゅうちゃくえき',en:'SAKURAMI TERMINUS',subtitle:'樱吹雪画廊·漂浮花筏、枝垂樱、ぼんぼり灯笼与樱海纪念拱门',accent:'#2b8a88'},
  {id:'SK02',name:'白砂松湾',jp:'白砂松湾駅',kana:'しらすなまつわんえき',en:'SHIRASUNA BAY',subtitle:'复古海之家白砂亭、海边浮木秋千、防风黑松林与礁岩小祠',accent:'#3a9bb3'},
  {id:'SK03',name:'望海灯塔港',jp:'望海灯台港駅',kana:'ぼうかいとうだいこうえき',en:'BOKAI PORT',subtitle:'望海朝市大渔旗、旋转晒鱿鱼架、灯塔观海台与碧风丸邮轮',accent:'#c46b52'},
  {id:'SK04',name:'风铃花见丘',jp:'風鈴花見ヶ丘駅',kana:'ふうりんはなみがおかえき',en:'HANAMIGAOKA',subtitle:'花见野点茶屋、风铃花手水舍、四季彩虹花田与朱红鸟居神社',accent:'#7e86c9'},
  {id:'SK05',name:'浮波海境',jp:'浮波海境駅',kana:'うきなみかいきょうえき',en:'UKINAMI PAVILION',subtitle:'水镜浮坛圆窗门、贝壳风铃、夜晚漂浮水灯笼与真珠养殖筏',accent:'#d9a05b'},
]
const cardGradients:Record<string,string>={
  SK01:'linear-gradient(135deg,#123a4b 0%,#1f6d78 52%,#56a8a2 100%)',
  SK02:'linear-gradient(135deg,#0d334f 0%,#1e6c8e 55%,#77c4cf 100%)',
  SK03:'linear-gradient(135deg,#2c2a49 0%,#834756 55%,#dc8a60 100%)',
  SK04:'linear-gradient(135deg,#1d2b4e 0%,#4e5890 56%,#a6b0df 100%)',
  SK05:'linear-gradient(135deg,#081d33 0%,#1a4969 54%,#c49358 100%)',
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
  window:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 13h18M9 4v16"/>',
  map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  play:'<path d="M6 4v16l14-8Z" fill="currentColor"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M16 8 14 14 8 16 10 10Z"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  save:'<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.2a2.5 2.5 0 0 1 4.9.8c0 1.8-2.4 2.1-2.4 3.8"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
  cloud:'<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 8.7 3.8 3.8 0 0 0 7 18Z"/>',
}
const icon=(name:keyof typeof shapes)=>`<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`
const crest=`<svg class="crest" viewBox="0 0 55 55" aria-hidden="true"><circle cx="27.5" cy="27.5" r="25" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="27" cy="20" r="8.5" fill="#ffdb97"/><path d="M9 29q5-4 12 0t13 0 12 0M10 35q5-4 11 0t13 0 11 0M16 40q5 4 12 2t11-2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`
const btn=(name:Action,label:string,content:string,style='round')=>`<button type="button" data-do="${name}" class="${style}" aria-label="${label}" title="${label}">${content}</button>`
const levels='<option value="high">高</option><option value="medium">中</option><option value="low">低</option>'
const pad=(v:number)=>String(v).padStart(2,'0')
const clock=(v:number)=>pad(Math.floor(Math.round(v*60)/60)%24)+':'+pad(Math.round(v*60)%60)
const shortRate=(r:number)=>r===0.5?'0.5×':r===1.5?'1.5×':'1×'

export function createHud(canvas:HTMLCanvasElement,controls:Controls,hidden:boolean) {
  const stationList=controls.stations&&controls.stations.length?controls.stations:defaultStations
  const hud=document.getElementById('hud')!
  hud.innerHTML=`
    <header>
      <button class="brand" data-do="home" aria-label="海边终着站，回到主站台" title="回到主站台 · R">
        ${crest}<span>海边终着站<small>OCEAN TERMINUS</small></span>
      </button>
      <nav aria-label="环境设置">
        ${btn('guide','环岛站点 · L',icon('map')+'<span>环岛站点</span>','pill guide-pill')}
        ${btn('climate','四季与气候 · Y / J',icon('cloud')+'<span>春 · 晴</span>','pill climate-pill')}
        ${btn('day','切换时间 · T',icon('sun')+'<span>15:00</span>','pill')}
        ${btn('sound','开启环境声 · M',icon('mute'))}
        ${btn('manual','操作指南 · ?',icon('help'))}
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
    <div class="tour-bar" aria-label="观光模式与环岛站点">
      <div class="mode-strip" role="group" aria-label="观光视角">
        ${btn('follow','列车跟随',icon('train')+'<span>列车跟随</span>','chip')}
        ${btn('window','车厢观光',icon('window')+'<span>车厢观光</span>','chip')}
        ${btn('drive','驾驶列车',icon('compass')+'<span>驾驶列车</span>','chip')}
        ${btn('film','电影巡游 · C',icon('film')+'<span>电影巡游</span>','chip')}
        ${btn('walk','第一人称 · W',icon('walk')+'<span>第一人称</span>','chip')}
        ${btn('speed','切换播放速度','<span>1×</span>','chip speed-chip')}
      </div>
      <div class="route-strip" aria-label="环岛五站">
        ${stationList.map((st,i)=>`<button type="button" class="route-stop" data-station="${st.id}" title="${st.id} ${st.name} · 点击前往" aria-label="前往 ${st.id} ${st.name}"><i style="--dot:${st.accent}"></i><b>${pad(i+1)}</b><span>${st.name.replace(/站$/,'')}</span></button>`).join('')}
      </div>
    </div>
    <div class="rail">${btn('train','开始运行电车',icon('train')+'<span>运行电车</span>','pill')}</div>
    <div class="cab-deck" aria-label="驾驶台控制" hidden>
      <div class="cab-readouts">
        <div class="cab-speed"><b id="cab-kmh">0</b><small>km/h <span id="cab-lim">/ 45</span></small></div>
        <div class="cab-pill-group">
          <span class="cab-badge" id="cab-rev">F</span>
          <span class="cab-badge is-power" id="cab-notch">P0</span>
          <span class="cab-badge is-brake" id="cab-brake">B2</span>
          <span class="cab-badge" id="cab-door">開扉</span>
          <span class="cab-badge is-warn" id="cab-ats" hidden>ATS</span>
        </div>
        <div class="cab-next">
          <span id="cab-station">SK01 樱海终着站</span>
          <small id="cab-dist">0.0 m</small>
          <div class="cab-align" id="cab-align" hidden><i id="cab-align-mark"></i></div>
          <em id="cab-grade" hidden></em>
        </div>
      </div>
      <div class="cab-controls">
        ${btn('cabNotchUp','加速 · W','W+','cab-btn')}
        ${btn('cabNotchDown','减速 · S','S−','cab-btn')}
        ${btn('cabBrakeDown','缓解 · A','A 緩','cab-btn')}
        ${btn('cabBrakeUp','制动 · D','D 制','cab-btn')}
        ${btn('cabEmergency','紧急制动 · X','EB','cab-btn is-eb')}
        ${btn('cabDoor','开/关车门 · O','门 O','cab-btn')}
        ${btn('cabHorn','汽笛 · B','笛 B','cab-btn')}
        ${btn('cabBell','电铃 · K','铃 K','cab-btn')}
        ${btn('cabLight','头灯 · I','灯 I','cab-btn')}
        ${btn('cabWiper','雨刮 · U','刮 U','cab-btn')}
        ${btn('cabReverser','换向 · F','向 F','cab-btn')}
        ${btn('cabManual','手/自动 · Tab','手动','cab-btn')}
        ${btn('cabEnd','换端 · Q','端 Q','cab-btn')}
        <button type="button" class="cab-btn is-help" data-cab="guide" aria-label="切换操作速查 · ?" title="切换操作速查 · ?">? 指南</button>
      </div>
    </div>
    <aside class="cab-guide" aria-label="驾驶室操作速查" hidden>
      <div class="cg-head">
        <span><b>運転手順</b><small>发车与停靠速查</small></span>
        <button type="button" class="cg-close" data-cab="guide" aria-label="收起速查卡" title="收起 · ?">×</button>
      </div>
      <ol class="cg-steps">
        <li data-step="0"><i>1</i><span>关闭车门 <kbd>O</kbd></span></li>
        <li data-step="1"><i>2</i><span>确认前进换向 <kbd>F</kbd></span></li>
        <li data-step="2"><i>3</i><span>缓解制动 <kbd>A</kbd></span></li>
        <li data-step="3"><i>4</i><span>推入牵引起步 <kbd>W</kbd></span></li>
        <li data-step="4"><i>5</i><span>进站对标停车 <kbd>D</kbd> → <kbd>O</kbd></span></li>
      </ol>
      <div class="cg-keys">
        <div><kbd>W/S</kbd> 牵引加减　<kbd>A/D</kbd> 制动　<kbd>X</kbd> EB</div>
        <div><kbd>O</kbd> 车门　<kbd>B</kbd> 汽笛　<kbd>K</kbd> 电铃　<kbd>F</kbd> 换向</div>
        <div><kbd>I</kbd> 头灯　<kbd>U</kbd> 雨刮　<kbd>Q</kbd> 换端　<kbd>Tab</kbd> 手自动</div>
      </div>
      <div class="cg-foot">
        <button type="button" class="cg-more" data-do="manual">完整手册 · ?</button>
      </div>
    </aside>
    <output class="notice" role="status"></output>
    <div class="climate-pop" role="region" aria-label="四季与自然气候" hidden>
      <div class="cp-group">
        <small>季节 · Y</small>
        <div class="cp-row">
          <button type="button" data-season="spring">春</button>
          <button type="button" data-season="summer">夏</button>
          <button type="button" data-season="autumn">秋</button>
          <button type="button" data-season="winter">冬</button>
        </div>
      </div>
      <div class="cp-group">
        <small>自然气候 · J</small>
        <div class="cp-row cp-wrap">
          <button type="button" data-weather="clear">晴</button>
          <button type="button" data-weather="overcast">阴</button>
          <button type="button" data-weather="rain">雨</button>
          <button type="button" data-weather="snow">雪</button>
          <button type="button" data-weather="storm">劲风大浪</button>
        </div>
      </div>
      <label class="cp-slider" for="wave-scale">
        <span>海浪强度 <output id="wave-val" for="wave-scale">1.0×</output></span>
        <input id="wave-scale" type="range" min="0.5" max="3.2" step="0.1" value="1">
      </label>
    </div>
    <div class="metrics" hidden></div>
    <i class="reticle"></i>

    <dialog aria-labelledby="settings-heading" id="options">
      <div class="paper">
        <button class="close" aria-label="关闭设置">${icon('exit')}</button>
        <h2 id="settings-heading">环境与操作</h2>
        <div class="time"><label for="hour">当地时间</label><output id="hhmm" for="hour"></output></div>
        <input id="hour" type="range" min="0" max="23.98333333" step="0.0833333333">
        <div class="periods"><button data-time="6.25">清晨</button><button data-time="15">午后</button><button data-time="17.45">夕照</button><button data-time="20.5">夜晚</button></div>
        <label class="auto"><input type="checkbox" id="autotime">自动流转 <small>约 3 分钟 / 昼夜</small></label>
        <div class="periods cp-opt-row">
          <button type="button" data-season="spring">春</button>
          <button type="button" data-season="summer">夏</button>
          <button type="button" data-season="autumn">秋</button>
          <button type="button" data-season="winter">冬</button>
        </div>
        <div class="periods cp-opt-row">
          <button type="button" data-weather="clear">晴</button>
          <button type="button" data-weather="overcast">阴</button>
          <button type="button" data-weather="rain">雨</button>
          <button type="button" data-weather="snow">雪</button>
          <button type="button" data-weather="storm">暴风</button>
        </div>
        <div class="options-row">
          ${btn('guide','环岛站点 · L',icon('map')+'环岛站点 · L','plain')}
          ${btn('manual','操作指南 · ?',icon('help')+'操作指南 · ?','plain')}
        </div>
        <div class="grid">
          <label>画质<select id="quality">${levels}</select></label>
          <label>水面反射<select id="reflection">${levels}</select></label>
        </div>
        <label class="auto"><input type="checkbox" id="auto">自动调整分辨率 <small id="resolution"></small></label>
        <label class="auto" id="packing" hidden><input type="checkbox" id="compact">节省显存 <small>略降色彩精度</small></label>
        <div class="options-row">${btn('crouch','下蹲或站起 · X','下蹲 / 站起','plain')}${btn('seat','入座或起身 · F','入座 / 起身','plain')}</div>
        <hr><h3>探索小岛</h3>
        <p><kbd>WASD</kbd> 移动，按住 <kbd>Shift</kbd> 快走。鼠标、拖动或方向键环顾，<kbd>Esc</kbd> 释放鼠标。</p>
        <p>朝绿色标记走，开门时可上车环岛。在「列车跟随」或「车厢观光」中拖动环顾、滚轮缩放、双击复位。</p>
        <p class="touch-hint">触屏时左半屏滑动行走，右半屏拖动看风景。</p>
        <p><kbd>1–8</kbd> 机位　<kbd>L</kbd> 环岛站点　<kbd>V</kbd> 飞行　<kbd>Q / E</kbd> 升降<br><kbd>R</kbd> 回站　<kbd>H</kbd> 隐藏　<kbd>G</kbd> 拍照　<kbd>P</kbd> 帧率</p>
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
    </dialog>
    <dialog aria-labelledby="guide-heading" id="stations-guide">
      <div class="paper guide-paper">
        <button class="close" aria-label="关闭环岛站点">${icon('exit')}</button>
        <div class="guide-head">
          <div>
            <small class="guide-kicker">SHIOKAZE ISLAND LOOP · 360°</small>
            <h2 id="guide-heading">环岛站点</h2>
          </div>
        </div>
        <div class="station-cards">
          ${stationList.map(st=>`<button type="button" class="station-card" data-station="${st.id}" style="--card-bg:${cardGradients[st.id]||cardGradients.SK01};--accent:${st.accent}">
            <span class="card-badge">${st.id}</span>
            <span class="card-titles">
              <strong>${st.name}</strong>
              <em lang="ja">${st.jp}${st.en?` · ${st.en}`:''}</em>
            </span>
            <small class="card-sub">${st.subtitle}</small>
            <span class="card-cta">前往此站 →</span>
          </button>`).join('')}
        </div>
      </div>
    </dialog>
    <dialog aria-labelledby="manual-heading" id="manual-guide">
      <div class="paper manual-paper">
        <button class="close" aria-label="关闭操作指南">${icon('exit')}</button>
        <div class="manual-banner">
          <small>SHIOKAZE COAST RAILWAY · OPERATING HANDBOOK</small>
          <h2 id="manual-heading">汐风电铁 · 操作指南</h2>
        </div>
        <div class="manual-body">
          <section class="manual-sec">
            <h3>一、列车驾驶手册（357 / 307）</h3>
            <p>按 <strong>驾驶列车</strong> 进入 357 驾驶室。请按顺序操作以解除安全联锁：</p>
            <ol class="manual-steps">
              <li><b>关闭车门</b>：按 <kbd>O</kbd> 关门（<kbd>戸閉</kbd> 绿灯亮起后才允许推入牵引）。</li>
              <li><b>确认换向</b>：按 <kbd>F</kbd> 切至 <b>F（前进）</b>，仅停车时允许换向。</li>
              <li><b>缓解制动</b>：按 <kbd>A</kbd> 将制动缓解至 <b>緩（0）</b>。</li>
              <li><b>牵引起步</b>：按 <kbd>W</kbd> 逐步加力（<b>P1–P4</b>），减速按 <kbd>S</kbd>，停车按 <kbd>D</kbd>（<b>B1–B5</b>），停稳后再按 <kbd>O</kbd> 开门。</li>
            </ol>
            <div class="manual-keys">
              <div><kbd>W / S</kbd><span>牵引加 / 减档（P0–P4）</span></div>
              <div><kbd>A / D</kbd><span>空气制动缓解 / 施加</span></div>
              <div><kbd>X</kbd><span>非常紧急制动（EB）</span></div>
              <div><kbd>O</kbd><span>开 / 关车门（限停稳）</span></div>
              <div><kbd>B / K</kbd><span>双音汽笛 / 发车电铃</span></div>
              <div><kbd>I / U</kbd><span>头灯切换 / 挡风玻璃雨刮</span></div>
              <div><kbd>F / Q</kbd><span>换向 F-N-R / 357·307 换端</span></div>
              <div><kbd>Tab</kbd><span>手动驾驶 / 自动巡航切换</span></div>
            </div>
            <div class="manual-lamps">
              <span><i class="lamp-g"></i><b>戸閉</b> 车门全关可牵引</span>
              <span><i class="lamp-a"></i><b>通電</b> 电机供电中</span>
              <span><i class="lamp-r"></i><b>非常</b> 紧急制动触发</span>
              <span><i class="lamp-c"></i><b>ATS</b> 超速警报提示</span>
            </div>
          </section>
          <section class="manual-sec">
            <h3>二、环岛观光与探索</h3>
            <p>五站闭环：<b>SK01 樱海终着站</b> · <b>SK02 白砂松湾</b> · <b>SK03 望海灯塔港</b> · <b>SK04 风铃花见丘</b> · <b>SK05 浮波海境</b>。按 <kbd>L</kbd> 打开站点画册，点击任意站卡即可直达。</p>
            <p><b>列车跟随</b>：拖动环绕、滚轮/双指缩放、双击复位。<b>车厢观光</b>：车窗视角自由环顾。<b>第一人称</b>（<kbd>W</kbd>）：<kbd>WASD</kbd> 行走、<kbd>Shift</kbd> 快走、<kbd>X</kbd> 下蹲、<kbd>F</kbd> 车厢长椅入座、<kbd>V</kbd> 飞行（<kbd>Q / E</kbd> 升降）。</p>
            <p><b>进店探索</b>：仲见世商店街前 4 间店铺与町屋（<b>汐見茶屋</b>、<b>波音珈琲</b>、<b>浜の食堂</b>、<b>古民家・菓匠 椿</b>）配有自动推拉木格门，第一人称走近即可推门入内参观。</p>
          </section>
          <section class="manual-sec">
            <h3>三、环境与快捷键</h3>
            <div class="manual-keys">
              <div><kbd>1–8</kbd><span>切换八大经典机位</span></div>
              <div><kbd>T</kbd><span>清晨 / 午后 / 夕照 / 夜晚</span></div>
              <div><kbd>Y / J</kbd><span>切换季节 / 切换自然气候</span></div>
              <div><kbd>C</kbd><span>电影巡游模式</span></div>
              <div><kbd>Space</kbd><span>暂停 / 继续动态</span></div>
              <div><kbd>M</kbd><span>开启 / 关闭环境声</span></div>
              <div><kbd>G / P</kbd><span>无界面截图 / 帧率监测</span></div>
              <div><kbd>H / R</kbd><span>隐藏界面 / 回到主站台</span></div>
              <div><kbd>? / F1</kbd><span>驾驶速查 / 打开本手册</span></div>
            </div>
          </section>
        </div>
        <div class="manual-foot">
          <button type="button" class="manual-cta" data-do="drive">立即进入 357 驾驶室 →</button>
        </div>
      </div>
    </dialog>`

  hud.hidden=hidden
  const find=<T extends HTMLElement=HTMLElement>(q:string)=>hud.querySelector<T>(q)!
  const key=(a:Action)=>find<HTMLButtonElement>('[data-do="'+a+'"]')
  const keys=(a:Action)=>Array.from(hud.querySelectorAll<HTMLButtonElement>('[data-do="'+a+'"]'))
  const button=(a:Action)=>key(a).querySelector('span')!
  const dialog=find<HTMLDialogElement>('#options'),sights=find<HTMLDialogElement>('#sights'),guide=find<HTMLDialogElement>('#stations-guide'),manual=find<HTMLDialogElement>('#manual-guide')
  const cabGuide=find<HTMLElement>('.cab-guide')
  const climatePop=find<HTMLElement>('.climate-pop')
  const waveScale=find<HTMLInputElement>('#wave-scale')
  const hour=find<HTMLInputElement>('#hour'),quality=find<HTMLSelectElement>('#quality')
  const reflection=find<HTMLSelectElement>('#reflection'),auto=find<HTMLInputElement>('#auto')
  const autoTime=find<HTMLInputElement>('#autotime')
  const compact=find<HTMLInputElement>('#compact')
  find('#packing').hidden=!controls.canPack
  const notice=find('.notice'),metrics=find('.metrics')
  const media=matchMedia('(pointer:coarse)')
  const events=new AbortController()
  const options={signal:events.signal}
  let quiet=false,timeout=0,inactivity=0,lastScene='',lastMode:Mode='view'
  let cabGuideOpen=!matchMedia('(max-width:780px)').matches
  function syncCabGuideVisibility(){
    cabGuide.hidden=lastMode!=='drive'||!cabGuideOpen||!climatePop.hidden
    hud.querySelectorAll<HTMLButtonElement>('[data-cab="guide"]').forEach(b=>b.setAttribute('aria-pressed',String(cabGuideOpen&&climatePop.hidden)))
  }
  function notify(s:string,delay=2800) {
    notice.textContent=s
    clearTimeout(timeout)
    timeout=window.setTimeout(()=>notice.textContent='',delay)
  }
  function reveal() {
    clearTimeout(inactivity)
    hud.classList.remove('faded')
    if(lastMode==='film' || lastMode==='fly'|| lastMode==='walk' || lastMode==='follow' || lastMode==='window' || lastMode==='drive') {
      inactivity=window.setTimeout(()=>{
        if(!dialog.open&&!sights.open&&!guide.open&&!manual.open&&!hud.matches(':focus-within'))hud.classList.add('faded')
      },4300)
    }
  }
  function close(){
    if(dialog.open)dialog.close()
    if(sights.open)sights.close()
    if(guide.open)guide.close()
    if(manual.open)manual.close()
    climatePop.hidden=true
    reveal()
  }
  function action(a:Action) {
    if(a==='climate') {
      climatePop.hidden=!climatePop.hidden
      key('climate').setAttribute('aria-expanded',String(!climatePop.hidden))
      syncCabGuideVisibility()
      reveal()
      return
    }
    if(a==='settings'||a==='choose'||a==='guide'||a==='manual') {
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      if(a==='guide'&&guide.open){guide.close();reveal();return}
      if(a==='manual'&&manual.open){manual.close();reveal();return}
      close()
      ;(a==='settings'?dialog:a==='choose'?sights:a==='guide'?guide:manual).showModal()
      return
    }
    if(a==='quiet') {
      close()
      quiet=!quiet
      hud.classList.toggle('quiet',quiet)
      if(quiet)canvas.focus()
      return
    }
    if(dialog.open||sights.open||guide.open||manual.open)close()
    if(a==='home'||a==='exit') {
      quiet=false
      hud.classList.remove('quiet')
    }
    controls.action(a)
    reveal()
  }
  for(const d of [dialog,sights,guide,manual]) {
    d.addEventListener('click',event=>{if(event.target===d)d.close()})
    d.addEventListener('close',reveal)
    d.querySelector('button.close')?.addEventListener('click',()=>d.close())
  }
  hud.addEventListener('click',event=>{
    const target=(event.target as Element)?.closest('button')
    if(!target)return
    const {do:a,view,time,station,cab,season,weather}=target.dataset
    if(cab==='guide'){cabGuideOpen=!cabGuideOpen;syncCabGuideVisibility();reveal()}
    if(season){controls.season(season as Season);reveal()}
    if(weather){controls.weather(weather as Weather);reveal()}
    if(a)action(a as Action)
    if(view!==undefined){close();controls.choose(Number(view))}
    if(station!==undefined){close();controls.station(station);reveal()}
    if(time!==undefined)controls.time(Number(time))
    if(event.detail)target.blur()
  },options)
  hour.oninput=()=>controls.time(Number(hour.value))
  quality.onchange=()=>controls.quality(quality.value as Quality)
  reflection.onchange=()=>controls.water(reflection.value as Quality)
  auto.onchange=()=>controls.auto(auto.checked)
  autoTime.onchange=()=>controls.autoTime(autoTime.checked)
  compact.onchange=()=>controls.compact(compact.checked)
  waveScale.oninput=()=>controls.wave(Number(waveScale.value))
  document.addEventListener('pointerdown',e=>{
    if(climatePop.hidden)return
    const t=e.target as Element|null
    if(!t?.closest('.climate-pop')&&!t?.closest('[data-do="climate"]')){
      climatePop.hidden=true
      key('climate').setAttribute('aria-expanded','false')
      syncCabGuideVisibility()
    }
  },options)
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.isComposing)return
    if(e.code==='Slash'||e.code==='F1'){
      if(e.code==='Slash'&&!e.shiftKey&&lastMode!=='drive'&&!manual.open)return
      e.preventDefault()
      if(manual.open){manual.close();reveal()}
      else if(lastMode==='drive'){cabGuideOpen=!cabGuideOpen;syncCabGuideVisibility();reveal()}
      else action('manual')
      return
    }
    if(dialog.open || sights.open || guide.open || manual.open){
      if(e.code==='KeyL'&&guide.open){e.preventDefault();guide.close();reveal()}
      if(e.code==='Escape'&&manual.open){e.preventDefault();manual.close();reveal()}
      return
    }
    const focused=e.target instanceof HTMLElement?e.target:null
    if(focused?.closest('input,select,textarea,[contenteditable=true]'))return
    if(e.code==='Space'&&focused?.closest('button'))return
    if(e.code==='Tab') {if(quiet)action('quiet');reveal();return}
    if(e.code==='Escape'){
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      if(!climatePop.hidden){climatePop.hidden=true;key('climate').setAttribute('aria-expanded','false');syncCabGuideVisibility();return}
      if(quiet)action('quiet')
      else if(lastMode==='film'||lastMode==='follow'||lastMode==='window'||lastMode==='drive')action('exit')
      else reveal()
      return
    }
    if(lastMode==='drive') return
    if(/^Digit[1-8]$/.test(e.code)) {
      controls.choose(Number(e.code.slice(-1))-1)
      reveal();e.preventDefault()
      return
    }
    if(e.code==='KeyY'||e.code==='KeyJ'){
      e.preventDefault()
      if(e.code==='KeyY'){
        const list:Season[]=['spring','summer','autumn','winter']
        const cur=hud.dataset.season as Season||'spring'
        controls.season(list[(list.indexOf(cur)+1)%list.length])
      }else{
        const list:Weather[]=['clear','overcast','rain','snow','storm']
        const cur=hud.dataset.weather as Weather||'clear'
        controls.weather(list[(list.indexOf(cur)+1)%list.length])
      }
      reveal()
      return
    }
    const map:Record<string,Action>={
      KeyX:'crouch',KeyF:'seat',KeyM:'sound', KeyH:'quiet', KeyP:'stats', KeyT:'day', KeyV:'fly', KeyC:'film',
      KeyL:'guide',Space:'motion',KeyR:'home',KeyG:'photo',
    }
    if(lastMode==='view'||lastMode==='film'||lastMode==='follow'||lastMode==='window'){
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
    if(quiet&&(media.matches||lastMode==='view'||lastMode==='film'||lastMode==='follow'||lastMode==='window'))action('quiet')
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
    for(const el of keys(a)){
      if(el.title!==title) {
        el.title=title
        el.setAttribute('aria-label',title)
      }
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
      if(s.mode==='follow')notify('拖动环绕列车 · 滚轮/双指缩放 · 双击复位',3600)
      if(s.mode==='window')notify('拖动环顾车窗与车厢 · 滚轮调焦 · 双击复位',3600)
      if(s.mode==='drive'){
        climatePop.hidden=true
        key('climate').setAttribute('aria-expanded','false')
        if(!cabGuideOpen)notify('点击右上角「? 指南」或按 ? 查看驾驶速查',3200)
      }
      reveal()
    }
    const modeLabel=s.mode==='film'?'电影巡游':s.mode==='follow'?'列车跟随':s.mode==='window'?'车厢观光':s.mode==='drive'?(s.cab?.manual?'手动驾驶':'自动驾驶'):s.mode==='fly'?'Q / E　升降':s.seated?'F 起身':s.riding?'F 入座':'X 下蹲 / 站起'
    const titleLabel=s.mode==='film'?s.sceneName:s.mode==='follow'?(s.stationCode?s.stationCode+' · ':'')+s.sceneName:s.mode==='window'?(s.stationCode?s.stationCode+' · ':'')+'车窗漫游':s.mode==='drive'?(s.cab?.cabEnd===-1?'307 車掌室':'357 運転室'):s.mode==='fly'?'自由飞行':s.seated?'已入座':s.crouched?'下蹲':s.riding?'车厢内':'第一人称'
    copy(find('.compass b'),titleLabel)
    copy(find('.compass small'),modeLabel)
    for(const el of keys('film')){
      const span=el.querySelector('span')
      if(span)copy(span,s.mode==='film'?(el.classList.contains('chip')?'电影巡游':'退出巡游'):'电影巡游')
      el.setAttribute('aria-pressed',String(s.mode==='film'))
    }
    label('film',s.mode==='film'?'退出巡游 · C':'电影巡游 · C')
    for(const el of keys('follow'))el.setAttribute('aria-pressed',String(s.mode==='follow'))
    for(const el of keys('window'))el.setAttribute('aria-pressed',String(s.mode==='window'))
    for(const el of keys('drive'))el.setAttribute('aria-pressed',String(s.mode==='drive'))
    for(const el of keys('walk'))el.setAttribute('aria-pressed',String(s.mode==='walk'))
    const cabDeck=find('.cab-deck')
    cabDeck.hidden=s.mode!=='drive'
    syncCabGuideVisibility()
    if(s.mode==='drive'&&s.cab){
      const c=s.cab
      const checks=[
        c.pilotDoorsClosed,
        c.reverser===1,
        c.brake===0,
        c.notch>0||c.speedKmh>1,
        ['完美停靠','精准停靠','良好停靠'].includes(c.stopGrade),
      ]
      let firstOpen=checks.findIndex(v=>!v)
      cabGuide.querySelectorAll<HTMLLIElement>('.cg-steps li').forEach((li,i)=>{
        const done=checks[i]
        li.classList.toggle('is-done',done)
        li.classList.toggle('is-next',!done&&i===firstOpen)
        const badge=li.querySelector('i')
        if(badge)copy(badge,done?'✓':String(i+1))
      })
      copy(find('#cab-kmh'),String(Math.round(c.speedKmh)))
      copy(find('#cab-lim'),'/ '+Math.round(c.speedLimitKmh))
      copy(find('#cab-rev'),c.reverser>0?'F':c.reverser<0?'R':'N')
      copy(find('#cab-notch'),'P'+c.notch)
      copy(find('#cab-brake'),c.brake===0?'緩':c.brake>=6?'EB':'B'+c.brake)
      copy(find('#cab-door'),c.door>0.05?'開扉':'戸閉')
      find('#cab-ats').hidden=!c.atsAlert
      copy(find('#cab-station'),c.nextStationCode+' '+c.nextStationName)
      copy(find('#cab-dist'),c.nextStationDistM.toFixed(1)+' m')
      const align=find('#cab-align')
      const showAlign=Math.abs(c.nextStationDistM)<=30
      align.hidden=!showAlign
      if(showAlign){
        const pct=Math.max(4,Math.min(96,50-(c.nextStationDistM/30)*46))
        find('#cab-align-mark').style.left=pct+'%'
      }
      const grade=find('#cab-grade')
      grade.hidden=!c.stopGrade
      if(c.stopGrade)copy(grade,c.stopGrade)
      copy(key('cabManual'),c.manual?'手动':'自动')
      key('cabManual').setAttribute('aria-pressed',String(c.manual))
      key('cabLight').setAttribute('aria-pressed',String(c.headlight!=='off'))
      key('cabWiper').setAttribute('aria-pressed',String(c.wiperOn))
      key('cabDoor').setAttribute('aria-pressed',String(c.doorTarget===1))
      key('cabEnd').setAttribute('aria-pressed',String(c.cabEnd===-1))
      copy(key('cabEnd'),c.cabEnd===-1?'307端':'357端')
    }
    const speedSpan=find('.speed-chip span')
    copy(speedSpan,shortRate(s.playbackRate))
    label('speed','播放速度 '+shortRate(s.playbackRate)+' · 点击切换')
    // Highlight current & next station in compact route strip & guide cards
    const activeCode=s.stationCode||'SK01'
    const nextCode=s.nextStation||''
    hud.querySelectorAll<HTMLButtonElement>('[data-station]').forEach(el=>{
      const id=el.dataset.station!
      el.classList.toggle('is-active',id===activeCode)
      el.classList.toggle('is-next',id!==activeCode&&id===nextCode)
    })
    label('motion',s.stopped?'继续动态 · 空格':'暂停动态 · 空格')
    setSymbol(key('motion'),s.stopped?'play':'pause')
    setSymbol(key('sound'),s.sound?'volume':'mute')
    key('sound').setAttribute('aria-pressed',String(s.sound))
    label('sound',s.sound?'关闭环境声 · M':'开启环境声 · M')
    setSymbol(key('day'),s.hour<6||s.hour>=18.5?'moon':'sun')
    copy(button('day'),time)
    const seasonText:Record<Season,string>={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}
    const weatherText:Record<Weather,string>={clear:'晴',overcast:'阴',rain:'雨',snow:'雪',storm:'暴风'}
    hud.dataset.season=s.season
    hud.dataset.weather=s.weather
    copy(button('climate'),`${seasonText[s.season]} · ${weatherText[s.weather]}`)
    key('climate').setAttribute('aria-expanded',String(!climatePop.hidden))
    hud.querySelectorAll<HTMLButtonElement>('[data-season]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.season===s.season)))
    hud.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.weather===s.weather)))
    if(!waveScale.matches(':active'))waveScale.value=String(s.waveScale)
    copy(find('#wave-val'),s.waveScale.toFixed(1)+'×')
    const stationPrefix=s.stationCode?s.stationCode+' ':''
    const rail=!s.running?'运行电车':stationPrefix+s.train.state+' · '+s.train.next+' 秒'
    copy(button('train'),rail)
    label('train',!s.running?'运行电车':(s.train.t<25?'距发车 ':'距到站 ')+s.train.next+' 秒')
    key('train').disabled=s.running
    const res=s.width+' × '+s.height
    copy(find('#resolution'),res)
    if(!hour.matches(':active')) hour.value=String(s.hour)
    copy(find('#hhmm'),time)
    quality.value=s.quality;reflection.value=s.reflection;auto.checked=s.auto;autoTime.checked=s.autoTime;compact.checked=s.compact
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
