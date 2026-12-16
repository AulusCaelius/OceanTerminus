import{$ as e,A as t,B as n,C as r,D as i,E as a,F as o,G as s,H as c,I as l,J as u,K as d,L as f,M as p,N as m,O as h,P as g,Q as _,R as v,S as y,T as b,U as x,V as S,W as C,X as w,Y as T,Z as E,_ as D,a as O,at as k,b as A,c as j,ct as ee,d as M,et as te,f as ne,g as N,h as P,i as re,it as ie,j as ae,k as F,l as I,lt as oe,m as L,n as R,nt as z,o as se,ot as ce,p as le,q as ue,r as de,rt as B,s as fe,st as V,t as H,tt as pe,u as U,v as me,w as he,x as W,y as ge,z as _e}from"./three-CYmyZAAX.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function ve(e){let t=new V,n=new s,r=new ge(0,0,0,`YXZ`),i=new s,a=0,o=0,c=0,l=0,u=0,d=!1,f=new V(0,0,1),p=0,m=0,h=0,g=0,_={height:0,sway:0,roll:0,contact:0,railX:0,railY:0};function v(){a=o=c=l=0,d=!1,p=m=h=g=0,_.railX=_.railY=0,_.height=_.sway=_.roll=_.contact=0}function y(s,v,y,b,x,S=0){t.copy(e.position),n.copy(e.quaternion),r.setFromQuaternion(n,`YXZ`);let C=r.y,w=C-u;if(_.contact=0,s>0){let e=Math.min(4.75,v/s),t=.56+.17*e,n=o;o+=Math.PI*v/t,Math.floor(o/Math.PI)!==Math.floor(n/Math.PI)&&(_.contact=Math.min(1,e/2));let r=Math.min(1,e/1.55)*(1+.19*Math.max(0,e-1.6));c+=(r-c)*(1-Math.exp(-s*13));let i=d?Math.atan2(Math.sin(w),Math.cos(w))/s:0;l+=(Math.max(-1,Math.min(1,i*.43))-l)*(1-Math.exp(-s*9));let a=(S-p)/s,u=d&&Math.abs(a)<3?Math.max(-1,Math.min(1,-a/1.6)):0;m+=(u-m)*(1-Math.exp(-s*6));let f=Math.abs(S);g=(g+f*s)%9.25;let y=g,b=g-1.24,x=Math.exp(-6*y*y)+Math.exp(-6*b*b),C=Math.min(1,f/10)*(.004*x+.0018*Math.sin(y*6*Math.PI/9.25));h+=(C-h)*(1-Math.exp(-s*25)),d=!0}p=S,u=C,_.railX=y?0:.009*m,_.railY=y?0:h;let T=x?0:Math.max(0,Math.min(1,(t.z-.24)/.72)),E=y||x?0:c*(b?.45:1)*(.36+.64*T);a+=((x?.39:b?.61:0)-a)*(y||x?1:1-Math.exp(-s*15)),_.height=.075*T-a-E*(.024*Math.cos(2*o)+.004*Math.cos(4*o-.6)),_.sway=.022*E*Math.cos(o-.3),_.roll=.009*E*Math.cos(o+.3)+(y?0:.012*l),e.position.x+=Math.cos(C)*_.sway+_.railX,e.position.z-=Math.sin(C)*_.sway,e.position.y+=_.height+_.railY,r.set(.005*E*Math.sin(2*o-.4),.003*E*Math.sin(o),_.roll),e.quaternion.multiply(i.setFromEuler(r)),_.railX&&e.quaternion.premultiply(i.setFromAxisAngle(f,-.52*_.railX))}function b(){e.position.copy(t),e.quaternion.copy(n),e.updateMatrixWorld()}return{apply:y,restore:b,reset:v,pose:_}}var ye=[{id:`platform`,name:`海边站台`,jp:`海の終着駅`,eye:[23.2,3.32,-13.1],aim:[5.6,2.65,.46],fov:34.8},{id:`train`,name:`汐風電鉄`,jp:`307 / 357`,eye:[16.65,1.91,-5.86],aim:[10,2.14,-1.03],fov:42},{id:`entrance`,name:`木造站房`,jp:`駅舎の入口`,eye:[3.94,2.09,.39],aim:[2.1,2.73,4.02],fov:63},{id:`end`,name:`轨道尽头`,jp:`線路の先`,eye:[11.2,2.04,.79],aim:[17.2,1.4,-1.1],fov:54},{id:`sakura`,name:`樱树下`,jp:`桜の木陰`,eye:[9.46,1.87,3.15],aim:[6,2.93,2.59],fov:68},{id:`street`,name:`仲见世商店街`,jp:`仲見世通り`,eye:[-2.65,5.88,32.51],aim:[-4.15,7.23,37.35],fov:62},{id:`island`,name:`小岛全景`,jp:`春の島`,eye:[79,66,-92],aim:[-13.5,3.8,49],fov:39},{id:`walk`,name:`站台漫步`,jp:`ホーム散歩`,eye:[5.21,2.16,1.62],aim:[1.55,1.96,1.62],fov:64}];function be(e,t){e.position.fromArray(t.eye),e.lookAt(...t.aim),xe(e,t.fov)}function xe(e,t){let n=e.aspect,r=p.clamp((1.68-n)*.65,0,.86);e.fov=Math.min(91,p.radToDeg(2*Math.atan(Math.tan(p.degToRad(t/2))*(1+r)))),e.updateProjectionMatrix(),e.updateMatrixWorld()}var Se=new V,Ce=new V,we=new V;function Te(e,t,n,r){e.position.lerpVectors(Se.fromArray(t.eye),Ce.fromArray(n.eye),r),e.lookAt(we.lerpVectors(Se.fromArray(t.aim),Ce.fromArray(n.aim),r)),xe(e,p.lerp(t.fov,n.fov,r))}var Ee={sun:`<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>`,moon:`<path d="M21 13a9 9 0 0 1-10-10 9.3 9.3 0 1 0 10 10Z"/>`,volume:`<path d="M3 9v6h4l5 4V5L7 9H3Zm12 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>`,mute:`<path d="M3 9v6h4l5 4V5L7 9H3Zm13 1 5 5m-5 0 5-5"/>`,settings:`<path d="M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>`,next:`<path d="m9 5 7 7-7 7"/>`,previous:`<path d="m15 5-7 7 7 7"/>`,film:`<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>`,walk:`<circle cx="14" cy="4" r="2"/><path d="m6 22 4-5 1-5m-6 1 1-3 6-3 3 5 4 1m-7-6-1 7 4 3 1 5"/>`,exit:`<path d="M5 5l14 14M5 19 19 5"/>`,train:`<rect x="5" y="2" width="14" height="16" rx="3"/><path d="M5 11h14m-7-8v8M9 18l-3 4m9-4 3 4M8 15h1m6 0h1"/>`,pause:`<path d="M8 5v14M16 5v14" stroke-width="4"/>`,play:`<path d="M6 4v16l14-8Z" fill="currentColor"/>`,compass:`<circle cx="12" cy="12" r="9"/><path d="M16 8 14 14 8 16 10 10Z"/>`,up:`<path d="m6 15 6-6 6 6"/>`,save:`<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13" r="4"/>`},G=e=>`<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round">${Ee[e]}</svg>`,De=`<svg class="crest" viewBox="0 0 55 55" aria-hidden="true"><circle cx="27.5" cy="27.5" r="25" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="27" cy="20" r="8.5" fill="#ffdb97"/><path d="M9 29q5-4 12 0t13 0 12 0M10 35q5-4 11 0t13 0 11 0M16 40q5 4 12 2t11-2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`,K=(e,t,n,r=`round`)=>`<button type="button" data-do="${e}" class="${r}" aria-label="${t}" title="${t}">${n}</button>`,Oe=`<option value="high">高</option><option value="medium">中</option><option value="low">低</option>`,ke=e=>String(e).padStart(2,`0`),Ae=e=>ke(Math.floor(Math.round(e*60)/60)%24)+`:`+ke(Math.round(e*60)%60);function je(e,t,n){let r=document.getElementById(`hud`);r.innerHTML=`
    <header>
      <button class="brand" data-do="home" aria-label="海边终着站，回到主站台" title="回到主站台 · R">
        ${De}<span>海边终着站<small>OCEAN TERMINUS</small></span>
      </button>
      <nav aria-label="环境设置">
        ${K(`day`,`切换时间 · T`,G(`sun`)+`<span>15:00</span>`,`pill`)}
        ${K(`sound`,`开启环境声 · M`,G(`mute`))}
        ${K(`settings`,`画质和操作说明`,G(`settings`))}
      </nav>
    </header>
    <div class="bottom">
      <nav class="travel" aria-label="选择机位">
        ${K(`previous`,`上一个机位`,G(`previous`))}
        <button class="location" data-do="choose" aria-label="查看全部机位" aria-haspopup="dialog">
          <span class="eyebrow">01 / 08</span><span class="place" aria-live="polite">海边站台</span>${G(`up`)}
        </button>
        ${K(`next`,`下一个机位`,G(`next`))}
      </nav>
      <div class="compass"><b></b><small></small></div>
      <div class="actions">
        ${K(`motion`,`暂停动态 · 空格`,G(`pause`))}
        ${K(`film`,`电影巡游 · C`,G(`film`)+`<span>电影巡游</span>`,`pill`)}
        ${K(`walk`,`第一人称 · W`,G(`walk`)+`<span>第一人称</span>`,`pill primary`)}
        ${K(`exit`,`退出漫游或电影`,G(`exit`)+`<span>返回站台</span>`,`pill`)}
      </div>
    </div>
    <div class="rail">${K(`train`,`开始运行电车`,G(`train`)+`<span>运行电车</span>`,`pill`)}</div>
    <output class="notice" role="status"></output>
    <div class="metrics" hidden></div>
    <i class="reticle"></i>

    <dialog aria-labelledby="settings-heading" id="options">
      <div class="paper">
        <button class="close" aria-label="关闭设置">${G(`exit`)}</button>
        <h2 id="settings-heading">环境与操作</h2>
        <div class="time"><label for="hour">当地时间</label><output id="hhmm" for="hour"></output></div>
        <input id="hour" type="range" min="0" max="23.98333333" step="0.0833333333">
        <div class="periods"><button data-time="6.25">清晨</button><button data-time="15">午后</button><button data-time="17.45">夕照</button><button data-time="20.5">夜晚</button></div>
        <div class="grid">
          <label>画质<select id="quality">${Oe}</select></label>
          <label>水面反射<select id="reflection">${Oe}</select></label>
        </div>
        <label class="auto"><input type="checkbox" id="auto">自动调整分辨率 <small id="resolution"></small></label>
        <label class="auto" id="packing" hidden><input type="checkbox" id="compact">节省显存 <small>略降色彩精度</small></label>
        <div class="options-row">${K(`crouch`,`下蹲或站起 · X`,`下蹲 / 站起`,`plain`)}${K(`seat`,`入座或起身 · F`,`入座 / 起身`,`plain`)}</div>
        <hr><h3>探索小岛</h3>
        <p><kbd>WASD</kbd> 移动，按住 <kbd>Shift</kbd> 快走。鼠标、拖动或方向键环顾，<kbd>Esc</kbd> 释放鼠标。</p>
        <p>朝绿色标记走，开门时可上车。穿过候车厅，顺石阶上山到神社，或从西港沿小径去灯塔。</p>
        <p class="touch-hint">触屏时左半屏滑动行走，右半屏拖动看风景。</p>
        <p><kbd>1–8</kbd> 机位　<kbd>V</kbd> 飞行　<kbd>Q / E</kbd> 升降<br><kbd>R</kbd> 回站　<kbd>H</kbd> 隐藏界面　<kbd>G</kbd> 拍照　<kbd>P</kbd> 帧率</p>
        <div class="options-row">
          ${K(`fly`,`飞行模式 · V`,G(`compass`)+`飞行`,`plain`)}
          ${K(`quiet`,`隐藏界面 · H`,`隐藏界面`,`plain`)}
          ${K(`photo`,`保存无界面截图`,G(`save`)+`拍照`,`plain`)}
        </div>
      </div>
    </dialog>
    <dialog aria-labelledby="views-heading" id="sights">
      <div class="paper">
        <button class="close" aria-label="关闭机位列表">${G(`exit`)}</button>
        <h2 id="views-heading">沿线风景</h2>
        <div class="list">${ye.map((e,t)=>`<button data-view="${t}"><small>${ke(t+1)}</small>${e.name}<span lang="ja">${e.jp}</span></button>`).join(``)}</div>
      </div>
    </dialog>`,r.hidden=n;let i=e=>r.querySelector(e),a=e=>i(`[data-do="`+e+`"]`),o=e=>a(e).querySelector(`span`),s=i(`#options`),c=i(`#sights`),l=i(`#hour`),u=i(`#quality`),d=i(`#reflection`),f=i(`#auto`),p=i(`#compact`);i(`#packing`).hidden=!t.canPack;let m=i(`.notice`),h=i(`.metrics`),g=matchMedia(`(pointer:coarse)`),_=new AbortController,v={signal:_.signal},y=!1,b=0,x=0,S=``,C=`view`;function w(e,t=2800){m.textContent=e,clearTimeout(b),b=window.setTimeout(()=>m.textContent=``,t)}function T(){clearTimeout(x),r.classList.remove(`faded`),(C===`film`||C===`fly`||C===`walk`)&&(x=window.setTimeout(()=>{s.open||c.open||r.matches(`:focus-within`)||r.classList.add(`faded`)},4300))}function E(){s.open&&s.close(),c.open&&c.close(),T()}function D(n){n===`settings`||n===`choose`?(document.pointerLockElement===e&&document.exitPointerLock(),(n===`settings`?s:c).showModal()):n===`quiet`?(E(),y=!y,r.classList.toggle(`quiet`,y),y&&e.focus()):((s.open||c.open)&&E(),(n===`home`||n===`exit`)&&(y=!1,r.classList.remove(`quiet`)),t.action(n),T())}for(let e of[s,c])e.addEventListener(`click`,t=>{t.target===e&&e.close()}),e.addEventListener(`close`,T),e.querySelector(`button.close`)?.addEventListener(`click`,()=>e.close());r.addEventListener(`click`,e=>{let n=e.target?.closest(`button`);if(!n)return;let{do:r,view:i,time:a}=n.dataset;r&&D(r),i!==void 0&&(E(),t.choose(Number(i))),a!==void 0&&t.time(Number(a)),e.detail&&n.blur()},v),l.oninput=()=>t.time(Number(l.value)),u.onchange=()=>t.quality(u.value),d.onchange=()=>t.water(d.value),f.onchange=()=>t.auto(f.checked),p.onchange=()=>t.compact(p.checked),window.addEventListener(`keydown`,n=>{if(n.altKey||n.metaKey||n.ctrlKey||n.repeat||n.isComposing||s.open||c.open)return;let r=n.target instanceof HTMLElement?n.target:null;if(r?.closest(`input,select,textarea,[contenteditable=true]`)||n.code===`Space`&&r?.closest(`button`))return;if(n.code===`Tab`){y&&D(`quiet`),T();return}if(n.code===`Escape`){document.pointerLockElement===e&&document.exitPointerLock(),y?D(`quiet`):C===`film`?D(`exit`):T();return}if(/^Digit[1-8]$/.test(n.code)){t.choose(Number(n.code.slice(-1))-1),T(),n.preventDefault();return}let i={KeyX:`crouch`,KeyF:`seat`,KeyM:`sound`,KeyH:`quiet`,KeyP:`stats`,KeyT:`day`,KeyV:`fly`,KeyC:`film`,Space:`motion`,KeyR:`home`,KeyG:`photo`};if(C===`view`||C===`film`){for(let e of[`KeyW`,`KeyA`,`KeyD`,`KeyS`])i[e]=`walk`;i.ArrowLeft=`previous`,i.ArrowRight=`next`}n.code in i&&(n.preventDefault(),D(i[n.code]))},{...v,capture:!0}),document.addEventListener(`pointerlockchange`,()=>{document.pointerLockElement!==e&&T(),r.classList.toggle(`locked`,document.pointerLockElement===e)},v),window.addEventListener(`pointermove`,e=>{!document.pointerLockElement&&e.buttons===0&&r.classList.contains(`faded`)&&T()},v),e.addEventListener(`pointerdown`,()=>{y&&(g.matches||C===`view`||C===`film`)&&D(`quiet`),T()},v);function O(e,t){if(e.dataset.symbol!==t){let n=e.querySelector(`svg`);n&&(n.outerHTML=G(t)),e.dataset.symbol=t}}function k(e,t){a(e).title!==t&&(a(e).title=t,a(e).setAttribute(`aria-label`,t))}let A=(e,t)=>{e.textContent!==t&&(e.textContent=t)};function j(t){if(n)return;let s=Ae(t.hour),_=t.mode===`view`,v=ye[t.index].name;(t.mode!==C||S!==v)&&(C!==t.mode&&(clearTimeout(b),m.textContent=``),S=v,C=t.mode,r.dataset.mode=t.mode,A(i(`.place`),v),A(i(`.eyebrow`),ke(t.index+1)+`  /  08`),c.querySelectorAll(`button[data-view]`).forEach((e,n)=>e.setAttribute(`aria-current`,String(n===t.index))),t.mode===`walk`&&t.seated?w(g.matches?`拖动画面环顾 · 在设置里选择起身`:`点击画面环顾 · F 起身 · M 开启声音`,4200):t.mode===`walk`&&w(g.matches?`左侧移动 · 右侧环顾`:document.pointerLockElement===e?`WASD 移动 · Esc 释放鼠标 · X 下蹲 · F 入座`:`WASD 移动 · 点击锁定鼠标 · X 下蹲 · F 入座`,4200),t.mode===`fly`&&w(`WASD 飞行 · Q 降低 · E 升高 · V 落地`),T()),A(i(`.compass b`),t.mode===`film`?t.sceneName:t.mode===`fly`?`自由飞行`:t.seated?`已入座`:t.crouched?`下蹲`:t.riding?`车厢内`:`第一人称`),A(i(`.compass small`),t.mode===`film`?`电影巡游`:t.mode===`fly`?`Q / E　升降`:t.seated?`F 起身`:t.riding?`F 入座`:`X 下蹲 / 站起`),A(o(`film`),t.mode===`film`?`退出巡游`:`电影巡游`),k(`film`,t.mode===`film`?`退出巡游 · C`:`电影巡游 · C`),k(`motion`,t.stopped?`继续动态 · 空格`:`暂停动态 · 空格`),O(a(`motion`),t.stopped?`play`:`pause`),O(a(`sound`),t.sound?`volume`:`mute`),a(`sound`).setAttribute(`aria-pressed`,String(t.sound)),k(`sound`,t.sound?`关闭环境声 · M`:`开启环境声 · M`),O(a(`day`),t.hour<6||t.hour>=18.5?`moon`:`sun`),A(o(`day`),s);let y=t.running?t.train.state+` · `+t.train.next+` 秒`:`运行电车`;A(o(`train`),y),k(`train`,t.running?(t.train.t<25?`距发车 `:`距到站 `)+t.train.next+` 秒`:`运行电车`),a(`train`).disabled=t.running;let x=t.width+` × `+t.height;A(i(`#resolution`),x),l.matches(`:active`)||(l.value=String(t.hour)),A(i(`#hhmm`),s),u.value=t.quality,d.value=t.reflection,f.checked=t.auto,p.checked=t.compact,h.hidden=!t.stats,t.stats&&A(h,t.fps.toFixed(1)+` FPS    `+x+`    `+t.calls+` calls`),r.classList.toggle(`stopped`,t.stopped),t.stopped&&!_&&r.classList.remove(`faded`)}return{notify:w,update:j,dispose(){clearTimeout(b),clearTimeout(x),_.abort(),E(),r.innerHTML=``}}}var Me=23,Ne=6;function Pe(e){return e*e*e*(10+e*(-15+6*e))}function Fe(e){let t=p.euclideanModulo(e,77),n=t>=54,r=t>=25&&t<48,i=r?(t-25)/Me:n?1-(t-25-Me-Ne)/Me:t<25?0:1,a=-148*Pe(i),o=-148/Me*30*i*i*(1-i)*(1-i)*(n?-1:1),s=Math.min(p.smoothstep(t,1,2.7),1-p.smoothstep(t,21.2,23.1)),c=Math.ceil((t<25?25:77)-t);return{t,x:a,speed:o,door:s,state:t<1?`停靠`:t<2.7?`开门`:t<21.2?`可上车`:t<23.1?`关门`:t<25?`即将发车`:r?`离站`:n?`进站`:`折返`,next:c,inbound:n,out:r}}function Ie(){let e=new r,t=new r,n=new r,i=Array.from({length:4},()=>new r);e.name=`汐風電鉄 • 307 / 357`,t.name=`Sliding leaves west`,n.name=`Sliding leaves east`,e.add(t,n,...i);let a=new r,s=new v({color:3753046,roughness:.48,metalness:.6}),c=new v({color:1975083,roughness:.7}),l=new v({color:5706520,emissive:0xff311b}),u=new v({color:1267780,emissive:65422}),d=new o(new P(.046,.074,3.27,12),s);d.position.y=1.635;let f=new o(new j(.21,.7,.33),c);f.position.y=3.06,a.add(d,f);for(let[e,t]of[u,l].entries()){let n=new o(new z(.095,14,10),t);n.scale.x=.55,n.position.set(.11,3.198-.285*e,0);let r=new o(new P(.115,.115,.2,16,1,!0,0,Math.PI),s);r.rotation.set(0,0,-Math.PI/2),r.position.set(.19,n.position.y,0),a.add(n,r)}let m=new o(new j(.38,.85,.38),new v({color:0xaaa9a2}));m.position.y=.19,a.add(m),a.traverse(e=>{e.castShadow=!0,e.receiveShadow=!0}),a.position.set(-16.88,0,.34);let h=new Map;function g(a){if(a.startsWith(`Train_Step_`))return i[Number(a.slice(-1))];if(a.startsWith(`Train_Door_`))return a.endsWith(`_L`)?t:n;let o=a.match(/^Train_Wheel_(?:Flange|Tread)_B([1-4])_A([12])_/);if(o){let t=o[1]+o[2];if(!h.has(t)){let n=new r;n.name=`Axle `+t,h.set(t,n),e.add(n)}return h.get(t)}return e}function _(r){e.position.x=r.x,i.forEach((e,t)=>{e.position.z=.29*t/3*p.smoothstep(r.door,0,.62)}),t.position.z=n.position.z=.082*p.smoothstep(r.door,0,.25),n.position.x=.5*p.smoothstep(r.door,.18,1),t.position.x=-n.position.x;let a=r.t>23.4&&r.t<32;l.emissiveIntensity=a?.025:2.1,u.emissiveIntensity=a?2.2:.025;for(let e of h.values())e.rotation.z=-r.x/.32}return{root:e,signal:a,parent:g,update:_,wheels:h}}function q(e,t,n){return{id:`film`,name:``,jp:``,eye:e,aim:t,fov:n}}var Le=q([23.2,3.32,-13.1],[5.6,2.65,.46],34),Re=[[0,`海边站台`,Le,q([21,2.7,-12],[6,2.6,1.31],36)],[7,`木造站房`,q([4.38,2.17,.59],[2.81,2.64,3.88],56),q([3.09,2.05,.4],[1.83,2.78,3.95],65)],[11,`候车厅`,q([1.47,2.34,7.17],[1.22,2.12,4.1],70),q([1.28,2.32,4.81],[.29,2,.2],59)],[16,`发车铃`,q([1.92,1.74,1.57],[-1.2,1.97,-.49],57),q([2.89,2.13,1.2],[-1.82,1.88,-.49],53)],[21,`出发`,q([3.25,1.35,-5.18],[-1.68,1.99,-.96],45),q([1.04,2.64,-6.84],[-11,2.49,-.7],49)],[29,`海风`,q([10.41,2.23,1.07],[16.28,1.39,-.96],53),q([11.98,1.72,.62],[16.62,1.37,-1.42],51)],[35,`樱树下`,q([9.66,1.85,3.2],[6,3.11,2.54],67),q([8.61,2.21,2.83],[5.9,2.99,2.47],66)],[41,`沿街而上`,q([-1.75,4.69,27.1],[-3.4,6.3,32.2],63),q([-3.43,6.22,34.5],[-4.3,7.82,39.6],63)],[48,`半岛`,q([79,66,-92],[-13.5,3.8,49],39),q([51,52,-86],[-8,4,50],42)],[53,`车窗`,q([5.96,2.48,-1.1],[10.47,2.36,-2.34],68),q([7.12,2.31,-1.15],[9.7,2.28,-2.65],65),!0],[58,`归途`,q([16,6.71,-15],[-5,2.3,-1],29),q([7,3.91,-13],[-5.34,2.45,-.84],34),!0],[62,`进站`,q([18.55,1.98,-6.33],[9.37,1.96,-1.09],35),q([16.72,1.93,-5.61],[10,2.15,-1.04],43),!0],[69,`终着站`,q([16.78,3.81,-11.43],[-1.37,2.39,.32],33),Le]],ze=new Map(Re.map(([e,,t,n])=>[e,[structuredClone(t),structuredClone(n)]]));function Be(e,t){let n=p.euclideanModulo(t,77),r=0;for(let e=1;e<Re.length;e++)n>=Re[e][0]&&(r=e);let[i,a,o,s,c]=Re[r],l=(n-i)/((Re[r+1]?.[0]??77)-i),u=.59*l+.41*l*l*(3-2*l),[d,f]=ze.get(i);if(c){let e=Fe(n+5).x;d.eye[0]=o.eye[0]+e,f.eye[0]=s.eye[0]+e,d.aim[0]=o.aim[0]+e,f.aim[0]=s.aim[0]+e}return Te(e,d,f,u),{index:r,name:a,t:n}}async function Ve(e,t){let n=new R().setMeshoptDecoder(H),r=`./assets/`,i=async t=>{let n=await new A().setResponseType(`arraybuffer`).loadAsync(r+t,n=>{e(t,n.loaded,n.total)});if(!(n instanceof ArrayBuffer))throw Error(`资产读取异常 `+t);return e(t,n.byteLength,n.byteLength,!0),n},[a,s]=await Promise.all([i(`ocean.glb`),t?i(`occlusion.bin`):void 0]),[c,l]=await Promise.all([n.parseAsync(a,r),s&&crypto.subtle?.digest(`SHA-256`,a)]),{scene:u}=c;if(s&&t){let e=new DataView(s).getUint32(0,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(s,4,e))),r=l&&Array.from(new Uint8Array(l),e=>e.toString(16).padStart(2,`0`)).join(``);if(n.version!==1||r&&n.sha256!==r)throw Error(`模型与烘焙版本不一致，请成对更新资产。`);for(let r of u.children){let i=r instanceof o?[r]:r.children,a=n.meshes[r.name];if(!a||i.length!==a.length)throw Error(`烘焙对象不匹配 `+r.name);i.forEach((n,i)=>{let[c,l]=a[i];if(!(n instanceof o)||n.geometry.getAttribute(`position`).count!==l)throw Error(`烘焙顶点不匹配 `+r.name);t.set(n,new Uint8Array(s,4+e+c,l))})}}for(let e of[`Platform_Deck`,`Station_Main_Plaster`,`Train_Car1_Side_Green`,`Enoshima_Terrain`,`Sakura_FG_Trunk`])if(!u.getObjectByName(e))throw Error(`资源不完整，缺少 `+e);return u.updateMatrixWorld(!0),u}function He(e){let t=new Set,n=new Set;e.traverse(e=>{e instanceof o&&(n.add(e.geometry),Array.isArray(e.material)?e.material.forEach(e=>t.add(e)):t.add(e.material),`isInstancedMesh`in e&&`dispose`in e&&typeof e.dispose==`function`&&e.dispose())}),t.forEach(e=>e.dispose()),n.forEach(e=>e.dispose())}function Ue(e,t,n){let r=t.fog,i=t.environmentIntensity,a=new y(0xb6dafa,.0026),o=new me(0xffeed9,3.2),s=new b(0xb6dafa,0xddd2be,1.25),{shadow:c}=o,l={enabled:e.shadowMap.enabled,type:e.shadowMap.type,autoUpdate:e.shadowMap.autoUpdate};t.add(o,o.target,s),o.name=`Terminus • sun`,s.name=`Terminus • sky and ground bounce`,t.fog=a,e.shadowMap.enabled=!0,e.shadowMap.type=1,e.shadowMap.autoUpdate=!1,o.castShadow=!0,c.camera.near=1,c.camera.far=300,c.bias=-22e-6,c.normalBias=.014,c.radius=1.2;let u={uSeconds:{value:0},uSunDir:{value:new V},uSunTint:{value:new L},uDay:{value:1},uDusk:{value:0},uHorizon:{value:a.color.clone()},uZenith:{value:new L}},d=new V,f=new L;function m(e,t,n,r,i,a){return e.setHex(t).lerp(f.setHex(r),i).lerp(f.setHex(n),a)}let h=NaN,g=-1/0,_=`high`;function v(){e.shadowMap.needsUpdate=!0}function x(e){if(!Number.isFinite(e)||e===h)return;h=e;let n=(e-12)*Math.PI/12,r=-Math.sin(n),i=Math.cos(n)*.84+.045,a=.042-Math.cos(n)*1.05,l=u.uSunDir.value.set(r,i,a).normalize(),f=p.smoothstep(l.y,-.26,.26),g=p.smoothstep(l.y,-.26,.06)*(1-p.smoothstep(l.y,.06,.55)),_=p.smoothstep(l.y,-.06,.15);u.uDay.value=f,u.uDusk.value=g,m(u.uHorizon.value,3491181,0xffcd99,0xbde2fc,f,g),m(u.uZenith.value,463661,3755909,1465018,f,g),m(u.uSunTint.value,0x9cbfff,0xffb663,0xffe9cc,f,g),m(s.color,9616383,0xe5baad,0xafcfff,f,g*.36),m(s.groundColor,7833021,0xdc8453,0xe7bd97,f,g),s.intensity=.15+.86*f-.25*g,t.environmentIntensity=.039+.235*f-.135*g,o.color.copy(u.uSunTint.value);let y=(1-f)*(1-p.smoothstep(l.y,-.19,-.06));o.intensity=.22*y+_*(3.92-.38*g),c.intensity=p.smoothstep(o.intensity,0,.095),d.copy(l),l.y<-.06&&d.negate(),d.y=Math.max(.07,d.y),d.normalize(),v()}function S(t){_=t;let n=Math.min(e.capabilities.maxTextureSize,{high:3072,medium:2048,low:1024}[_]);c.mapSize.set(n,n),c.radius={high:1.08,medium:.94,low:.78}[_],v()}let C=new V,w=new V,T=new V,E=new V,D=new V(0,1,0),O=new V;function k(t){u.uSeconds.value=t,n.getWorldPosition(O);let r=p.smoothstep(O.y,20,64),i=u.uDusk.value;a.density=(.00273+.0018*i)*(1-r*(.15+.22*i)),a.color.copy(u.uHorizon.value).lerp(u.uZenith.value,.2*r*i);let s=27+85*r,l=2*s/c.mapSize.x,f=(e,t)=>e-p.clamp(e,-t,t);if(C.set(f(O.x,13),Math.max(2,O.y-1.3),3+f(O.z-3,15)),r>0){n.getWorldDirection(w);let e=s*(.86+.64*p.smoothstep(-w.y,.05,.36)),t=Math.min(e,(O.y-7)/Math.max(.28,-w.y));w.multiplyScalar(t).add(O),w.y=7,C.lerp(w,r)}T.crossVectors(D,d).normalize(),E.crossVectors(d,T);let m=l*(r>0?4:20),h=Math.round(C.dot(T)/m)*m,y=Math.round(C.dot(E)/m)*m,b=Math.round(C.dot(d)/2)*2;C.copy(d).multiplyScalar(b).addScaledVector(T,h).addScaledVector(E,y);let x=t-g,S=C.distanceToSquared(o.target.position),k=Math.abs(s-c.camera.right);(x<0||x>=1/(_===`low`?12:24)||S>(s*.13)**2||k>s*.08||x===0&&(S>1e-4||k>0))&&v(),e.shadowMap.needsUpdate&&(k>0&&(Object.assign(c.camera,{left:-s,right:s,top:s,bottom:-s}),c.camera.updateProjectionMatrix()),c.normalBias=Math.min(.057,Math.max(.01,l*.93)),c.bias=-l*.00155,o.target.position.copy(C),o.position.copy(C).addScaledVector(d,150),g=t)}return S(`high`),x(15),k(0),{sun:o,uniforms:u,markShadowsDirty:v,setTime:x,setQuality:S,update:k,dispose(){t.remove(o,o.target,s),t.fog=r,t.environmentIntensity=i,o.dispose(),s.dispose(),Object.assign(e.shadowMap,l)}}}function We(e){return()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0,e/4294967296)}function Ge(e,n,r,i=!0){let a=new N(e,n,r);return a.wrapS=E,a.wrapT=i?E:le,a.generateMipmaps=!0,a.minFilter=ae,a.magFilter=t,a.needsUpdate=!0,a}var J=e=>Math.max(0,Math.min(255,Math.round(e*255)));function Ke(){let e=65536,t=new Uint8Array(e*4),n=We(2401155);function r(t){let r=new Float32Array(e),i=4;for(let e of t){let t=Float32Array.from({length:i*i},()=>n()-.5);for(let n=0;n<256;n++){let a=n*i/256,o=Math.floor(a),s=a-o,c=o*i,l=(o+1)%i*i,u=s*s*(3-2*s);for(let a=0;a<256;a++){let o=a*i/256,s=Math.floor(o),d=o-s,f=(s+1)%i,p=d*d*(3-2*d),m=t[c+s]*(1-p)+t[c+f]*p,h=t[l+s]*(1-p)+t[l+f]*p;r[n*256+a]+=(m*(1-u)+h*u)*e}}i*=2}return r}let i=r([.05,.18,.35,.5,.4,.24]),a=r([.72,.45,.25,.125,.07,.035]),o=new Float32Array(e),s=new Float32Array(e),c=Float32Array.from({length:256},(e,t)=>Math.sin(2*Math.PI*t/256));for(let t=0;t<33;t++){let r=3+Math.floor(46*(t/33)**1.8),i=Math.round((n()-.5)*1.75*r),a=Math.floor(n()*256),l=.05*(.65+.75*n());for(let t=0;t<e;t++){let e=l*c[a+(t&255)*i+(t>>8)*r&255];o[t]+=i/r*e,s[t]+=e}}for(let n=0;n<e;n++)t[4*n]=J(.5+o[n]*1.65),t[4*n+1]=J(.5+s[n]),t[4*n+2]=J(.5+i[n]*1.12),t[4*n+3]=J(.5+a[n]);let l=Ge(t,256,256);return l.name=`Terminus • wind and ripples`,l.anisotropy=4,l}function qe(){let e=3072,t=We(2089800),n=new Uint8Array(e*256*4),r=new Float32Array(e*256);function i(t,i,a,o,s,c){for(let l=Math.max(0,Math.floor(i-s),Math.floor(c));l<=Math.min(255,i+s);l++){let u=(l-i)/s,d=Math.min(1,(l-c+1)/(s*.42));for(let i=Math.floor(t-o);i<t+o;i++){let f=(i-t)/o,p=1-u*u-f*f;if(p<=0)continue;let m=Math.sqrt(p),h=l*e+(i+e)%e,g=(a+m*s)*d,_=Math.max(0,Math.min(1,.5+(g-r[h])/(s*.24+1))),v=J(Math.min(m*s*.23,p*s*.86,l-c+1)*.34);if(_>0||n[4*h+3]===0){let e=n[4*h+3]===0?0:1-_;n[4*h]=n[4*h]*e+J(.5+.5*f)*(1-e),n[4*h+1]=n[4*h+1]*e+J(.5+.5*u*d-.48*(1-d))*(1-e),n[4*h+2]=n[4*h+2]*e+J(.1+(l-c)/90+m*.24)*(1-e),r[h]=Math.max(r[h],g)}n[4*h+3]=Math.max(v,n[4*h+3])}}}for(let[n,r,a]of[[.034,240,74],[.131,190,33],[.179,228,92],[.233,114,24],[.295,300,100],[.334,108,27],[.427,150,42],[.479,270,83],[.585,153,31],[.662,340,133],[.72,125,36],[.801,240,73],[.91,260,92],[.981,85,24]]){let o=n*e,s=t()*15+13,c=t()*.48-.24;for(let e=0;e<16;e++){let n=(e-7.5)/8,l=Math.max(0,1-Math.abs(n-c)**1.35),u=o+n*r*.51,d=s+t()*3,f=a*(.12+l*(.24+t()*.4)),p=d+f*(.6+t()*.24),m=5+f*(t()-.08);i(u,p,m,f*1.24,f,d);for(let e=0;e<9;e++){let e=t()*3.9-.38,n=f*(.08+t()*.35);i(u+f*Math.cos(e)*.99,p+f*Math.sin(e)*.78,m+f*(.2+.46*t()),n*1.1,n,d)}}}let a=Ge(n,e,256,!1);return a.name=`Terminus • cumulus relief`,a}function Je(e,t,n){let r=new oe(1,1,{type:he});r.texture.name=`Terminus • planar reflection`;let i=new g,a=new g,o=new c,l=new ee,u=new ee,d=new x,f=new V,p=new V,m=new V,h=new V,_=new s,v=new s,y=-1/0,b=`high`,S=1,C=1,w={uMirror:{value:r.texture},uMirrorProjection:{value:i},uPlanar:{value:0}};function T(e,t){S=e,C=t;let n=b===`high`?Math.min(.5,1024/Math.max(e,t)):b===`medium`?Math.min(.33,576/Math.max(e,t)):0;r.setSize(Math.max(1,Math.round(e*n)),Math.max(1,Math.round(t*n))),y=-1/0,w.uPlanar.value=0}function E(e){b!==e&&(b=e,T(S,C))}function D(s){if(n.getWorldDirection(f),n.getWorldPosition(p),n.getWorldQuaternion(v),b===`low`||p.y<=.03||f.y>Math.sin(n.fov*Math.PI/360)+.06){w.uPlanar.value=0;return}let c=b===`high`?1/24:1/12,g=n.projectionMatrix.elements,x=a.elements,S=s===y?a.equals(n.projectionMatrix):Math.abs(g[0]-x[0])<g[0]*.01&&Math.abs(g[5]-x[5])<g[5]*.01&&g[8]===x[8]&&g[9]===x[9],C=s===y?h.equals(p)&&_.equals(v):h.distanceToSquared(p)<.25&&_.angleTo(v)<.035;if(w.uPlanar.value&&s>=y&&C&&S){let t=s-y;if(t<c||e.shadowMap.needsUpdate&&t<c+1/57)return}a.copy(n.projectionMatrix),h.copy(p),_.copy(v),y=s,o.position.copy(p),o.position.y*=-1,o.up.set(0,1,0).applyQuaternion(v),o.up.y*=-1,f.y*=-1,o.lookAt(m.copy(o.position).add(f)),o.layers.mask=n.layers.mask,o.near=n.near,o.far=n.far,o.updateMatrixWorld(),o.projectionMatrix.copy(n.projectionMatrix),i.multiplyMatrices(o.projectionMatrix,o.matrixWorldInverse),d.setComponents(0,1,0,-.01).applyMatrix4(o.matrixWorldInverse),l.set(d.normal.x,d.normal.y,d.normal.z,d.constant),u.set(Math.sign(l.x),Math.sign(l.y),1,1).applyMatrix4(n.projectionMatrixInverse);let T=u.dot(l);if(T<1e-4){w.uPlanar.value=0;return}l.multiplyScalar(2/T);let E=o.projectionMatrix.elements;E[2]=l.x,E[6]=l.y,E[10]=l.z+1,E[14]=l.w,o.projectionMatrixInverse.copy(o.projectionMatrix).invert();let D=e.getRenderTarget();try{e.setRenderTarget(r),e.render(t,o),w.uPlanar.value=1}finally{e.setRenderTarget(D)}}return{uniforms:w,resize:T,setQuality:E,capture:D,invalidate(){y=-1/0},settings(){return{reflection:b,reflectionSize:[r.width,r.height],planarActive:w.uPlanar.value===1}},dispose(){r.dispose()}}}var Ye={width:1536,height:1280,scale:8,minX:-112,minZ:-20,pattern:/^(Platform_Breakwater|Seawall_|Track_(Sleepers|Terminus|MarineBallast|Kilopost|Whistle|Speed|HalfKm)|Catenary_|Enoshima_(Terrain|SeaRocks|Tetrapods|Breakwater|Harbor_Boats))/,name:`Terminus • shore distance`},Xe={width:512,height:1024,scale:2,minX:-544,minZ:-256,pattern:/^Coast_(Island_Enoshima|Peninsula_Izu)/,name:`Terminus • headland distance`};function Ze({width:e,height:t,scale:n,minX:r,minZ:i}){return`(p - vec2(${r}.0,${i}.0)) / vec2(${e/n}.0,${t/n}.0)`}var Qe=`
  uniform sampler2D uCoast, uHeadlands;
  float coastDistance(vec2 p) {
    if (p.x < -288.0) {
      vec2 uv = ${Ze(Xe)};
      float encoded = texture2D(uHeadlands, uv).r;
      return encoded * encoded * 25.0;
    }
    vec2 uv = ${Ze(Ye)};
    float encoded = texture2D(uCoast, uv).r;
    float shoreline = encoded * encoded * 25.0;
    float outside = length(max(abs(uv - 0.5) - 0.5, vec2(0.0)));
    return mix(shoreline, 25.0, smoothstep(0.0, 0.08, outside));
  }
`;function $e(e){return tt(e,Ye)}function et(e){return tt(e,Xe)}function tt(e,{width:n,height:r,scale:i,minX:a,minZ:s,pattern:c,name:l}){let u=25*i*3,d=new Uint16Array(n*r).fill(u),f=new V,p=new V,m=new V,h=new V,g=new V,_=(e,t,n)=>e.lerpVectors(t,n,t.y/(t.y-n.y));function v(e,t,o){_(h,e,t),_(g,e,o);let c=(h.x-a)*i,l=(h.z-s)*i,u=(g.x-h.x)*i,f=(g.z-h.z)*i,p=Math.ceil(Math.max(Math.abs(u),Math.abs(f)))+1;for(let e=0;e<=p;e++){let t=Math.floor(c+e*u/p),i=Math.floor(l+e*f/p);t>=0&&t<n&&i>=0&&i<r&&(d[i*n+t]=0)}}e.updateMatrixWorld(!0),e.traverse(e=>{if(!(e instanceof o)||!(c.test(e.name)||c.test(e.parent?.name||``)))return;let{geometry:t,matrixWorld:n}=e,r=t.getAttribute(`position`),i=t.index,a=i?i.count:r.count;for(let e=0;e+2<a;e+=3){f.fromBufferAttribute(r,i?i.getX(e):e).applyMatrix4(n),p.fromBufferAttribute(r,i?i.getX(e+1):e+1).applyMatrix4(n),m.fromBufferAttribute(r,i?i.getX(e+2):e+2).applyMatrix4(n);let t=f.y>0,a=p.y>0,o=m.y>0;(t!==a||a!==o)&&(a===o?v(f,p,m):t===o?v(p,f,m):v(m,f,p))}});for(let e=0;e<r;e++)for(let t=0,r=e*n;t<n;t++,r++){let i=d[r];t>0&&(i=Math.min(i,d[r-1]+3)),e>0&&(i=Math.min(i,d[r-n]+3),t>0&&(i=Math.min(i,d[r-n-1]+4)),t+1<n&&(i=Math.min(i,d[r-n+1]+4))),d[r]=i}let y=new Uint8Array(d.length);for(let e=r-1;e>=0;e--)for(let t=n-1,i=e*n+t;t>=0;t--,i--){let a=d[i];t+1<n&&(a=Math.min(a,d[i+1]+3)),e+1<r&&(a=Math.min(a,d[i+n]+3),t+1<n&&(a=Math.min(a,d[i+n+1]+4)),t>0&&(a=Math.min(a,d[i+n-1]+4))),d[i]=a,y[i]=Math.round(Math.sqrt(a/u)*255)}let b=new N(y,n,r,w);return b.name=l,b.minFilter=b.magFilter=t,b.needsUpdate=!0,b}var nt=`
  uniform vec3 uSunDir, uHorizon, uZenith, uSunTint;
  uniform float uDay, uDusk, uSeconds;

  // Shared by the ocean and the strip of sea beyond the camera's far plane.
  vec3 distantSea(vec3 d) {
    vec3 haze = uHorizon * mix(vec3(0.84,0.91,0.98),vec3(0.74,0.84,0.94),
                              smoothstep(0.0,0.13,-d.y));
    float forward = pow(max(0.0,dot(uSunDir,d)),12.0);
    return haze + uSunTint * uDay * forward * (0.03 + uDusk * 0.28);
  }

  vec3 clearSky(vec3 d) {
    float h = max(0.0, d.y);
    vec3 middle = mix(vec3(0.017, 0.038, 0.116), vec3(0.073, 0.335, 0.77), uDay);
    middle = mix(middle, vec3(0.38,0.385,0.51), uDusk * 0.96);
    vec3 sky = mix(uHorizon, middle, 1.0 - exp(-h * (6.1-1.7*uDusk)));
    sky = mix(sky, uZenith, smoothstep(0.16, 0.94, h));
    float mu = max(0.0, dot(uSunDir, d));
    // Warm forward scattering and the cooler Rayleigh tail of a clear marine sky.
    float scatter = 0.0037 / pow(max(0.002, 1.012 - mu), 1.38);
    sky += uSunTint * uDay * (scatter + pow(mu, 5.0) * (0.18 + 0.57 * uDusk));
    return sky;
  }
`;function rt(t,n,r,i){let a=n.environment,s=qe(),c=new te({name:`Terminus • marine atmosphere`,side:1,depthWrite:!1,uniforms:{...r.uniforms,uField:{value:i},uClouds:{value:s}},vertexShader:`
      varying vec3 vRay;
      void main() {
        vRay = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
      }`,fragmentShader:`
      ${nt}
      varying vec3 vRay;
      uniform sampler2D uField, uClouds;

      float stars(vec3 d) {
        vec3 tile = d * 180.0;
        vec3 local = fract(tile) - 0.5;
        vec3 cell = fract(floor(tile) * vec3(0.1973, 0.1136, 0.1639));
        cell += dot(cell, cell.zxy + 29.243);
        float seed = fract((cell.x + cell.y) * cell.z);
        float sparkle = 1.0 - smoothstep(0.018, 0.21, length(local));
        return sparkle * smoothstep(0.84, 1.0, seed) * smoothstep(0.0, 0.4, d.y);
      }

      void main() {
        vec3 d = normalize(vRay);
        vec3 sky = clearSky(d);
        float solar = dot(d, uSunDir);
        sky += uSunTint * uDay * (12.0 * smoothstep(0.999905, 0.99994, solar)
                                     + 1.68 * pow(max(0.0, solar), 850.0));
        if (uDay < 0.95) {
          float moon = smoothstep(0.99980, 0.99986, -solar);
          sky += (1.0 - uDay) * vec3(0.77, 0.88, 1.0) * (
              stars(d) + moon * 1.2 + 0.13 * pow(max(0.0, -solar), 130.0));
        }
        float phase = uSeconds * 0.00039;
        vec2 highUV = d.xz / (max(0.0, d.y) + 0.075);
        highUV = highUV * vec2(0.19, 0.71) + vec2(3.0,0.31) * phase;
        vec4 streak = texture2D(uField, highUV);
        float veil = smoothstep(0.61,0.92,streak.a + 0.18 * (streak.b - 0.5))
            * smoothstep(0.02, 0.26, d.y);
        vec3 cloudLight = mix(vec3(0.16, 0.21, 0.35), vec3(1.26,1.28,1.27), uDay);
        cloudLight = mix(cloudLight, vec3(1.55, 0.90, 0.5), uDusk);
        // A second, finer layer crosses the broad high-altitude streaks.
        vec4 filament = texture2D(uField, highUV * vec2(1.93,3.12) + vec2(phase*2.0,0.4));
        float silk = smoothstep(0.62,0.93,filament.a + (streak.a - 0.5) * 0.48)
                    * smoothstep(0.035,0.2,d.y);
        sky = mix(sky, cloudLight, veil * 0.19 + silk * 0.10);
        // Use panorama gradients that remain local even at atan's seam.
        float az = atan(d.x + 0.000001, d.z) / 6.2831853 + 0.5 - phase;
        vec2 uv = vec2(az, d.y * 1.91);
        vec2 warp = vec2(uv.x * 11.0, uv.y * 0.97);
        vec4 a = texture2D(uField, warp + vec2(phase * 1.4,phase * 0.5));
        vec4 b = texture2D(uField, vec2(az * 42.0,uv.y * 3.2) - vec2(phase * 3.0,0.0));
        vec2 drift = (vec2(a.a,b.a) - 0.5) * vec2(0.018,0.056)
            + (vec2(b.b,a.b) - 0.5) * vec2(0.002,0.02);
        uv += drift;
        vec2 gx = dFdx(uv), gy = dFdy(uv);
        gx.x -= floor(gx.x + 0.5);
        gy.x -= floor(gy.x + 0.5);
        vec4 cloud = textureGrad(uClouds, uv, gx, gy);
        vec3 east = normalize(vec3(d.z + 0.0001, 0.0, -d.x));
        vec2 n = (cloud.rg - 0.5) * 2.0;
        float facing = sqrt(max(0.0, 1.0 - dot(n,n)));
        vec3 normal = east * n.x + vec3(0.0,n.y,0.0) - d * facing;
        vec3 source = mix(-uSunDir, uSunDir, uDay);
        float relief = dot(normal, source);
        float thickness = cloud.b + (a.a - 0.5) * 0.22 + (b.a - 0.5) * 0.16;
        // The sky-facing component keeps a cool underside even when viewing away from the sun.
        float light = smoothstep(-0.34, 0.93, relief * 0.39 + n.y * 0.54 + thickness * 0.48 - 0.37);
        float rim = (1.0 - facing) * 0.24 * max(0.0, solar);
        vec3 shade = mix(vec3(0.039,0.061,0.13), vec3(0.34,0.525,0.84),uDay);
        shade = mix(shade,vec3(0.48,0.30,0.32),uDusk);
        // Local optical thickness varies inside the large puffs, leaving a thin sunlit edge.
        light *= 0.93 + 0.10 * a.a + 0.055 * (b.a - 0.5);
        vec3 cumulus = mix(shade, cloudLight, min(1.0, light + rim));
        cumulus += uDay * (0.12 * (b.a - 0.5) + 0.07 * (a.a - 0.5));
        float cloudCover = cloud.a * smoothstep(0.008, 0.082, d.y)
            * (1.0 - smoothstep(0.43, 0.53, d.y));
        // Low banks on the horizon move more slowly than the near cumulus.
        vec2 bankUV = vec2(az * 3.0 + 0.124 + 2.3 * phase, d.y * 7.25) + drift * 0.48;
        vec4 bank = textureGrad(uClouds,bankUV,gx * vec2(3.0,3.8),gy * vec2(3.0,3.8));
        float bankCover = smoothstep(0.002,0.026,d.y) * (1.0 - smoothstep(0.046,0.075,d.y));
        vec3 bankTint = mix(shade,cloudLight,0.20 + 0.58 * bank.g + 0.14 * bank.b);
        sky = mix(sky,bankTint,bank.a * bankCover * 0.43);
        float lining = pow(max(0.,solar),9.) * uDay;
        cumulus += uSunTint * lining * (0.26+1.1*(1.-cloud.a)+0.32*rim);
        sky = mix(sky, cumulus, cloudCover * (0.965 - 0.34 * lining));
        sky += uSunTint * uDay * uDusk * (.15 + .36*lining) * exp(-max(d.y,0.)*8.);
        // The lower hemisphere supplies cool sea / warm pier bounce in the reflection probe.
        vec3 ground = mix(vec3(0.013,0.020,0.047),vec3(0.22,0.32,0.35),uDay);
        sky = mix(distantSea(d), sky, smoothstep(-0.001, 0.002, d.y));
        sky = mix(ground, sky, smoothstep(-0.36, -0.11, d.y));
        gl_FragColor = vec4(sky,1.0);
      }`}),l=new o(new j(2,2,2),c);l.name=`Terminus • sky`,l.frustumCulled=!1,l.renderOrder=9900;let u=new e;u.add(l);let d=new re(t),f=d.fromScene(u);return d.dispose(),n.environment=f.texture,n.add(l),r.markShadowsDirty(),{dispose(){n.remove(l),n.environment=a,c.dispose(),l.geometry.dispose(),s.dispose(),f.dispose()}}}var it=`
  #include <common>
  #include <shadowmap_pars_vertex>
  uniform float uSeconds;
  varying vec3 vSea;
  varying vec2 vSlope;

  // Gravity wave dispersion and Gerstner horizontal drift in world XZ.
  vec2 drift, compression;
  vec3 wave(vec2 xz, vec2 k, float amplitude, float phase, float fade) {
    float a = dot(xz, k) - sqrt(9.81 * length(k)) * uSeconds + phase;
    vec2 push=.76*amplitude*normalize(k)*fade;
    drift+=push*cos(a);
    compression+=k*push*sin(a);
    return amplitude * fade * vec3(sin(a), k * cos(a));
  }
  void main() {
    vec2 xz = position.xz + cameraPosition.xz;
    float dist = length(position.xz);
    float nearFade = 1.0 - smoothstep(14.0, 68.0, dist);
    float farFade = 1.0 - smoothstep(75.0, 240.0, dist);
    drift=vec2(0.);
    compression=vec2(0.);
    vec3 swell = wave(xz,vec2(0.22,0.67),0.061,0.3,farFade);
    swell += wave(xz,vec2(-0.47,0.37),0.041,2.9,farFade);
    swell += wave(xz,vec2(0.63,1.65),0.021,2.1,nearFade);
    swell += wave(xz,vec2(-1.63,1.43),0.015,1.1,nearFade);
    float rail = abs(xz.y + 1.34) + max(0.0, xz.x - 17.0);
    float damping = mix(0.20, 1.0, smoothstep(0.6, 5.8, rail));
    xz+=drift*damping;
    vSea = vec3(xz.x, damping * swell.x, xz.y);
    vSlope = damping * swell.yz/(1.-compression*damping);
    vec4 worldPosition = vec4(vSea, 1.0);
    vec4 mvPosition = viewMatrix * worldPosition;
    vec3 transformedNormal = mat3(viewMatrix) * normalize(vec3(-vSlope.x,1.0,-vSlope.y));
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
  }`,at=`
  #include <common>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${nt}
  ${Qe}
  uniform sampler2D uField;
  uniform sampler2D uMirror;
  uniform mat4 uMirrorProjection;
  uniform float uPlanar;
  varying vec3 vSea;
  varying vec2 vSlope;

  vec3 reflected(vec3 ray, vec3 v, float dist) {
    vec3 sky = clearSky(vec3(ray.x, max(0.0, ray.y), ray.z));
    if (uPlanar < 0.5) return sky;
    vec4 p = uMirrorProjection * vec4(vSea.x, 0.0, vSea.z, 1.0);
    vec2 ndc = p.xy / max(0.0001,p.w);
    // Project the change in reflected direction in the mirror's own frame.
    // This includes yaw, roll and lens changes and remains stable between captures.
    vec3 flatRay = vec3(-v.x,v.y,-v.z);
    vec4 slope = uMirrorProjection * vec4(ray - flatRay,0.0);
    vec2 offset = (slope.xy - ndc * slope.w) * vec2(0.045,0.032);
    vec2 uv = ndc * 0.5 + 0.5 + offset * (0.4 + 0.6 / (1.0 + dist * 0.025));
    vec2 border = min(uv,1.0-uv);
    float visible = smoothstep(0.005,0.075,min(border.x,border.y));
    // Distant ripples scatter the cloud bank across many unresolvable facets.
    visible *= 1.0 - 0.90 * smoothstep(58.0,235.0,dist);
    return mix(sky, texture2D(uMirror,uv).rgb,visible);
  }

  void main() {
    vec3 fromSea = cameraPosition - vSea;
    float dist = length(fromSea);
    vec3 v = fromSea / max(0.0001, dist);
    vec2 p = vSea.xz;
    float t = uSeconds;
    float shore = coastDistance(p);
    float railDist = length(vec2(max(0.0, max(p.x - 16.72, -p.x - 420.0)), p.y + 1.34));
    // The ballast shelf narrows seaward. Match its analytic extension beyond
    // the coast map, and vary the depth of the natural seabed in world space.
    float outer = smoothstep(17.0,54.0,length(p - vec2(0.0,2.0)));
    float shelf = texture2D(uField, p * vec2(0.0062,0.0087)).a - 0.5;
    float route = smoothstep(35.0,95.0,-p.x) * (1.0-smoothstep(9.0,20.0,railDist));
    float shoal = mix(min(shore, railDist * 1.5),
                      min(shore * 1.95, max(0.0,railDist - 0.70) * 2.15),route);
    float headland = smoothstep(265.0,295.0,-p.x) * smoothstep(5.0,11.0,railDist);
    float shelfWidth = 13.5 + outer * (shelf * 10.0 - 2.3) + 7.0 * headland;
    float shallow = 1.0 - smoothstep(0.28,shelfWidth,shoal);
    float fade = 1.0 - smoothstep(18.0, 210.0, dist);
    vec4 c = texture2D(uField, p * vec2(0.019,0.035) + vec2(0.083,-0.021) * t * 0.17);
    vec2 bend = (c.ar - 0.5) * vec2(0.69,0.34);
    vec4 a = texture2D(uField, (p + bend) * vec2(0.071,0.103) + t * vec2(0.011,-0.076));
    mat2 crosswind = mat2(0.81,0.59,-0.59,0.81);
    vec4 b = texture2D(uField, crosswind * (p - bend * 0.35) * vec2(0.21,0.32)
                                 - t * vec2(0.076,0.082));
    float gust = smoothstep(.19,.85,c.a);
    vec2 micro = ((a.rg - 0.5)*.30 + (b.rg - .5)*crosswind*.20)*(.60+.72*gust);
    float farSea = smoothstep(14.0,85.0,dist);
    vec2 slope = vSlope * (1.0 - 0.64 * farSea) + micro * fade + (c.rg - 0.5) * 0.16;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    float nv = clamp(mix(dot(n,v),v.y,0.58*farSea),0.0,1.0);
    float shadow = getShadowMask();
    float waterLight = 0.15 + 0.85 * uDay;
    vec3 tint = mix(vec3(0.22,0.39,0.73), vec3(1.0),shadow);
    tint = mix(tint, tint * vec3(1.24,0.49,0.39),uDusk);
    float depth = clamp(shallow + (c.a - 0.5) * 0.23, 0.0, 1.0);
    vec3 body = mix(vec3(0.004,0.059,0.215),vec3(0.009,0.219,0.39),
                    smoothstep(0.0,0.50,depth));
    body = mix(body,vec3(0.013,0.465,0.476),smoothstep(0.43,1.0,depth));
    body *= 0.96 + 0.17*(a.a + b.a - 1.0) + 0.7 * n.z + 0.24 * outer * shelf;
    body *= vec3(1.0,1.0 - outer * shallow * 0.18,1.0 - outer * shallow * 0.10);
    body *= tint * waterLight * mix(vec3(0.73,0.53,1.04),vec3(1.0),uDay);

    vec3 r = reflect(-v,n);
    // Distant wave facets are unresolved. Broaden their reflected lobe and let the
    // deeper blue show through instead of reflecting a solid strip of bright horizon.
    float deep = smoothstep(5.0, 23.0, shore + (c.a - 0.5) * 5.4) * (1.0 - shallow);
    float fresnel = 0.039 + (0.92 - deep * 0.32) * pow(1.0 - nv, 4.4);
    vec3 reflection = reflected(r,v,dist);
    reflection *= mix(vec3(1.0), vec3(0.22,0.58,0.95), deep * (1.0 - uDusk * 0.72));
    vec3 color = mix(body, reflection, mix(fresnel,.42+.58*fresnel,uDusk*.79));
    // Narrow sun glints and a wider, broken band of sky highlights.
    float alignment = max(0.0,dot(r,uSunDir));
    float sunDisc = 8.2 * pow(alignment, 930.0) + 0.77 * pow(alignment, 72.0);
    float crest = a.g * 0.49 + b.g * 0.36 + c.g * 0.15;
    float threshold = max(0.013, fwidth(crest) * 0.26);
    float sparkle = smoothstep(0.754 - threshold, 0.805 + threshold, crest)
        * (0.47 + 1.45 * a.b) * fade;
    float strokes = smoothstep(0.69,0.84,crest) * (0.32 + 0.3 * c.a);
    color += uSunTint * (sunDisc + (sparkle + strokes)*(.23+.72*alignment)) * shadow * uDay;
    float lunar = pow(max(0.0,dot(r,-uSunDir)),270.0);
    color += vec3(0.53,0.73,1.0) * (lunar * 0.64 + sparkle * 0.081) * shadow * (1.0 - uDay);
    // The moving wash follows the mesh at the still-water datum, not a screen-space edge.
    // Resolve the last centimetres around the sleeper ends directly from their spacing
    // in mod_track_sea, below the resolution of the island-wide distance field.
    float timberX = mod(p.x - 25.0 + 0.325,0.65) - 0.325;
    float sleeper = length(max(abs(vec2(timberX,p.y+1.34)) - vec2(0.10,0.70), vec2(0.0)));
    float track = smoothstep(-36.0,-34.0,p.x) * (1.0-smoothstep(14.35,14.75,p.x));
    shore = mix(shore,sleeper,track * (1.0-smoothstep(0.11,0.24,sleeper)));
    float churn = b.b * 0.54 + a.b * 0.32 + a.a * 0.14;
    float tide = sin(p.x * 1.92 + p.y * 2.8 - t * 3.1 + c.a * 5.8);
    float runup = shore + (a.a - 0.5) * 0.14 - vSea.y * 0.9 + tide * 0.026;
    float ripple = sin(runup * 21.0 + t * 3.6 + c.a * 9.3 + b.a * 2.0);
    float rim = 1.0 - smoothstep(0.011,0.134,runup);
    float breaker = smoothstep(0.34,1.0,ripple) * (1.0 - smoothstep(0.035,0.71,runup));
    float foam = clamp((rim * 0.87 + breaker * 0.57) * smoothstep(0.39,0.72,churn), 0.0,1.0);
    foam += (1.0 - foam) * 0.43 * (1.0 - smoothstep(0.006,0.033,shore)) * (0.69 + 0.31 * tide);
    // At the outer promontories one pixel can cover several metres of surf.
    // Blend unresolved breakers along the surveyed waterline into a broken wash.
    float reach = shore + 2.0 * shelf;
    float wash = (1.0 - smoothstep(0.25,7.0,reach)) * (0.26 + 0.31 * c.a);
    foam += (1.0 - foam) * headland * smoothstep(80.0,320.0,dist) * wash;
    color = mix(color, vec3(1.14,1.33,1.35) * waterLight * tint, foam);
    float mist = 1.0 - exp(-0.0000049 * dist * dist);
    color = mix(color,distantSea(-v),mist);
    float bed = (1.0 - smoothstep(0.48,0.73,railDist));
    float transmission = (0.29 * shallow + bed * 0.32) * (1.0 - fresnel) * (1.0 - foam) * fade;
    gl_FragColor = vec4(color, 1.0 - transmission * (1.0 - headland));
  }`;function ot(){let e=new C(2,2,160,160).rotateX(-Math.PI/2),t=e.getAttribute(`position`);function n(e){return 23*e+83*e**5+1900*e**25}for(let e=0;e<t.count;e++)t.setXYZ(e,n(t.getX(e)),0,n(t.getZ(e)));return e}function st(e,t,n,r,i,a){let s=Je(e,t,n),c={value:$e(a)},l={value:et(a)},u={...r.uniforms,uField:{value:i},uCoast:c,uHeadlands:l},d=new te({name:`Terminus • tidal water`,lights:!0,transparent:!0,depthWrite:!0,uniforms:{...B.clone(O.lights),...u,...s.uniforms},vertexShader:it,fragmentShader:at}),f=new o(ot(),d);f.frustumCulled=!1,f.name=`Terminus • ocean`,f.renderOrder=-1e3,f.receiveShadow=!0;let p=new te({name:`Terminus • shoal`,uniforms:u,vertexShader:`
      varying vec2 vFloor;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.0);
        vFloor = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,fragmentShader:`
      ${Qe}
      varying vec2 vFloor;
      uniform sampler2D uField;
      uniform float uSeconds, uDay;
      void main(){
        float t = uSeconds;
        vec4 a = texture2D(uField, vFloor * 0.205 + t * vec2(0.013,0.019));
        vec4 b = texture2D(uField, vFloor * 0.32 - t * vec2(0.018,0.003));
        float net = 1.0 - smoothstep(0.009,0.066,abs(a.a - b.a));
        net *= .47+1.32*smoothstep(.2,.75,a.b+b.b-.52);
        float zone = 1.0 - smoothstep(0.3,11.0,coastDistance(vFloor));
        vec3 sand = mix(vec3(0.012,0.26,0.37),vec3(0.17,0.65,0.52),zone);
        sand *= 0.56 + a.b * 0.5 + b.b * 0.43;
        sand += vec3(0.22,0.55,0.49) * net * zone;
        gl_FragColor = vec4(sand * (0.08 + 0.92 * uDay),1.0);
      }`}),m=new o(new C(640,220).rotateX(-Math.PI/2),p);m.name=`Terminus • tidal shelf`,m.position.set(-188,-1.33,49),t.add(m,f);function h(){let e=f.visible;f.visible=!1;try{e&&s.capture(r.uniforms.uSeconds.value)}finally{f.visible=e}}return{capture:h,invalidate:s.invalidate,resize:s.resize,setReflection(e){s.setQuality(e)},settings:s.settings,refreshShore(e=a){let t=c.value,n=l.value;c.value=$e(e),l.value=et(e),t.dispose(),n.dispose()},dispose(){t.remove(f,m),f.geometry.dispose(),m.geometry.dispose(),d.dispose(),p.dispose(),c.value.dispose(),l.value.dispose(),s.dispose()}}}var ct=`
  varying vec2 tex;
  void main(){
    tex = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy,0.0,1.0);
  }`,lt=`
  varying vec2 tex;
  uniform sampler2D uZ;
  uniform vec2 uCamera, uPixel;
  float depthAt(vec2 uv) {
    float z = texture2D(uZ,uv).r;
    return uCamera.x * uCamera.y / (uCamera.y - z * (uCamera.y - uCamera.x));
  }
`,ut=`
  ${lt}
  uniform vec2 uCone;
  uniform vec3 uViewSun;
  uniform float uContact;
  uniform int uCount;

  vec3 pointAt(vec2 uv) {
    return vec3((2.0*uv - 1.0) * uCone, -1.0) * depthAt(uv);
  }

  void main() {
    vec2 uv = (floor(tex / uPixel) + 0.5) * uPixel;
    vec3 p = pointAt(uv);
    float z = -p.z;
    if (z > 80.0) {
      gl_FragColor = vec4(0.0,z,0.0,1.0);
      return;
    }
    // At silhouettes choose the neighbour closest in depth, not the background.
    vec3 l = p - pointAt(uv - vec2(uPixel.x,0.0));
    vec3 r = pointAt(uv + vec2(uPixel.x,0.0)) - p;
    vec3 d = p - pointAt(uv - vec2(0.0,uPixel.y));
    vec3 u = pointAt(uv + vec2(0.0,uPixel.y)) - p;
    vec3 raw = cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u);
    vec3 n = raw * inversesqrt(max(1e-16,dot(raw,raw)));
    float radius = min(0.85,0.30 + z * 0.031);
    float pix = min(76.0, radius / (z * 2.0 * uCone.y * uPixel.y));
    float phase = fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
    vec2 axis = vec2(cos(phase*6.2831853),sin(phase*6.2831853));
    float ao = 0.0;
    for (int j = 0; j < 12; j++) {
      if (j >= uCount) break;
      float f = (float(j) + 0.65) / float(uCount);
      vec2 tap = uv + uPixel * round(axis * (1.5 + pix * f * f));
      vec3 delta = pointAt(tap) - p;
      float sq = dot(delta,delta);
      float horizon = max(0.0,(dot(delta,n) - 0.002) * inversesqrt(sq + 0.00003) - 0.07);
      ao += horizon * (1.0 - smoothstep(0.0,radius*radius,sq));
      axis = mat2(-0.73737,0.67549,-0.67549,-0.73737)*axis;
    }
    ao *= 2.18 / float(uCount);
    float contact = 0.0;
    if (uContact > 0.0 && z < 23.0 && dot(n,uViewSun) > 0.06) {
      // Short screen-space ray supplements the directional map around rails and fine trim.
      for (int k = 1; k <= 5; k++) {
        float s = float(k);
        vec3 q = p + n * 0.011 + uViewSun * (0.011 * s * s);
        vec2 tap = 0.5 - 0.5 * q.xy / (uCone * min(-0.025,q.z));
        float sep = -q.z - depthAt(tap);
        float hit = smoothstep(0.009,0.029,sep) * (1.0 - smoothstep(0.04,0.13,sep));
        float inset = max(abs(tap.x-0.5),abs(tap.y-0.5));
        contact = max(contact,hit * (1.0 - smoothstep(0.465,0.5,inset)) * (1.0 - s * 0.1));
      }
    }
    float shadow = min(0.63,ao + contact * uContact * 0.36);
    gl_FragColor = vec4(shadow * (1.0 - smoothstep(33.0,80.0,z)),z,0.0,1.0);
  }`,dt=`
  uniform sampler2D uColor;
  varying vec2 tex;
  uniform vec2 uPixel;
  vec3 extractLight(vec2 uv){
    vec3 rgb = texture2D(uColor,uv).rgb;
    float peak = max(max(rgb.r,rgb.g),rgb.b);
    return min(rgb,vec3(8.0)) * smoothstep(1.05,1.92,peak);
  }
  void main(){
    vec2 a = uPixel;
    vec2 b = vec2(a.x,-a.y);
    vec3 glow = (extractLight(tex+a)+extractLight(tex-a)+extractLight(tex+b)+extractLight(tex-b))*0.25;
    gl_FragColor = vec4(glow,1.0);
  }`,ft=`
  uniform sampler2D uSource;
  uniform vec2 uAxis;
  varying vec2 tex;
  void main(){
    vec3 sum = texture2D(uSource,tex).rgb * 0.227027;
    sum += (texture2D(uSource,tex + 1.384615*uAxis).rgb + texture2D(uSource,tex - 1.384615*uAxis).rgb)*0.316216;
    sum += (texture2D(uSource,tex + 3.230769*uAxis).rgb + texture2D(uSource,tex - 3.230769*uAxis).rgb)*0.070270;
    gl_FragColor = vec4(sum,1.0);
  }`,pt=`
  uniform sampler2D uColor, uPrevious;
  uniform float uDelta, uDay;
  void main(){
    float sum=0.0, weights=0.0;
    for(int j=0;j<8;j++) for(int i=0;i<12;i++){
      vec2 p=(vec2(float(i),float(j))+0.5)/vec2(12.0,8.0);
      vec2 q=p-vec2(0.5,0.46);
      float w=1.0/(1.0+13.0*dot(q,q));
      vec3 sampleRGB=texture2D(uColor,p).rgb;
      float y=dot(sampleRGB,vec3(.2126,.7152,.0722));
      sum+=w*log2(clamp(y,.012,1.6));
      weights+=w;
    }
    float target=clamp((log2(mix(.055,.245,uDay))-sum/weights)*.68,-.82,1.15);
    float ev=texture2D(uPrevious,vec2(.5)).r;
    float speed=target<ev?4.2:1.65;
    float nextEV=uDelta<0.0?target:mix(ev,target,1.0-exp(-speed*uDelta));
    gl_FragColor=vec4(nextEV,0.0,0.0,1.0);
  }`,mt=`
  ${lt}
  uniform sampler2D uColor, uAO, uGlow, uExposure;
  uniform float uBody, uNoise;
  uniform vec2 uAOSize, uCone;
  uniform vec3 uViewSun, uViewUp, uSunTint, uHorizon;
  uniform float uHeight, uDusk, uRays, uDay;

  // Integrate sea haze between the eye and the visible surface, fading it
  // into the separate distant fog at the horizontal sky / water seam.
  vec3 marineLight(vec3 scene,vec2 uv,float z) {
    if(z>=225. && uDusk<.06) return scene;
    vec3 p=vec3((uv*2.-1.)*uCone,-1.)*z;
    float mu=max(0.,dot(normalize(p),uViewSun));
    float forward=pow(mu,8.);
    float rise=clamp(dot(p,uViewUp)*.056,-9.,9.);
    float density=exp(-max(0.,uHeight)*.056);
    density*=abs(rise)<.01?1.-rise*.5:(1.-exp(-rise))/rise;
    float optical=min(1.,density)*max(0.,length(p)-1.8)*(.0017+.0039*uDusk);
    float air=(1.-exp(-optical))*(1.-smoothstep(95.,225.,z));
    vec3 scatter=mix(uHorizon,uSunTint,.14+.75*forward);
    scene=mix(scene,scatter*(.55+uDay*(.17+.65*forward)),air);
    // Short stratified screen-space integration of shafts through the beams.
    if(uRays*uDusk*uDay>.06 && mu>.82 && uViewSun.z<-.22){
      vec2 sun=.5-.5*uViewSun.xy/(uViewSun.z*uCone);
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float openSky=0.;
      for(int i=0;i<9;i++){
        float f=(float(i)+jitter)/9.;
        vec2 tap=mix(uv,sun,f*.94);
        float inset=max(abs(tap.x-.5),abs(tap.y-.5));
        openSky+=(1.-smoothstep(.46,.5,inset))*smoothstep(50.,120.,depthAt(tap))*(1.-.44*f);
      }
      scene+=uSunTint*openSky*(.024*uDusk*uDay)*forward*forward;
    }
    return scene;
  }
  uniform float uHasAO, uBloom, uGrade, uAA;
  float luma(vec3 c) { return dot(c,vec3(0.2126,0.7152,0.0722)); }

  vec2 bilateral(vec2 xy, float z, float weight) {
    vec2 s = texture2D(uAO,xy/uAOSize).rg;
    float delta = (s.g - z) / (0.045 + z*0.009);
    float w = weight / (1.0 + delta * delta);
    return vec2(s.r * w, w);
  }

  float ambient(vec2 uv, float z) {
    vec2 pos = uv * uAOSize - 0.5;
    vec2 i = floor(pos) + 0.5, f = fract(pos);
    vec2 sum = bilateral(i, z, (1.0-f.x)*(1.0-f.y)) +
      bilateral(i + vec2(1.0,0.0), z, f.x*(1.0-f.y)) +
      bilateral(i + vec2(0.0,1.0), z, (1.0-f.x)*f.y) +
      bilateral(i + vec2(1.0,1.0), z, f.x*f.y);
    return sum.x / max(0.09,sum.y);
  }

  vec3 edgeFilter(vec3 c,vec2 uv) {
    vec2 x = vec2(uPixel.x,0.0), y = vec2(0.0,uPixel.y);
    float l = luma(texture2D(uColor,uv-x).rgb);
    float r = luma(texture2D(uColor,uv+x).rgb);
    float t = luma(texture2D(uColor,uv+y).rgb);
    float b = luma(texture2D(uColor,uv-y).rgb);
    vec2 tangent = vec2(t-b,r-l);
    float energy = length(tangent);
    vec2 offset = tangent * uPixel * 0.64 / max(0.001,energy);
    vec3 pair = (texture2D(uColor,uv-offset).rgb + texture2D(uColor,uv+offset).rgb)*0.5;
    return mix(c, pair, 0.74 * smoothstep(0.035,0.18,energy));
  }

  void main() {
    vec2 uv=tex;
    vec2 sensor=(tex-.5)*2.0;
    vec2 aspect=uPixel.yx/max(uPixel.x,uPixel.y);
    float radius=dot(sensor*aspect,sensor*aspect)/dot(aspect,aspect);
    // Inverse barrel projection, cropped so even corner taps stay in bounds.
    if(uBody>0.0) uv=.5+(tex-.5)*(.918+.076*radius);
    vec3 rgb = texture2D(uColor,uv).rgb;
    if (uAA > 0.0) rgb = edgeFilter(rgb,uv);
    float z=depthAt(uv);
    if (uHasAO > 0.0 && z<81.) rgb *= 1.0 - vec3(1.0,0.94,0.84) * ambient(uv,z);
    if (uBloom > 0.0) rgb += texture2D(uGlow,uv).rgb * uBloom;
    if (uGrade>0.) rgb=marineLight(rgb,uv,z);
    rgb = max(rgb, vec3(0.0));
    if (uBody>0.0) {
      rgb*=exp2(texture2D(uExposure,vec2(.5)).r);
      rgb*=1.0-.27*radius*radius;
      float gray=luma(rgb);

      rgb=rgb*vec3(.987,1.0,1.014)+vec3(.001,.002,.003);
      rgb*=mix(.78,1.08,smoothstep(0.,.32,gray));
    } else if (uGrade > 0.0) {
      float y = luma(rgb);
      rgb = mix(vec3(y),rgb,1.048);
      rgb = max(rgb,vec3(0.0));
      rgb += vec3(0.0016,0.0024,0.0042) * (1.0-smoothstep(0.03,0.42,y));
      rgb *= mix(vec3(1.02,1.015,1.09),vec3(1.025,1.003,0.991),uDay);
      vec2 q = tex - 0.5;
      rgb *= 1.0 - 0.29 * dot(q,q);
    }
    // Shape luminance through the toe to retain colour in shaded paint.
    if(uGrade>0.){
      float y=luma(rgb);
      rgb *= mix(.76,1.09,smoothstep(.016,.37,y));
      rgb += vec3(.0014,.0015,.0021);
    }
    float peak = max(max(rgb.r,rgb.g),rgb.b);
    if (peak > 0.59) {
      float roll = 1.0 - 0.41 * exp(-(peak-0.59)/0.41);
      rgb *= roll / peak;
      rgb = mix(rgb, vec3(roll), 1.0-exp(-(peak-roll)*0.33));
    }
    gl_FragColor = vec4(rgb,1.0);
    #include <colorspace_fragment>
    float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))) - 0.5;
    gl_FragColor.rgb += dither / 255.0;
    if(uBody>0.0){
      vec3 p=fract(vec3(gl_FragCoord.xyx+uNoise)*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      float grain=fract((p.x+p.y)*p.z)-.5;
      float tone=luma(gl_FragColor.rgb);
      gl_FragColor.rgb+=grain*mix(.055,.016,smoothstep(.08,.88,tone));
    }
  }`;function ht(t,n,r,i){let a=new e,s=new S(-1,1,1,-1,0,1),c=new U;c.setAttribute(`position`,new W([-1,-1,0,3,-1,0,-1,3,0],3));let l=new D(1,1,k),d=new oe(1,1,{type:he,depthTexture:l}),f=new oe(1,1,{type:he,format:T,minFilter:_e,magFilter:_e,depthBuffer:!1}),p=new oe(1,1,{type:he,depthBuffer:!1}),m=p.clone();d.texture.name=`Terminus • scene HDR`,f.texture.name=`Terminus • occlusion & linear depth`,p.texture.name=`Terminus • bloom`,m.texture.name=`Terminus • horizontal blur`;let h=new oe(1,1,{type:he,depthBuffer:!1}),g=h.clone(),_=0,v={uExposure:{value:h.texture},uPrevious:{value:g.texture},uBody:{value:0},uNoise:{value:0},uDelta:{value:0},uPixel:{value:new ce},uZ:{value:l},uColor:{value:d.texture},uCamera:{value:new ce},uViewSun:{value:new V},uCone:{value:new ce},uAOSize:{value:new ce},uAO:{value:f.texture},uGlow:{value:p.texture},uDay:i.uniforms.uDay,uDusk:i.uniforms.uDusk,uHorizon:i.uniforms.uHorizon,uSunTint:i.uniforms.uSunTint,uViewUp:{value:new V},uHeight:{value:0},uRays:{value:1},uCount:{value:12},uContact:{value:1},uHasAO:{value:1},uBloom:{value:.09},uAA:{value:0},uGrade:{value:1}};function y(e,t,n=v){return new te({name:e,uniforms:n,vertexShader:ct,fragmentShader:t,depthWrite:!1,depthTest:!1,blending:0})}let b=y(`Terminus • SSAO and contact`,ut),x=y(`Terminus • highlights`,dt),C=y(`Terminus • bloom blur`,ft,{uSource:{value:p.texture},uAxis:{value:new ce}}),w=y(`Terminus • automatic exposure`,pt),E=y(`Terminus • print`,mt),O=new o(c,E);O.frustumCulled=!1,a.add(O);let A=t.getContext(),j=[...A.getInternalformatParameter(A.RENDERBUFFER,A.RGBA16F,A.SAMPLES)].find(e=>e<=4&&e>1)||0,ee=A.getInternalformatParameter(A.RENDERBUFFER,A.R11F_G11F_B10F,A.SAMPLES),M=j>0&&!!ee?.includes(j);function ne(e){let t=M&&e;t!==(d.texture.type===35899)&&(d.dispose(),d.texture.type=t?ie:he,d.texture.format=t?u:ue)}let N=`high`,P={ao:!0,contact:!0,bloom:!0,grade:!0};function re(e,t){v.uPixel.value.set(1/e,1/t),d.setSize(e,t);let n=N===`low`?4:2;f.setSize(Math.ceil(e/n),Math.ceil(t/n)),v.uAOSize.value.set(f.width,f.height),p.setSize(Math.ceil(e/4),Math.ceil(t/4)),m.setSize(p.width,p.height)}function ae(e){Object.assign(P,e),v.uHasAO.value=Number(P.ao),v.uBloom.value=P.bloom&&N!==`low`?.122:0,v.uGrade.value=Number(P.grade)}function F(e){N=e;let t=e===`high`?j:0;t!==d.samples&&(d.dispose(),d.samples=t),v.uAA.value=+(t===0),v.uRays.value=Number(N===`high`),v.uCount.value={high:12,medium:8,low:6}[N],re(d.width,d.height),ae({})}async function I(){let e=t.getRenderTarget();t.setRenderTarget(d);try{await t.compileAsync(n,r)}finally{t.setRenderTarget(e)}}function L(e,n){O.material=e,t.setRenderTarget(n),t.render(a,s)}function R(e,a,o){if(t.setRenderTarget(d),t.render(n,r),v.uContact.value=P.contact&&N===`high`?i.sun.shadow.intensity:0,v.uViewSun.value.subVectors(i.sun.position,i.sun.target.position).transformDirection(r.matrixWorldInverse),v.uCamera.value.set(r.near,r.far),v.uHeight.value=r.position.y,v.uViewUp.value.set(0,1,0).transformDirection(r.matrixWorldInverse),v.uCone.value.set(1/r.projectionMatrix.elements[0],1/r.projectionMatrix.elements[5]),v.uHasAO.value&&L(b,f),v.uBloom.value&&(L(x,p),C.uniforms.uSource.value=p.texture,C.uniforms.uAxis.value.set(1.5/p.width,0),L(C,m),C.uniforms.uSource.value=m.texture,C.uniforms.uAxis.value.set(0,1.5/p.height),L(C,p)),e){v.uDelta.value=v.uBody.value?a:-1,_=(_+a)%32,v.uNoise.value=o?0:Math.floor(_*24),v.uPrevious.value=g.texture,L(w,h),v.uExposure.value=h.texture;let e=g;g=h,h=e}v.uBody.value=Number(e),L(E,null)}return F(N),{resize:re,setEffects:ae,setQuality:F,warmup:I,render:R,setCompact:ne,canPack:M,get compact(){return d.texture.type===ie},settings(){return{bodycam:!!v.uBody.value,storage:d.texture.type===35899?`R11F_G11F_B10F`:`RGBA16F`,samples:d.samples,edgeFilter:!d.samples,ambientTaps:v.uHasAO.value*v.uCount.value,aoSize:[f.width,f.height],contact:!!v.uContact.value&&!!v.uHasAO.value,bloom:!!v.uBloom.value,grade:!!v.uGrade.value}},dispose(){c.dispose();for(let e of[w,h,g,d,f,p,m,b,x,C,E])e.dispose()}}}function gt(e,t,n,r=t){let i=e.outputColorSpace,a=e.toneMapping;e.outputColorSpace=_,e.toneMapping=0;let o=Ue(e,t,n),s=Ke(),c=rt(e,t,o,s),l=st(e,t,n,o,s,r),u=ht(e,t,n,o),d=e.getDrawingBufferSize(new ce),f=`high`,p=15,m=!1;function h(e,t){e>0&&t>0&&(d.set(Math.max(1,Math.round(e)),Math.max(1,Math.round(t))),u.resize(d.x,d.y),l.resize(d.x,d.y))}return h(d.x,d.y),{sun:o.sun,sunDirection:o.uniforms.uSunDir.value,get daylight(){return o.uniforms.uDay.value},markShadowsDirty(){o.markShadowsDirty(),l.invalidate()},setReflection:l.setReflection,refreshShore:l.refreshShore,setEffects:u.setEffects,canPack:u.canPack,get compact(){return u.compact},setCompact:u.setCompact,warmup:u.warmup,resize:h,setTime(e){e!==p&&Number.isFinite(e)&&(p=e,o.setTime(p),l.invalidate())},setQuality(e){f=e,o.setQuality(f),l.setReflection(f),u.setQuality(f)},update(e,t){o.update(e)},render(e=!1,t=0,n=!1){m||(l.capture(),u.render(e,t,n))},getSettings(){return{quality:f,hour:p,resolution:d.toArray(),shadowSize:o.sun.shadow.mapSize.x,shadowBuffer:o.sun.shadow.map?.width,shadowSpan:2*o.sun.shadow.camera.right,...u.settings(),...l.settings()}},dispose(){m||(m=!0,u.dispose(),l.dispose(),c.dispose(),o.dispose(),s.dispose(),e.outputColorSpace=i,e.toneMapping=a)}}}var _t=.23,vt=2,yt=new WeakMap,bt=[[-1.19,3.81,3.78,8.69],[.1,3.52,8.54,8.79]],xt=[[-1.19,.18,3.78,8.69],[2.17,3.81,3.78,8.69],[.18,.88,3.94,4.14],[1.72,2.17,3.94,4.14],[.1,.6,8.45,8.79],[2,3.52,8.45,8.79]],St=[[-7.36,-1.1,4.32,8.08],[3.7,6.75,3.75,7.67],[2.78,3.72,3.56,4.03],[3.46,3.83,3.6,4],[4.12,6.17,3.31,3.52],[6.15,7.06,3.56,5.68],[7.32,9.18,3.4,5.69],[6.72,7.06,7.55,7.83],[-8.86,-7.24,3.94,4.47],[9.84,11.46,3.94,4.47],[-3.42,-1.74,4,4.58],[-6.23,-5.07,3.85,4.6],[-4.86,-4.01,4,4.54],[-1.75,-1.08,3.7,4.03],[-11.08,-9.22,3.7,4.4],[7.22,7.48,1.44,1.74],[15.72,15.88,1.68,3.49],[-15.92,-15.8,.8,8.53],[-15.35,-15.05,8.1,8.4],[14.7,15,8.1,8.4],[-5.15,-1.7,10.5,12.2],[4.3,7.75,10.5,12.2],[4.98,6.83,9.39,9.72],[-7.83,-5.68,9.6,11.39]];for(let e of[-10.5,-4.2,11.5,15.8])St.push([e-.16,e+.16,1.5,1.8]);for(let e of[-7.2,-4.6,-2,-.48,3.08,4.8,7.6,9.4])St.push([e-.1,e+.1,12.47,12.69]);for(let[e,t]of[[-1.15,10.9],[3.75,10.9],[-6.6,11.65],[8.2,11.65]])St.push([e-.14,e+.14,t-.14,t+.14]);function Ct(e,t,n){let r=Math.max(n[0]-e,0,e-n[1]),i=Math.max(n[2]-t,0,t-n[3]);return r*r+i*i>=_t*_t-1e-9}function wt(e,t,n){if(!e.inv)return-1/0;let r=t-e.x,i=n-e.z,a=(r*e.vz-i*e.vx)*e.inv,o=(i*e.ux-r*e.uz)*e.inv;return a<-1e-5||o<-1e-5||a+o>1.00001?-1/0:e.y+a*e.uy+o*e.vy}function Tt(e,t,n,r){let i=n*n+r*r,a=i?Math.min(1,Math.max(0,(e*n+t*r)/i)):0;return(e-n*a)**2+(t-r*a)**2<_t*_t}function Et(e,t,n,r){if(n>=e.clearAbove||e.lo>n+1.78)return!1;let i=t-e.x,a=r-e.z;return wt(e,t,r)!==-1/0||Tt(i,a,e.ux,e.uz)||Tt(i,a,e.vx,e.vz)||Tt(i-e.ux,a-e.uz,e.vx-e.ux,e.vz-e.uz)}function Dt(e,t=!1){let n=new Map,r=!1,i=0,a=[.88,1.72,4.016,4.057],s=[.84,1.29,4.016,4.057],c=[1.31,1.76,4.016,4.057];function l(e,t){if(r=Number.isFinite(e)&&e>=0,!r)return i=0,0;let n=t&&!Ct(t.x,t.z,a);i=Math.min(1,n?Math.max(i,e):e);let o=.41*i;return s[0]=.84-o,s[1]=1.29-o,c[0]=1.31+o,c[1]=1.76+o,i}let u=new V,d=new V,f=new V,p=(e,t)=>t*1024+e,m=(e,t)=>n.get(p(Math.floor(e/vt),Math.floor(t/vt)));function h(e,t){let r=p(e,t),i=n.get(r);return i||(i={floors:[],walls:[],boxes:[]},n.set(r,i)),i}function g(e,t,n,r){let i=[e,t,n,r],a=Math.floor((e-_t)/vt),o=Math.floor((t+_t)/vt),s=Math.floor((n-_t)/vt),c=Math.floor((r+_t)/vt);for(let e=s;e<=c;e++)for(let t=a;t<=o;t++)h(t,e).boxes.push(i)}function _(e,t=!1,n=.16){let r=d.x-u.x,i=d.z-u.z,a=f.x-u.x,o=f.z-u.z,s=r*o-i*a;if((e||t)&&Math.abs(s)<1e-7)return;let c={x:u.x,z:u.z,y:u.y,ux:r,uz:i,uy:d.y-u.y,vx:a,vz:o,vy:f.y-u.y,inv:Math.abs(s)>1e-7?1/s:0,steep:e&&Math.hypot((d.y-u.y)*o-(f.y-u.y)*i,r*(f.y-u.y)-a*(d.y-u.y))>Math.abs(s)*1.24,lo:t?-2:Math.min(u.y,d.y,f.y),clearAbove:t?35:Math.max(u.y,d.y,f.y)-n},l=e?.001:_t,p=Math.floor((Math.min(u.x,d.x,f.x)-l)/vt),m=Math.floor((Math.max(u.x,d.x,f.x)+l)/vt),g=Math.floor((Math.min(u.z,d.z,f.z)-l)/vt),_=Math.floor((Math.max(u.z,d.z,f.z)+l)/vt);for(let t=g;t<=_;t++)for(let n=p;n<=m;n++){let r=h(n,t);(e?r.floors:r.walls).push(c)}}e.updateWorldMatrix(!0,!0),e.traverse(e=>{if(!(e instanceof o))return;let n=e;for(;n&&!/^(Enoshima_|Sakura_|Station_RearGate_Lanes)/.test(n.name);)n=n.parent;if(!n)return;let r=n.name,i=r.startsWith(`Enoshima_Terrain`),a=r.startsWith(`Enoshima_Nakamise_Street`),s=r.startsWith(`Enoshima_Breakwater_Harbor`),c=r.startsWith(`Enoshima_CoastalPark`),l=r.startsWith(`Enoshima_Shrine_Hetsumiya`);if(t&&!i&&!c&&!l)return;let p=yt.get(e),m=r.startsWith(`Enoshima_Town_Foundations`);if(!i&&!a&&!s&&!c&&!l&&!m&&!p&&!/^(Enoshima_(Bronze_Torii|Town_(TimberDetails|ACUnits|Noren|PolesWires|MetalBalconies|Roofs|LanternsRed|SolarPanels)|Nakamise_Vending|Harbor_KeiTruck|Woods_Trunks|AccentSakura_(Trunks|Core|Blossoms)|Shrubs|SeaCandle|SeaRocks|Tetrapods)|Sakura_(FG|BG)_Trunk|Station_RearGate_Lanes)/.test(r))return;let h=Array.isArray(e.material)?``:e.material.name,g=e.geometry,v=g.attributes.position,y=g.index,b=y?y.count:v.count,x=(t,n)=>t.fromBufferAttribute(v,y?y.getX(n):n).applyMatrix4(e.matrixWorld);for(let e=0;e<b;e+=3){if(p&&!p[y?y.getX(e):e]||(x(u,e),x(d,e+1),x(f,e+2),Math.max(u.y,d.y,f.y)<.03))continue;if(i||r===`Enoshima_CoastalPark_Ramp`){_(!0);continue}if(r===`Enoshima_SeaRocks_Foundation`){_(!1,!1,.49);continue}if(t&&!c&&!l)continue;let n=Math.min(u.y,d.y,f.y),o=Math.max(u.y,d.y,f.y),g=o-n<.001,v=Math.abs((d.x-u.x)*(f.z-u.z)-(f.x-u.x)*(d.z-u.z));m?g&&v>2&&_(!1,!0):r.startsWith(`Station_RearGate_Lanes`)&&/PlazaCurb|StonePlinth/.test(h)?g&&_(!0):a&&/NakamisePave|Eno_Stone/.test(h)||c&&/ParkWalkway|QuayCoping/.test(h)||s&&/Seawall/.test(h)?g?(!s||o>.4)&&_(!0):t||_(!1,!1,.5):l&&/WallWhite/.test(h)&&g&&v>12?_(!1,!0):l&&/Eno_Stone/.test(h)&&v>12&&g?_(!0):r.startsWith(`Sakura_FG_`)&&n>2.33||_(!1)}});function v(e,t,n=!1){let i=!1,a=e>=-16&&e<=16&&t>=0&&t<=8.6||e>=-8.64&&e<=10.64&&t>=8.6&&t<=12.94?.6:-1/0;r&&e>=-1.15&&e<=3.75&&t>=3.77&&t<9.72&&(t>=4.134&&t<8.467&&e>=-.96&&e<=3.56?a=.82:t>=3.95&&t<4.134&&e>=.38&&e<=2.22?a=.815:t>=8.467&&t<8.67&&e>=.16&&e<=2.44?a=.81:t>=3.95&&t<8.65?a=.78:t<3.95&&e>=.36&&e<=2.24?a=t>=3.86?.77:.7:t>=8.65&&e>=-.08&&e<=2.74&&(a=t<9.56&&e>=.08&&e<=2.58?.77:.69));let o=m(e,t)?.floors;if(o)for(let n of o){let r=wt(n,e,t);r>a&&(a=r,i=n.steep)}return n&&i?NaN:a}function y(e,t,n){let i=v(e,t,!0);if(!Number.isFinite(i)||i<.09||n!==void 0&&Math.abs(i-n)>.5||t<_t||t<8.6&&Math.abs(e)>15.77&&Math.abs(e)<16.5)return NaN;if(t>=8.6||Math.abs(e)>16){let n=Math.max(.015,i-.55);if(v(e+.15,t)<n||v(e-.15,t)<n||v(e,t+.15)<n||v(e,t-.15)<n)return NaN}if(t<13&&Math.abs(e)<16.5){for(let n of St)if(!Ct(e,t,n))return NaN;for(let n of r?xt:bt)if(!Ct(e,t,n))return NaN;if(r&&(!Ct(e,t,s)||!Ct(e,t,c)))return NaN}let a=m(e,t);if(a){for(let n of a.boxes)if(!Ct(e,t,n))return NaN;for(let n of a.walls)if(Et(n,e,i,t))return NaN}return i}function b(e,t,n,r,i){u.set(e,i,n),d.set(t,i,n),f.set(e,i,r),_(!0),u.set(t,i,r),_(!0)}return{stand:y,height:v,addStep:b,addBox:g,setHall:l}}var Ot=[-9.45,-1.55,1.55,9.45],kt=-1.34,At=1.1,jt=1.56,Mt=.23,Nt=-.13,Pt=-.42,Ft=.55,It=.32,Lt=2.18,Rt=14,zt=e=>{let t=Math.min(1,Math.max(0,e));return t*t*(3-2*t)};function Bt(e){for(let t of Ot)if(Math.abs(e-t)<=.29)return!0;return!1}function Vt(e,t){let n=Math.abs(e),r=Math.abs(t-kt);return n>10.07||r>.92+1e-8?!1:n<=Ft?r<=.32000001:n>=1.9100000000000001&&n<=9.09?r<=.37500001:!0}function Ht(e,t,n){let r=Math.abs(e);if(Math.abs(t- -1.34)>.55)return;let i=6.640000000000001/Rt,a=Lt+(Math.max(0,Math.min(13,Math.floor((r-Lt)/i)))+.5)*i;if(Math.abs(a-r)>1.04)return;let o=Math.cos(n),s=Math.abs(o)<.15?t<kt:o>0;return{x:Math.sign(e)*a,z:kt+(s?-.905:.905),yaw:s?Math.PI:0}}function Ut(e,t,n,r){if(!n||Math.abs(r)>.6*Math.abs(n)||Math.abs(t- -1.34)>.385)return r;let i=Math.abs(e+n);if(i>.96||i>Ft&&i>Math.abs(e))return r;let a=It+.05499999999999999*zt((i-Ft)/.2),o=Math.min(kt+a,Math.max(kt-a,t+r)),s=.66*Math.abs(n);return Math.min(s,Math.max(-s,o-t))}function Wt(e){return .6+.25*zt((Mt-e)/.32)+.2500000000000001*zt((-.09-e)/.33)}function Gt(e,t){let n=.6,r=!1,i=0;function a(){r=!1;let i=t.x,a=t.z;for(let r=0;r<=24;r++){let o=Math.max(1,r*6);for(let s=0;s<o;s++){let c=s*2*Math.PI/o,l=i+r*.25*Math.cos(c),u=a+r*.25*Math.sin(c),d=e.stand(l,u);if(Number.isFinite(d)){t.set(l,d+jt,u),n=d;return}}}n=.6,t.set(2.4,n+jt,1.55)}function o(i,a,o,s){if(a>=Mt){let t=e.stand(i,a,n);if(!Number.isFinite(t))return!1;n=t}else{let e=i-o;if(a>Pt?!(s&&Bt(e)):!Vt(e,a))return!1;n=Wt(a)}return t.x=i,t.z=a,r=a<Nt,!0}function s(e,a,s,c,l){r&&(t.x+=c-i),i=c;let u=l>=.95&&Math.abs(c)<.01,d=0;if(!u&&t.z<Mt&&t.z>Pt){let i=r?-.44:.25,a=l<.75?1:1-Math.exp(-e*30);t.z+=(i-t.z)*a,n=Wt(t.z)}else if(a||s){let e=t.x,n=t.z,i=Math.max(1,Math.ceil(Math.hypot(a,s)/(r?.044:.055))),l=a/i,f=s/i;for(let e=0;e<i;e++){let e=r?Ut(t.x-c,t.z,l,f):f;o(t.x+l,t.z+e,c,u)||l&&o(t.x+l,t.z,c,u)||e&&o(t.x,t.z+e,c,u)}d=Math.hypot(t.x-e,t.z-n)}return t.y+=(n+jt-t.y)*(1-Math.exp(-e*15)),d}function c(e){r=!0,i=e,n=At,t.set(e+5.72,2.66,kt)}return{place:a,move:s,startRide:c,get boarded(){return r}}}var Kt=new Set([`KeyW`,`KeyS`,`KeyA`,`KeyD`,`KeyQ`,`KeyE`,`ShiftLeft`,`ShiftRight`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`]),qt=e=>Math.min(1.526,Math.max(-1.526,e));function Jt(e,t,n){let r=Dt(n),i=Gt(r,e.position),a=new Set,o=new V,s=new V,c=new ge(0,0,0,`YXZ`),l=!1,u=!1,d=0,f=0,p,m=-1,h=-1,g=0,_=0,v=0,y=0,b=0,x=0,S=!1,C=!1,w=0;function T(){if(!l||u||!i.boarded)return!1;let t=e.position;if(S)return k(),t.z=kt,S=!1,!0;let n=Ht(t.x-w,t.z,d);return n?(k(),t.set(w+n.x,At+jt,n.z),d=n.yaw,f=-.06,S=!0,C=!1,!0):!1}let E=0,D=``;function O(e){m===e&&(m=-1),h===e&&(h=-1,b=x=0),e>=0&&t.hasPointerCapture(e)&&t.releasePointerCapture(e)}function k(){a.clear(),o.set(0,0,0),O(m),O(h)}function A(e,t,n){d-=e*n,f=qt(f-t*n)}function j(e){if(document.pointerLockElement===t||e.button!==0)return;let n=t.getBoundingClientRect();if(n.width!==0&&n.height!==0){if(e.pointerType===`touch`&&e.clientX<n.left+.46*n.width&&h===-1)h=e.pointerId,v=e.clientX,y=e.clientY;else if(m===-1)E=0,m=e.pointerId,g=e.clientX,_=e.clientY;else return;t.setPointerCapture(e.pointerId)}}function ee(e){if(e.pointerId===m&&document.pointerLockElement!==t&&(E+=Math.hypot(e.clientX-g,e.clientY-_),A(e.clientX-g,e.clientY-_,e.pointerType===`touch`?.005:.003),g=e.clientX,_=e.clientY),e.pointerId===h){let t=e.clientX-v,n=y-e.clientY,r=Math.hypot(t,n),i=Math.max(0,Math.min(1,(r-5)/44));b=r?t/r*i:0,x=r?n/r*i:0}}function M(){l&&(S=C=!1,l=!1,p?.abort(),p=void 0,k(),t.style.touchAction=D,document.pointerLockElement===t&&document.exitPointerLock())}function te(){if(t.requestPointerLock&&document.pointerLockElement!==t)try{t.requestPointerLock()?.then(()=>{!l&&document.pointerLockElement===t&&document.exitPointerLock()}).catch(()=>{})}catch{}}function ne(n,r=!0){if(l&&u===n||(l&&k(),S=C=!1,u=n,c.setFromQuaternion(e.quaternion,`YXZ`),f=qt(c.x),d=c.y,n||i.place(),l))return;l=!0,D=t.style.touchAction,t.style.touchAction=`none`,p=new AbortController;let o={signal:p.signal};window.addEventListener(`keydown`,e=>{!Kt.has(e.code)||e.altKey||e.metaKey||e.ctrlKey||e.target instanceof HTMLElement&&e.target.closest(`input,select,textarea,dialog,[contenteditable=true]`)||(e.preventDefault(),a.add(e.code))},o),window.addEventListener(`keyup`,e=>a.delete(e.code),o),window.addEventListener(`blur`,k,o),document.addEventListener(`visibilitychange`,k,o),document.addEventListener(`pointerlockchange`,()=>{document.pointerLockElement!==t&&k()},o),document.addEventListener(`mousemove`,e=>{document.pointerLockElement===t&&A(e.movementX,e.movementY,.002)},o),t.addEventListener(`pointerdown`,j,o),t.addEventListener(`pointermove`,ee,o);for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])t.addEventListener(e,e=>O(e.pointerId),o);t.addEventListener(`click`,e=>{e.pointerType===`mouse`&&E<5&&te()},o),r&&matchMedia(`(pointer:fine)`).matches&&te()}function N(t,n,r,a,o,s){k(),S=C=!1,e.position.set(t,n,r),l&&!u&&i.place();let p=e.position;d=Math.atan2(p.x-a,p.z-s),f=qt(Math.atan2(o-p.y,Math.hypot(a-p.x,s-p.z))),e.quaternion.setFromEuler(c.set(f,d,0))}let P=e=>Number(a.has(e));function re(t,n,r){if(!l)return 0;let a=Math.min(.12,Math.max(0,t));if(d+=(P(`ArrowLeft`)-P(`ArrowRight`))*1.5*a,f=qt(f+(P(`ArrowUp`)-P(`ArrowDown`))*1.3*a),e.quaternion.setFromEuler(c.set(f,d,0)),w=n,S)return i.move(a,0,0,n,r);let p=P(`KeyD`)-P(`KeyA`)+b,m=P(`KeyW`)-P(`KeyS`)+x,h=P(`ShiftLeft`)||P(`ShiftRight`),g=u?h?22:7:C?.8:i.boarded?1.18:h?4.75:1.6,_=m*(u?Math.cos(f):1),v=Math.sin(d),y=Math.cos(d);if(s.set(p*y-_*v,u?m*Math.sin(f)+P(`KeyE`)-P(`KeyQ`):0,-p*v-_*y),s.clampLength(0,1).multiplyScalar(g),o.lerp(s,1-Math.exp(-(i.boarded&&!u?22:14)*a)),o.lengthSq()<1e-6&&o.set(0,0,0),u){let t=e.position.addScaledVector(o,a);return t.y=Math.max(.24,Math.min(150,t.y)),0}return i.move(a,o.x*a,o.z*a,n,r)}return{enter:ne,leave:M,teleport:N,update:re,dispose:M,seat:T,startRide(e){i.startRide(e),w=e,d=Math.PI,T(),d=-1.13},crouch(){S||(C=!C)},get seated(){return S},get crouched(){return C},addBox:r.addBox,addStep:r.addStep,height:r.height,stand:r.stand,setHall:t=>r.setHall(t,l&&!u?e.position:void 0),get boarded(){return l&&!u&&i.boarded}}}var Yt=e=>Math.max(0,Math.min(1,e)),Xt=e=>{let t=Yt(e);return t*t*(3-2*t)},Zt={concrete:[1540,2450,.051,121,.09],tile:[2180,3200,.046,255,.067],timber:[840,1180,.034,174,.165],steel:[1930,2960,.039,465,.19],earth:[660,1860,.066,88,.055]};function Qt(e,t,n,r){return t>-.43&&t<.235?Zt.steel:n>.5||r>.5?Zt.timber:t>.28&&t<.64?Zt.tile:Math.abs(t-3.294)<.1&&[-12.3,-7.12,-1.16,6.72,11.6].some(t=>Math.abs(e-t)<.3)||Math.abs(t-2.51)<.21&&[-4.16,4.75,10.42].some(t=>Math.abs(e-t)<.21)?Zt.steel:t>16.55&&(e<-7.57||e>4.14||t>79.3)?Zt.earth:Zt.concrete}function $t(e){let t=e.createBuffer(2,288e3,32e3),n=305;for(let e=0;e<2;e++){let r=t.getChannelData(e);for(let e=0;e<r.length;e++)n=Math.imul(1664525,n)+0x3c6ef35f>>>0,r[e]=n/0x80000000-1}return t}function en(e,t=()=>e.currentTime){let n=$t(e),r=e.createGain();r.gain.value=0;let i=e.createDynamicsCompressor();i.threshold.value=-14,i.knee.value=9,i.ratio.value=4,i.attack.value=.005,i.release.value=.25,r.connect(i).connect(e.destination);function a(t){let n=e.createBiquadFilter();return n.type=`lowpass`,n.Q.value=-3,n.frequency.value=14e3,n.connect(t),n}let o=e.createStereoPanner(),s=a(r);o.connect(s);let c=e.createStereoPanner(),l=e.createGain();l.gain.value=0;let u=a(r);c.connect(l).connect(u);let d=[-.075,.075].map(t=>{let n=e.createStereoPanner();return n.pan.value=t,n.connect(r),n}),f=[];function p(t,r,i,a,o){let s=e.createBufferSource(),c=e.createBiquadFilter(),l=e.createGain();return s.buffer=n,s.loop=!0,c.type=r,c.Q.value=a,c.frequency.value=i,l.gain.value=0,s.connect(c).connect(l).connect(t),s.start(0,o),f.push(s),{freq:c.frequency,level:l.gain}}function m(){let t=e.createOscillator(),n=e.createGain();return n.gain.value=0,t.connect(n).connect(c),t.start(),f.push(t),{freq:t.frequency,level:n.gain}}let h=p(o,`bandpass`,250,.54,2.4),g=p(o,`bandpass`,1600,.56,5.2),_=p(s,`bandpass`,120,.63,1.1),v=p(c,`bandpass`,260,.54,3.3),y=p(c,`bandpass`,108,1.04,6.16),b=p(c,`bandpass`,2300,.68,7.5),x=m(),S=m(),C=m(),w=new Map;function T(e){if(w.size>=20){for(let[t,n]of w)n<=e&&w.delete(t);if(w.size>=20)return!1}return!0}function E(t,n,r,i,a,o=1,s=c){if(!T(t))return;let l=e.createOscillator(),u=e.createGain();l.frequency.setValueAtTime(n,t),l.frequency.exponentialRampToValueAtTime(n*o,t+i+a),u.gain.setValueAtTime(1e-5,t),u.gain.linearRampToValueAtTime(r,t+i),i>.07&&u.gain.linearRampToValueAtTime(r*.83,t+i+.18),u.gain.exponentialRampToValueAtTime(1e-5,t+i+a),l.connect(u).connect(s),w.set(l,t+i+a+.01),l.onended=()=>{l.disconnect(),u.disconnect(),w.delete(l)},l.start(t),l.stop(t+i+a+.01)}function D(e,t){for(let[n,r]of t?[[660,0],[523,.24]]:[[523,0],[660,.24]])E(e+r,n,.1,.014,1.22),E(e+r,n*2.01,.024,.007,.57)}function O(e){for(let t of[312,392])E(e,t,.102,.102,1.44,.992),E(e,t*2,.036,.114,1.15,.991),E(e,t*3.002,.017,.1,1.02,.99)}function k(e,t){E(e,154,t,.004,.13,.46),E(e,733,t*.27,.002,.075,.64)}let A=0,j=-1;function ee(t,r,i){if(t-j<.105)return;j=t;let[a,o,s,c,l]=i,u=d[A++%2],f=1+.059*Math.sin(A*4.05);function p(t,i,a,o,s,c){if(!T(t))return;let l=e.createBufferSource(),d=e.createBiquadFilter(),p=e.createGain();l.buffer=n,d.type=c?`lowpass`:`bandpass`,d.Q.value=c?-2:.81,d.frequency.setValueAtTime(i*f,t),d.frequency.exponentialRampToValueAtTime(c?145:i*.41,t+s*.72),p.gain.setValueAtTime(0,t),p.gain.linearRampToValueAtTime(a*r,t+o),p.gain.exponentialRampToValueAtTime(1e-4,t+s),l.connect(d).connect(p).connect(u),w.set(l,t+s+.01),l.onended=()=>{l.disconnect(),d.disconnect(),p.disconnect(),w.delete(l)},l.start(t,(t+A*.371)%8,s+.01)}p(t,a,.155,.007,.164,!0),E(t,c*f,i===Zt.earth?.004:.018,.003,l,i===Zt.steel?.98:.69,u),p(t+.032+.02*(1-r),o,s,.016,i===Zt.earth?.19:.109,!1)}let M=NaN,te=0,ne=0,N=0,P=0,re=-1;function ie(e,n,r,i,a,d=0){let f=t(),p=n.position.x,m=n.position.z,w=n.position.y,T=Math.abs(i),E=Yt(T/12),A=Math.min(r+11.8,Math.max(r-11.8,p))-p,j=-1.34-m,ie=Math.hypot(A,w-1.8,j),ae=Math.abs(p-r),F=Xt((11.8-ae)/.7)*Xt((1.48-Math.abs(j))/.55)*Xt((3.55-w)/.35)*Xt((w-.95)/.42),I=Xt((2.37-Math.abs(p-1.3))/.5)*Xt((2.62-Math.abs(m-6.3))/.87)*Xt((3.3-w)/.36),oe=Math.min(Math.abs(ae-1.55),Math.abs(ae-9.45)),L=F*(1-.79*(Yt(a)/(1+(oe/1.8)**2)));d>0&&ee(f,Yt(d),Qt(p,m,F,I));let R=n.quaternion,z=1-2*(R.y*R.y+R.z*R.z),se=2*(R.x*R.z-R.w*R.y),ce=(1-.15*F-.37*I)/(1+(ie/10)**1.55),le=(A*z+j*se)/Math.max(1,ie),ue=Math.min(Math.abs(m),Math.max(0,82-Math.hypot(p+20,(m-65)*1.38))),de=(1-.76*L-.51*I)*(.15+.85/(1+(ue/11)**1.9)),B=(e,t,n=.09)=>e.setTargetAtTime(t,f,n),fe=r-M;if(Number.isFinite(M)&&Math.abs(fe)<Math.max(2,e*T*2)&&Math.abs(a-te)<.7&&(te<=.015&&a>.015&&D(f,!1),te>=.985&&a<.985&&D(f,!0),te>.015&&a<=.015&&k(f,.052),(M>=-1.25&&r<-1.25||M<-38&&r>=-38)&&O(f),ne>.3&&T<=.3&&r>-1&&(P=.115),N+=Math.abs(fe),N>=9.25&&(N%=9.25,ce>.03&&T>.5&&(k(f,.024+.06*E),k(f+Math.min(.27,1.24/T),.023+.044*E)))),P=Math.max(0,P-e*.23),M=r,te=a,ne=T,f-re<.025)return;re=f;let V=(.5+.5*Math.sin(.88*f+.62*Math.sin(.34*f)))**2,H=.5+.5*Math.sin(.49*f+.17*Math.cos(.8*f)),pe=.5+.34*Math.sin(.36*f)+.16*Math.sin(1.29*f);B(s.frequency,14e3*.042**L*.09**I,.115),B(u.frequency,14e3*.109**L*.076**I,.086),B(o.pan,-se*.26*(1-.56*L)),B(h.freq,100+150*V),B(h.level,de*(.076+.078*V+.033*H)),B(g.freq,720+660*V+310*H),B(g.level,de*(.008+.029*V+.006*H)),B(_.freq,88+148*pe),B(_.level,.046*(1-.69*L-.65*I)*(.82+pe)*(1+Yt((w-5)/25)*.51)),B(c.pan,le*.81*(1-.84*F),.055),B(l.gain,ce,.055),B(v.freq,157+365*E),B(v.level,.005+.135*Math.sqrt(E)*(1-.39*F)),B(y.freq,81+64*E),B(y.level,F*.102*Math.sqrt(E)),B(b.level,P+(a>.015&&a<.985?.046:0)+.009*E+.018*F,.04),B(x.freq,55+9.3*T,.055),B(x.level,.005+.041*E),B(S.freq,110.2+18.6*T,.055),B(S.level,.002+.019*Math.sqrt(E)),B(C.freq,1173+98*E+17*Math.sin(12*f)),B(C.level,fe>0&&r>-11?.012*Math.sin(Math.PI*Yt(T/6)):0)}function ae(e){r.gain.cancelScheduledValues(t()),r.gain.setTargetAtTime(e?.84:0,t(),e?.13:.024),M=NaN}function F(){for(let e of[...f,...w.keys()])e.stop(),e.disconnect();f.length=0,w.clear(),r.disconnect(),i.disconnect()}return{update:ie,volume:ae,dispose:F}}function tn(){let e,t,n=!1,r=!1,i,a=new AbortController,o={signal:a.signal};function s(){if(n&&!r&&!document.hidden&&window.AudioContext){if(!e)try{e=new AudioContext,t=en(e),t.volume(!0)}catch{e?.close().catch(()=>{}),e=void 0;return}(e.state===`suspended`||String(e.state)===`interrupted`)&&e.resume().catch(()=>{})}}function c(){clearTimeout(i),n&&!document.hidden?(t?.volume(!0),s()):(t?.volume(!1),i=window.setTimeout(()=>{e&&e.suspend().catch(()=>{})},150))}return document.addEventListener(`visibilitychange`,c,o),window.addEventListener(`keydown`,s,o),window.addEventListener(`pointerdown`,s,o),{setEnabled(e){r||(n=e,c())},update(r,i,a,o,s,c=0){n&&!document.hidden&&e?.state===`running`&&t?.update(r,i,a,o,s,c)},get audible(){return n&&!document.hidden&&e?.state===`running`},dispose(){r||(r=!0,n=!1,a.abort(),clearTimeout(i),t?.dispose(),e&&e.close().catch(()=>{}),e=void 0,t=void 0)}}}var nn=new WeakMap;function rn(e){let t=e.geometry.attributes.position,n=e.geometry.index;if(!n)return[];let r=Int32Array.from({length:t.count},(e,t)=>t);function i(e){for(;r[e]!==e;)r[e]=r[r[e]],e=r[e];return e}for(let e=0;e<n.count;e+=3){let t=i(n.getX(e)),a=i(n.getX(e+1)),o=i(n.getX(e+2));r[a]=t,r[o]=t}let a=new Map;for(let e=0;e<t.count;e++){let n=i(e),r=t.getY(e),o=a.get(n);o||(o={p:t,ids:[],x:0,y:0,z:0,lo:r,hi:r},a.set(n,o)),o.ids.push(e),o.x+=t.getX(e),o.y+=r,o.z+=t.getZ(e),o.lo=Math.min(o.lo,r),o.hi=Math.max(o.hi,r)}for(let e of a.values())e.x/=e.ids.length,e.y/=e.ids.length,e.z/=e.ids.length;return[...a.values()]}function an(e,t,n=!1){let r=1/0,i=t[0];for(let a of t){if(n&&!a.pine)continue;let t=a.stem,o=(t.x-e.x)**2+(t.z-e.z)**2+.72*(t.hi+(a.pine?-1:.6)-e.y)**2;o<r&&(r=o,i=a)}return i}function on(e,t,n=!1){if(!t)return;let{p:r,ids:i,lo:a}=e;for(let e of i){let i=r.getY(e),o=n?Math.max(0,Math.min(1,(i-a-.16)/1.28)):1;r.setY(e,i+t*o*o*(3-2*o))}r.needsUpdate=!0}function sn(e,t){let n=e.getObjectByName(`Enoshima_Shrubs`),r=e.getObjectByName(`Enoshima_Town_Foundations`);if(!(n instanceof o)||!(r instanceof o))return;let i=[];for(let{ids:e,p:t,x:n,y:a,z:o}of rn(r)){let s=e[0];if(e.length!==4||r.geometry.attributes.normal.getY(s)<.999)continue;let c=e=>Math.hypot(t.getX(e)-t.getX(s),t.getZ(e)-t.getZ(s)),l=e.find(e=>Math.abs(c(e)-.84)<.002);if(l===void 0)continue;let u=Math.min(...e.filter(e=>e!==s&&e!==l).map(c))/2;u<5||i.push({x:n,y:a,z:o,half:u,nx:(t.getX(l)-t.getX(s))/.84,nz:(t.getZ(l)-t.getZ(s))/.84})}for(let e of rn(n)){let{x:n,z:r,p:a,ids:o}=e,s=i.find(e=>Math.hypot(n-e.x,r-e.z)<e.half&&Math.abs((n-e.x)*e.nx+(r-e.z)*e.nz)<.04);if(s){on(e,s.y-e.lo-.1);continue}let c=1/0;for(let e of o)c=Math.min(c,a.getY(e)-t.height(a.getX(e),a.getZ(e)));Number.isFinite(c)&&c>.05&&on(e,-c-.1)}n.geometry.computeBoundingBox(),n.geometry.computeBoundingSphere()}function cn(e){let t=e.getObjectByName(`Enoshima_Town_Foundations`);if(!(t instanceof o))throw Error(`缺少町屋地基`);let n=[];for(let{ids:e,p:r,x:i,z:a}of rn(t)){if(e.length!==4||t.geometry.attributes.normal.getY(e[0])<.99)continue;let o=e[0],s=e.slice(1).map(e=>{let t=r.getX(e)-r.getX(o),n=r.getZ(e)-r.getZ(o);return{dx:t,dz:n,d:Math.hypot(t,n)}}).sort((e,t)=>e.d-t.d);if(s[0].d<3)continue;let{dx:c,dz:l,d:u}=s[0],d=c/u,f=l/u;n.push({x:i,z:a,c:d,s:f,u:u*.5+.61,v:s[1].d*.5+.61})}if(n.length!==41)throw Error(`沿街建筑数量不符`);function r(e,t,r){let i=[];for(let a of n){let n=e-a.x,o=t-a.z;if(Math.abs(n)>r+6||Math.abs(o)>r+6)continue;let s=n*a.c+o*a.s,c=o*a.c-n*a.s,l=s-Math.max(-a.u,Math.min(a.u,s)),u=c-Math.max(-a.v,Math.min(a.v,c)),d=Math.hypot(l,u);d<r&&i.push({d,nx:(l*a.c-u*a.s)/(d||1),nz:(l*a.s+u*a.c)/(d||1)})}return i}return{borders:r,clearance:(e,t)=>Math.min(5,...r(e,t,5).map(e=>e.d))}}var ln=[[5.63,74.7,10.5,74.55],[-44.85,26.46,-40.4,19.05],[-48.48,30.44,-49.75,31.5],[-40.8,32.53,-38.25,32.25],[-29.62,51.51,-28.25,52],[11.59,53.41,11.25,55.75],[19.42,39.67,22.25,45.25],[18.61,25.18,19.5,22.5],[27.01,46.61,26.5,44.5],[41.34,41.66,43,41.25]];function un(e,t,n){let r=e.stem,i=ln.find(([e,t])=>Math.hypot(e-r.x,t-r.z)<.025),a=i?i[2]-r.x:0,o=i?i[3]-r.z:0,s=i?n(i[2],i[3])-n(r.x,r.z):0,c=t.borders(r.x+a,r.z+o,7);if(!i&&!c.length)return;let l=r.x+a,u=r.z+o;for(let t of[r,...e.limbs,...e.crown]){let e=t.p;for(let n of t.ids){let t=e.getX(n)+a,r=e.getZ(n)+o;for(let{nx:e,nz:n,d:i}of c){let a=(l-t)*e+(u-r)*n,o=Math.max(.14,i-.14),s=o*.39;if(a>o-s){let i=a-o+s*Math.exp(-(a-o+s)/s);t+=e*i,r+=n*i}}e.setXYZ(n,t,e.getY(n)+s,r)}t.x+=a,t.y+=s,t.z+=o,t.lo+=s,t.hi+=s,e.needsUpdate=!0}}function dn(e,t){let n=nn.get(e);if(n)return n;let r={trees:[],raised:0,maxLift:0},i=e.getObjectByName(`Enoshima_Woods_Trunks`);if(!(i instanceof o))return r;let a=Dt(e,!0);sn(e,a);let s=rn(i),c=s.filter(e=>e.hi-e.lo>1.7).map(e=>({stem:e,crown:[],limbs:[],pine:e.ids.length>12}));if(!c.length)return r;for(let e of s)e.hi-e.lo<=1.7&&an(e,c,!0).limbs.push(e);let l=new Map,u=[];for(let t of[`PineDark`,`CamphorLit`,`SunOlive`]){let n=e.getObjectByName(`Enoshima_Woods_`+t);if(!(n instanceof o))continue;u.push(n);let r=n.geometry.attributes.position,i=new Uint8Array(r.count);yt.set(n,i),l.set(r,i);for(let e of rn(n))an(e,c).crown.push(e)}for(let e of c){t&&un(e,t,a.height);let{stem:n,limbs:i,crown:o}=e,s=o.map(({p:e,ids:t})=>{let n=1/0;for(let r of t){let t=a.height(e.getX(r),e.getZ(r));t>.08&&(n=Math.min(n,e.getY(r)-t))}return n}),c=Math.min(1.35,Math.max(0,2.05-Math.min(...s)));c>0&&r.raised++,r.maxLift=Math.max(r.maxLift,c),on(n,c,!0);for(let e of i)on(e,c);let u=a.height(n.x,n.z),d={x:n.x,y:Number.isFinite(u)?u:n.lo+.5,z:n.z,radius:0,top:n.hi+c};for(let e=0;e<o.length;e++){let t=o[e],n=t.p;on(t,c),d.top=Math.max(d.top,t.hi+c);let r=l.get(n);for(let i of t.ids)d.radius=Math.max(d.radius,Math.hypot(n.getX(i)-d.x,n.getZ(i)-d.z)),s[e]+c<1.99&&(r[i]=1)}r.trees.push(d)}let d=a.height(-4.2,70.1);for(let t of[`Trunks`,`Core`,`Blossoms`]){let n=e.getObjectByName(`Enoshima_AccentSakura_`+t);if(n instanceof o&&Number.isFinite(d)){for(let e of rn(n)){if(e.z<66)continue;let n=e.x>0?18.53:20.46;on(e,Math.max(0,d+2.18-n),t===`Trunks`)}u.push(n)}}for(let e of[i,...u])e.geometry.computeBoundingBox(),e.geometry.computeBoundingSphere();return nn.set(e,r),r}function fn(e,t){let n=t.height(-4.2,68.05),i=t.height(-4.2,70.02);if(!Number.isFinite(n+i)||i-n<4)throw Error(`神社台基标高与石阶不匹配。`);let a=(i-n)/30,o=e=>n+a*e,c=new r;c.name=`Hetsumiya · stone approach`;let l=[],u=[],d=new V,f=new V,p=new V(1,0,0),m=9976101,_=5780267,y=3425088,b=[0xaaa492,0xbab29f,0xb5b1a0,0xaaa697,0xb8b3a1],x=[7565158,8290421,8881271,8420208,7829616,7041130];function S(e,t,n,r,i,a,o,c=new s,p=!1){let m=new g().compose(d.set(e,t,n),c,f.set(r,i,a));(p?u:l).push({matrix:m,colour:new L(o)})}function C(e,t,n,r){let i=new V(t[0]-e[0],t[1]-e[1],t[2]-e[2]),a=i.length();S((e[0]+t[0])*.5,(e[1]+t[1])*.5,(e[2]+t[2])*.5,a+.019,n,n,r,new s().setFromUnitVectors(p,i.normalize()))}function w(e){for(let n=0;n<e.length;n++){let[r,i,a]=e[n];if(S(r,i+.085,a,.145,.17,.145,8815477),S(r,i+.525,a,.083,.825,.083,m),S(r,i+.976,a,.112,.075,.112,y),S(r,i+1.019,a,.081,.017,.081,0xb69a59),n===0)continue;let[o,s,c]=e[n-1];for(let e of[.48,.88])C([o,s+e,c],[r,i+e,a],e>.5?.066:.044,e>.5?_:m);t.addBox(Math.min(o,r)-.05,Math.max(o,r)+.05,Math.min(c,a)-.05,Math.max(c,a)+.05)}}function T(e,n,r){S(e,n+.12,r,.38,.24,.38,7829358),S(e,n+.45,r,.19,.54,.19,9407616),S(e,n+.735,r,.43,.108,.43,6383713),S(e,n+.966,r,.27,.37,.27,0xffdda0,new s,!0);for(let t of[-.145,.145])for(let i of[-.145,.145])S(e+t,n+.966,r+i,.033,.387,.033,_);for(let t=0;t<4;t++)S(e,n+1.17+t*.041,r,.52-t*.102,.047,.52-t*.102,y);S(e,n+1.365,r,.077,.098,.077,8356985),t.addBox(e-.26,e+.26,r-.26,r+.26)}function E(e,n,r,i,a){let s=o(a),c=(e+n)/2,l=(r+i)/2,u=n-e,d=i-r,f=11.5;S(c,(f+s-.09)/2,l,u,s-f-.09,d,7697257),S(c,s-.071,l,u-.002,.045,d-.002,5856082),S(c,s-.026,l,u-.005,.052,d-.005,b[(a*7+2)%b.length]),t.addStep(e,n,r,i,s)}function D(e,t,n,r,i=!1){for(let a=0;a<22;a++){let o=12.43+a*.327,s=e,c=0;for(;s<t-.001;){let e=.64+.13*((c*17+a*29)%4);!c&&a%2&&(e*=.5),t-s-e<.18&&(e=t-s);let l=Math.min(.316,r(s)-o-.1);if(l>.06){let t=x[(c*13+a*43+c%3*a)%x.length];i?S(n+.018,o+l*.5,s+e/2,.045,l,e-.013,t):S(s+e/2,o+l*.5,n-.018,e-.013,l,.045,t)}s+=e,c++}}}function O(){let e=8799790,n=0xa73b25,r=3746603,a=0xc49649,o=3952716,c=(e,t,n,r,a,o,s)=>S(e,i+t,n,r,a,o,s),l=-4.2;c(l,.076,71.512,10.49,.152,.217,8749430),c(l,.185,71.507,10.48,.068,.202,r);for(let t of[.245,.775,2.242])c(l,t,71.5,10.46,.065,.181,e);for(let t=0;t<4;t++){let i=-7.5+2.2*t,o=t===1||t===2,s=o?m:_;for(let t of[-1,1]){let n=i+t*.447;c(n,1.237,71.558,.885,1.971,.099,s),c(n,.513,71.491,.738,.382,.056,o?9188642:6897965);for(let t of[-1,1])c(n+.418*t,1.242,71.47,.064,1.977,.095,s),c(n+.362*t,.515,71.45,.026,.388,.04,e),c(n,.515+.19*t,71.449,.74,.021,.04,e);c(n-t*.404,1.075,71.412,.042,.155,.027,a),c(n-t*.404,1.075,71.396,.021,.114,.012,r),c(n,1.478,71.501,.77,1.337,.027,o?0xe7c893:0xcdc1a3);for(let e=-2;e<=2;e++)c(n+.127*e,1.48,71.467,.024,1.35,.046,s);for(let e=-4;e<=4;e++)c(n,1.48+.15*e,71.475,.779,.021,.03,s);for(let t of[.817,2.146])c(n,t,71.464,.789,.048,.067,e)}c(i,2.363,71.482,1.917,.204,.096,r);for(let e=-8;e<=8;e++)c(i+.104*e,2.363,71.43,.04,.194,.023,n)}t.addBox(-9.445,1.045,71.39,71.61),c(l,2.501,71.315,10.72,.185,.317,n),c(l,2.614,71.303,10.92,.046,.358,r),c(l,2.699,71.29,11.12,.129,.394,e),c(l,2.752,69.886,12.79,.135,.134,r),c(l,2.818,69.83,12.81,.034,.086,a),c(l,2.773,70.892,12.32,.119,.148,n);for(let t=-26;t<=26;t++){let n=l+t*.24;c(n,2.829,70.73,.088,.093,1.847,_),c(n,2.828,69.807,.093,.095,.027,e)}for(let e=-2;e<=2;e++){let u=l+e*2.2;c(u,.082,71.3,.412,.164,.414,9078653),c(u,.183,71.3,.37,.054,.37,o),c(u,.223,71.3,.344,.029,.344,a),t.addBox(u-.21,u+.21,71.09,71.51);for(let e=0;e<4;e++){let t=.38+e*.146;c(u,2.353+e*.109,71.233-e*.067,t,.11,.433+e*.17,e%2?n:_),c(u,2.353+e*.109,71.012-e*.152,t*.33,.076,.022,e%2?a:o)}c(u,2.627,70.535,.17,.18,1.4,m),c(u,2.623,69.866,.183,.149,.041,a);let d=70.941;c(u,2.453,d,.028,.193,.028,r),c(u,2.365,d,.163,.071,.163,o),c(u,2.309,d,.279,.045,.279,o),c(u,2.282,d,.243,.021,.243,a),S(u,i+2.122,d,.203,.306,.203,0xffe2a6,new s,!0);for(let e of[-1,1])for(let t of[-1,1])c(u+.104*e,2.122,d+.104*t,.021,.312,.021,r);for(let e of[1.969,2.033,2.212])c(u,e,d,.222,.017,.222,r);c(u,1.943,d,.251,.039,.251,o),c(u,1.909,d,.147,.034,.147,a),c(u,1.874,d,.046,.055,.046,r)}for(let n of[-1,1]){let i=l+5.2*n;for(let e of[.098,.671,2.409,2.752])c(i,e,75,.188,.193,6.93,e<.2?7829358:_);for(let e=-2;e<=2;e++)c(i,1.48,75+1.675*e,.193,2.62,.149,m);for(let t=-1;t<=1;t+=2){c(i+n*.022,1.648,75+t*.837,.088,1.039,1.394,r);for(let r=-6;r<=6;r++)c(i+n*.074,1.648,75+t*.837+r*.101,.051,1.074,.043,e)}t.addBox(i-.102,i+.102,71.54,78.47)}for(let e of[.093,.681,2.394,2.739])c(l,e,78.412,10.52,.14,.16,e<.2?7566960:_);for(let t=-3;t<=3;t++)c(l+1.48*t,1.39,78.416,.126,2.718,.135,e);t.addBox(-9.46,1.06,78.38,78.5)}S(-4.2,13.68,74.5,12.99,4.56,9.58,6711135),t.addBox(-10.7,2.3,69.655,69.704),D(-10.69,-5.04,69.7,()=>i),D(-5.04,2.3,69.702,()=>i),E(-5.04,-3.6,68.1,68.34,1),E(-5.04,-3.6,68.34,68.58,2),E(-5.04,-3.6,68.58,69.72,3),w([[-4.99,o(1),68.18],[-4.99,o(3),68.75],[-4.99,o(3),69.59]]);let k=.2575,A=[],ee=[],M=-3.6;for(let e=0;e<24;e++)e===12&&(E(M,M+.78,68.58,69.72,15),A.push([M,o(15),68.63],[M+.78,o(15),68.63]),M+=.78),E(M,M+k,68.58,69.72,e+4),ee.push({x:M,y:o(e+4)}),e%4==0&&e!==12&&A.push([M+.04,o(e+4),68.63]),M+=k;A.push([3.36,o(27),68.63],[4.5,o(27),68.63]),D(-3.6,4.55,68.58,e=>{let t=o(4);for(let n of ee)n.x<=e+.001&&(t=n.y);return t}),E(3.36,4.55,68.58,69.38,27);for(let e=0;e<3;e++)E(3.36,4.55,69.38+e*.24,69.62+e*.24,e+28);E(3.36,4.55,70.1,70.93,30),E(2.3,3.36,69.72,70.93,30),D(68.58,70.93,4.55,e=>e<69.4?o(27):e<70.1?o(28):i,!0),w([...A,[4.5,o(27),69.35],[4.5,i,70.12],[4.5,i,70.88],[3.45,i,70.88],[2.4,i,70.88]]),w(Array.from({length:13},(e,t)=>[-10.6+t*13.91/12,i,69.79])),T(-5.35,n,68),T(1.78,i,71.11),O();let te=new j(1,1,1);for(let e of[l,u]){let t=new v(e===u?{color:0xffffff,emissive:0xffb858,emissiveIntensity:1.18}:{roughness:.91,metalness:.025}),n=new h(te,t,e.length);n.name=e===u?`Stone lantern lenses`:`Granite, cedar and bronze`,e.forEach(({matrix:e,colour:t},r)=>{n.setMatrixAt(r,e),n.setColorAt(r,t)}),n.castShadow=e===l,n.receiveShadow=!0,n.computeBoundingSphere(),c.add(n)}return e.add(c),c}function pn(e){for(let t of e.children){let e=t.userData.name||t.name;e.startsWith(`Track_`)&&(t.position.z-=.44,/^Track_(WhistleSign|SpeedSign|HalfKmPost|Kilopost)/.test(e)&&(t.position.z-=.65))}e.updateMatrixWorld(!0)}function mn(e){return e<=.19?e:.19+(e-.19)*.6875}var hn=54201;function gn(e=hn){let t=e>>>0;return()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0,t/4294967296)}function _n(){let e=262144,n=new Uint8Array(e*4),r=gn(76),i=new Float32Array(e);for(let t=0;t<e;t++)i[t]=r();let a=e=>e*e*(3-2*e);function o(e,t,n,r=n){let o=e*n,s=t*r,c=Math.floor(o),l=Math.floor(s),u=c&n-1,d=c+1&n-1,f=(l&r-1)*512,p=(l+1&r-1)*512,m=a(o-c),h=a(s-l);return(i[f+u]*(1-m)+i[f+d]*m)*(1-h)+(i[p+u]*(1-m)+i[p+d]*m)*h}for(let t=0;t<e;t++){let e=t%512/512,r=Math.floor(t/512)/512,a=o(e,r,32),s=o(e,r,4)*.49+o(e,r,8)*.265+o(e,r,16)*.135+a*.07+o(e,r,64)*.04,c=r+.025*o(e,r,4,16)+.006*o(e,r,8,32),l=.5+.5*Math.sin(c*2*Math.PI*42+o(e,c,4,8)*5.3),u=.44*o(e,c,8,128)+.2*l+.23*o(e,c,16,256)+.13*o(e,c,4,32);n[t*4]=255*(.62*i[t]+.25*o(e,r,128)+.13*a),n[t*4+1]=255*s,n[t*4+2]=255*u,n[t*4+3]=255*(.6*o(e,r,128)+.4*o(e,r,256))}let s=new N(n,512,512,ue);return s.wrapS=s.wrapT=E,s.minFilter=ae,s.magFilter=t,s.generateMipmaps=!0,s.anisotropy=4,s.needsUpdate=!0,s}function vn(){let e=document.createElement(`canvas`),n=gn(193);e.width=e.height=512;let r=e.getContext(`2d`);r.fillStyle=`#48484a`,r.fillRect(0,0,512,512);function i(e,t,i,a){let o=6+n()*7,s=o*(.31+.31*n()),c=e=>`rgb(`+e+` `+e+` `+e+`)`;r.save(),r.translate(e,t),r.rotate(i),r.fillStyle=c(a*.86),r.beginPath(),r.ellipse(1,2,o,s,0,0,Math.PI*2),r.fill(),r.fillStyle=c(a),r.beginPath(),r.ellipse(0,0,o,s,0,0,Math.PI*2),r.fill(),r.fillStyle=c(a*1.12),r.beginPath(),r.ellipse(0,0,o,s,0,0,Math.PI),r.fill(),r.restore()}for(let e=0;e<520;e++){let e=n()*512,t=n()*512,r=n()*6.283,a=86+n()*89;for(let o=0;o<7;o++){let s=r+Math.PI*o*.78,c=(e+14*Math.cos(s)+512)%512,l=(t+14*Math.sin(s)+512)%512,u=a+n()*60;i(c,l,s,u),(c<17||c>495)&&i(c+(c<17?512:-512),l,s,u),(l<17||l>495)&&i(c,l+(l<17?512:-512),s,u)}}let a=new Uint8Array(r.getImageData(0,0,512,512).data.buffer),o=new N(a,512,512,ue);return o.wrapS=o.wrapT=E,o.magFilter=t,o.minFilter=ae,o.generateMipmaps=!0,o.anisotropy=2,o.needsUpdate=!0,o}var yn=`"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif`;function bn(e){return{g:e,rect:(t,n,r,i,a)=>{e.fillStyle=a,e.fillRect(t,n,r,i)},text:(t,n,r,i,a,o=1/0,s=600,c=yn)=>{e.fillStyle=a,e.font=`${s} ${i}px ${c}`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(t,n,r,Number.isFinite(o)?o:4096)},path:(t,n,r=0)=>{e.beginPath(),e.moveTo(n[0],n[1]);for(let t=2;t<n.length;t+=2)e.lineTo(n[t],n[t+1]);r>0?(e.lineWidth=r,e.strokeStyle=t,e.stroke()):(e.closePath(),e.fillStyle=t,e.fill())},circle:(t,n,r,i)=>{e.beginPath(),e.arc(t,n,r,0,2*Math.PI),e.fillStyle=i,e.fill()}}}function xn(e=2048){let t=document.createElement(`canvas`);t.width=t.height=e;let n=t.getContext(`2d`),r=[],i=0,a=0,s=0;function c(t,o,c,l=1){if(i+t>e&&(a+=s,i=0,s=0),a+o>e)throw Error(`图集空间不足`);let u=i,d=a;return i+=t,s=Math.max(o,s),n.save(),n.beginPath(),n.rect(u,d,t,o),n.clip(),n.translate(u,d),n.scale(t/400,o/600),c(bn(n)),n.restore(),function(n,i,a,s,c,f=Math.PI,p=0,m=1,h=1){let g=new C(s,c,m,h);g.rotateX(p),g.rotateY(f),g.translate(n,i,a);let _=g.getAttribute(`uv`);for(let n=0;n<_.count;n++)_.setXY(n,(u+3+_.getX(n)*(t-6))/e,1-(d+3+(1-_.getY(n))*(o-6))/e);return g.userData.glow=l,r.push(g),g}}function l(e,n){let i=new M(t);i.name=n+` • print atlas`,i.anisotropy=8,i.colorSpace=_;let a=new v({map:i,roughness:.78,emissiveMap:i,emissive:0xffffff,emissiveIntensity:.08,alphaTest:.38});if(r.some(e=>e.userData.glow!==1)){for(let e of r){let t=Math.round(255*e.userData.glow);e.setAttribute(`inkGain`,new I(new Uint8Array(e.getAttribute(`position`).count).fill(t),1,!0))}a.onBeforeCompile=e=>{e.vertexShader=`attribute float inkGain;varying float vInk;
`+e.vertexShader.replace(`#include <project_vertex>`,`vInk=inkGain;
#include <project_vertex>`),e.fragmentShader=`varying float vInk;
`+e.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance*=vInk;`)}}let s=new o(de(r),a);return r.forEach(e=>e.dispose()),r.length=0,s.receiveShadow=!0,s.name=n,e.add(s),{map:i,mesh:s,material:a}}return{draw:c,install:l}}var Y=`#163e4b`,X=`#c84633`,Sn=`#e5b252`,Z=`#fff5d9`,Q=`#006453`,Cn=(e,t,n,r=!1)=>{let{rect:i,circle:a,path:o,text:s,g:c}=e,l=c.createLinearGradient(0,0,0,350);l.addColorStop(0,r?`#e78768`:`#3996c7`),l.addColorStop(1,r?`#f9d391`:`#c1e7dc`),c.fillStyle=l,c.fillRect(0,0,400,600),a(257,255,88,Z),o(r?`#d17059`:`#618fac`,[0,280,65,233,110,246,174,226,234,264,297,277,365,239,400,259,400,340,0,340]),o(r?`#9a4a4e`:`#226977`,[0,252,47,266,98,272,174,300,272,309,335,289,383,286,400,257,400,340,0,340]),i(0,321,400,279,r?`#507688`:`#1b8092`);for(let e=0;e<13;e++)i(248+22*Math.sin(e*65)-e*3,325+e*11,61-e*3,4-e*.17,`#f7dc94`);o(Z,[94,355,160,273,160,352]),o(`#f06744`,[166,278,198,352,166,349]),o(Y,[82,361,209,356,194,373,111,376]),o(Y,[0,415,122,442,284,469,400,446,400,600,0,600]);for(let e=0;e<3;e++){let t=70+45*e,n=185-14*e;o(Y,[t-16,n-5,t,n+2,t+13,n-7],3)}s(t,200,88,59,Z,340),s(n,200,518,36,Z,348,700,`Georgia`),s(`汐 風 電 鉄   /   SHIOKAZE RAILWAY`,200,564,14,Sn,335)},wn=[[-27,11],[-26.25,22],[-20.125,25.125],[-21,31.25],[-30.125,31.75],[-32.625,35.5],[-34.25,36.25],[-50.25,67.125],[-66,84.5],[-73.1,86]].map(([e,t])=>new ce(e,t));function Tn(e,t){if(e>-18||e<-75||t<10||t>88)return!1;for(let n=1;n<wn.length;n++){let r=wn[n-1],i=wn[n],a=e-r.x,o=t-r.y,s=i.x-r.x,c=i.y-r.y,l=Math.min(1,Math.max(0,(a*s+o*c)/(s*s+c*c)));if((a-s*l)**2+(o-c*l)**2<.36)return!0}return!1}function En(e,t,n){let r=e(372,378,({rect:e,text:t,g:n,path:r})=>{e(0,0,400,600,Q);for(let e=0;e<3;e++)n.save(),n.translate(0,200*e),n.scale(1,1/3),t(`灯 台 み ち`,152,207,169,Z,229),t(`LIGHTHOUSE`,152,427,101,Sn,231),n.translate(334,300),n.scale(1,2.97),n.rotate((e-1)*Math.PI/2),r(Z,[0,-54,44,-9,32,3,9,-20,9,56,-9,56,-9,-20,-32,3,-44,-9]),n.restore()},.67);for(let[e,i,a]of[[0,-27.14,9.72],[1,-27.22,21.15],[3,-19.72,31.43],[4,-30.2,30.46],[6,-35.46,35.8],[7,-51.4,66.53]]){let o=n.height(i,a),s=wn[e],c=wn[e-1]||new ce(-19.875,9.625),l=wn[e+1],u=Math.atan2(c.x-s.x,c.y-s.y),d=Math.sin(u),f=Math.cos(u),p=((l.x-s.x)*f-(l.y-s.y)*d)/l.distanceTo(s),m=e===7?1.2:1.48;t.box([i,o+m*.5-.103,a],.092,m+.38,.092,u,6897961),t.box([i,o+m+.231,a],.117,.099,.117,u,2769223),t.box([i+d*.076,o+m,a+f*.076],.924,.351,.075,u,7423537),t.box([i+d*.076,o+m+.18,a+f*.076],.983,.04,.134,u,3556424);let h=Math.abs(p)<.62?1:p<0?0:2,g=r(i+d*.12,o+m,a+f*.12,.862,.291,u).getAttribute(`uv`),_=g.getY(0),v=_-g.getY(2);for(let e=0;e<g.count;e++)g.setY(e,_-(h*v+_-g.getY(e))/3);let y=.5*Math.abs(f)+.146*Math.abs(d),b=.5*Math.abs(d)+.146*Math.abs(f);n.addBox(i-y,i+y,a-b,a+b)}}var Dn=`// Unit-length coordinates in the static mesh frame (metres). Wheels and train keep their paint.
// Packed attributes: roughness / metalness / finish code / emissive gain.
uniform vec2 uTrail[10];
uniform vec3 uPark[5];
float verge(vec2 p){
  float d2=8.;
  for(int i=1;i<10;i++){
    vec2 a=p-uTrail[i-1],b=uTrail[i]-uTrail[i-1];
    vec2 q=a-b*clamp(dot(a,b)/dot(b,b),0.,1.);
    d2=min(d2,dot(q,q));
  }
  return sqrt(d2);
}
vec2 faceUV(vec3 p, vec3 n) {
  vec3 a=abs(n);
  return a.y>max(a.x,a.z) ? p.xz : vec2(a.x>a.z?p.z:p.x,p.y);
}

float joint(float u,float width) {
  float d=abs(fract(u+.5)-.5);
  float fw=fwidth(u)+.0001;
  return (1.-smoothstep(width,width+fw,d))*min(1.,width*1.8/fw);
}
// Screen-space derivatives of the same millimetre height field that colours
// the material. Both position and normal are in view space. Bound the slope
// at silhouettes and fade out subpixel relief before it can sparkle.
vec3 finishNormal(vec3 v, vec3 normal, float mm){
  vec3 dx=dFdx(v),dy=dFdy(v);
  vec3 u=cross(dy,normal),w=cross(normal,dx);
  float det=dot(dx,u);
  vec3 gradient=(u*dFdx(mm)+w*dFdy(mm))*(.001*sign(det)/max(abs(det),1.e-9));
  gradient*=inversesqrt(1.+8.*dot(gradient,gradient));
  return normalize(normal-gradient*(1.-smoothstep(9.,32.,-v.z)));
}

// Plan distance to the actual plinths, including the recessed west wing.
float baseDistance(vec2 p, vec2 centre, vec2 width){
  return length(max(abs(p-centre)-.5*width,vec2(0.)));
}
void paintFinish(inout vec3 albedo, inout float rgh, inout float metal, out float mm,
                 vec3 p, vec3 n, float kind) {
  vec2 uv=faceUV(p,n);
  vec4 rough=texture(uGrain,uv*.78);
  vec4 broad=texture(uGrain,uv*.122);
  float stains=broad.g-.51;
  float dust=rough.r-.5;
  float pits=smoothstep(.64,.91,rough.a);
  float daylightDust=.5*stains+.38*dust;
  float up=abs(n.y);
  float ground=(1.-smoothstep(.54,.91,p.y))*(1.-smoothstep(.6,.9,up));
  float salt=smoothstep(.42,.82,rough.g+stains*.75);
  mm=0.;
  if(kind<1.5 || abs(kind-14.)<.5) {
    // The sleepers span Z. Their end grain darkens at the tidal line and
    // iron tannate stains spread out from the two sets of tie plates.
    bool sleeper=kind>13.5;
    vec2 axis=sleeper ? vec2(p.z,p.x+p.y) : kind>.5 ? uv.yx : uv;
    axis.y+=.021*stains;
    vec4 fibre=texture(uGrain,axis*vec2(.49,1.19));
    float g=fibre.b-.5;
    float split=1.-smoothstep(.19,.34,fibre.b+.15*stains);
    float bleach=smoothstep(.47,.82,fibre.g+.4*stains)*(.33+.67*up);
    albedo*=1.+.92*g+.17*dust+.4*stains-.245*split;
    albedo=mix(albedo,albedo*vec3(.91,1.13,1.29)+vec3(.027,.022,.016),bleach);
    albedo*=1.-ground*(.12+salt*.17);
    rgh+=.16*g+.18*bleach+.075*split;
    mm=1.32*g-.52*split+.27*dust;
    if(sleeper){
      float wet=1.-smoothstep(.021,.128,p.y+.081*stains+.027*dust);
      float plate=1.-smoothstep(.106,.192,abs(abs(p.z+1.34)-.5)+.05*stains);
      albedo*=vec3(1.-.42*wet)*(1.-.33*plate);
      rgh-=.29*wet;
      mm*=1.46;
    }
  } else if(kind<2.5) {
    // Vertical rain streaks break up limewash. Dark mineral deposits collect
    // near the foot of walls, with a second damp band at sea level.
    vec4 runoff=texture(uGrain,uv*vec2(.59,.077)+.032*broad.r);
    float streak=smoothstep(.58,.89,runoff.g+.31*(runoff.a-.5)+.35*stains)*(1.-up);
    float wet=1.-smoothstep(.018,.34+rough.g*.09,p.y+stains*.15);
    albedo*=1.+.29*dust+.25*stains-.21*pits-.068*salt-.125*streak;
    albedo*=mix(vec3(1.),vec3(.45,.53,.47),ground*(.32+salt*.48));
    albedo*=mix(vec3(1.),vec3(.41,.58,.54),.79*wet);
    rgh+=.16*dust-.23*wet;
    mm=1.19*dust+.64*(rough.a-.5)-.63*pits+.32*stains;
  } else if(kind<3.5 || kind>16.5) {
    // Match the chamfered 2 m slabs and plaza pavers in the GLB. Their
    // actual edges collect salt, chips and dirt instead of a second grid.
    vec4 grit=texture(uGrain,uv*.281+vec2(.09,.35));
    float gap;
    float shade=0.;
    if(kind>16.5){
      vec2 pitch=vec2(1.1875,p.z<8.6?1.2:1.05);
      vec2 d=abs(fract((p.xz-vec2(-8.5,8.6))/pitch+.5)-.5)*pitch;
      gap=min(d.x,d.y);
    }else if(abs(p.x)<16.01 && p.z>.27 && p.z<8.61 && abs(p.y-.6)<.06){
      vec4 d=abs(p.z-vec4(.28,2.2,4.,7.4));
      gap=min(abs(fract(.5*p.x+.5)-.5)*2.,min(min(d.x,d.y),min(d.z,d.w)));
      float base=baseDistance(p.xz,vec2(1.3,6.325),vec2(4.9,4.65));
      base=min(base,baseDistance(p.xz,vec2(-4.175,6.3),vec2(6.15,3.5)));
      base=min(base,baseDistance(p.xz,vec2(5.2,5.8),vec2(3.,3.7)));
      base=min(base,baseDistance(p.xz,vec2(-5.65,4.23),vec2(1.13,.69)));
      shade=(1.-smoothstep(.0,.38+.23*stains,base))*(.21+.29*salt);
      shade+=.20*(1.-smoothstep(.0,.068,abs(p.z-.56)));
    }else{
      vec2 d=abs(fract(uv/vec2(1.65,1.08)+.5)-.5);
      gap=min(d.x*1.65,d.y*1.08);
    }
    float rim=1.-smoothstep(.008,.079,gap+.038*(grit.a-.5));
    float seam=1.-smoothstep(.003,.014+fwidth(gap),gap);
    seam*=min(1.,.016/(.0001+fwidth(gap)));
    float chips=smoothstep(.638,.85,grit.a);
    float wear=smoothstep(.44,.76,grit.g+.54*stains);
    albedo*=.97+.34*dust+.39*stains+.22*(grit.r-.5)-.24*pits-.11*salt-.14*chips;
    albedo*=1.-shade-rim*(.055+.14*wear)-.31*seam;
    albedo*=mix(vec3(1.),vec3(.92,.89,.85),wear);
    rgh+=.19*stains+.11*dust-.122*wear+.085*rim;
    mm=1.6*dust+1.4*(grit.r-.5)-1.45*chips-.85*pits-.86*rim-1.71*seam;
  } else if(kind>14.5){
    // A narrow polished running surface with longitudinal scuffs. Oxides
    // on the web and flange are rough dielectric patches over steel.
    vec4 score=texture(uGrain,uv*vec2(.134,2.16));
    float contact=(kind<15.5?1.:0.)*up;
    float oxide=smoothstep(.29,.78,rough.g+.37*stains+.38*(score.a-.5))*(1.-contact);
    albedo*=1.+.19*dust+.31*stains+.29*(score.b-.5);
    albedo=mix(albedo,vec3(.196,.055,.025)*(.77+.4*rough.a),.57*oxide);
    metal*=1.-.87*oxide;
    rgh+=.27*oxide+.19*(score.b-.5)-.049*contact;
    mm=.31*(score.b-.5)+(.63*dust-.48*pits)*oxide;
  } else if(kind>12.5){
    float crown=smoothstep(.603,.608,p.y);
    float edge=joint(p.x/.30,.012);
    albedo*=.86+.18*crown+.22*dust+.3*stains-.18*salt-.24*edge;
    rgh+=.11*dust-.19*crown;
    mm=.61*dust-.52*pits;
  } else if(kind<4.5) {
    // Enamel: broad reflected highlights and a trace of road grime along the apron.
    float skirt=(1.-smoothstep(.9,1.50,p.y))*(.48+.5*salt);
    albedo*=1.+.032*dust+.045*stains-.13*skirt;
    rgh+=.026*rough.g+.07*stains+skirt*.10;
    mm=.078*dust+.15*stains;
  } else if(kind<5.5) {
    // Roof clay, slate and patinated copper.
    albedo*=1.+.24*stains+.11*dust-.125*salt;
    rgh+=.13*dust+.14*salt;
    mm=.47*dust+.62*stains-.36*pits;
  } else if(kind<6.5) {
    mm=2.3*dust+3.2*(rough.a-.5);
    float coast=1.-smoothstep(.17,.91,p.y+stains);
    float mixed=texture(uGrain,p.xz*.048).g;
    albedo*=1.+.52*stains+.29*dust+.22*(rough.g-.56);
    albedo=mix(albedo,albedo*vec3(1.44,1.03,.83),smoothstep(.48,.75,mixed));
    albedo=mix(albedo,vec3(.24,.23,.195)*(1.+.54*stains+.21*dust),coast);
    if(p.x< -17. && p.x> -76. && p.z>10. && p.z<89.){
      float d=verge(p.xz);
      // Speckled shoulders of the footpath, with pebbles about 2–5 cm across.
      vec4 grit=texture(uGrain,p.xz*.162);
      float edge=d+.42*stains+.19*(rough.g-.5)+.31*(grit.a-.5)+.12*dust;
      float track=1.-smoothstep(.428,.689,edge);
      float stones=smoothstep(.686,.756,grit.a)-.68*(1.-smoothstep(.2,.35,grit.a));
      vec3 soil=mix(vec3(.265,.158,.071),vec3(.57,.418,.245),clamp(.84-.68*d+stains,0.,1.));
      soil*=1.+.48*(grit.r-.5)+.71*stains+.38*stones+.33*(grit.g-.5);
      soil*=1.+.34*(1.-uDaylight);
      albedo=mix(albedo,soil,.93*track);
    }
  } else if(kind>11.5) {
    float streak=sin(uv.x*26.+sin(uv.y*3.)*.14);
    float drape=smoothstep(-.27,.08,sin(uv.x*2.86+sin(uv.x*8.)*.06));
    float cell=sin(floor(uv.x*2.46)*41.);
    vec3 shade=mix(vec3(.15,.27,.38),vec3(.64,.59,.46),.54*drape);
    shade*=.94+.09*streak+.19*cell;
    shade*=1.-.6*joint(uv.x*2.46,.029);
    albedo=mix(albedo,shade,.72);
    rgh=.39;
  } else if(kind>10.5) {
    // Woven green moquette with a thin, paired, diagonal pinstripe. The fine
    // yarn fades before it can alias across the other end of the carriage.
    float across=uv.x*17.;
    float along=uv.y*13.;
    float stripe=joint(across+along,.041)+joint(across-along,.041);
    vec2 weave=vec2(across+along,across-along);
    float fleck=texture(uGrain,weave*.025).a;
    float fold=1.-smoothstep(.0,.09,abs(p.y-1.534));
    float corner=1.-smoothstep(.0,.07,abs(abs(p.z+.9)-.628));
    albedo*=(1.02+.4*(fleck-.5)+.2*stains-.50*fold*corner);
    albedo+=vec3(.022,.038,.021)*stripe;
  } else if(kind>9.5) {
    // Glazed clay tiles run down the pitch on hipped and gabled roofs alike.
    vec2 lateral=normalize(vec2(n.z,-n.x)+vec2(.000001,0.));
    vec2 down=vec2(-lateral.y,lateral.x);
    float x=dot(p.xz,lateral)/.222;
    float z=dot(p.xz,down)/(.31*max(.44,up));
    float t=sin(x*6.283185);
    float fade=1.-smoothstep(.16,.66,fwidth(x));
    float shadow=.29*joint(z,.031)+.31*joint(x,.029);
    albedo*=1.+.22*stains+.18*dust+fade*.16*t-shadow;
    rgh+=.15*stains-.08*fade*t;
    mm=4.8*fade*t-5.2*shadow;
  } else if(kind>7.5) {
    bool stairs=kind>8.5;
    vec2 grid=uv/(stairs?vec2(.58,.344):vec2(.66,.302));
    grid.x+=mod(floor(grid.y),2.)*.5;
    float stone=texture(uGrain,floor(grid)*.083).g;
    float edge=min(1.,joint(grid.x,.008)+joint(grid.y,.016));
    albedo*=1.+.39*(stone-.50)+.31*stains+.19*dust-.136*pits-.36*edge;
    albedo*=1.-ground*(.16+.17*salt);
    mm=1.27*dust-2.73*edge-.8*pits;
    if(stairs)albedo=mix(albedo,albedo*vec3(.81,.84,.84),.51);
  } else {
    albedo*=1.+.09*daylightDust;
    rgh+=.05*stains;
  }
}
`;function On(e,t,n){let r=e.replace(`Mat_`,``),i=t.roughness,a=t.metalness,o=7,s=0,c=`solid`,l=t.color.clone();return/Train_(Contact|Sleeper)AO/.test(r)?c=`contact`:/Glass/.test(r)&&!/Eno_/.test(r)?(c=`glass`,i=.115,a=.18,o=t.opacity,r.includes(`Station_Glass`)&&(l.set(0xffcc98),o=.29),r.includes(`SkyGlass`)&&(l.set(8103868),o=.255),/Clock|Timetable|Headsign/.test(r)&&(o=.07)):/Noren/.test(r)?(c=`cloth`,i=.97):/Canopy|Fronds|Sakura_BG_Core|PineDark|CamphorLit|SunOlive|ShrubGreen|Foliage|Hydrangea|CoastalGrass/.test(r)?(c=`leaf`,i=.93,a=0,o=r.includes(`Sakura`)?2:1,/Sakura_.*(Core|Shadow)/.test(r)&&l.set(/Shadow/.test(r)?0xf495b9:0xefa0bf),r.includes(`Mid`)&&l.set(0xffc4d7),r.includes(`Highlight`)&&l.set(0xffdfeb)):/EnodenGreen|UpperCream|RoofTealGreen|PostboxRed|VendBlue|VendWhite|BodyPaint/.test(r)?(o=4,i=.245,a=.21,r.includes(`EnodenGreen`)&&l.set(1405006)):r===`Platform_Tactile`?(o=13,i=.66,a=0):r===`Track_Sleeper`?(o=14,i=.8,a=0,l.multiplyScalar(.68)):r===`Track_RailHead`?(o=15,i=.28,a=.78):/Track_(RailBody|RailWeb|TiePlate)/.test(r)?(o=16,i=.54,a=.42):/Clapboard|Wood|Timber|Trunk|Bark|WallCedar|Floor/.test(r)?(o=+!!/Bark|Trunk|DarkTimber|WallCedar/.test(r),i=.71,a=0):/Kawara|Eno_Roof|RoofTealDark|Gutter/.test(r)?(o=5,i=.54,a=.07):/Platform_Deck|PlazaPaver|NakamisePave|ParkWalkway|Seawall$/.test(r)?(o=r.includes(`PlazaPaver`)?17:3,i=.8,a=0,r===`Platform_Deck`&&l.multiplyScalar(.83),l.lerp(new L(9537918),.27)):/Plaster|Plinth|Ceramic|Concrete|Coping|Stone|Quay|Tetrapod|SeaRock|PlazaCurb|WallWhite/.test(r)?(o=2,i=.88):r.includes(`Terrain`)?(o=6,i=.97):/Chrome|RailHead|Silver|PlaqueGold|Steel|Panto|Iron|Copper|Panel|Galv|CreamGold/.test(r)&&(i=/Chrome|Gold|Silver|RailHead/.test(r)?.245:.51,a=i<.4?.62:.44),/Enoshima_(Town_Foundations|Shrine_Hetsumiya)/.test(n)&&/Stone/.test(r)&&(o=8),n===`Enoshima_CoastalPark_Ramp`&&(o=8),n.includes(`Nakamise_Street`)&&/NakamisePave/.test(r)&&(o=9),(n.includes(`Town_Roofs`)||/Eno_Roof/.test(r))&&(o=10),/WindowGlass|CandleGlass/.test(r)&&(l.set(5339284),a=.35,i=.2,r.includes(`WindowGlass`)&&(o=12)),/LampBulb|LanternWhite|LanternCoral|BufferStop_LampGlow|WarmLamp|Beacon|InteriorDomeLight|VendGlow|HeadlightLens|ICCardGlow/.test(r)&&(s=/LanternWhite|HeadlightLens|LampBulb/.test(r)?1.62:.84,r.includes(`VendGlow`)&&(s=.38),n.includes(`Town_ShopGlow`)&&(s=.34,l.set(0xe5a264))),/TailRed|MarkerDarkRuby/.test(r)&&(s=.68),/InteriorGlow/.test(r)&&(s=.68,l.set(0xffaf62)),/HeadsignText|TextCream|SignTextWhite/.test(r)&&(s=.23),!s&&/Train_Interior|SeatMoquette|HandStrap/.test(r)&&(s=.12),r.includes(`SeatMoquette`)&&(o=11,s=.17,i=.94),/Sailboat_Wake/.test(r)?c=`wake`:/Enoshima_Harbor_Boats|Coast_Sailboats/.test(n)&&(c=`boat`),{finish:c,color:l,rough:i,metal:a,style:o,glow:s}}var kn=`
uniform float uBreeze;
vec3 movingPosition(vec3 p) {
  float wave=sin(.78*p.x+.52*p.z+uBreeze*1.48)+.46*sin(p.x*1.63-.33*p.z+uBreeze*2.36);
  #if defined(PLANT)
    float gust=wave*.023+sin(uBreeze*4.24+p.z*5.3+p.y*4.)*.007;
    p+=vec3(gust,.31*gust,gust*.48)*smoothstep(.35,3.,p.y);
  #elif defined(CURTAIN)
    p.x+=custom.w*wave*.054;
    p.z+=custom.w*sin(p.x*2.5+p.z*4.+uBreeze*3.)*.025;
  #elif defined(BOAT)
    p.y+=.026*wave;
  #endif
  return p;
}`;function An(e,t){e.vertexShader=`#define ${t===`leaf`?`PLANT`:t===`cloth`?`CURTAIN`:`BOAT`}
attribute vec4 custom;
${kn}
`+e.vertexShader.replace(`#include <begin_vertex>`,`vec3 transformed=movingPosition(position);`)}function jn(e){let t=_n(),n=vn(),r={value:0},i={value:5},a={value:1},o={value:t},s=new Map,c=new Map;function u(e){if(e===`cloth`||e===`leaf`){if(!c.has(e)){let t=new l({depthPacking:d,side:2});t.onBeforeCompile=t=>{t.uniforms.uBreeze=i,An(t,e)},t.customProgramCacheKey=()=>`sea-depth-`+e,c.set(e,t)}return c.get(e)}}function f(t){let c=s.get(t);if(c)return c;let l=t===`glass`,u=l||t===`contact`||t===`wake`,d=new v({name:`Coast • `+t,side:2,vertexColors:!0,transparent:u,depthWrite:!u,roughness:1,metalness:0,envMapIntensity:l?1.6:1});return d.forceSinglePass=!0,d.shadowSide=t===`solid`||t===`boat`?1:2,d.customProgramCacheKey=()=>`coast-v2-`+t,d.onBeforeCompile=s=>{s.uniforms.uBreeze=i,s.uniforms.uDaylight=a,s.uniforms.uGrain=o,t===`solid`&&(s.uniforms.uDoorSpill=r,s.uniforms.uTrail={value:wn},s.uniforms.uPark={value:e}),t===`leaf`&&(s.uniforms.uLeafTone={value:n});let c=`varying vec3 vPoint; varying vec3 vSurfN; varying vec4 vStyle;
`;/leaf|boat|cloth|wake/.test(t)?An(s,t):s.vertexShader=`attribute vec4 custom;
`+s.vertexShader,s.vertexShader=c+s.vertexShader.replace(`#include <project_vertex>`,`
        vPoint=position;
        vSurfN=normal;
        vStyle=custom;
        #include <project_vertex>`),s.fragmentShader=c+`uniform float uDaylight; uniform sampler2D uGrain;
`+(t===`solid`?`uniform float uDoorSpill;`+Dn:t===`leaf`?`uniform sampler2D uLeafTone;`:``)+`
`+s.fragmentShader,s.fragmentShader=s.fragmentShader.replace(`#include <metalnessmap_fragment>`,`
        float metalnessFactor=vStyle.y;
        roughnessFactor=vStyle.x;
        ${t===`solid`?`
        float finishID=vStyle.z*(255./15.);
        float reliefMM;
        paintFinish(diffuseColor.rgb,roughnessFactor,metalnessFactor,reliefMM,vPoint,normalize(vSurfN),finishID);
        roughnessFactor=clamp(roughnessFactor,.065,1.);
        totalEmissiveRadiance+=diffuseColor.rgb*(vStyle.w*2.)*mix(1.52,.77,uDaylight);
        // Low-cost evening bounce from the row of lamps under the eave and carriage tubes.
        if (uDaylight<.99) {
          vec3 light=vec3(0.);
          vec3 q=vPoint;
          if (q.z<0. && q.z>-1.78 && q.y>1.07 && q.y<3.12 && q.x>-12.9 && q.x<.72) {
            float interior=1.-smoothstep(.72,.855,abs(q.z+.9));
            light+=vec3(1.,.73,.44)*(.045+.64*interior)*smoothstep(.73,2.2,q.y);
          }
          if (q.z>=0. && q.z<14. && q.y<6.) {
            // A fan of cabin light travels across the deck as each leaf opens.
            if(q.z<3.1 && q.y<.69 && uDoorSpill>.001){
              float dx=abs(q.x);
              float d=min(abs(dx-1.55),abs(dx-9.45));
              float width=.51*uDoorSpill+q.z*.24;
              float aperture=1.-smoothstep(width-.12,width+.17,d);
              light+=vec3(.97,.74,.48)*uDoorSpill*aperture*.6*exp(-.71*q.z*q.z);
            }
            vec3 p=q-vec3(1.3,2.8,3.65);
            p.x*=.52;
            float lamps=exp(-.37*dot(p,p));
            p=q-vec3(5.3,2.36,3.36);
            lamps+=.56*exp(-.49*dot(p,p));
            p=q-vec3(-5.65,1.42,3.9);
            light+=vec3(.38,.64,1.)*.36*exp(-.68*dot(p,p));
            p=q-vec3(-1.5,2.4,4.0);
            lamps+=.53*exp(-.36*dot(p,p));
            p=q-vec3(1.25,2.79,8.86);
            lamps+=.81*exp(-.26*dot(p,p));
            light+=vec3(1.,.57,.224)*lamps;
          }
          if(q.x< -33. && q.x> -74. && q.z>8. && q.z<50. && q.y<7.){
            float pool=0.;
            for(int i=0;i<5;i++){
              vec3 lamp=q-uPark[i];
              float r2=dot(lamp.xz,lamp.xz);
              float floorLight=exp(-.157*r2)*(1.-smoothstep(-1.8,.13,lamp.y));
              pool+=floorLight+.68*exp(-.56*(r2+lamp.y*lamp.y));
            }
            light+=vec3(.96,.572,.265)*pool;
          }
          if(abs(finishID-12.)<.5){
            float lit=sin(q.x*.56+q.z*1.24+floor(q.y*.4)*2.4);
            vec3 lamp=vec3(1.,.42,.14)*(.08+.88*smoothstep(-.21,.19,lit));
            light+=lamp*2.;
          }
          // Two banks of lamps set every sixth tread. Resolve the nearest
          // pair in the lane's bent frame rather than adding 14 shadow lights.
          if(q.z>12. && q.z<70. && q.x>-13. && q.x<10.){
            float f=clamp((q.z-12.8)/55.2,.0,1.);
            float cx=1.30-3.20*sin(3.141593*f)-5.5*pow(f,1.35);
            float sx=q.x-cx;
            float curve=.18213*cos(3.141593*f)+.1345*pow(f,.35);
            float lane=q.z+sx*curve;
            float lamps=clamp(floor((lane-18.466)/7.55455+.5),0.,6.);
            float dz=lane-18.466-lamps*7.55455;
            float dist=abs(sx)-2.66;
            float level=q.y-.6-13.*pow(f,1.25);
            float radius=dist*dist+.72*dz*dz;
            float ground=exp(-.185*radius);
            float height=level-3.24;
            float halo=exp(-.7*(radius+height*height));
            float shop=exp(-.56*(dist-.40)*(dist-.40)-.57*(level-1.5)*(level-1.5));
            light+=vec3(1.,.586,.272)*(.46*ground*exp(-.073*height*height)+.76*halo+.36*shop);
          }
          totalEmissiveRadiance+=diffuseColor.rgb*light*(1.-uDaylight);
        }
        `:``}
        ${t===`leaf`?`
        float cover=texture(uGrain,vPoint.xz*.39+vPoint.y*.21).g;
        float detail=texture(uGrain,vPoint.xz*.73+vPoint.y*vec2(.41,-.55)).a;
        float dapple=smoothstep(.23,.75,detail+.6*(cover-.5));
        if(vStyle.z<.15){
          float top=smoothstep(-.9,.74,vSurfN.y);
          diffuseColor.rgb*=mix(vec3(.39,.50,.55),vec3(1.12,.97,.86),top);
          vec3 axis=vSurfN*vSurfN;
          vec3 st=vPoint*.54;
          float leaves=dot(axis,vec3(texture(uLeafTone,st.zy).r,texture(uLeafTone,st.xz).r,texture(uLeafTone,st.xy).r));
          float cuts=smoothstep(.23,.79,leaves);
          float edge=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float close=1.-smoothstep(15.,69.,length(vViewPosition));
          if(edge<.49*close && cuts*.41+.12*dapple+edge<.372*close)discard;
          diffuseColor.rgb*=.34+.62*cover+.255*dapple+.48*cuts;
          diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.22,1.07,.73),.61*cuts);
        }else{
          // Open only the silhouette of the blossom core, beneath the
          // instanced sprays. The cutout pattern follows the branch in wind.
          float tips=texture(uLeafTone,vPoint.xz*.42+vPoint.y*vec2(-.23,.34)).r;
          float petals=smoothstep(.28,.78,tips+.27*(dapple-.5));
          float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float nearTree=1.-smoothstep(9.,32.,length(vViewPosition));
          if(facing+.31*petals+.08*dapple<.225*nearTree)discard;
          diffuseColor.rgb*=.68+.50*cover+.13*dapple;
          diffuseColor.rgb*=mix(vec3(.94,.83,.92),vec3(1.14,1.23,1.12),petals);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*(.025+uDaylight*mix(.13,.24,step(.15,vStyle.z)));
        `:``}
        ${t===`boat`?`totalEmissiveRadiance+=diffuseColor.rgb*.036*uDaylight;`:``}
        ${t===`wake`?`diffuseColor.a=.53;`:``}
        ${l?`
          float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float fresnel=pow(1.-facing,3.);
          diffuseColor.a=clamp(vStyle.z+fresnel*.55,.06,.86);
          vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)), viewMatrix);
          float sky=.5+.5*smoothstep(-.2,.21,reflected.y);
          float relief=texture(uGrain,reflected.xz*.32+reflected.y*vec2(.11,.9)).g;
          totalEmissiveRadiance+=mix(vec3(.06,.17,.25),vec3(.43,.64,.85),sky)*(.44+.55*smoothstep(.54,.75,relief))*uDaylight;
          if(vPoint.z>3.93 && vPoint.z<4.13 && vPoint.x>-.98 && vPoint.x<3.56){
            totalEmissiveRadiance+=vec3(.38,.175,.059)*(1.-.72*uDaylight);
          }
          if(vPoint.z<0.){
            float cabin=1.-smoothstep(2.72,2.85,vPoint.y);
            // A passenger should see the coast, with just the dim reflection
            // of the cabin light. Outside, the same glass reads as lit windows.
            float passenger=(1.-smoothstep(.66,.85,abs(cameraPosition.z+.9)))*
              smoothstep(1.05,1.4,cameraPosition.y)*(1.-smoothstep(2.77,2.91,cameraPosition.y));
            diffuseColor.a*=1.-passenger*(.35+.36*(1.-uDaylight));
            totalEmissiveRadiance+=(1.-uDaylight)*cabin*vec3(.78,.49,.19)*(1.-.93*passenger);
          }
        `:``}
        ${t===`contact`?`
          vec2 d=vStyle.zw*2.-1.;
          diffuseColor.a=.43*(1.-smoothstep(.18,1.,dot(d,d)));
        `:``}
      `),t===`solid`&&(s.fragmentShader=s.fragmentShader.replace(`#include <normal_fragment_maps>`,`
        #include <normal_fragment_maps>
        normal=finishNormal(-vViewPosition,normal,reliefMM*faceDirection);
      `)),(t===`solid`||l)&&(s.fragmentShader=s.fragmentShader.replace(`#include <lights_fragment_end>`,`
        #include <lights_fragment_end>
        vec3 sunSpec=reflectedLight.directSpecular;
        float peak=max(max(sunSpec.r,sunSpec.g),sunSpec.b);
        if(peak>1.08){
          float over=peak-1.08;
          reflectedLight.directSpecular*=(1.08+2.05*over/(2.05+over))/peak;
        }
      `))},s.set(t,d),d}return{get:f,depth:u,noise:t,update(e,t,n){i.value=e,a.value=t,r.value=n},dispose(){t.dispose(),n.dispose(),c.forEach(e=>e.dispose()),s.forEach(e=>e.dispose())}}}function Mn(){let e=[],t=[0,0],n=0;function r(n,r,i,a){let o=n.array,s=e=>o[e]>.839&&o[e]<1.761&&o[e+1]>.814&&o[e+1]<2.676&&o[e+2]>4.015&&o[e+2]<4.058,c=new Set;for(let e=i;e<a;e+=3){let n=3*r[e],i=3*r[e+1],a=3*r[e+2];s(n)&&s(i)&&s(a)&&(t[Number(o[n]>1.3)]++,c.add(n),c.add(i),c.add(a))}if(!c.size)return;let l=Array.from(c),u=l.map(e=>o[e]),d=Math.min(...l),f=Math.max(...l)-d+1;e.push(e=>{for(let t=0;t<l.length;t++)o[l[t]]=u[t]+(u[t]<1.3?-.41:.41)*e;n.addUpdateRange(d,f),n.needsUpdate=!0})}function i(){if(t.some(e=>e!==276))throw Error(`站房门扇与工作副本不匹配 `+t);return{get open(){return n},update(t,r,i){let a=(t.x-1.3)*1.38,o=t.z-4.04,s=Math.max(0,Math.min(1,(2.26-(r?Math.hypot(a,o):10))/1.14)),c=i(s*s*(3-2*s));return c!==n&&(n=c,e.forEach(e=>e(n)),!0)}}}return{register:r,bind:i}}function Nn(e){return e.startsWith(`Train_`)?`train`:e.startsWith(`Station_`)?/Station_(Plaza|RearGate)/.test(e)?`plaza`:e.includes(`Roof`)?`roof`:`station`:e.startsWith(`Sakura_FG`)?`cherries`:e.startsWith(`Sakura_BG`)?`grove`:e.startsWith(`Enoshima_`)?/Woods|Shrub/.test(e)?`woodland`:/Nakamise|Torii|Accent|Shrine/.test(e)?`steps`:/Town/.test(e)?`town`:/Terrain/.test(e)?`terrain`:`harbor`:e.startsWith(`Coast_`)?`distant`:/^Catenary_|^UtilityPole_/.test(e)?`wires`:/^Track_/.test(e)?`tracks`:`deck`}function Pn(e,t,n,i){let a=jn(i),s=Ie(),c=new r,l=Mn(),u=new Map;e.add(s.root,s.signal,c);let d={},f=[];c.name=`Station and island`,t.updateMatrixWorld(!0),t.traverse(e=>{if(!(e instanceof o)||!(e.material instanceof v))return;let r=e;for(;r.parent&&r.parent!==t;)r=r.parent;let i=r.userData.name||r.name;if(/^(Sea_FoamCollars|Enoshima_ShoreFoam|Enoshima_Town_Noren)$/.test(i)||/^(Enoshima_Harbor_(Boats|KeiTruck)|Station_Plaza_Bikes|Station_Main_InteriorGlow)$/.test(i)||i===`Enoshima_Breakwater_Harbor`&&e.material.name.endsWith(`FishCrateBlue`)||/^Sakura_FG_Blossoms_|^Sakura_BG_FloretCards$|^Enoshima_AccentSakura_Blossoms$/.test(i))return;let a=On(e.material.name,e.material,i),s=Nn(i);if(s===`train`)return;let l=c,f=s+`/`+l.id+`/`+a.finish;u.has(f)||u.set(f,{parent:l,finish:a.finish,region:s,parts:[]});let m=e.geometry;if(e.matrixWorld.equals(c.matrix)||m.applyMatrix4(e.matrixWorld),/^Track_(Rail_|Fishplates)/.test(i)){let e=m.getAttribute(`position`);for(let t=0;t<e.count;t++)e.setY(t,mn(e.getY(t)))}if(/^Catenary_(ContactWire|MessengerWire|Droppers|FeederWires)/.test(i)&&m.translate(0,0,-.44),/^Catenary_(Cantilevers|Insulators)/.test(i)){let e=m.getAttribute(`position`);for(let t=0;t<e.count;t++)e.setZ(t,e.getZ(t)-.44*p.clamp((.3-e.getZ(t))/1.1,0,1))}u.get(f).parts.push({geo:m,paint:a,ao:n.get(e),sliding:i===`Station_Main_DoorsWindows`}),d[s]=(d[s]||0)+1});let m=new V;for(let{parent:e,finish:t,region:n,parts:r}of u.values()){let i=0,s=0;for(let{geo:e}of r)i+=e.getAttribute(`position`).count,s+=e.index?.count||e.getAttribute(`position`).count;let c=new U,u=new Float32Array(i*3),d=new Int16Array(i*3),p=new Uint16Array(i*3),h=new Uint8Array(i*4),g=i>65534?new Uint32Array(s):new Uint16Array(s),_=0,v=0,y=new I(u,3);for(let{geo:e,paint:i,ao:a,sliding:o}of r){let r=e.getAttribute(`position`),s=e.getAttribute(`normal`),c=e.getAttribute(`uv`),f=e.index,m=f?f.count:r.count;for(let e=0;e<m;e++)g[v++]=_+(f?f.getX(e):e);let b=i.glow>.2||t===`glass`||t===`contact`?0:t===`leaf`?.17:i.style===3||i.style===17||i.style===6?.09:i.style===4?.15:.284,x=e.getAttribute(`color`),S=i.color.r*65535,C=i.color.g*65535,w=i.color.b*65535;for(let e=0;e<r.count;e++){let o=(_+e)*3,l=(_+e)*4;u[o]=r.getX(e),u[o+1]=r.getY(e),u[o+2]=r.getZ(e),d[o]=s.getX(e)*32767,d[o+1]=s.getY(e)*32767,d[o+2]=s.getZ(e)*32767;let f=a?1-b*(1-a[e]/255):1;p[o]=S*f,p[o+1]=C*f,p[o+2]=w*f,x&&n===`harbor`&&(p[o]*=x.getX(e),p[o+1]*=x.getY(e),p[o+2]*=x.getZ(e)),h[l]=Math.round(255*i.rough),h[l+1]=Math.round(255*i.metal),h[l+2]=Math.round(i.style*(t===`glass`?255:t===`solid`?15:25.5)),h[l+3]=Math.round(i.glow*127.5),t===`contact`&&c&&(h[l+2]=c.getX(e)*255,h[l+3]=c.getY(e)*255)}if(o&&l.register(y,g,v-m,v),t===`cloth`)for(let e=0;e<m;e+=3){let t=g[v-m+e],n=g[v-m+e+1],r=g[v-m+e+2],i=Math.max(u[t*3+1],u[n*3+1],u[r*3+1]);for(let e of[t,n,r])i-u[e*3+1]>.34&&(h[4*e+3]=255)}_+=r.count}c.setAttribute(`position`,y),c.setAttribute(`normal`,new I(d,3,!0)),c.setAttribute(`color`,new I(p,3,!0)),c.setAttribute(`custom`,new I(h,4,!0)),c.setIndex(new I(g,1)),e.name.startsWith(`Axle `)&&(c.computeBoundingBox(),c.boundingBox.getCenter(m),e.position.set(m.x,.67,-.9),c.translate(-m.x,-.67,.9)),c.computeBoundingSphere(),(t===`leaf`||t===`cloth`)&&(c.boundingSphere.radius+=.14);let b=new o(c,a.get(t));b.name=n+` / `+t,b.castShadow=!b.material.transparent&&![`terrain`,`distant`].includes(n),b.receiveShadow=t!==`contact`,b.customDepthMaterial=a.depth(t),t===`glass`&&(b.renderOrder=3),n===`cherries`&&t===`leaf`&&f.push(b),e.add(b)}return{staticRoot:c,mat:a,rail:s,kinds:d,detail:f,doors:l.bind()}}function Fn(e){let t=[`metal`,`chrome`,`alloy`].includes(e);return`
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float lateral=abs(localP.z+1.34);
    float row=smoothstep(2.,2.3,abs(localP.x))*(1.-smoothstep(8.7,9.,abs(localP.x)));
    float cabin=smoothstep(.99,1.1,localP.y)*(1.-smoothstep(1.15,1.27,lateral))*(1.-smoothstep(3.28,3.4,localP.y));
    ${{paint:`
      float isSide=smoothstep(1.208,1.238,lateral);
      float isNose=smoothstep(11.47,11.68,abs(localP.x));
      float outer=max(isSide,isNose)*smoothstep(.88,.92,localP.y);
      if(outer>.001){
        vec2 skin=vec2(abs(localP.x)+lateral,localP.y);
        vec2 grainUV=skin*vec2(.35,.048);
        vec3 speck=texture2D(grain,skin*1.4).rgb-.5;
        float runoff=texture2D(grain,grainUV).r;
        float grime=(1.-smoothstep(1.,1.49,localP.y+.13*runoff));
        float lip=exp(-abs(localP.y-1.923)*22.)+.66*exp(-abs(localP.y-3.28)*14.);
        float wear=clamp(.04+.48*grime+.3*lip+.16*runoff,0.,1.)*outer;
        float drips=smoothstep(.57,.90,runoff)*(1.-smoothstep(1.95,2.,localP.y));
        diffuseColor.rgb*=1.-.19*wear-.09*drips+.052*speck.g;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.116,.082,.046),grime*.21);
        // Gloss enamel. Long reflections bend slightly between the ribs.
        roughnessFactor=mix(roughnessFactor,.196+.46*wear+.075*speck.b,outer);
        vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float h=R.y+.054*(1.7-localP.y)+.009*sin(localP.x*5.56)+.01*speck.r;
        float light=smoothstep(-.046,.085,h);
        vec3 strip=mix(vec3(.036,.107,.114),vec3(.42,.68,.87),light);
        strip+=vec3(.89,.69,.47)*exp(-abs(h-.071)*37.);
        strip*=.25+.75*smoothstep(.008,.092,abs(h+.07));
        totalEmissiveRadiance+=strip*(.051+.36*pow(rim,3.))*(1.-.84*night)*(1.-wear)*outer;
      }
    `,white:`
      float sideIn=1.-smoothstep(.85,1.18,lateral);
      float wash=smoothstep(1.55,2.55,localP.y);
      float dust=texture2D(grain,vec2(localP.x+localP.z,localP.y)*1.1).g;
      diffuseColor.rgb*=.845+.115*wash+.062*dust;
      roughnessFactor=.31+.13*dust;
      totalEmissiveRadiance+=vec3(.048,.033,.017)*sideIn*wash;
    `,wood:`
      float woodLines=localP.z*530.+sin(localP.x*2.5+localP.z*24.)*3.+sin(localP.x*9.+localP.z*71.);
      float wear=1.-smoothstep(.18,.62,lateral);
      diffuseColor.rgb*=(.89+.085*wear+.047*sin(woodLines)+.027*cos(woodLines*1.39)+.044*sin(woodLines*.27))
        *(1.-.44*smoothstep(.47,.80,lateral)*row);
      float pattern=texture2D(grain,localP.xz*vec2(.15,2.4)).r;
      diffuseColor.rgb*=.81+.28*pattern;
      roughnessFactor-=.235*wear-.084*pattern;
      float streak=pow(max(0.,rim),2.)*(.7+.3*cos(5.56*localP.x));
      totalEmissiveRadiance+=vec3(.103,.078,.053)*streak*(.61+.56*pattern);
    `,cloth:`
      vec2 weave=vec2(localP.x,localP.z+localP.y)*740.;
      float fade=1.-smoothstep(1.,3.,max(fwidth(weave.x),fwidth(weave.y)));
      float nap=.5+.5*cos(13.25*localP.x+sin(localP.y*12.+localP.z*8.)+sin(4.*localP.x));
      float mottle=texture2D(grain,vec2(localP.x,localP.y+localP.z)*2.).g;
      diffuseColor.rgb*=.71+.19*mottle+.072*nap+.086*fade*sin(weave.x)*sin(weave.y);
      diffuseColor.rgb*=1.-.39*exp(-abs(localP.y-1.54)*20.)*smoothstep(.90,1.04,lateral);
      totalEmissiveRadiance+=vec3(.054,.127,.076)*rim*rim*(.64+.36*nap);
    `,glass:`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float edge=1.-smoothstep(.004,.053,min(abs(localP.y-2.02),abs(localP.y-2.725)));
      float outerGlass=step(0.,ray.z*(localP.z+1.34))*step(1.13,lateral);
      float windscreen=step(11.45,abs(localP.x))*step(0.,ray.x*localP.x);
      float outside=max(outerGlass,windscreen);
      float drops=texture2D(grain,vec2(localP.x+lateral,localP.y)*vec2(.72,.11)).b;
      diffuseColor.a=.042+.077*edge+.28*rim*rim+.086*night+outside*(.08+.045*drops);
      float sky=smoothstep(-.04,.12,ray.y);
      vec3 colour=mix(vec3(.061,.16,.16),vec3(.57,.77,1.),sky);
      totalEmissiveRadiance+=outside*colour*(.19+.44*rim)*(1.-.79*night);
      roughnessFactor=.065+.07*drops;
      totalEmissiveRadiance+=vec3(.15,.28,.38)*rim;
      if(lateral>1.13 && ray.z*(localP.z+1.34)<0.){
        float depth=1./max(.08,abs(ray.z));
        vec2 opposite=localP.xy+ray.xy*(2.32*depth);
        float frame=1.-smoothstep(.023,.065,abs(mod(opposite.x+.565,1.13)-.565));
        float bench=smoothstep(1.38,1.55,opposite.y)*(1.-smoothstep(1.91,1.98,opposite.y));
        vec3 refl=mix(vec3(.048,.085,.11),vec3(.21,.19,.15),frame);
        refl=mix(refl,vec3(.035,.13,.087),bench);
        for(int i=0;i<2;i++){
          vec2 q=localP.xy+ray.xy*((i==0?.768:1.662)*depth);
          float tube=abs(q.y-3.21);
          float seg=1.-smoothstep(1.03,1.12,abs(mod(abs(q.x)-.495,2.45)-1.225));
          float lamp=(1.-smoothstep(.025,.051,tube)+.26*exp(-tube*12.))*seg*step(abs(q.x),10.18);
          refl+=vec3(1.,.83,.57)*lamp*1.62;
        }
        float veil=smoothstep(.04,.28,abs(ray.z))*(.05+.46*night);
        totalEmissiveRadiance+=refl*veil;
        diffuseColor.a+=.045*veil;
      }
    `,warning:`totalEmissiveRadiance+=diffuseColor.rgb*flash;`,lamp:`totalEmissiveRadiance+=diffuseColor.rgb*(.55+1.75*night);`,red:`totalEmissiveRadiance+=diffuseColor.rgb*(.25+.59*night);`}[e]||``}
    ${t?`
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.18,.21,r.y);
      vec3 band=mix(vec3(.125,.078,.048),vec3(.43,.62,.78),sky);
      band*=.29+.71*smoothstep(.014,.12,abs(r.y+.065));
      band+=vec3(1.,.9,.72)*(1.-smoothstep(.025,.102,abs(r.y-.41)))*1.55;
      band+=vec3(.7,.77,.82)*pow(rim,4.);
      totalEmissiveRadiance+=band*diffuseColor.rgb*${e===`chrome`?`.88`:e===`alloy`?`.32`:`.19`}*(1.-.39*night);
    `:``}
    float lightPool=.5+.5*cos(2.565*(abs(localP.x)-1.72));
    float bounce=(.18+.26*lightPool+.11*(1.-lateral*.75))*mix(.54,1.,smoothstep(1.11,1.65,localP.y));
    float corner=1.-.22*row*smoothstep(1.,1.16,lateral)*(1.-smoothstep(1.93,2.07,localP.y));
    diffuseColor.rgb*=mix(1.,corner,cabin);
    totalEmissiveRadiance+=diffuseColor.rgb*(.012+cabin*(.018+bounce*night))*vec3(1.,.864,.665);
  `}function In(e,t,n,r=0){let i=Math.sin(r),a=Math.cos(r);return(r,o,s)=>[e+a*r-i*s,t+o,n-i*r-a*s]}function Ln(){let e=[],t=[],n=[],r=[],i=new j,a=new P(1,1,1,8),c=new V(0,1,0),l=new V,u=new V,d=new V,f=new s,p=new g,h=new m,_=new L;function y(i,a,o){let s=e.length/3,c=i.getAttribute(`position`),u=i.getAttribute(`normal`),d=i.index;h.getNormalMatrix(a),_.setHex(o);for(let r=0;r<c.count;r++)l.fromBufferAttribute(c,r).applyMatrix4(a),e.push(l.x,l.y,l.z),l.fromBufferAttribute(u,r).applyNormalMatrix(h),t.push(l.x*32767,l.y*32767,l.z*32767),n.push(_.r*65535,_.g*65535,_.b*65535);for(let e=0;e<d.count;e++)r.push(d.getX(e)+s)}function b(e,t,n,r,a,o){p.makeRotationY(a).scale(l.set(t,n,r)).setPosition(...e),y(i,p,o)}function x(e,t,n,r){u.fromArray(e),d.fromArray(t).sub(u);let i=d.length();i<.001||(u.addScaledVector(d,.5),f.setFromUnitVectors(c,d.normalize()),y(a,p.compose(u,f,l.set(n,i,n)),r))}function S(s,c,l=new v({vertexColors:!0,roughness:.78})){i.dispose(),a.dispose();let u=new U;u.setAttribute(`position`,new I(new Float32Array(e),3)),u.setAttribute(`normal`,new I(new Int16Array(t),3,!0)),u.setAttribute(`color`,new I(new Uint16Array(n),3,!0)),u.setIndex(r),u.computeBoundingSphere();let d=new o(u,l);return d.castShadow=d.receiveShadow=!0,d.name=c,s.add(d),d}return{box:b,rod:x,stamp:y,build:S}}var Rn=[`海辺終着駅`,`汐見浜`,`帆波町`,`潮ヶ丘`,`北鎌倉`],zn=[[`汐電沿線の旅`,`海と、風と、君を乗せて。`,`#11578b`],[`夕凪の海へ`,`海岸線で出会う、夕暮れ。`,`#663c62`],[`春の桜まつり`,`汐見浜駅から、歩いて五分。`,`#ad5260`],[`灯台さんぽ`,`海の見える丘へ。`,`#275c65`],[`海辺の花火`,`八月の夜、帆波町にて。`,`#263866`],[`潮風サイダー`,`夏をひとくち、仲見世通り。`,`#16819a`],[`海の写真展`,`駅舎ギャラリー・入場無料`,`#465363`],[`潮ヶ丘温泉`,`日帰り湯と、海の幸。`,`#885232`]];function Bn({g:e,rect:t,text:n,circle:r,path:i},a){let[o,s,c]=zn[a],l=a%2==1,u=l?`#663c62`:`#11578b`,d=l?`#776ca2`:`#1a91b8`;t(0,0,400,600,Z),t(6,20,388,560,X),t(8,26,384,548,Z),e.save(),e.translate(241,48),e.scale(.36,.84);let f=e.createLinearGradient(0,0,0,450);f.addColorStop(0,l?`#ef9675`:`#3994d5`),f.addColorStop(1,l?`#ffcf87`:`#ade3eb`),e.fillStyle=f,e.fillRect(0,0,400,600),r(272,218,75,`#fff2b2`),i(u,[0,336,64,284,128,304,219,245,231,259,274,264,325,314,400,298,400,399,0,399]),t(0,344,400,256,d);for(let e=0;e<16;e++)t(258+25*Math.sin(e*5),351+e*15,34+18*Math.cos(e),4,`#ffedbb`);i(Z,[86,437,157,309,157,437]),i(X,[167,342,200,437,167,437]),i(Y,[69,442,217,442,192,467,90,467]);for(let e=0;e<3;e++)i(u,[50+e*46,130-e*17,66+e*46,143-e*17,85+e*46,125-e*17],4);if(a===2)for(let e=0;e<38;e++)r(60+Math.sin(e*7)*118,112+Math.cos(e*3)*98,27,e%2?`#ffa2ae`:`#ffcbd2`);else if(a===3)i(Z,[222,326,239,137,288,137,309,326]),t(228,141,70,24,X),t(237,101,52,39,Y),t(249,109,28,22,Sn),i(X,[225,101,262,74,300,101]);else if(a===4){t(0,0,400,322,c);for(let e=0;e<42;e++)for(let t=1;t<6;t++)r(201+25*t*Math.cos(e*.15),163+25*t*Math.sin(e*.15),4,t%2?Sn:Z)}else if(a===5){t(0,0,400,600,c),t(167,85,67,150,Z),t(125,210,150,302,Z),t(125,301,150,112,X),n(`汐風`,200,356,53,Z);for(let e=0;e<17;e++)r(e%2?65:336,50+31*e,7+e%9,`#8ecfdb`)}else a===6?(t(39,175,322,222,Y),t(135,140,130,46,Y),r(200,282,97,Z),r(200,282,77,u),r(175,255,24,Z)):a===7&&(t(0,0,400,600,c),r(200,300,162,Z),n(`ゆ`,200,286,247,X));e.restore(),e.save(),e.translate(12,0),e.scale(.53,1.68),n(o,209,124,67,c,387),n(s,209,201,25,Q,376),t(24,237,366,3,X),n(`SHIOKAZE    /    COAST LINE`,209,272,24,X,378,700,`Georgia`),e.restore()}function Vn(e){let{draw:t,install:n}=xn(),r=zn.map((e,n)=>t(512,164,e=>Bn(e,n))),i=t(1152,180,({rect:e,text:t,circle:n,g:r})=>{e(0,0,400,600,Z),e(3,16,85,568,Q),r.scale(1,6),t(`汐風海岸線`,45,39,14,Z,78),t(`SHIOKAZE LINE`,45,65,8,Z,76),e(116,46,254,6,Q),Rn.forEach((e,r)=>{let i=116+63*r;n(i,49,7,r?Q:X),n(i,49,3,Z),t(e,i,24,11,Y,52),t(`SK  0`+(r+1),i,73,9,Y)})}),a=t(768,96,({g:e,rect:t,text:n})=>{t(0,0,400,600,Z),e.scale(1,8),n(`ドアにご注意ください   /   WATCH YOUR STEP`,200,37,16,X,372)}),o=t(576,100,({g:e,text:t,circle:n,path:r})=>{e.fillStyle=`#164433`,e.fillRect(0,0,400,600),e.strokeStyle=`#eec882`,e.lineWidth=5,e.strokeRect(5,18,390,564),e.scale(1,8.45),n(43,35,29,Z),n(43,35,25,Q);for(let e=0;e<2;e++)r(Z,[24,31+e*9,34,27+e*9,52,33+e*9,62,29+e*9],4);t(`汐 風 電 鉄`,145,36,29,Z,132),t(`SHIOKAZE RAILWAY`,303,36,16,Z,164,600,`Georgia`)}),s=[],c=(e,n)=>t(192,192,({g:t,circle:r,path:i,text:a})=>{t.scale(1,1.5),r(200,200,199,Y),r(200,200,182,Z);let o=n?40:60;for(let e=0;e<=o;e++){let t=n?(-.75+1.5*e/o)*Math.PI:e*Math.PI/30,r=e=>[200+e*Math.sin(t),200-e*Math.cos(t)];i(Y,[...r(172),...r(e%5?157:145)],e%5?3:6),e%5==0&&a(String(n?e*n/o:e/5||12),r(117)[0],r(117)[1],30,Y)}a(e,200,264,27,X)}),l=[c(`km/h`,80),c(`bar`,8),c(`汐電`,0)],u=(t,n,r,i,a,o,c)=>{let l=Ln();l.box([0,a*.39,0],.002,a*1.22,a*.093,0,o);let u=l.build(e,`Instrument pointer`);u.position.set(t*i,n,r),u.castShadow=!1,s.push((e,t)=>{u.rotation.x=c(e,t)*i})},d=t(288,208,({rect:e,text:t,g:n})=>{e(0,0,400,600,Z),e(0,0,400,140,Q),n.scale(1,2),t(`お客様へのお願い`,200,35,35,Z,368),t(`車内は終日禁煙です`,200,121,32,X),t(`携帯電話はマナーモードに`,200,182,26,Y),t(`SHIOKAZE   /   乗車案内`,200,254,22,Q)}),f=t(288,208,({rect:e,text:t,g:n})=>{e(0,0,400,600,Z),e(0,0,400,140,Y),n.scale(1,2),t(`お忘れ物のご案内`,200,35,35,Z,368),t(`降りる前にもう一度`,200,121,31,Q),t(`お荷物をご確認ください`,200,182,26,Y),t(`汐風電鉄   /   LOST & FOUND`,200,254,21,Y)}),p=t(192,60,({rect:e,text:t,g:n})=>{e(0,0,400,600,X),n.scale(1,3),t(`非常通報器`,200,100,57,Z)}),m=t(320,96,({rect:e,text:t,g:n})=>{e(0,0,400,600,`#23577a`),n.scale(1,3.33),t(`優先席`,200,56,74,Z),t(`PRIORITY  SEAT`,200,132,32,Z)});for(let e of[-1,1]){let n=e*Math.PI/2,s=e>0?`307`:`357`,c=t(256,100,({text:e,g:t})=>{t.fillStyle=`#164433`,t.fillRect(0,0,400,600),t.scale(1,2.5),e(s,200,117,202,`#fffbdf`,373,700,`Georgia`)});t(640,144,({rect:t,text:n,g:r})=>{t(0,0,400,600,`#163f71`),r.scale(1,4.42),n(e>0?`海 辺 終 着 駅`:`北　鎌　倉`,200,48,64,`#fffbe9`,370),n(e>0?`O C E A N   T E R M I N U S`:`K I T A - K A M A K U R A`,200,105,22,Z,359)})(11.838*e,1.765,-1.34,.78,.176,n),c(11.825*e,1.485,-1.34,.4,.16,n),c(10.367*e,3.04,-1.34+.999*e,.16,.067,-n),l[2](10.366*e,3.052,-1.34-1.047*e,.19,.19,-n),u(10.361,3.052,-1.34-1.047*e,e,.052,1191735,e=>e*Math.PI/6),u(10.357,3.052,-1.34-1.047*e,e,.076,0xb53720,e=>e*2*Math.PI);for(let t of[-1,1]){let r=-1.34+e*t*.092;l[t<0?0:1](11.082*e,1.92,r,.136,.136,-n),u(11.074,1.92,r,e,.054,0xae3020,(e,n)=>Math.PI*(t<0?-.75+1.5*Math.abs(n)*3.6/80:.28-.008*Math.abs(n))),(t===1?d:f)(10.369*e,1.702,-1.34+e*t*.714,.315,.225,-n),p(.67*e,1.867,-1.34+t*1.112,.142,.044,t>0?Math.PI:0),m(2.79*e,2.184,-1.34+t*1.168,.342,.102,t>0?Math.PI:0)}i(10.372*e,3.052,-1.34,1.88,.28,-n);for(let t of[-1,1]){o(5.5*e,1.51,-1.34+1.26*t,.99,.164,t===1?0:Math.PI),c(7.9*e,1.5,-1.34+1.258*t,.285,.114,t===1?0:Math.PI);for(let n of[1.55,9.45])a(n*e,3.126,-1.34+t*1.113,.96,.064,t===1?Math.PI:0);for(let[n,i]of[3.43,8.33].entries())r[n+(e===1?0:4)+(t===1?2:0)](i*e+t*.006,3,-1.34,.96,.305,t*Math.PI/2)}}let h=[-1,1].map(t=>{let n=xn(512),r=n.draw(448,136,({rect:e,text:t,path:n,g:r})=>{e(0,0,400,600,Z),e(0,0,78,600,`#dd632f`),r.scale(1,3.3),n(Z,[38,30,70,133,7,133]),t(`!`,39,102,60,X),t(`ドアにご注意`,236,63,43,Y,298),t(`指をはさまないように`,236,125,25,X,297)});for(let e of[-1,1])r((t===e?1.55:9.45)*e,1.78,-1.34+1.166,.236,.072,Math.PI);return{...n.install(e,`乗降口`),dir:t}});return{...n(e,`汐電 • 沿線の旅`),dispose(){for(let e of h)e.map.dispose()},update(e,t,n,r){s.forEach(n=>n(e,t));for(let e of h)e.mesh.position.set(e.dir*n,0,r)}}}async function Hn(e){return(await new R().setMeshoptDecoder(H).loadAsync(`./assets/shiokaze.glb`,e)).scene}function Un(e,t,n){let r=Vn(e),i=Ln();for(let e of Ot){i.box([e,.823,-.27],1.086,.054,.396,0,4345169),i.box([e,.845,-.085],1.084,.02,.032,0,0xffc752);for(let t=0;t<9;t++)i.box([e,.853,-.125-.037*t],1.06,.008,.013,0,0x99a1a2)}let a=i.build(e,`Shioden • threshold`),s={value:0},c={value:0},l={value:0},u={value:0},d=[],f=[],m=[],h=new Map;e.add(t),t.traverse(e=>{if(!(e instanceof o))return;let[t,r]=e.name.split(`__`);if(t.startsWith(`wheel`)){let n=[-10.392,-8.808,-.792,.792,8.808,10.392][Number(t.slice(-1))];e.position.set(n,.62,-1.34),e.geometry.translate(-n,-.62,1.34),d.push(e)}t.startsWith(`door`)&&f.push(e),(t===`detail`||t===`straps`)&&m.push(e);let i=t===`straps`,a=r===`glass`,p=r===`metal`,g=r===`chrome`,_=r===`alloy`;e.castShadow=!a&&!i&&t!==`detail`,e.receiveShadow=!a;let y=r+(i?`Swing`:``),b=h.get(y);b||(b=new v({vertexColors:!0,roughness:a?.11:g?.16:_?.38:p?.3:r===`cloth`?.94:r===`wood`?.48:.51,metalness:g?.9:_?.59:p?.53:0,transparent:a,opacity:a?.12:1,depthWrite:!a,side:2}),b.name=`汐風 / `+y,b.forceSinglePass=!0,b.customProgramCacheKey=()=>y,b.onBeforeCompile=e=>{Object.assign(e.uniforms,{night:c,swing:l,phase:u,flash:s,grain:{value:n}}),e.vertexShader=`varying vec3 localP;uniform float swing, phase;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
          #include <begin_vertex>
          localP=position;
          ${i?`float hook=floor((abs(position.x)-2.35)/.4846+.5);
          float tilt=swing*(1.+.12*cos(hook*2.1))+.012*sin(phase*4.)*cos(hook*.93);
          vec2 p=position.xy-vec2(0.,3.004);
          transformed.xy+=vec2(-p.y*sin(tilt),p.y*(cos(tilt)-1.));`:``}
        `),e.fragmentShader=`varying vec3 localP;uniform float night,flash;uniform sampler2D grain;
`+e.fragmentShader.replace(`#include <emissivemap_fragment>`,`
          #include <emissivemap_fragment>
          ${Fn(r)}
        `)},h.set(y,b)),e.material=b});let g=0,_=0,y=0;return{update(e,t,n,i,o,h,v){let b=p.smoothstep(t.door,.2,1),x=.09*p.smoothstep(t.door,0,.2);r.update(v,t.speed,1.14*b,x),a.position.z=.31*p.smoothstep(t.door,0,.62);for(let e of f)e.position.set((e.name.startsWith(`doorPlus`)?1:-1)*1.14*b,0,x);for(let e of d)e.rotation.z=-t.x/.32;let S=Math.hypot(i.x-t.x,i.z+1.34,i.y-2)<42;for(let e of m)e.visible=S;if(n>0){let e=p.clamp((t.speed-y)/n,-2,2),r=Math.ceil(n*80),i=n/r;for(let t=0;t<r;t++)g+=(-4.15*e-43*_-4.1*g)*i,_+=g*i}y=t.speed,l.value=h?0:_,u.value=h?0:o,s.value=t.t>18.8&&t.t<23.1?h?1.8:1.9+1.6*Math.sin(t.t*8):0,c.value=1-e,r.material.emissiveIntensity=.12+.49*(1-e)},dispose(){r.dispose(),r.map.dispose()}}}function Wn(e,t){let n=Ln(),i=Ln(),a=2520252,s=4231896,c=1463703,l=6333660,u=n.box;u([0,.014,0],.583,.026,.383,0,c);for(let e of[-1,1]){u([0,.138,.183*e],.588,.249,.014,0,a),u([0,.243,.194*e],.617,.014,.029,0,c),u([0,.267,.195*e],.62,.026,.03,0,l),u([0,.037,.193*e],.603,.023,.016,0,c);for(let t=-3;t<=3;t++)u([.094*t,.136,.195*e],.012,.222,.018,0,s);u([.284*e,.096,0],.018,.172,.381,0,a);for(let t of[-1,1])u([.289*e,.206,.136*t],.025,.052,.115,0,a),u([.29*e,.133,.173*t],.026,.23,.025,0,s);u([.296*e,.233,0],.026,.019,.393,0,s),u([.296*e,.267,0],.028,.026,.383,0,l),u([.295*e,.174,0],.025,.013,.373,0,c),u([.294*e,.051,0],.02,.014,.381,0,s),u([.297*e,.117,0],.009,.068,.159,0,0xf9f5dc),u([.303*e,.117,0],.005,.016,.108,0,c)}let d=n.build(new r,`Pier fish tub`,new v({vertexColors:!0,roughness:.51})),f=new h(d.geometry,d.material,51);f.name=`Catch of the day • fish boxes`,f.receiveShadow=f.castShadow=!0;let p=0,m=[0xffffff,0xbde8ef,0xc9ddff,0x9ab1d4],_=new g,y=new z(1,10,6),b=new V,x=t.getObjectByName(`Enoshima_Breakwater_Harbor`),S=new Set,C=(e,t,n)=>[e,t,n].map(e=>e.toFixed(3)).join(`/`);x?.traverse(e=>{if(!(e instanceof o)||!e.material.name.endsWith(`FishCrateBlue`))return;let t=e.geometry.getAttribute(`position`);for(let e=0;e<t.count;e++)S.add(C(t.getX(e),t.getY(e),t.getZ(e)))});let w=0;for(let[e,t,n,r,a,o]of[[26.6,6.2,3,2,3,8],[32.8,5.8,2,2,2,-12],[25.2,10.8,3,2,3,4],[39.4,10.8,3,2,2,-6],[-20.5,10.6,2,2,2,10]]){let s=o*Math.PI/180,c=In(e,.6,t,s);for(let t=0;t<n;t++)for(let o=0;o<r;o++){let l=a-(t+o)%2;for(let a=0;a<l;a++){let u=c((t-.5*(n-1))*.67,.28*a,(o-.5*(r-1))*.47),d=In(...u,s);for(let e of[-1,1])for(let t of[-1,1])for(let n of[0,.28])S.has(C(...d(e*.31,n,t*.21)))&&w++;if(f.setMatrixAt(p,_.makeRotationY(s).setPosition(...u)),f.setColorAt(p,new L(m[(t+2*o+a)%4])),a===l-1&&(p%3==0||e===39.4)){i.box(d(0,.247,0),.54,.023,.341,s,0xb2d7de);let e=(e,t,n,r,a,o,c,l)=>{i.stamp(y,_.makeRotationY(s+c).scale(b.set(r,a,o)).setPosition(...d(e,t,n)),l)};for(let t=0;t<3;t++){let n=(t-1)*.109,r=t===1?-1:1,i=.93+.076*Math.sin(t+p),a=r*.041;e(-a,.273,n,.16*i,.039,.049,.018,0xb2ccd5),e(-a,.29,n,.156*i,.032,.041,.018,3564682),e(-a,.314,n-.007,.103*i,.011,.017,-.041,4290711),e(-a-r*.116*i,.305,n,.014,.009,.014,0,0xf3ce79),e(-a-r*.116*i,.313,n,.009,.006,.009,0,1518915);let o=.165*r*i-a;e(o,.274,n,.069,.016,.017,0,5276569);for(let t of[-1,1])e(o+.056*r,.274,n+t*.021,.052,.012,.015,t*.62*r,4027539)}for(let e=0;e<14;e++){let t=e+p*3.84;i.box(d(.245*Math.cos(t),.258,.148*Math.sin(4.4*t)),.038,.027,.043,s+t,e%2?0xd9eff2:0xeef8ff)}}p++}}}if(y.dispose(),p!==f.count||w!==8*p)throw Error(`港口鱼箱定位不匹配 `+w+`/`+8*p);return e.add(f),i.build(e,`Aji • morning catch on ice`),p}var Gn=new g;function Kn(e,t){let n=Ln(),r=2642794,i=0xfdf8ed,a=new Map;function o(e,t,n,r){a.has(r)||a.set(r,[]),a.get(r).push(...e,...t,...n)}function s(e,t,n,r,i){o(e,t,n,i),o(e,n,r,i)}let c=[[-2.77,.55],[-1.3,.89],[.2,.91],[1.39,.68],[2.29,.327],[2.88,.026]];function l(e,t,n){let[r,i]=c[e];return[r*(.82+.18*n),-.26+n*(.78+.11*(r/2.9)**2),t*i*(.51+.49*n)]}for(let e=1;e<c.length;e++){for(let n of[1,-1])for(let[a,o,c]of[[0,.42,r],[.42,.73,i],[.73,.86,t],[.86,1,i]])s(l(e-1,n,a),l(e,n,a),l(e,n,o),l(e-1,n,o),c);s(l(e-1,1,1),l(e,1,1),l(e,-1,1),l(e-1,-1,1),0xbc8359)}s(l(0,-1,0),l(0,-1,1),l(0,1,1),l(0,1,0),r),s(l(5,-1,0),l(5,-1,1),l(5,1,1),l(5,1,0),i);for(let e of[!0,!1]){function n(t,n){let r=1-n;return[.13+(e?1:-1)*(.08+r*(e?2.31:2.79)*t),1.54+n*(e?4.65:5.45)+(e?-.73:.1)*t*r,r*(.41*Math.sin(t*Math.PI)+t*(e?.22:.52))]}for(let r=0;r<10;r++)for(let i=0;i<6;i++){let a=n(i/6,r/10),c=n((i+1)/6,r/10),l=n((i+1)/6,(r+1)/10),u=n(i/6,(r+1)/10),d=r===(e?1:6)?t:r%2==0?0xfffae9:0xe2ebef;r===9?o(a,c,l,d):s(a,c,l,u,d)}}n.box([-.48,.674,0],1.73,.26,1.133,0,i),n.box([-.54,.87,0],1.21,.18,1.01,0,r),n.box([-.54,.996,0],1.43,.08,1.13,0,i),n.rod([.13,.61,0],[.13,7.15,0],.04,r),n.rod([.12,1.48,0],[-2.78,1.585,.52],.04,r),n.rod([.13,7.11,0],[2.75,.63,0],.014,0xacbcc1),n.rod([.13,7.11,0],[-2.69,.58,0],.014,0xacbcc1),o([.11,7.15,0],[.11,6.91,0],[-.78,7.05,.1],t);for(let[e,t]of a){let r=new U;r.setAttribute(`position`,new W(t,3)),r.setIndex(Array.from({length:t.length/3},(e,t)=>t)),r.computeVertexNormals(),n.stamp(r,Gn,e),r.dispose()}let u=new v({vertexColors:!0,roughness:.71,side:2});u.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance+=diffuseColor.rgb*.199;`)};let d=n.build(e,`Sea breeze • racing sloop`,u);return d.castShadow=d.receiveShadow=!1,d}function qn(e){let t=[Kn(e,0xce5137),Kn(e,4357806)];t[1].scale.setScalar(.824);let n=[[89,-59,22,35,2.63,.035],[147,-38,25,25,1.1,.034]];return e=>{for(let r=0;r<2;r++){let[i,a,o,s,c,l]=n[r],u=(e-5)*l+c,d=i+o*Math.cos(u),f=a+s*Math.sin(u),p=.22*d+.67*f-2.6301*e+.3,m=-.47*d+.37*f-2.4223*e+2.9,h=Math.atan2(-s*Math.cos(u),-o*Math.sin(u));t[r].position.set(d,.051*Math.sin(p)+.037*Math.sin(m),f),t[r].rotation.set(.09+.027*Math.cos(p),h,.021*Math.cos(m),`YXZ`)}}}function Jn(e){let t=[],r=[],a=0xf7fbfd,o=2504272;function s(e,n,i,o=a){let s=new L(o);t.push(...e,...n,...i);for(let e=0;e<3;e++)r.push(s.r,s.g,s.b)}function c(e,t,n,r,i,a,o){let c=(o,s)=>[e+r*Math.sin(o)*Math.sin(s),t+i*Math.cos(s),n+a*Math.cos(o)*Math.sin(s)];for(let e=0;e<5;e++)for(let t=0;t<8;t++){let n=t*Math.PI*.25,r=e*Math.PI*.2,i=Math.PI*.25,a=Math.PI*.2;e>0&&s(c(n,r),c(n+i,r),c(n,r+a),o),e<4&&s(c(n+i,r),c(n+i,r+a),c(n,r+a),o)}}c(0,0,0,.073,.071,.23,a),c(0,.036,.17,.052,.058,.077,a),c(0,.027,.25,.019,.016,.075,0xf7b04b);let l=[[.035,.016,.097,-.14],[.23,.094,.09,-.125],[.365,.097,.066,-.116],[.495,.06,.029,-.106],[.61,.018,-.024,-.111],[.732,-.044,-.144,-.147]];for(let e of[1,-1]){for(let t=1;t<l.length;t++){let[n,r,i,c]=l[t-1],[u,d,f,p]=l[t],m=[e*n,r,i],h=[e*u,d,f],g=[e*u,d-.022,p],_=[e*n,r-.018,c];s(m,h,g,t>=5?o:0x99b1cd),s(m,g,_,t>=4?o:a)}s([0,0,-.1],[e*.107,.024,-.315],[0,.027,-.3]),s([e*.107,.024,-.315],[0,.027,-.3],[e*.08,.025,-.352],o)}let u=new U;u.setAttribute(`position`,new W(t,3)),u.setAttribute(`color`,new W(r,3)),u.computeVertexNormals();let d={value:5},p=new f({vertexColors:!0,side:2,emissive:9740728,emissiveIntensity:.1});p.onBeforeCompile=e=>{e.uniforms.uTime=d,e.vertexShader=`uniform float uTime;
      attribute float aFlight;
    `+e.vertexShader.replace(`#include <begin_vertex>`,`
      vec3 transformed=position;
      float t=uTime+aFlight;
      float effort=smoothstep(.12,.87,sin(t*1.06));
      float bend=sin(t*10.3)*.48*effort+.082*sin(t*1.92);
      float feather=smoothstep(.27,.74,abs(position.x));
      float a=bend+feather*.19*effort*sin(t*10.3-.58);
      float wing=max(0.,abs(position.x)-.075);
      transformed.x-=sign(position.x)*wing*(1.-cos(a));
      transformed.y+=sin(a)*wing;
    `)};let m=[[-9,0,18,11,8.05,1.71,.162],[-10,1,19,11,8.46,1.88,.158],[-10,-1,19,12,8.14,1.57,.152],[-26,5,19,12,11.6,.59,.14],[-18,2,21,14,10.1,2.52,.131],[19,-13,16,10,4.55,.12,-.179],[21,-11,19,10,5.42,.18,-.158],[23,-14,21,12,6.21,.014,-.19],[-34,-14,25,8,4.3,3.2,.15],[-33,-11,28,14,5.74,3.54,.128]],g=new h(u,p,m.length);u.setAttribute(`aFlight`,new i(Float32Array.from(m,(e,t)=>t*7.5),1)),g.name=`Black-tailed gulls • harbour`,g.boundingSphere=new pe(new V(-8,9,0),67),e.add(g);let _=new n;return function(e,t){d.value=e,p.emissiveIntensity=t*.28;for(let t=0;t<m.length;t++){let[n,r,i,a,o,s,c]=m[t],l=s+(e-5)*c,u=Math.sin(l),d=Math.cos(l);_.position.set(n+i*d,o+.64*Math.sin(l*2.1+t),r+a*u),_.rotation.set(-.035*Math.cos(e*.83+t),Math.atan2(-i*u*c,a*d*c),-.18*Math.sign(c)+.121*Math.sin(e*.78+t),`YXZ`),_.scale.setScalar(.82+t%3*.13),_.updateMatrix(),g.setMatrixAt(t,_.matrix)}g.instanceMatrix.needsUpdate=!0,g.visible=t>.14}}function Yn(e,t){let n=t.getObjectByName(`Platform_Deck`),r=n?new fe().setFromObject(n).max.y:.6,i=Ln(),a=Ln(),{box:o,rod:s,stamp:c}=a,{draw:l,install:u}=xn(1024),d=4082512,f=9543839,p=5275255,m=0xe4dfc9,h=1335899;function _(e,t,n,a,o,s,c=0){i.box([e,r+o/2,t],n,o,a,c,s)}for(let e=0;e<104;e++){let t=-15.45+e*.3;_(t,.601,.296,.078,.0032,e%7==1?0xe9b538:0xf2c23c),_(t,.601,.252,.031,.0082,0xffd44b)}for(let e=-15.5;e<16;e++)_(e,.092,.98,.046,.0025,0xb2ada0),_(e,.094,.977,.028,.0035,0xf5efdc);for(let e of Ot)for(let t of[-1,1]){let n=e+t*.51;_(n,.855,.043,.34,.0028,m),_(n-t*.068,1.002,.099,.045,.0028,m),_(n,.753,.044,.118,.0036,h)}function y(e,t,n,r){_(e,t,n+.04,r+.04,.0015,0x99978c),_(e,t,n,r,.003,d);let i=Math.ceil(n/.036);for(let a=0;a<i;a++)_(e-n/2+(a+.5)*n/i,t,.015,r-.026,.0049,8818829);for(let i of[-1,1])_(e,t+i*(r/2-.006),n,.014,.005,f);_(e,t,n,.011,.0054,6714996)}for(let e of[-12.3,-7.12,-1.16,6.72,11.6])y(e,3.294,.59,.184);for(let e of[-4.16,4.75,10.42]){let t=2.51;_(e,t,.441,.441,.0015,0xa29f95),_(e,t,.42,.42,.003,d),_(e,t,.394,.394,.0045,8029060);for(let n=-3;n<=3;n++)for(let r=-3;r<=3;r++)_(e+.051*n,t+.05*r,.037,.009,.006,0x98a09e,(n+r)%2?.71:-.71);for(let n of[-1,1])_(e+n*.182,t,.014,.062,.006,2635838)}let b=-7.12,x=4.248;o([b,2.879,4.28],.152,.117,.149,0,p),o([b,2.92,4.28],.169,.018,.166,0,7512728),s([b,2.831,4.28],[b,2.753,x],.043,p),s([b,2.76,x],[b,.738,x],.039,p),s([b,.744,x],[b,.659,4.114],.039,p),y(b,4.05,.214,.191);for(let e of[.85,1.48,2.19,2.735])s([b,e-.018,x],[b,e+.018,x],.047,d),o([b,e,4.317],.021,.024,.075,0,d),o([b,e,4.353],.091,.052,.027,0,f);for(let e of[2.846,2.883])s([-7.04,e,4.316],[-2.28,e,4.316],.011,d);for(let e=0;e<10;e++){let t=-6.91+e*.492;o([t,2.865,4.354],.039,.086,.09,0,d),o([t,2.865,4.299],.022,.089,.022,0,m)}let S=new P(.148,.044,.211,18,1,!0),C=new P(.043,.138,.188,18,1,!0);for(let e of[-6.58,-2.68])o([e,2.739,4.344],.148,.206,.131,0,d),s([e,2.74,4.29],[e,2.74,4.108],.072,0xb5b5a5),s([e,2.74,4.154],[e,2.74,4.106],.085,d),c(S,new g().makeRotationX(-Math.PI/2).setPosition(e,2.74,4.008),m),c(C,new g().makeRotationX(Math.PI/2).setPosition(e,2.74,3.997),7830130),s([e,2.74,4.096],[e,2.74,3.938],.039,d),s([e,2.74,3.94],[e,2.74,3.927],.034,m);S.dispose(),C.dispose(),o([-4.46,2.681,4.351],1.71,.286,.098,0,d),o([-4.46,2.829,4.326],1.763,.025,.171,0,f),l(704,128,({rect:e,text:t,path:n})=>{e(0,0,400,600,Q),e(7,32,55,536,Z),t(`1`,34,309,480,Q,43),t(`汐見浜・帆波町 方面`,207,201,205,Z,259),t(`FOR SHIOMIHAMA  &  HONAMICHO`,207,429,98,Z,260),n(Sn,[349,300,387,300,371,199,387,300,371,401],6)})(-4.46,2.681,4.298,1.666,.259);for(let[e,t]of[-3.729,-3.082].entries())o([t,2.102,4.369],.46,.665,.088,0,6901049),l(304,432,t=>Cn(t,e?`海辺の夕日`:`春 の 海 岸 線`,e?`SUNSET EXPRESS`:`SHIOKAZE RAILWAY`,!!e))(t,2.102,4.322,.426,.629);for(let[e,t]of[-10.5,-4.2,11.5,15.8].entries()){let n=l(96,172,({rect:t,text:n})=>{t(0,0,400,600,Z),t(0,0,400,167,Q),n(`汐 風`,200,87,113,Z),n(`0`+(4-e),200,354,272,Y,348),n(`海辺構内`,200,523,73,Q)});for(let e of[-1,1]){o([t,2.056,1.65+e*.103],.158,.289,.022,0,d),n(t,2.056,1.65+e*.116,.145,.272,e>0?0:Math.PI);for(let n of[1.14,1.22,1.3])o([t,n,1.65+e*.097],.169,.043,.01,0,0xe3b34d)}}let w=10.474,T=4.173;o([w,1.052,T],.322,.014,.233,-.14,0xbfb7a4),l(336,240,({rect:e,text:t,path:n,circle:r})=>{e(0,0,400,600,`#e7dfc7`),t(`海 辺 新 聞`,200,69,85,Y,313),n(Y,[13,124,387,124],6),e(15,147,187,215,`#8da8a8`),r(141,201,28,Z),n(Q,[15,330,54,264,97,242,150,310,202,282,202,362,15,362]),t(`桜、満開へ`,301,180,51,X,169);for(let t=0;t<19;t++)e(14+t*20,t<10?378:222,11,t<10?184:337,Y)})(w,1.061,T,.315,.228,-.14,-Math.PI/2);let E=(e,t,n,r)=>s([10.84,e,4.197],[10.84,t,4.197],n,r);E(1.045,1.065,.044,f),E(1.065,1.245,.043,h),E(1.245,1.255,.042,0xc69c59),E(1.255,1.303,.044,m);let D=i.build(e,`Platform • guide ribs, ironwork and edge paint`);D.castShadow=!1,a.build(e,`Station • conductor fittings and waiting benches`,new v({vertexColors:!0,metalness:.18,roughness:.54}));let O=u(e,`Station • enamel and paper`);return{update(e,t){O.material.emissiveIntensity=.04+.16*(1-t)},dispose(){O.map.dispose()}}}function Xn({rect:e,text:t,path:n,circle:r},i=!1){let a=i?X:Q;e(0,0,400,600,`#f5efd9`),e(0,0,400,70,a),t(`海辺終着駅　発車時刻表`,200,27,27,Z),t(`OCEAN TERMINUS    /    DEPARTURES`,200,53,14,Z),t(i?`土曜・休日　　海岸線 上り`:`平 日　　　海岸線 上り`,195,100,22,a),e(18,123,362,405,a);for(let n=0;n<14;n++){let r=126+n*28.5;e(77,r,300,27,n%2==0?`#d2dfd7`:Z),t(String(n+6),48,r+14,19,Z),t(n%3==0?`03    19    35    51    58`:i?`08    23    38    53`:`05    20    35    50`,222,r+14,19,Y,278,500)}n(a,[35,555,365,555],4),[`海辺終着駅`,`汐見浜`,`帆波町`,`潮ヶ丘`,`北鎌倉`].forEach((e,n)=>{r(42+n*79,555,9,a),r(42+n*79,555,5,Z),t(e,42+n*79,578,14,Y)})}function Zn(e){let t=document.createElement(`canvas`);t.width=t.height=512;let n=t.getContext(`2d`),{circle:r,text:i}=bn(n),a=new M(t);a.colorSpace=_,a.anisotropy=4;let s=new v({map:a,roughness:.39,emissiveMap:a,emissive:0xffffff,emissiveIntensity:.06}),c=new o(new ne(.365,64),s);c.rotation.y=Math.PI,c.position.set(3.25,2.55,3.584),c.receiveShadow=!0,c.name=`Ocean Railway • station clock`,e.add(c);let l=-1;return{update(e,t){s.emissiveIntensity=.055+.57*(1-t);let o=Math.round(e*60);if(o===l)return;l=o,n.save(),n.translate(256,256),r(0,0,380,`#fcf1d7`),r(0,0,246,Y),r(0,0,242,Z);for(let e=0;e<60;e++){let t=e*Math.PI/30;n.save(),n.rotate(t),n.fillStyle=Y,e%5==0?n.fillRect(-5,-241,10,23):n.fillRect(-1.5,-242,3,11),n.restore(),e%5==0&&i(String(e/5||12),Math.sin(t)*185,-Math.cos(t)*185,41,Y,72,600,`Georgia`)}i(`汐 風 電 鉄`,0,-102,17,Y),i(`SHIOKAZE`,0,125,13,Y);let c=(e,t,r,i)=>{n.save(),n.rotate(e),n.fillStyle=i,n.fillRect(-r/2,-t,r,t+37),n.restore()};c(o*Math.PI/360,136,16,Y),c(o*Math.PI/30,206,9,Y),r(0,0,17,`#ac782c`),r(0,0,8,Sn);let u=n.createLinearGradient(-200,-200,240,200);u.addColorStop(0,`#cfebff00`),u.addColorStop(.39,`#cff1ff49`),u.addColorStop(.4,`#cfebff13`),u.addColorStop(1,`#4e6a960d`),n.fillStyle=u,n.fillRect(-256,-256,512,512),n.restore(),a.needsUpdate=!0},dispose:()=>a.dispose()}}function Qn(e){let t=Zn(e),{draw:n,install:r}=xn(),i=n(512,896,e=>Xn(e));i(-1.42,1.592,3.811,.436,.776),i(-10.49,1.7,3.985,.59,.91),i(3.09,1.158,3.932,.21,.316),n(512,896,e=>Xn(e,!0))(2.83,1.158,3.932,.21,.316),n(512,896,({rect:e,text:t,circle:n,path:r})=>{e(0,0,400,600,`#8dcedb`),r(`#fbefd6`,[45,245,122,135,203,89,299,125,373,251,345,390,264,486,173,498,105,451,45,339]),r(`#76a377`,[73,206,197,109,279,136,340,219,294,338,145,365,78,300]),r(`#fbefd6`,[196,578,202,460,257,402],20),r(`#f6d59c`,[0,457,142,441,277,426,390,467],22),r(X,[193,451,182,330,211,268,205,205,184,175],6);for(let[r,[i,a]]of[[196,451],[184,346],[207,268],[183,175],[303,388]].entries()){n(i,a,16,X),t(String(r+1),i,a,19,Z);let o=i>240?i-70:i+73;e(o-52,a-15,104,31,Z),t([`現在地`,`商店街`,`鳥居`,`神社`,`漁港`][r],o,a,19,Y)}e(0,0,400,65,Y),t(`島 内 散 策 マ ッ プ`,200,32,32,Z),e(0,530,400,70,Z),t(`海辺終着駅  →  仲見世通り  →  神社`,200,561,19,Y)})(-9.81,1.7,3.985,.59,.91),n(512,896,e=>Cn(e,`潮 風 サ イ ダ ー`,`Shio Soda`))(-5.079,1.56,4.23,.57,1.23,Math.PI/2),n(512,768,({text:e,rect:t,path:n,circle:r})=>{let i=`#f2ecd5`;t(0,0,400,600,`#223e3a`),e(`珈 琲　潮 騒`,200,77,43,i),n(Sn,[40,120,360,120],3),[`海風ブレンド　 450`,`アイスラテ　　 520`,`桜のソーダ　　 550`,`プリン　　　 　380`].forEach((t,n)=>e(t,200,171+n*57,29,i,315)),r(255,447,32,i),r(255,447,24,`#223e3a`),t(134,430,121,52,i),r(194,461,57,i),n(i,[106,513,273,513],7),e(`Open  8 — 18`,200,555,27,Sn)})(6.42,1.1,3.61,.366,.643),n(512,768,e=>Cn(e,`春、島へ。`,`To the island`,!0))(-5.46,1.24,3.864,.44,.24);let a=[`#116faf`,`#38875a`,`#ed873b`,`#ca443c`,`#e7b83f`,`#4699a7`].map((e,t)=>n(110,172,({text:n,rect:r})=>{r(0,0,400,600,e),n([`潮`,`茶`,`橙`,`豆`,`檸`,`水`][t],200,220,270,Z),n([`SODA`,`TEA`,`MIKAN`,`COFFEE`,`LEMON`,`WATER`][t],200,447,74,Z,370)}));for(let e=0;e<3;e++)for(let t=0;t<8;t++)a[(t+2*e)%6](-6.06+t*.117,1.68+.2*e,3.896,.042,.074);n(320,128,({rect:e,text:t})=>{e(0,0,400,600,`#f8f8ec`),t(`潮 風 サ イ ダ ー    /    SHIO SODA`,200,302,253,`#005287`,370)})(-5.65,2.33,3.865,.68,.077);for(let[e,t]of[-4.64,-4.22].entries())n(224,116,({rect:t,text:n})=>{t(0,0,400,600,e===0?`#1c659f`:X),n(e===0?`カン・ビン`:`もえるごみ`,200,220,147,Z,354),n(e===0?`CANS + BOTTLES`:`BURNABLE`,200,431,83,Z,296)})(t,1.1,4.006,.275,.162);n(224,208,({rect:e,text:t})=>{e(0,0,400,600,Z),e(0,0,400,156,X),t(`取 集 時 刻`,200,83,75,Z,315),t(`10 : 15`,200,268,112,Y),t(`15 : 30`,200,471,112,Y)})(3.64,1.21,3.644,.09,.082);let o=n(352,144,({rect:e,text:t,path:n})=>{e(0,0,400,600,Q),t(`乗 車 口`,167,198,184,Z,236),t(`BOARD HERE`,166,417,133,Z,225),n(Z,[335,91,295,298,322,298,322,481,347,481,347,298,373,298])});[-9.45,-1.55,1.55,9.45].forEach(e=>o(e,.604,.78,.48,.158,0,-Math.PI/2));let s=r(e,`Station • timetables and posters`);return{update(e,n){t.update(e,n),s.material.emissiveIntensity=.064+.26*(1-n)},dispose:()=>{s.map.dispose(),t.dispose()}}}function $n({rect:e,text:t,circle:n,path:r}){let i=gn(41);e(0,0,400,600,`#fbe3c7`),n(197,287,161,`#ea8c73`),r(`#73989b`,[0,280,76,252,135,299,189,306,302,268,400,278,400,395,0,395]),e(0,331,400,132,`#2e7b86`);for(let t=0;t<19;t++)e(i()*400,333+i()*94,i()*62,1+i()*3,`#bde1db`);r(Y,[0,394,400,432,400,464,0,464]),e(162,287,247,110,Q),e(161,287,250,62,Z),e(154,282,250,9,Y),e(161,357,239,4,Sn);for(let t=0;t<7;t++)e(169+t*36,299,27,42,Y);for(let e=0;e<2;e++)n(190+e*164,402,12,Y);r(Y,[-15,26,63,139,140,186,208,183],11),r(Y,[14,62,36,178,82,235],8);for(let e=0;e<138;e++){let t=i()*Math.PI*2,r=i()**.45,a=61+151*r*Math.cos(t);n(a,174+60*r*Math.sin(t)+a*.15,2+i()*14,[`#c3544c`,`#fb9c99`,`#ffccb3`,`#fff3db`][e%4])}for(let e=0;e<32;e++)n(248*i(),215+i()*158,1.6+i()*2.8,`#ffd0ba`);t(`桜 と 海 の 春`,220,64,45,Y,323),t(`SPRING BY THE SEA`,200,500,29,Y,344,700,`Georgia`),e(34,528,332,2,X),t(`汐 風 電 鉄  ・  春 の 一 日 乗 車 券`,200,555,16,Q,340)}async function er(e){return(await new R().loadAsync(`./assets/harbour.glb`,e)).scene}function tr(e,t){function n(e){let n=t.getObjectByName(`Harbour_`+e);if(!(n instanceof o)||!n.geometry.getAttribute(`color`))throw Error(`缺少港口部件 `+e);return n.receiveShadow=n.castShadow=!0,n}let r=n(`Boat`),i=n(`Truck`),a=n(`Gear`),s=n(`Bicycle`),c=new h(s.geometry,s.material,2);c.name=`Plaza • bicycles`,c.castShadow=c.receiveShadow=!0;for(let[e,t]of[-7.18,-6.34].entries())c.setMatrixAt(e,new g().makeRotationY(Math.PI/2+.035*e).setPosition(t,.6,10.52)),c.setColorAt(e,new L(e?0xffc296:0xffffff));let l=Ln();l.rod([-7.8,.65,9.9],[-5.7,.65,9.9],.025,7374480);for(let e=0;e<5;e++){let t=-7.72+e*.42;l.rod([t,.62,10.11],[t,.945,9.86],.018,9016996),l.rod([t,.945,9.86],[t,.62,9.65],.018,9016996)}return l.build(e,`Bicycle rack`),a.position.set(40.7,1.43,11.6),e.add(r,i,a,c),e=>{r.position.y=.022*Math.sin(e*1.48)+.005*Math.cos(e*2.16)}}async function nr(e){return(await new R().loadAsync(`./assets/hall.glb`,e)).scene}function rr(e){let{draw:t,install:n}=xn(1536);t(384,576,$n)(-.841,2.18,5.24,.606,.818,Math.PI/2),t(384,576,e=>Cn(e,`潮風にのって`,`A seaside journey`))(-.841,2.18,6.08,.606,.818,Math.PI/2);for(let e=0;e<2;e++)t(384,576,t=>Xn(t,!!e))(-.841,2.18,7.589-.558*e,.558,.818,Math.PI/2);function r(e,n){return t(704,128,({rect:t,text:r,path:i})=>{t(0,0,400,600,Q),r(e,115,297,236,Z,196),i(Sn,[225,121,225,479],1.3),r(n,310,310,162,Z,144)})}r(`きっぷうりば`,`TICKETS`)(2.205,2.655,6.3,1.062,.196,-Math.PI/2),r(`出 口 ・ 商 店 街`,`WAY OUT`)(1.3,2.82,8.365,.97,.152),r(`の り ば`,`PLATFORM`)(1.3,2.82,4.235,.97,.152,0);let i=n(e,`Waiting room • seasonal artwork and boards`);return i.material.emissiveIntensity=.51,i}function ir(e,t,n){e.roughness=.69,e.customProgramCacheKey=()=>`cedar-01`,e.onBeforeCompile=e=>{e.uniforms.uHall={value:n},e.uniforms.uTimber={value:t},e.vertexShader=`varying vec3 vHall;
`+e.vertexShader.replace(`#include <project_vertex>`,`
      vHall=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`),e.fragmentShader=`varying vec3 vHall; uniform float uHall; uniform sampler2D uTimber;
`+e.fragmentShader.replace(`#include <emissivemap_fragment>`,`
        vec3 local=vHall-vec3(1.3,2.751,6.3);
        float pendant=clamp(floor(local.z/1.72+.5),-1.,1.);
        local.z-=pendant*1.72;
        local.x+=abs(pendant)*.76;
        float light=1.16/(1.+1.5*dot(local,local));
        vec3 desk=vHall-vec3(2.45,2.02,5.94);
        light+=.68/(1.+7.*dot(desk,desk));
        vec2 uv=vec2(vHall.x+vHall.y*.43,vHall.z+vHall.y*.56);
        float wood=texture(uTimber,uv*vec2(1.8,.64)).b;
        float occlusion=1.;
        if(vHall.y<.825) {
          vec2 xz=vHall.xz;
          vec2 d=abs(xz-vec2(-.56,6.225));
          float bench=length(max(d-vec2(.18,1.18),vec2(0.)));
          vec2 feet=vec2(abs(d.x-.1875),abs(mod(vHall.z-5.01+.405,.81)-.405));
          float cases=length(max(abs(xz-vec2(-.48,7.974))-vec2(.23,.38),vec2(0.)));
          float pot=distance(xz,vec2(.007,7.944));
          occlusion-=.36*(1.-smoothstep(.0,.39,bench));
          occlusion-=.43*(1.-smoothstep(.027,.144,length(feet)))*(1.-smoothstep(1.25,1.48,d.y));
          occlusion-=.69*(1.-smoothstep(.0,.145,cases));
          occlusion-=.51*(1.-smoothstep(.074,.229,pot));
          occlusion-=.45*(1.-smoothstep(.0,.29,abs(vHall.x-2.29)));
          occlusion=max(.18,occlusion);
        } else if(uHall>.1 && uHall<1.) {
          vec2 corner=min(vHall.xz-vec2(-.96,4.14),vec2(3.56,8.46)-vHall.xz);
          float edge=min(max(corner.x,corner.y),3.-vHall.y);
          occlusion*=.72+.25*smoothstep(.0,.49,edge);
          if(vHall.x<-.9) {
            // Cast of the three frames hung slightly proud of the plaster.
            vec2 offset=abs(vHall.zy-vec2(5.24,2.158));
            offset.x=min(offset.x,abs(vHall.z-6.08));
            offset.x=min(offset.x-.374,abs(vHall.z-7.31)-.625);
            occlusion*=.63+.37*smoothstep(0.,.094,max(offset.x,offset.y-.473));
          }
        }
        diffuseColor.rgb*=(.86+.26*wood)*occlusion;
        float falloff=mix(.57,1.,smoothstep(.81,1.52,vHall.y));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.746,.504)*((light+.48)*falloff+uHall);
      `)}}function ar(e,t,n){function r(e){let r=t.getObjectByName(`Hall_`+e);if(!(r instanceof o)||!(r.material instanceof v)||!r.geometry.getAttribute(`color`))throw Error(`候车厅资产缺失 `+e);return r.castShadow=!1,r.receiveShadow=!0,ir(r.material,n,e===`Lamps`?3.45:e===`Warm`?.65:0),r}for(let e of[`Floor`,`Timber`,`Furniture`,`Warm`,`Lamps`])r(e);let i=[r(`Hour`),r(`Minute`)];for(let e of i)e.position.set(2.205,2.2,7.656),e.geometry.translate(-2.205,-2.2,-7.656);e.add(t);let a=rr(t);return{update(e){let t=Math.round(e*60);i[0].rotation.x=t*Math.PI/360,i[1].rotation.x=t*Math.PI/30},dispose(){a.map.dispose()}}}var or=[[45.34,2.67],[46.79,2.26],[48.42,2.67],[45.41,4.32],[46.91,3.95],[48.6,4.52],[49.98,3.33],[50.5,5.02],[46.46,5.72],[47.87,6.23],[49.94,6.65],[51.56,6.22],[52.32,7.89],[50.51,8.17],[49.15,7.56],[51.32,9.63],[52.89,9.45],[49.56,9.65],[50.19,11.15],[52.42,11.17],[53.89,11.66],[51.35,12.62],[53.14,13.25],[49.87,12.96],[50.43,14.75],[52.37,15.15],[53.77,14.89],[51.69,16.82],[53.72,17.13],[52.85,18.45]];function sr(e){function t(t,n,r,i,a){let s=e.getObjectByName(`Enoshima_`+t);if(!(s instanceof o))throw Error(`缺少港湾部件 `+t);let c=s.geometry.attributes.position;if(c.count!==r)throw Error(`港湾部件版本不符 `+t);let l=i*n;for(let[e,r,i,o=r,s=i]of a)for(let a=0;a<e;a++){let e=0,a=0;for(let t=l;t<l+12;t++)e+=c.getX(t),a+=c.getZ(t);if(Math.hypot(e/12-r,a/12-i)>4)throw Error(`海岸构件顺序不符 `+t);let u=t===`Tetrapods`?or[l/n]:void 0,d=u?u[0]-e/12:o-r,f=u?u[1]-a/12:s-i,p=-.12;if(t===`Tetrapods`){p=1/0;for(let e=l;e<l+n;e++)p=Math.min(p,c.getY(e))}let m=Math.min(0,-.12-p);for(let e=l;e<l+n;e++)c.setXYZ(e,c.getX(e)+d,c.getY(e)+m,c.getZ(e)+f);l+=n}if(l!==c.count)throw Error(`港口组合数量不符`);c.needsUpdate=!0,s.geometry.computeBoundingSphere(),s.geometry.computeBoundingBox()}t(`Tetrapods`,68,6256,0,[[6,36.6,3.2],[6,36.8,6.5],[5,39.5,8.8],[6,45.2,9.2],[7,49.5,13.5],[7,55.5,22],[6,60.5,34],[5,61,48],[6,-45.5,16.8,-50.37,16.63],[7,-52.5,22.2,-53.5,17.3],[7,-60.5,29,-61,20.55],[7,-69,36.5,-70,22.5],[6,-77.5,45.5,-80.95,28.61],[6,-85,56,-91,37.7],[5,-88,68,-96,53.7]]),t(`SeaRocks`,36,504,6,[[1,-48.5,19,-49.78,15.65],[1,-56.5,25.2,-56.5,17.8],[1,-65,32.8,-66,20.8],[1,-74,41.5,-76,26.05],[1,-82.5,51.5,-86,30.45],[1,-89.5,62,-94,41.4],[1,-91.5,74,-95.4,71.3],[1,-84,94,-87.4,94]]);let n=e.getObjectByName(`Enoshima_Terrain`).geometry.attributes.position,r=[],i=[];for(let e=0;e<n.count;e++)Math.abs(n.getZ(e)-8.6)<.001&&r.push([n.getX(e),n.getY(e),n.getZ(e)]);r.sort((e,t)=>e[0]-t[0]);for(let e=1;e<r.length;e++){let t=r[e-1],n=r[e];if(t[1]<-.6&&n[1]<-.6||t[0]>-34&&n[0]<46.9)continue;let a=[t[0],-1.85,t[2]-.83],o=[n[0],-1.85,n[2]-.83];i.push(...t,...n,...a,...a,...n,...o)}cr(e,`Enoshima_SeaRocks_Lip`,`Mat_Eno_SeaRock`,i,7630432)}function cr(e,t,n,r,i){let a=new U;a.setAttribute(`position`,new W(r,3)),a.computeVertexNormals();let s=new v({color:i,roughness:.85});s.name=n;let c=new o(a,s);c.name=t,e.add(c)}var lr=[[-33.25,.635,11.15,.94],[-33.79,.887,11.15,.94],[-34.95,.887,11.15,.94],[-37.11,.704,11.15,1.42],[-39,.78,12.1,1.91],[-45.3,1.22,18.8,1.91],[-51.4,1.769,25.5,1.91],[-57.8,1.816,32.6,1.91],[-63.8,1.795,40.7,1.91],[-68.75,1.59,48.5,1.91]];function ur(e){let t=e.getObjectByName(`Enoshima_CoastalPark`);if(!t||t.children.length!==5)throw Error(`海滨步道模型不匹配`);t.removeFromParent(),t.traverse(e=>{e instanceof o&&e.geometry.dispose()});let n=lr.map(([e,,t])=>new ce(e,t)),r=n.map((e,t)=>{let r=e.clone().sub(n[t-1]||e).normalize(),i=(n[t+1]||e).clone().sub(e).normalize(),a=r.clone().add(i).normalize();return new ce(-a.y,a.x).divideScalar(a.dot(t?r:i))}),i=[],a=[],s=Ln(),c=Ln(),l=[],u=3297876,d=4355435,f=0xad6338;for(let e=1;e<lr.length;e++){let[t,n,o,p]=lr[e-1],[m,h,g,_]=lr[e],v=r[e-1],y=r[e],b=Math.hypot(m-t,g-o),x=(e,r,i=0)=>[t+(m-t)*e+r*(v.x*p*(1-e)+y.x*_*e),n+(h-n)*e+i,o+(g-o)*e+r*(v.y*p*(1-e)+y.y*_*e)],S=(e,t,n,r,i)=>e.push(...t,...n,...r,...t,...r,...i);if(S(i,x(0,-1),x(0,1),x(1,1),x(1,-1)),e===1||e===lr.length-1){let t=e===1?0:1;S(a,x(t,-1),x(t,1),x(t,1,-1.51),x(t,-1,-1.51))}for(let e of[-1,1])S(a,x(0,e),x(1,e),x(1,e,-1.55),x(0,e,-1.55)),s.rod(x(0,e,-.035),x(1,e,-.035),.081,0xb0aaa1);if(e<5)continue;let C=Math.atan2(o-g,m-t);for(let e=0;e<6;e++){let t=e/6;s.rod(x(t,.957,-.09),x(t,.957,.97),.035,d),s.rod(x(t,.957,.02),x(t,.957,.11),.071,u)}e===lr.length-1&&s.rod(x(1,.957),x(1,.957,.97),.035,d);for(let e of[.28,.59,.96])s.rod(x(0,.957,e),x(1,.957,e),e>.8?.042:.014,e>.8?d:8291717);let w=(e,t,r)=>{let i=x(e,t);return i[1]=(n+h)*.5+r,i};for(let e of[.5-.76/b,.5+.76/b]){for(let t of[-.887,-.685])s.rod(x(e,t,-.06),w(e,t,.436),.035,u);s.rod(w(e,-.932,.39),w(e,-.64,.39),.04,u),s.rod(w(e,-.925,.34),w(e,-.981,.914),.033,u)}for(let e=0;e<5;e++)s.box(w(.5,-.891+e*.056,.451),1.96,.058,.09,C,e%2?f:9916975);for(let e=0;e<3;e++)s.box(w(.5,-.914-e*.014,.602+e*.128),1.96,.107,.057,C,e===1?f:9916975);let T=e=>x(.145,-.855,e);s.rod(T(-.1),T(2.658),.049,u),s.rod(T(.008),T(.25),.103,u),s.rod(T(2.53),T(2.64),.165,u),c.rod(T(2.64),T(2.966),.147,0xffdd93);let E=new V().fromArray(T(2.8));l.push(E);for(let e of[-.103,.103])for(let t of[-.103,.103]){let n=E.x+e,r=E.z+t;s.rod([n,E.y-.171,r],[n,E.y+.176,r],.013,u)}s.rod(T(2.966),T(3.02),.222,u),s.rod(T(3.02),T(3.103),.111,u)}return cr(e,`Enoshima_CoastalPark_Ramp`,`Mat_Eno_ParkWalkway`,i,0xb2a79a),cr(e,`Enoshima_SeaRocks_Foundation`,`Mat_Eno_SeaRock`,a,8419693),s.build(e,`Enoshima_CoastalPark_Furniture`).material.name=`Mat_Eno_ParkMetal`,c.build(e,`Enoshima_CoastalPark_Lanterns`).material.name=`Mat_Eno_WarmLamp`,l}function dr(e,t,n,r=!1){let i=new a(1,0),s=i.getAttribute(`position`),c=n.map(()=>({p:[],normal:[]})),l=new V;function u(e,t,n,i,a,o,u,d,f,p){let{p:m,normal:h}=c[e],g=Math.cos(d),_=Math.sin(d);for(let e=0;e<s.count;e++){let c=s.getX(e),d=s.getY(e),v=s.getZ(e),y=1+.135*Math.sin(4.2*c+2.3*d-1.8*v+p)+.075*Math.cos(7*v-d*3.4+p),b=(c+f*d)*a*y,x=v*u*y,S=r&&d>.3?.6*d+.27:d;m.push(t+g*b-_*x,n+o*S*y,i+_*b+g*x),r||(l.set(g*c/a-_*v/u,(d-f*c)/o,_*c/a+g*v/u).normalize(),h.push(l.x,l.y,l.z))}}function d(){let a=0;return c.forEach(({p:i,normal:c},l)=>{if(!i.length)return;a+=i.length/(s.count*3);let u=new U;u.setAttribute(`position`,new W(i,3)),r?u.computeVertexNormals():u.setAttribute(`normal`,new W(c,3));let d=new v({color:n[l],roughness:.88});d.name=r?`Mat_Eno_SeaRock`:`Mat_Eno_Foliage`;let f=new o(u,d);f.name=t+l,e.add(f)}),i.dispose(),a}return{add:u,finish:d}}function fr(e){let t=gn(917),n=dr(e,`Enoshima_SeaRocks_Rim_`,[5266021,6515065,7633270,8814454],!0),r=e.getObjectByName(`Enoshima_Terrain`);if(!(r instanceof o))return 0;let i=r.geometry.getAttribute(`position`),a=r.geometry.index,s=r.geometry.getAttribute(`normal`),c=new Set,l=new V,u=new V,d=new V;function f(e,r,i,a){let o=i*(.38+t()*.62),s=i*(.91+t()*.55);n.add(Math.floor(t()*4),e,o*(.08+t()*.19),r,s,o,i*(.48+t()*.44),a,.34*t(),t()*17)}for(let e=0;e<a.count;e+=3)for(let n=0;n<3;n++){let r=a.getX(e+n),o=a.getX(e+(n+1)%3);if(i.getY(r)>0==i.getY(o)>0)continue;let p=Math.min(r,o)*i.count+Math.max(r,o);if(c.has(p))continue;c.add(p),l.fromBufferAttribute(i,r),u.fromBufferAttribute(i,o);let m=l.y/(l.y-u.y);if(l.lerp(u,m),l.z<22||Math.abs(l.x)<46&&l.z<70)continue;let h=.52+.32*Math.cos(.25*l.z+.14*l.x)+.25*Math.sin(.42*l.x-.15*l.z);if(t()>h)continue;d.fromBufferAttribute(s,r).lerp(u.fromBufferAttribute(s,o),m),d.y=0,d.normalize();let g=Math.atan2(d.z,d.x),_=.36+.88*t()*h;for(let e=0;e<3+Math.floor(4*h);e++){let n=(t()-.15)*4*_,r=(t()-.5)*3.9;f(l.x+n*d.x-r*d.z,l.z+n*d.z+r*d.x,e===0?_:_*(.18+t()*.48),g+.57*(t()-.5))}}for(let e=0;e<35;e++){let n=-48.1+e*.384,r=.22+t()*.44;f(n,8.34-t()*.45,r,-.32+t()*.39),e%2==0&&f(n+.19,7.53+t()*.44,r*.59,-.37)}let p=e.getObjectByName(`Enoshima_SeaRocks`);if(p instanceof o){let e=p.geometry.getAttribute(`position`);for(let n=0;n<e.count;n++){let r=e.getX(n),i=e.getZ(n);e.getY(n)<.38||t()>.67||i<13||f(r+t()*2.8-1.4,i+t()*2.8-1.4,.52+1.27*t(),1.93+.65*t())}}return n.finish()}function pr(e,t,n,r){let i=gn(837),a=dr(e,`Enoshima_Woods_Top_`,[3304008,3505489,4688211,6464604,8498517,9746528]),s=[`PineDark`,`CamphorLit`,`SunOlive`].map(t=>e.getObjectByName(`Enoshima_Woods_`+t)).map(e=>{let t=[];if(e instanceof o){let n=e.geometry.getAttribute(`position`),r=e.geometry.getAttribute(`normal`);for(let e=0;e<n.count;e++)r.getY(e)>.32&&t.push(new V().fromBufferAttribute(n,e))}return t});for(let e of t){let{x:t,z:o,radius:c,top:l}=e;if(o<22||c<1||i()<.12)continue;let u=s.map((e,n)=>({k:n,points:e.filter(e=>Math.abs(e.y-l)<1.72&&(e.x-t)**2+(e.z-o)**2<c**2)})).sort((e,t)=>t.points.length-e.points.length)[0];if(!u.points.length)continue;let d=u.k*2,f=u.k===1&&i()<.65,p=Math.min(c,4.1)*(.34+i()*.17);for(let e=0,t=3+Math.floor(i()*6);e<t;e++){let e=u.points[Math.floor(i()*u.points.length)],t=Math.min(p*(.52+i()*.62),r(e.x,e.z)*.69);if(t<.27)continue;let o=t*(u.k===0?.46:f?.97:.64)*(.81+i()*.45),s=e.y+.32*o,c=n(e.x,e.z);for(let r=0;r<12;r++){let i=Math.PI*r/6;c=Math.max(c,n(e.x+t*Math.cos(i),e.z+t*Math.sin(i)))}if(s-1.15*o<c+2.28)continue;let l=Math.max(0,Math.min(5,d+Math.floor(i()*3)-1));a.add(l,e.x,s,e.z,t,o,t*(.56+i()*.48),i()*6,.18,i()*17)}}return a.finish()}function mr(e,t){let n=Ln(),r=new P(1,1,1,12),i=new P(1,1,1,14,1,!0),a=new P(1,.71,1,10),o=new z(1,8,5),s=new F([[.111,-.218],[.136,-.181],[.156,-.123],[.165,-.052],[.165,.052],[.156,.123],[.136,.181],[.111,.218]].map(([e,t])=>new ce(e,t)),14),c=new g,l=new V;function u(e,t,n,r,i,a,o=0,s=r){e.stamp(t,c.makeRotationY(o).scale(l.set(r,i,s)).setPosition(...n),a)}function d(c,l,d,f,p){let m=[0xffdac3,0xe45533,0xf36842,0xf9c891,0xbd3d34][c%5],h=e=>l(-.42*f,2.08+e,d+.36);u(n,s,h(0),1,1,m);for(let t=-4;t<=4;t++){let n=t*.042,r=.168-1.03*Math.max(0,Math.abs(n)-.022)**2;u(e,i,h(n),r,.0065,9454639)}for(let t of[-1,1])u(e,r,h(t*.215),.115,.048,3748409);u(e,r,h(-.259),.025,.056,0x9f5831);let g=gn(69+c),_=f*.252,v=(e,t,n=.324)=>l(_+e,t,d+n),y=(t,n,r,i,a,o,s)=>e.box(v(t,n,r),i,a,o,p,s),b=[3,4,5,8,14].includes(c),x=b?.554:.655;y(0,x,.292,1.015,.052,.377,9523514),y(0,x+.015,.292,1.034,.026,.394,0xbd7745);for(let t of[-.367,.367])y(t,x-.153,.138,.054,.324,.056,6501663),e.rod(v(t,x-.29,.131),v(t,x-.049,.411),.022,6767670);if(b){let t=c===5?[0xe87818,0xfbae22,0xf6c258]:[0xf6d3d6,0xfbebbc,0x9ea54e];for(let n=-1;n<=1;n+=2){let r=n*.241;for(let e of[-1,1])y(r,x+.081,.31+e*.122,.455,.116,.018,0xce925b),y(r+e*.219,x+.09,.313,.021,.128,.242,0xaa7343);for(let n=0;n<4;n++)for(let i=0;i<2;i++){let a=t[(i+n+c)%3],s=r+(n-1.5)*.095;u(e,o,v(s,x+.132,.263+i*.099),.05,.049,a),i&&n<3&&u(e,o,v(s+.044,x+.192,.32),.046,.047,a)}}}else if([0,1,6,10,13].includes(c))for(let t=-2;t<=2;t++){let n=[3110998,0xeaeba4,0xbf7028,2184040,3556950][(t+2+c)%5],i=t*.174,o=.12+.09*g();u(e,a,v(i,x+.028+o/2),.078,o,n),u(e,r,v(i,x+.035+o),.079,.017,0xf0c880),u(e,r,v(i,x+.11),.078,.042,0xfbf2d0),(c===6||c===13)&&u(e,r,v(i,x+.045+o),.065,.009,4017491)}else if(c===11||c===12||c===15)for(let e=-1;e<=1;e++)for(let t=0;t<4;t++){let n=[0xcf9975,4675948,0xad5438,6653266,0xefda91][Math.floor(g()*5)];y(e*.31,x+.053+t*.06,.321,.264,.045,.195,0xfce8cb),y(e*.31,x+.078+t*.06,.324,.27,.011,.205,n),y(e*.31,x+.053+t*.06,.42,.274,.057,.018,n)}else{y(0,x+.097,.328,.911,.141,.244,4611420);for(let t of[-1,0,1]){let n=t*.27;u(e,o,v(n,x+.184,.35),.113,.041,7445936,p,.057),u(e,o,v(n,x+.192,.365),.099,.033,0xe9e7d5,p,.053),u(e,o,v(n-.062,x+.216,.366),.009,.007,2571855)}}let S=[v(-.513,x,.106),v(.513,x,.106),v(-.513,x,.495),v(.513,x,.495)],C=S.map(e=>e[0]),w=S.map(e=>e[2]);t.addBox(Math.min(...C),Math.max(...C),Math.min(...w),Math.max(...w))}function f(e){for(let e of[r,i,a,o,s])e.dispose();let t=new v({vertexColors:!0,roughness:.93}),c={value:.43};t.onBeforeCompile=e=>{e.uniforms.uGlow=c,e.fragmentShader=`uniform float uGlow;
`+e.fragmentShader.replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance+=diffuseColor.rgb*uGlow;`)};let l=n.build(e,`Nakamise • paper lanterns`,t);return l.castShadow=!1,e=>c.value=.41+(1-e)*1.77}return{installShop:d,build:f}}var hr=3883334,gr=7371132,_r=0xa37c50,vr=0xd6d0ba,yr=5322021;function br(e,t,n,r,i,a,o){let s=a%2?1:-1,c=n-s*Math.PI/2,l=In(...t(s*r*.5,0,0),c),u=-s*(i-.14),d=[6587258,5526873,9463887,7764087][a%4],f=o?2.54:2.61;e.rod(l(u,.102,.074),l(u,f,.074),.043,d);let p=u-s*(o?.32:.55);e.rod(l(u,f,.074),l(p,f,.074),.045,d),o||e.rod(l(p,f,.074),l(p,f+.16,.074),.043,d);for(let t of[.38,2.06])e.box(l(u,t,.049),.134,.049,.103,c,hr),e.rod(l(u,t-.024,.074),l(u,t+.024,.074),.051,gr);let m=a!==0&&a%3==0;if(m){e.box(l(.47,1.79,.016),1.05,.58,.062,c,2763050);for(let t=0;t<6;t++)e.box(l(.47,1.55+.091*t,.071),1.012,.048,.083,c,yr);e.box(l(.47,2.128,.11),1.18,.063,.261,c,hr)}if(m||a%4==1){let t=-.96;e.box(l(t,1.39,.066),.35,.53,.147,c,8816515),e.box(l(t,1.39,.146),.317,.496,.029,c,vr),e.box(l(t,1.5,.164),.207,.1,.013,c,hr),e.box(l(t,1.504,.171),.166,.048,.006,c,7836296);for(let n=0;n<3;n++)e.box(l(t,1.21+n*.034,.164),.164,.011,.013,c,gr);e.rod(l(t,1.63,.068),l(t,2.43,.068),.018,gr),e.rod(l(t,2.43,.068),l(-.53,2.43,.068),.019,gr),e.rod(l(-.53,2.43,.068),l(-.53,2.43,-.03),.019,gr)}for(let a of[-1,1]){let s=.368*r*a;e.box(t(s,2.2,i+.19),.048,.056,.28,n,hr),e.rod(t(s,2.06,i+.105),t(s,2.2,i+.24),.013,hr),e.box(t(s,2.2,i+.327),.058,.069,.017,n,_r),o&&(e.box(t(s,2.494,i+.54),.068,.08,.814,n,yr),e.rod(t(s,2.273,i+.141),t(s,2.47,i+.69),.03,yr))}if(o){e.box(t(0,2.555,i+.927),r+.58,.045,.056,n,gr),e.box(t(0,3.242,.92*i+.042),r*.76,.04,.214,n,yr);for(let a of[-1,1])e.box(t(a*r*.32,3.805,.92*i-.03),.081,1.16,.16,n,yr)}if(a%3!=2){let a=s*.31*r;e.box(t(a,2.386,i+.127),.136,.237,.086,n,hr),e.rod(t(a,2.29,i+.137),t(a,2.39,i+.62),.019,hr);for(let r of[.72,1.28])e.box(t(a,2.423,i+r),.074,.019,.079,n,_r)}}function xr(){let e=new a(1);return e.setIndex(Array.from({length:e.attributes.position.count},(e,t)=>t)),e}function Sr(e,t,n,r,i,a,o,s){for(let t of[-1,1]){let s=.21*i*t;e.box(n(s,1.949,a+.464),i*.404,.035,.039,r,hr);for(let t of[-1,1]){let r=s+.139*i*t;e.rod(n(r,1.787,a+.08),n(r,1.954,a+.392),.014,hr)}if(o===2){let o=.485*i*t;for(let t of[.56,2.32])e.box(n(o,t,a+.055),.104,.051,.119,r,gr)}}if(o!==2)return;for(let t of[3.11,4.23])e.box(n(0,t,.92*a-.023),i*.654,.055,.073,r,yr);if(s%4<2)return;let c=-i*.21,l=.92*a+.313;e.box(n(c,2.75,l),.826,.18,.237,r,s%2?9983552:0xb69467),e.box(n(c,2.842,l),.863,.043,.264,r,0xb77e57),e.box(n(c,2.867,l),.789,.022,.206,r,4601385);let u=new g;for(let r=-2;r<3;r++){let i=(r+s+3)%3,a=.127+.036*i;u.makeScale(.142,a,.162).setPosition(...n(c+.137*r,2.88+.22*a,l)),e.stamp(t,u,[6649667,4742459,7505232][i])}}var Cr=[0,1,2,3,3,4,5,2,3,8,0,7,6,5,3,6];function wr({g:e,rect:t,path:n,circle:r,text:i},a){let o=gn(1902+a*39),s=[`#efd198`,`#c65433`,`#c3b16a`,`#244649`,`#608871`,`#a14c30`,`#275d6b`,Z],c=()=>s[Math.floor(o()*s.length)],l=`#724129`,u=`#412b2b`,d=[`新 茶`,`COFFEE`,`旬 の 魚`,`季 節 菓 子`,`み か ん`,`器 と 暮 ら し`,`手 し ご と`,`古 書`];e.scale(.5,1.5),t(0,0,800,400,u);let f=e.createLinearGradient(0,55,0,308);f.addColorStop(0,`#7f4425`),f.addColorStop(.52,a===7?`#b97a50`:`#ffd699`),f.addColorStop(1,`#85472d`),e.fillStyle=f,e.fillRect(0,0,800,300);for(let e=0;e<19;e++)t(e*44,33,4,280,`#57302c52`);t(0,0,800,82,`#542c1c`);for(let e=0;e<6;e++){let i=41+142*e;t(i,0,4,120,u),r(i,118,25,`#ffd778`),r(i,120,19,`#fff6cc`),n(l,[i-34,116,i-20,91,i+20,91,i+34,116])}function p(e){t(0,e,800,11,u),t(0,e,800,6,`#9b542a`),t(0,e,800,2,`#e9bc80`)}function m(e,n,r,a,o,s=Q){t(e-r*.5-3,n-a/2-3,r+6,a+6,l),t(e-r*.5,n-a/2,r,a,s),i(o,e,n+1,a*.57,Z,r-14)}function h(e,n,r,i,a,o){t(e-i,n-r,2*i,r,a),t(e-i-1,n-r-4,2*i+2,6,o),t(e-i,n-r*.76,2*i,.41*r,Z),t(e-i+4,n-r*.61,i*2-8,.08*r,o),t(e-i+3,n-r+1,i*.4,r-5,`#ffffff45`)}if(a===0||a===1){let e=a===0;for(let t=0;t<2;t++){let n=204+t*70;for(let r=0;r<17;r++){if(r>=6&&r<=10)continue;let i=25+r*47,a=e?[Q,`#a58a27`,X][(4*r+t)%3]:[`#8b4526`,Y,`#cfa563`][r%4%3];h(i,n,33+Math.floor(o()*22),17,a,e?Sn:`#703323`)}p(n)}m(400,165,208,57,d[a],e?Q:u),t(273,201,257,77,l);for(let i=0;i<4;i++){let a=313+i*59,o=241+i%2*12;e||(r(a+20,o-19,10,Z),r(a+20,o-19,6,l)),n(e?`#c6d390`:Z,[a-21,o-33,a+21,o-33,a+17,o-5,a+9,o,a-9,o,a-17,o-5]),t(a-20,o-33,40,5,e?`#506219`:`#784837`),t(a-29,o+2,58,4,`#e5ba91`)}}else if(a===2||a===8){let e=a===8,o=e?[`ざる`,`天ぷら`,`かけ`,`月見`,`冷やし`,`つけ麺`,`山菜`,`とろろ`,`きつね`]:[`あじ`,`しらす`,`特選`,`鯛`,`刺身`,`定食`,`大漁`,`いか`,`まぐろ`];t(56,136,686,66,`#4c372b`);for(let e=0;e<9;e++){let n=62+e*75;t(n,141,68,56,Z),i(o[e],n+34,157,18,Y,60),i(`¥`+(380+e*50),n+34,183,14,X)}for(let n of[13,787])r(n,166,37,X),t(n-27,130,54,9,u),t(n-27,197,54,10,u),i(e?`麺`:`魚`,n,167,39,Z);for(let i=0;i<8;i++){let a=49+100*i;if(n(i%2?Y:X,[a-43,237,a+43,237,a+20,273,a-20,273]),t(a-38,243,76,5,Z),r(a,232,23,`#fdf4ce`),e){for(let e=0;e<4;e++){let t=214+5*e;n(`#c39253`,[a-31,t,a-19,t-6,a+4,t+2,a+21,t-4,a+31,t],4)}r(a-5,210,10,Z),r(a-5,210,6,`#f6a432`),n(u,[a+8,220,a+42,188,a+13,221])}else for(let e=0;e<4;e++){let r=a-33+e*16;n(e%2?`#d75639`:`#f2885e`,[r,219,r+19,217,r+23,234,r+4,235]),t(r+8,221,3,14,`#fcc895`)}n(Q,[a+18,218,a+23,197,a+34,221])}}else if(a===3||a===4){let e=a===4;for(let i=0;i<2;i++){let a=200+i*72;for(let o=0;o<5;o++){let s=12+o*159;t(s,a-36,136,34,e?`#ba7b41`:`#5b3729`);for(let t=0;t<6;t++)r(s+14+t*22,a-46,13,e?`#d97416`:[Z,`#ca6173`,`#668543`][o%3]);for(let t=0;t<6;t++){let o=s+14+t*22,c=e?[`#ffad2c`,`#f4871f`,`#ffca23`][t%3]:[`#ec9d8f`,Z,`#91ac6f`][(t+i)%3];r(o,a-27,13,c),r(o-4,a-31,3,`#fff4b78c`),e&&n(Q,[o,a-37,o+7,a-45,o+16,a-42,o+6,a-37])}t(s,a-16,136,16,e?`#e7b673`:`#841e1e`),t(s+2,a-15,132,3,`#ffddb3`),o%2==0&&m(s+70,a-24,64,21,e?`甘 い`:`手 作 り`,X)}p(a)}}else{for(let e=0;e<3;e++){let r=165+e*53;for(let e=5;e<785;){let i=c();if(a===5){let a=18+o()*13,s=1+Math.floor(o()*3);for(let o=0;o<s;o++){let s=r-9*o;n(i,[e,s-22,e+2*a,s-22,e+a*1.65,s-7,e+a*1.38,s,e+a*.62,s,e+a*.35,s-7]),t(e+2,s-22,2*a-4,3,Z),t(e+8,s-16,2*a-16,3,Y)}e+=2*a+4}else if(a===6){let n=44+o()*34;for(let i=0;i<3;i++){let a=r-14*(i+1);t(e,a,n,12,c()),t(e+n*.45,a,12,12,Z)}e+=n+6}else{let n=24+o()*20,a=6+o()*15;t(e,r-n,a,n,i),t(e+3,r-n+4,2,n-12,Sn),t(e+2,r-9,a-4,5,Z),e+=a+2}}p(r)}m(590,175,138,41,d[a],a===7?l:Y)}p(275);for(let e=0;e<40;e++)t(e*20,311,2,89,`#301e22`);for(let e=0;e<8;e++)t(e*100,0,7,327,`#503325`);n(`#96cbdb2c`,[0,81,204,117,120,278,0,312]),n(`#ffefdc29`,[450,0,559,0,419,287,347,278]),t(0,0,800,400,`#10294417`)}var Tr=[[-13.5,18.5,6.2,5,2,-6],[-22,17.5,6.6,5.2,2,-10],[-31.5,17,6,4.8,1,-12],[-15,28,6.4,5,2,-4],[-24.5,27.5,6.8,5.2,2,-8],[-34.5,26.5,6.2,5,2,-14],[-43.5,27.5,5.8,4.8,1,-18],[-18.5,39.5,6.4,5.2,2,-5],[-29,39,6.8,5.2,2,-12],[-40.5,38.5,6.4,5,2,-16],[-22,52.5,6.6,5.2,2,-8],[-34.5,52,6.4,5,2,-14],[-46.5,51.5,6,4.8,2,-18],[14.5,16.5,6.4,5.2,2,6],[23.5,16.2,6.8,5.4,2,8],[33.5,16.5,6.2,5,2,12],[41.5,17.5,5.6,4.6,1,16],[13.8,26.5,6.6,5.2,2,4],[23,26.8,7,5.4,2,8],[33,27.5,6.4,5,2,12],[15.2,37.5,6.4,5,2,6],[25.2,38.5,6.8,5.2,2,10],[35.8,39,6.2,4.8,2,14],[14,49.5,6.4,5,2,5],[24.8,51,6.6,5.2,2,10],[16.5,62,6.2,5,2,8]],Er=[[`汐見茶屋`,`煎　茶`,Q],[`波音珈琲`,`珈　琲`,Y],[`浜の食堂`,`海鮮丼`,X],[`菓匠　椿`,`和菓子`,`#9e4245`],[`花見庵`,`桜　餅`,`#af514d`],[`海辺青果`,`蜜　柑`,`#b16721`],[`民芸あお`,`陶　器`,Y],[`港の台所`,`しらす`,Q],[`三日月堂`,`団　子`,`#784232`],[`松風軒`,`蕎　麦`,Y],[`あじさい`,`抹　茶`,Q],[`岬書房`,`古　本`,`#85512b`],[`空と雲`,`手拭い`,`#206584`],[`貝の小屋`,`工　芸`,`#98671e`],[`石段茶房`,`甘　味`,`#863448`],[`坂の上`,`御　守`,`#9e3627`]];function Dr(){let e=xn(),t=Array.from({length:8},(t,n)=>e.draw(512,264,e=>wr(e,n))),n=Er.map(([t,,n])=>e.draw(128,448,({rect:e,text:r,circle:i,g:a})=>{e(0,0,400,600,n),e(10,5,380,590,Z),e(30,14,340,571,n),e(36,18,328,564,Z),a.scale(1,.47);let o=t.replace(`　`,``),s=870/o.length;[...o].forEach((e,t)=>r(e,200,80+s*(t+.5),Math.min(238,s*.89),n,250,700,`serif`)),i(200,1095,97,X),r(`海`,200,1095,130,Z)})),r=Er.map(([t,n,r],i)=>e.draw(128,220,({text:e,rect:a,circle:o,path:s})=>{let c=i%3==1||i===8||i===15,l=c?r:Z,u=c?Z:r;if(a(0,0,400,600,l),a(8,12,384,576,u),a(18,20,364,560,l),e(t,200,91,63,u,330),o(200,250,107,u),[0,1,10,14].includes(i)){o(253,248,36,l),o(253,248,23,u),s(l,[134,218,242,218,238,266,221,291,160,291,137,261]),a(125,298,147,12,l);for(let e=0;e<3;e++)s(l,[169+e*19,203,163+e*19,186,171+e*19,173],6)}else if([3,4,5,8].includes(i)){s(l,[145,322,253,183],6);for(let e=0;e<3;e++)o(159+e*42,298-49*e,29,[Sn,`#d37768`,`#49876e`][e])}else[2,7,9].includes(i)?(s(l,[115,227,285,227,267,272,242,292,158,292,132,272]),a(163,294,74,11,l),s(l,[182,216,288,175],6),s(l,[190,219,292,188],5)):e(n[0],200,252,144,l,153,700,`serif`);e(n,200,423,72,u,337),e([6,11,12,15].includes(i)?`営 業 中`:`￥`+(320+i%5*50),200,519,58,c?Sn:X)})),i=[`潮風の旅`,`春のお茶`,`汐見の夕べ`,`島さんぽ`].map((t,n)=>e.draw(256,384,e=>Cn(e,t,[`By the Sea`,`Green Tea`,`Afterglow`,`Island Walk`][n],n%2==0))),a=[Y,X].map((t,n)=>e.draw(512,384,({g:e,rect:r,text:i})=>{e.scale(1,1.5),r(0,0,400,400,`#cee4e9`),r(0,0,400,45,t),i(n?`浜辺のコーヒー`:`潮風サイダー`,200,22,24,Z);for(let e=0;e<3;e++){let t=146+e*113;for(let n=0;n<8;n++){let a=21+47*n,o=[Y,`#cf4141`,`#ee913c`,Q,`#2685ac`][(e*2+n)%5];r(a,t-84,27,64,o),r(a-2,t-87,31,5,`#efeff3`),r(a+3,t-81,3,60,`#fff6`),r(a,t-69,27,24,Z),r(a-2,t-23,31,4,`#829da4`),r(a-6,t-18,39,10,`#fbf7e7`),i(`¥`+(120+10*((e+n)%5)),a+13,t-13,9,Y,35),i([`潮`,`豆`,`橙`,`茶`,`水`][(e*2+n)%5],a+13,t-58,20,o),r(a+3,t-7,21,9,e===2?X:`#206aaf`),r(a+5,t-6,17,2,`#ffffff99`)}r(2,t+6,396,8,`#3d546d`)}})),o=e.draw(192,416,({rect:e,text:t})=>{e(0,0,400,600,`#8e622e`),e(14,9,372,582,Sn),e(33,22,334,556,Y),[...`汐見神社`].forEach((e,n)=>t(e,200,100+n*134,125,Z,185,700,`serif`))}),s=e.draw(196,432,({rect:e,circle:t})=>{e(0,0,400,600,`#424c4e`),e(9,3,382,594,`#798287`);for(let t=0;t<14;t++)e(42,18+t*41,316,27,`#2e3536`),e(42,45+t*41,316,4,`#9da7a9`);for(let e of[27,373])for(let n of[28,572])t(e,n,11,`#4a5149`)},0),c=e.draw(256,300,({rect:e,circle:t,path:n,g:r})=>{r.scale(1,1.5),e(0,0,400,400,`#dbdbcb`),t(200,200,194,`#727d85`),t(200,200,177,`#394858`);for(let e=0;e<6;e++)r.save(),r.translate(200,200),r.rotate(e*Math.PI/3),n(`#758088`,[0,0,-55,-130,-18,-163,33,-90,12,0]),r.restore();t(200,200,48,`#99a0a2`);for(let e=-8;e<=8;e++){let t=Math.sqrt(167**2-(19*e)**2);n(`#b6bec1`,[200-t,200+e*19,200+t,200+e*19],6)}n(`#afb8bb`,[200,30,200,370],8)},0),l=e.draw(512,300,({rect:e,text:t,g:n})=>{e(0,0,400,600,Z),e(14,20,372,560,X),e(19,30,362,540,Z),n.scale(1,2),t(`海岸通り`,200,103,66,Y),t(`SEASIDE  STREET`,200,185,34,Y,325),t(`← 漁港　　 駅 →`,200,239,27,X)},.17);return t.push(e.draw(512,264,e=>wr(e,8))),{draw:e.draw,display:t,signs:n,menus:r,adverts:i,machines:a,plate:o,grate:s,fan:c,paint:l,install:e.install}}function Or(){let e=xn(1024),t=Er.map(([,t,n])=>e.draw(512,128,({rect:e,text:r,g:i,circle:a,path:o})=>{i.scale(.8,5),e(0,0,500,120,n);for(let s=0;s<5;s++){let c=s*100+50;e(c-50,5,100,2,`#ffefc06e`),e(c-50,106,100,5,`#f5e7cbac`),s===0||s===4?(a(c,56,29,Z),a(c,56,26,n),a(c,52,13,Z),o(Z,[c-20,66,c-10,63,c,66,c+10,63,c+19,66],3)):r(t[s-1],c,57,62,Z,79,700,`serif`);let l=i.createLinearGradient(c-50,0,c+50,0);l.addColorStop(0,`#170c2940`),l.addColorStop(.28,`#fff6dd13`),l.addColorStop(.61,`#1b1e2c18`),l.addColorStop(.84,`#ffefd617`),l.addColorStop(1,`#140e2038`),i.fillStyle=l,i.fillRect(c-50,0,100,120),e(c-50,10,100,2,`#0e16274a`);for(let t=-42;t<44;t+=7)e(c+t,112,4,.96,`#ffedd572`)}}));function n(e,n,r,i,a){let o=t[e](...r,i,.68,a,0,5,8),s=o.getAttribute(`uv`),c=new Float32Array(s.count*4),l=s.getX(0);for(let e=0;e<s.count;e++){let t=e%6/5,r=Math.floor(e/6)/8;s.setX(e,l+(2-n+t)*(506/1024)/5),c.set([r,t,Math.sin(a),Math.cos(a)],4*e)}o.setAttribute(`sway`,new I(c,4))}let r={value:0};function i(e){e.uniforms.uWind=r,e.vertexShader=`attribute vec4 sway; uniform float uWind;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
      vec3 transformed=position;
      float phase=.78*position.x+.52*position.z+uWind*1.48;
      float strong=.5+.5*sin(.38*position.z+uWind*.83);
      float fold=sin(sway.y*9.+sway.x*1.9+phase)*.014;
      float reach=sway.x*(.037+.075*strong+.039*sin(phase)+.022*sin(phase*2.2-.9*sway.x))+fold*sway.x;
      transformed.xz+=sway.zw*reach;
      transformed.y+=reach*reach*.79;
    `)}function a(t){let n=e.install(t,`Nakamise • dyed cotton`);n.material.side=2,n.material.onBeforeCompile=i,n.material.roughness=.98;let a=new l({depthPacking:d,side:2});return a.onBeforeCompile=i,n.mesh.customDepthMaterial=a,n.mesh.castShadow=!0,{update(e,t){r.value=e,n.material.emissiveIntensity=.056+.276*(1-t)},dispose(){n.map.dispose(),a.dispose()}}}return{hang:n,install:a}}var kr=Math.PI,Ar=[20.2,25.8,31.4,37.2,43.2,49.2,55.4,61.6],jr=e=>p.clamp((e-12.8)/55.2,0,1);function Mr(e){let t=jr(e);return 1.3-3.2*Math.sin(kr*t)-5.5*t**1.35}var Nr=e=>.6+13*jr(e)**1.25,Pr=e=>Math.atan2(Mr(e-1)-Mr(e+1),2);function Fr(e){let t=e.getObjectByName(`Enoshima_Town_Foundations`);if(!(t instanceof o))throw Error(`缺少町屋地基。`);let n=t.geometry.getAttribute(`position`);return(e,t,r,i,a)=>{let[o,,s]=In(e,0,t,a)(r*.5+.16,0,i*.5+.16),c=-1/0;for(let e=0;e<n.count;e++)Math.abs(o-n.getX(e))<.006&&Math.abs(s-n.getZ(e))<.006&&(c=Math.max(c,n.getY(e)));return c-.1}}function Ir(e,t,n){let r=Dr(),i=Or(),a=Ln(),o=Fr(t),s=kr/2,c=6833201,l=4468519,u=3753556,d=3491674,f=0xf0e5cd,p=mr(a,n),m=0;for(let e=0;e<16;e++){let t=e>>1,f=e%2?1:-1,m=Ar[t],h=Pr(m),g=h+f*s,_=4.6+.5*((t+e%2)%2),v=4.8+.6*Number(t%3==0),y=(t+e%2)%3!=0,b=3.21+v/2+(e===1?.45:0),x=Mr(m)+f*b*Math.cos(h),S=m-f*b*Math.sin(h),C=o(x,S,_,v,g);if(!Number.isFinite(C)||Math.abs(C-Nr(m)-.12)>.002)throw Error(`商店定位异常 `+e);let w=In(x,C,S,g),T=g+kr,E=v*.5,D=(e,t,n,r,i,o,s)=>a.box(w(e,t,E+n),r,i,o,g,s);p.installShop(e,w,E,_,g),br(a,w,g,_,E,e,y),r.display[Cr[e]](...w(0,1.151,E+.066),.799*_,1.91,T);for(let e=-4;e<=4;e++)D(e*.1*_,1.14,.096,.042,1.95,.058,l),D(e*.1*_,.46,.101,.069,.62,.06,c);for(let e of[.225,.81,1.61,2.084])D(0,e,.096,.82*_,.054,.07,c);for(let e=-8;e<=8;e++)D(e*.05*_,1.879,.103,.016,.46,.035,l);for(let t=0;t<4;t++)D((t-1.5)*.2*_,.52,.081,.19*_,.48,.026,e%2?8475197:9660489);for(let e of[-.025,.025])D(e*_,1.08,.145,.024,.29,.036,0xc8a45b);for(let t=-2;t<=2;t++)i.hang(e,t,w(t*.145*_,1.88,E+.287),.128*_,T);r.signs[e](...w(.43*_,y?2.38:1.88,E+.269),.297,1.164,T),r.menus[e](...w(-.36*_,.54,E+.58),.427,.681,T+.18);for(let e of[-1,1])D(e*(.5*_-.055),1.34,.024,.097,2.63,.119,c),D(e*(.41*_+.047),1.23,.045,.104,2.31,.127,l),D(e*(.48*_-.07),1.22,.126,.043,2.37,.048,u);if(D(0,2.38,.059,_,.14,.122,c),y){D(0,2.62,.895,_+.55,.103,.088,d);for(let e of[-.3,-.15,0,.15,.3])D(e*_,3.8,.01-.04*v-.1,.046,1.14,.16,c);for(let e of[3.27,4.12,4.37])D(0,e,.01-.04*v-.1,.64*_,.041,.152,c)}if(e%3!=0||e===0){let t=In(...w(f*(.5*_+.006),0,0),g-f*s),n=g+f*s;r.adverts[e%4](...t(.39,1.52,.028),.936,1.414,n),a.box(t(.39,1.52,.008),1.008,1.48,.032,g-f*s,c),a.box(t(.39,2.28,.065),1.17,.063,.212,g-f*s,d);for(let e=0;e<6;e++)a.box(t(1.12+.12*e,1.36,.021),.045,2.47,.055,g-f*s,c)}if(e%3!=2){let t=f*.31*_;D(t,2.39,.79,.048,.056,1.39,u);for(let e of[.72,1.28])D(t,2.22,e,.028,.34,.034,u);D(t,1.74,1,.103,.86,.652,l);for(let n of[-1,1])r.menus[e](...w(t+n*.057,1.74,E+1),.605,.82,g+n*s);let[i,,a]=w(t,0,E+1);n.addBox(i-.12,i+.12,a-.29,a+.29)}}for(let[e,t,n]of[[23,1,0],[34.2,-1,1],[46.2,1,0]]){let i=Pr(e),o=i+t*.38*kr,c=In(Mr(e)+t*2.97*Math.cos(i),Nr(e),e-t*2.97*Math.sin(i),o);r.machines[n](...c(0,1.31,.422),.88,.89,o+kr),a.box(c(-.29,.68,.412),.29,.21,.046,o,l),a.box(c(-.29,.74,.44),.2,.046,.016,o,8371665),a.box(c(-.31,.63,.44),.16,.023,.015,o,0xd1cec2),a.box(c(-.035,.694,.401),.16,.199,.033,o,5792611),a.rod(c(-.046,.738,.419),c(-.046,.738,.438),.038,0xbac5bb),a.box(c(-.046,.74,.439),.047,.009,.007,o,3487035),a.box(c(-.032,.642,.425),.094,.022,.018,o,0xd36b3b),a.box(c(0,.33,.402),.668,.19,.015,o,2305847),a.box(c(0,.416,.414),.675,.023,.047,o,9936547);for(let e=0;e<4;e++)a.box(c(0,.117+.018*e,.361),.656,.009,.013,o,l);r.adverts[n+1](...c(.21,.657,.402),.295,.389,o+kr);for(let e of[-1,1])r.adverts[(n+1)%4](...c(e*.526,1.04,0),.605,.98,o+e*s)}for(let[e,t,n,i,o]of[[Mr(14.2),14.2,5.4,Pr(14.2),Nr(14.2)],[-4.2,68.4,5.5,.05,13.6]]){let s=In(e,o,t,i);r.plate(...s(0,.89*n,.201),.466,.747,i+kr);let c=s(-2.01,n*.724,0);for(let e=1;e<=20;e++){let t=e/20,r=s(4.02*(t-.5),n*.724-Math.sin(kr*t)*.4,0);a.rod(c,r,.028,0xc0914e),e%3==1&&(a.rod(r,[r[0]+.03,r[1]-.219,r[2]],.038,f),a.rod([r[0]+.03,r[1]-.219,r[2]],[r[0]-.035,r[1]-.365,r[2]-.02],.032,f)),c=r}}for(let e=0;e<44;e++){let t=12.8+55.4*e/44,n=t+55.4/44,i=(t+n)*.5,o=(Mr(t)+Mr(n))*.5,c=Math.atan2(Mr(t)-Mr(n),n-t),d=In(o,Nr(i),i,c);for(let t of[-1,1])if(r.grate(...d(2.37*t,.044,.013),.185,.88,c,-s),e%6==4){let e=2.67*t;a.box(d(e,3,0),.405,.085,.405,c,l),a.box(d(e,3.493,0),.529,.078,.529,c,u),a.box(d(e,3.57,0),.36,.091,.36,c,u),a.box(d(e,3.64,0),.16,.085,.16,c,9202746);for(let t of[-1,1])for(let n of[-1,1])a.box(d(e+.167*t,3.249,.166*n),.03,.49,.03,c,l)}}let h=xr();for(let[e,t,n,i,p,g]of Tr){let _=g*kr/180,v=o(e,t,n,i,_);if(!Number.isFinite(v))continue;let y=In(e,v,t,_),b=i*.5;m++,Sr(a,h,y,_,n,b,p,m);let x=[c,l,7359540,8609090][m%4],S=(e,t,n,r,i,o,s)=>a.box(y(e,t,b+n),r,i,o,_,s);for(let e of[-1,1]){let t=e*n*.21;for(let e of[-1,0,1])S(t+e*.154*n,1.39,.065,.043,1.11,.062,x);for(let e of[.855,1.67,1.91])S(t,e,.062,n*.323,.044,.064,x);S(e*(n*.5-.067),1.31,.04,.128,2.5,.104,x),p===2&&S(e*n*.485,2.55,.056,.073,5.05,.065,u);let r=In(...y(e*n*.5,0,0),_-e*s),i=e*b*.4;a.box(r(i,1.72,.021),1.54,.86,.063,_-e*s,5140602);for(let t of[-1,0,1])a.box(r(i+t*.741,1.72,.051),.05,.882,.054,_-e*s,x);for(let t of[-1,1])a.box(r(i,1.72+t*.43,.063),1.64,.065,.089,_-e*s,x);a.box(r(i,2.25,.169),1.84,.081,.38,_-e*s,d)}if(p===2)for(let e of[-2,-1,0,1,2])S(e*n*.156,3.67,-i*.04-.045,.046,1.117,.059,x);let C=.48*n+.18;r.fan(...y(C+.201,.62,.2*i),.403,.403,_+s),a.rod(y(C,.67,.15*i-.228),y(C,1.39,.15*i-.228),.031,f),a.rod(y(C,1.39,.15*i-.228),y(n*.5,1.39,.15*i-.228),.031,f),p===2&&r.fan(...y(.36*n-.36,2.88,.46*i+.467),.371,.371,_+kr),S(0,1.1,.021,.69,2,.094,x),S(0,1.57,.085,.556,.63,.046,4084567);for(let e of[-2,-1,0,1,2])S(.12*e,1.57,.115,.024,.65,.04,c);S(.249,1.04,.126,.03,.226,.064,0xd5b76c),S(0,2.19,.204,1.15,.09,.475,d),m%4==2&&(S(.477,1.31,.093,.206,.255,.168,0xb33530),S(.477,1.353,.18,.159,.029,.017,3222825)),e===14.5&&r.paint(...y(-2.71,1.64,b+.077),.626,.43,_+kr)}h.dispose(),En(r.draw,a,n);let g=p.build(e),_=a.build(e,`Machiya • sashes, eaves, shop boards and lanterns`),v=r.install(e,`Nakamise • shopfronts`),y=i.install(e);return{homes:m,faces:_.geometry.index.count/3,update(e,t){v.material.emissiveIntensity=.113+.56*(1-t),g(t),y.update(e,t)},dispose(){v.map.dispose(),y.dispose()}}}function Lr(e,t){let n=e.getAttribute(`position`),r=e.getAttribute(`normal`),i=e.index,a=(i?.count??n.count)/3,o=new V;return(e,s,c,l)=>{let u=3*Math.floor((c+t())*a/l),d=i?i.getX(u):u,f=i?i.getX(u+1):u+1,p=i?i.getX(u+2):u+2,m=t(),h=t();m+h>1&&(m=1-m,h=1-h),e.fromBufferAttribute(n,d).multiplyScalar(1-m-h).addScaledVector(o.fromBufferAttribute(n,f),m).addScaledVector(o.fromBufferAttribute(n,p),h),s.fromBufferAttribute(r,d).multiplyScalar(1-m-h).addScaledVector(o.fromBufferAttribute(r,f),m).addScaledVector(o.fromBufferAttribute(r,p),h).normalize()}}function Rr(e,t){let n=t===`sakura`,r=t===`grass`,i=new f({map:e,side:2,alphaTest:n?.32:.34}),a={value:0},o={value:1},s={value:1};return i.customProgramCacheKey=()=>`coastalPlant-`+t,i.onBeforeCompile=e=>{e.uniforms.uTime=a,e.uniforms.uReach=o,e.uniforms.uLight=s,e.vertexShader=`uniform float uTime; uniform float uReach;
`+e.vertexShader.replace(`#include <project_vertex>`,`
      vec3 anchor=instanceMatrix[3].xyz;
      float d=length(anchor-cameraPosition);
      float fade=(1.-smoothstep(uReach*.61,uReach,d))*smoothstep(.22,.76,d);
      float wave=sin(anchor.x*.78+anchor.z*.52+uTime*1.48)+.46*sin(anchor.x*1.63-anchor.z*.33+uTime*2.36);
      float ripple=sin(uTime*4.24+anchor.z*5.3+anchor.y*4.);
      float weight=fade*${r?`uv.y`:`(.42+.58*uv.y)`};
      float gust=(wave*.023+ripple*.007)*${r?`1.22*weight`:`smoothstep(.35,3.,anchor.y)`};
      float flutter=weight*(.009*wave+.008*ripple);
      vec4 plantPosition=instanceMatrix*vec4(transformed*fade,1.);
      plantPosition.xyz+=vec3(gust+flutter,.31*gust-.57*flutter,.48*gust+.37*flutter);
      vec4 mvPosition=modelViewMatrix*plantPosition;
      gl_Position=projectionMatrix*mvPosition;
    `).replace(`#include <worldpos_vertex>`,`vec4 worldPosition=modelMatrix*plantPosition;`),n&&(e.vertexShader=e.vertexShader.replace(`#include <uv_vertex>`,`
      #include <uv_vertex>
      float tile=mod(float(gl_InstanceID),4.);
      vMapUv=.5*(vMapUv+vec2(mod(tile,2.),floor(tile*.5)));
    `)),e.fragmentShader=`uniform float uLight;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`
      outgoingLight+=diffuseColor.rgb*(.022+uLight*${n?`.185`:`.152`});
      #if NUM_DIR_LIGHTS > 0
        vec3 sunRay=directionalLights[0].direction;
        float through=max(0.,-dot(normal,sunRay));
        float scatter=max(0.,-dot(normalize(vViewPosition),sunRay));
        vec3 tint=${n?`vec3(1.,.74,.71)`:`vec3(1.,.93,.44)`};
        outgoingLight+=tint*diffuseColor.rgb*directionalLights[0].color*uLight*
          (.045*through+.125*scatter*scatter*(.25+.75*through));
      #endif
      #include <opaque_fragment>`)},{mat:i,wind:a,range:o,light:s}}var zr=2*Math.PI;function Br(e){let t=document.createElement(`canvas`);t.width=t.height=256;let n=t.getContext(`2d`),r=gn(e===`grass`?2003:3608);if(n.fillStyle=`#72894e03`,n.fillRect(0,0,256,256),e===`grass`)for(let e=0;e<64;e++){let t=48+r()*160,i=t+(r()-.5)*79+(t-128)*.21,a=17+r()*159,o=(i-t)*.71+9,s=n.createLinearGradient(t,237,i,a);s.addColorStop(0,`#596448`),s.addColorStop(.7,r()>.75?`#d5e5ae`:`#a5bc8b`),s.addColorStop(1,`#fffadb`),n.fillStyle=s,n.beginPath(),n.moveTo(t,263),n.quadraticCurveTo(t+o*.3,137,i,a),n.quadraticCurveTo(t+o*.26,142,t-4-r()*6,263),n.fill(),e%15==0&&(n.fillStyle=`#f1e3ac`,n.beginPath(),n.ellipse(i,a+7,2.1,12,.15*Math.sin(e),0,zr),n.fill())}else{let t=e===`branches`,i=(e,i,a)=>{let o=(t?8:13)+r()*(t?13:17);n.save(),n.translate(e,i),n.rotate(a);let s=n.createLinearGradient(-6,0,o,0);s.addColorStop(0,`#77955b`),s.addColorStop(.58,`#e0edcb`),s.addColorStop(1,r()>.5?`#ffffb9`:`#d7e9b0`),n.fillStyle=s,n.beginPath(),n.moveTo(-2,0),n.quadraticCurveTo(o*.43,-o*.62,o,0),n.quadraticCurveTo(o*.4,o*.48,-2,0),n.fill(),n.fillStyle=`rgba(67,107,62,.26)`,n.beginPath(),n.moveTo(-2,0),n.quadraticCurveTo(o*.43,-o*.62,o,0),n.fill(),n.strokeStyle=`rgba(76,106,59,.6)`,n.lineWidth=.65,n.beginPath(),n.moveTo(0,0),n.lineTo(o*.86,0),n.stroke(),n.restore()},a=t?9:5;for(let e=0;e<a;e++){let o=zr*(e+.6*r())/a,s=(r()-.5)*.18,c=t?10:8,l=(64+r()*36)/c,u=124+8*r(),d=124+8*r();for(let e=0;e<c;e++){o+=s+(r()-.5)*.32,n.strokeStyle=e<4?`#867451`:`#b3b568`,n.lineWidth=2.7-e*.2,n.beginPath(),n.moveTo(u,d),u+=l*Math.cos(o),d+=l*Math.sin(o),n.lineTo(u,d),n.stroke();let a=e%2?1:-1;if(i(u,d,o+a*(.56+r()*.95)),t&&(e===3||e===7)){let e=o-a*.84,t=u+26*Math.cos(e),r=d+26*Math.sin(e);n.beginPath(),n.moveTo(u,d),n.lineTo(t,r),n.stroke(),i((u+t)*.5,(d+r)*.5,e-a),i(t,r,e+a*.75),i(t,r,e-.24*a)}}i(u,d,o)}}let i=new M(t);return i.colorSpace=_,i.anisotropy=2,i.name=`Coast • `+e,i}function Vr(e,t,n){let r=e===`grass`,i=Br(e),{mat:a,wind:o,range:s,light:c}=Rr(i,e),l=new C(1,1);r&&l.translate(0,.46,0);let u=r?de([l,l.clone().rotateY(Math.PI*.5)]):l,d=new h(u,a,t);d.receiveShadow=!0,d.name=`Woodland • `+e,n.add(d);let f=0,p=e===`grass`?29:e===`sprigs`?36:126;return{add(e,n){f>=t||(e.updateMatrix(),d.setMatrixAt(f,e.matrix),d.setColorAt(f++,n))},finish(){return d.count=f,d.computeBoundingSphere(),d.boundingSphere&&(d.boundingSphere.radius+=.24),f},update(e,t,n,r){o.value=e,c.value=t,s.value=p*(r===`low`?.62:r===`medium`?.83:1),d.visible=n.y<s.value+29},dispose:()=>i.dispose()}}function Hr(e,t,r){let i=gn(37349),a=[Vr(`branches`,17800,e),Vr(`sprigs`,32800,e),Vr(`grass`,21e3,e)],s=new n,c=new V,l=new V(0,0,1),u=new L;for(let[e,n,d]of[[`Enoshima_Woods_PineDark`,3899737,5230],[`Enoshima_Woods_CamphorLit`,6661971,4600],[`Enoshima_Woods_SunOlive`,8828771,4340],[`Enoshima_Shrubs`,7121232,3480]]){let f=t.getObjectByName(e);if(!(f instanceof o))continue;let p=e.endsWith(`Shrubs`),m=Lr(f.geometry,i),h=[];if(!p){let n=e.endsWith(`PineDark`)?0:e.endsWith(`CamphorLit`)?2:4;for(let e=n;e<n+2;e++){let n=t.getObjectByName(`Enoshima_Woods_Top_`+e);n instanceof o&&h.push(Lr(n.geometry,i))}}for(let e=0;e<2;e++){let t=Math.ceil(d*(e===0?1:1.84)),o=h.length?Math.floor(t*(e===0?.22:.12)/h.length):0,f=t-o*h.length;for(let d=0;d<t;d++){d<f?m(s.position,c,d,f):h[Math.floor((d-f)/o)](s.position,c,(d-f)%o,o);let t=c.y*.5+.5,g=s.position.y-r.height(s.position.x,s.position.z);if(!p&&g<2.11)continue;let _=!p&&g<2.5,v=(e===0?.77+i()*1.18:.31+i()*.46)*(p?.49:_?.36:1);s.position.addScaledVector(c,(p?.056:_?.07:.224)*(.22+.78*i())),c.x+=i()*.9-.45,c.y+=i()*.75-.28,c.z+=i()*.86-.43,s.quaternion.setFromUnitVectors(l,c.normalize()),s.rotateZ(i()*zr),s.scale.set(v,v*(.58+i()*.59),v);let y=.5+.5*Math.sin(s.position.x*1.51+s.position.y*2.4+s.position.z*.89);u.setHex(n).multiplyScalar((.72+i()*.39)*(.71+.65*t)),u.r*=.85+.52*y,u.b*=1.14-.31*y,a[e].add(s,u)}}}let d=t.getObjectByName(`Enoshima_Terrain`);if(d instanceof o){let e=d.geometry.getAttribute(`position`),t=d.geometry.index,n=new V,o=new V,c=new V,l=new V,f=[7447653,8435048,9025129,6724953,0xa7bf68];for(let d=0;d<t.count;d+=3){n.fromBufferAttribute(e,t.getX(d)),o.fromBufferAttribute(e,t.getX(d+1)).sub(n),c.fromBufferAttribute(e,t.getX(d+2)).sub(n);let p=Math.abs(o.x*c.z-c.x*o.z)*.5,m=Math.floor(p*2.41+i());for(let e=0;e<m;e++){let e=i(),t=i();e+t>1&&(e=1-e,t=1-t),l.copy(n).addScaledVector(o,e).addScaledVector(c,t);let{x:d,y:p,z:m}=l;if(p<.22||m<13&&d>-16&&d<16||m<69&&Math.abs(d-Mr(m))<3.32||Math.abs(r.height(d,m)-p)>.008||!Number.isFinite(r.stand(d,m)))continue;let h=Math.sin(d*1.82+m*.47)+Math.sin(m*.82-d*.79);if(h<-.68)continue;let g=(.22+.33*i())*(1+h*.26);s.position.set(d,p-.014,m),s.scale.set(g*1.74,g*.5,g*1.74),s.rotation.set(.07*h,i()*zr,(i()-.5)*.21),u.setHex(f[Math.floor(i()*f.length)]).multiplyScalar(.81+i()*.33),Tn(d,m)||a[2].add(s,u)}}}return{counts:a.map(e=>e.finish()),update(e,t,n,r){for(let i of a)i.update(e,t,n,r)},dispose(){a.forEach(e=>e.dispose())}}}function Ur(){let e=document.createElement(`canvas`);e.width=e.height=768;let t=e.getContext(`2d`),n=gn(330);t.fillStyle=`rgba(250,192,219,0.008)`,t.fillRect(0,0,768,768),t.lineCap=`round`;function r(e,n,r,i,a,o){t.fillStyle=o,t.beginPath(),t.ellipse(e,n,r,i,a,0,2*Math.PI),t.fill()}function i(e){t.save(),t.translate(e%2*384,Math.floor(e/2)*384);let i=[[113,78,47],[175,134,42],[308,158,31],[83,184,43],[160,236,49],[253,237,52],[194,323,35],[283,74,34],[225,103,45],[67,276,28],[295,306,33],[177,49,25]].filter((t,r)=>e===0||(r+e)%5!=0&&n()>.11).map(([e,t,r])=>[e+n()*23-11,t+n()*23-11,r*(.78+n()*.29)]);for(let[a,o]of i){t.strokeStyle=`#885748`,t.lineWidth=2.9,t.beginPath(),t.moveTo(170,300),t.quadraticCurveTo(160+e*16,188,a,o),t.stroke();let i=a<188?-1:1;n()>.42&&r(a+i*21,o+22,24,8,i*.68,n()>.5?`#af8851`:`#899855`),n()<.73&&(t.strokeStyle=`#b2726a`,t.lineWidth=2.4,t.beginPath(),t.moveTo(a,o),t.lineTo(a+i*35,o-25),t.stroke(),r(a+i*35,o-25,8,13,i*.53,`#df698a`),r(a+i*38,o-31,6,9,i*.53,`#ffc2cd`))}for(let[e,a,o]of i){t.save(),t.translate(e,a),t.rotate(n()*Math.PI),t.scale(.79+.21*n(),1);for(let e=0;e<5;e++){t.rotate(Math.PI*.4);let e=t.createLinearGradient(0,0,0,-o);e.addColorStop(0,`#ce557c`),e.addColorStop(.28,`#f6abc2`),e.addColorStop(.88,n()>.5?`#fff8f4`:`#ffe7f0`),e.addColorStop(1,`#ffffff`),t.beginPath(),t.moveTo(0,2),t.bezierCurveTo(-o*.74,-o*.42,-o*.44,-o*1.17,-o*.1,-o),t.lineTo(0,-o*.85),t.lineTo(o*.1,-o),t.bezierCurveTo(o*.6,-o*1.1,o*.55,-o*.36,0,2),t.fillStyle=e,t.fill()}for(let e=0;e<11;e++){t.rotate(.57119);let e=o*(.13+n()*.25);t.lineWidth=1.25,t.strokeStyle=`#fff4da`,t.beginPath(),t.moveTo(0,0),t.lineTo(e,1),t.stroke(),r(e,1,1.95,1.95,0,`#ffbf62`)}t.restore()}t.restore()}for(let e=0;e<4;e++)i(e);let a=new M(e);return a.colorSpace=_,a.anisotropy=4,a.name=`Yoshino • petal spray`,a}function Wr(e){let t=Ur(),{mat:r,wind:i,range:a,light:s}=Rr(t,`sakura`),c=gn(343),l=new n,u=new L,d=new V(0,0,1),f=new V,p=[[`Sakura_FG_Blossoms_Shadow`,2150,0xffb5cf],[`Sakura_FG_Blossoms_Mid`,2860,0xffd9e6],[`Sakura_FG_Blossoms_Highlight`,2480,0xfffcf5],[`Sakura_FG_Canopy_Core`,1440,0xffc6dc],[`Sakura_BG_FloretCards`,3340,0xffdbee],[`Sakura_BG_Blossoms`,950,0xffd5e6],[`Enoshima_AccentSakura_Blossoms`,6100,0xffcee4],[`Enoshima_AccentSakura_Core`,2600,0xffdaea]],m=new h(new C(1,1),r,p.reduce((e,t)=>e+t[1],0)),g=0;for(let[t,n,r]of p){let i=e.getObjectByName(t);if(!(i instanceof o))continue;let a=Lr(i.geometry,c),s=t.endsWith(`Core`)||t===`Sakura_BG_Blossoms`;for(let e=0;e<n;e++){a(l.position,f,e,n);let i=Math.max(0,f.y),o=c();l.position.addScaledVector(f,(s?.045:.012)+o*o*.132),f.x+=c()-.5,f.y+=c()*.98-.44,f.z+=c()-.46,l.quaternion.setFromUnitVectors(d,f.normalize()),l.rotateZ(c()*6.2832);let p=(t.includes(`FG`)?.168:.239)+c()*.142+(s?.042:0);l.scale.set(p,p*(.81+c()*.28),p),l.updateMatrix(),m.setMatrixAt(g,l.matrix),m.setColorAt(g++,u.set(r).multiplyScalar(.82+.16*i+c()*.23))}}return m.count=g,m.computeBoundingSphere(),m.boundingSphere.radius+=.3,m.name=`Sakura • blossom detail`,m.receiveShadow=!0,{map:t,cards:m,wind:i,range:a,light:s}}function Gr(){let e=new U,t=[[-.03,-.62],[-.29,-.29],[-.39,.14],[-.3,.44],[-.105,.53],[0,.38],[.15,.51],[.33,.33],[.35,-.03],[.22,-.36]],n=[0,0,0],r=[];for(let e=0;e<t.length;e++){let[i,a]=t[e];n.push(i,.053+i*i*.48,a),r.push(0,1+e,(e+1)%t.length+1)}return e.setAttribute(`position`,new W(n,3)),e.setIndex(r),e.computeVertexNormals(),e}function Kr(e){let t=gn(97),r=new n,a=new L,o=new f({side:2,emissive:0xffc9dc}),s=Gr(),c=s.clone(),l=new h(s,o,1370);l.name=`Petals • drifts against the curb`,l.receiveShadow=!0;let u=[[7.5,3.27],[7.17,2.46],[5.64,3.3],[2.98,3.44],[1.9,2.06],[4.9,1.58],[8.51,3.32],[3.2,.85],[6.25,2.6],[-1.45,3.12],[7.3,2.85]],d=()=>a.set([0xffb5d2,0xfca1b8,0xffdbec,0xffdae9,0xea7ca5,0xffefef][Math.floor(t()*6)]);for(let e=0;e<l.count;e++){let[n,i]=u[e%u.length],a=t()*6.283,o=t()**1.85,s=n+Math.sin(a)*o*3.12,c=Math.min(3.65,Math.max(.055,i+Math.cos(a)*o*1.41));r.position.set(s,(c>.275&&c<.57?.609:.6015)+t()*.0023,c),r.scale.setScalar(.021+t()*.032),r.rotation.set(t()*.14,t()*Math.PI*2,t()*.08),r.updateMatrix(),l.setMatrixAt(e,r.matrix),l.setColorAt(e,d().multiplyScalar(.78+t()*.24))}let p=o.clone(),m=new h(c,p,372);m.name=`Petals • coastal current`;let g=new Float32Array(1488);for(let e=0;e<372;e++){let n=e%6==1,i=e%7==0,a=n?-14+t()*6:2.2+t()*7.5;r.position.set(a,3.84+t()*2.22-.24*Math.max(a-6,0),n?11.4+t():2.36+t()*.84),r.scale.setScalar(.024+t()*.036),r.rotation.set(0,0,0),r.updateMatrix(),m.setMatrixAt(e,r.matrix),m.setColorAt(e,d()),g.set([t(),.084+t()*.082,1.74+t()*5.7,i?5.6+t()*4.4:.28+t()*2.07],e*4)}return c.setAttribute(`phase`,new i(g,4)),p.onBeforeCompile=t=>{t.uniforms.uSeconds=e,t.vertexShader=`uniform float uSeconds;
      attribute vec4 phase;
      mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    `+t.vertexShader.replace(`#include <beginnormal_vertex>`,`
      #include <beginnormal_vertex>
      float k=phase.z*8.+uSeconds;
      mat2 yaw=turn(k*2.7),roll=turn(.5+k*.72),pitch=turn(k*.43);
      objectNormal.xz=yaw*objectNormal.xz;
      objectNormal.xy=roll*objectNormal.xy;
      objectNormal.yz=pitch*objectNormal.yz;
    `).replace(`#include <project_vertex>`,`
      float t=fract(uSeconds*phase.y+phase.x);
      float coast=step(4.,phase.w);
      float floorY=mix(.61,.042,coast);
      vec3 origin=instanceMatrix[3].xyz;
      vec3 p=origin;
      p.x-=phase.z*t+.45*sin(k*1.28+t*6.)+.21*cos(t*15.+k*.7);
      p.z-=phase.w*t+.17*sin(2.*k+t*6.);
      p.y=mix(origin.y,floorY,t)+(.17*sin(t*19.+k)+.17)*t*(1.-t)*3.;
      float ai=smoothstep(.0,.063,t)*(1.-smoothstep(.93,1.,t));
      transformed.xz=yaw*transformed.xz;
      transformed.xy=roll*transformed.xy;
      transformed.yz=pitch*transformed.yz;
      ai*=smoothstep(.23,.94,distance(cameraPosition,p));
      vec4 petalPosition=vec4(p+transformed*instanceMatrix[0][0]*ai,1.);
      vec4 mvPosition=modelViewMatrix*petalPosition;
      gl_Position=projectionMatrix*mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition=modelMatrix*petalPosition;`)},m.boundingSphere=new pe(new V(-5,3,2),26),m.receiveShadow=!0,{petals:m,fallen:l,mat:o,windMat:p}}function qr(e,t){let n={value:0},{map:r,cards:i,wind:a,range:o,light:s}=Wr(t),{petals:c,fallen:l,mat:u,windMat:d}=Kr(n);return e.add(i,c,l),{update(e,t,r,f){n.value=a.value=e,s.value=t,o.value=f===`low`?33:f===`medium`?47:59;let p=Math.hypot(r.x-1,r.y-3,r.z-5);i.visible=p<125+o.value,c.visible=l.visible=p<85,c.count=f===`low`?180:f===`medium`?286:372,u.emissiveIntensity=.025+.065*t,d.emissiveIntensity=.04+.33*t},dispose:()=>r.dispose()}}var $=new URLSearchParams(location.search),Jr=$.has(`qa`),Yr=document.querySelector(`#load`),Xr=Yr.querySelector(`progress`),Zr=Yr.querySelector(`small`),Qr=document.querySelector(`#world`),$r=Yr.querySelector(`button`),ei=(e,t)=>$.has(e)&&Number.isFinite(Number($.get(e)))?Number($.get(e)):t,ti=Yr.querySelector(`b`),ni=Yr.querySelector(`.detail`),ri=!1;function ii(e){ri=!0,ti.hidden=ni.hidden=!0,Yr.hidden=!1,console.error(e),Xr.hidden=!0,Zr.textContent=`无法打开场景。`+(e instanceof Error?e.message:String(e)),$r.hidden=!1,$r.onclick=()=>location.reload()}function ai(e,t,n=``){if(ri)return;let r=Math.max(Xr.value,Math.floor(e));Xr.value!==r&&(Xr.value=r,ti.textContent=r+`%`),Zr.textContent!==t&&(Zr.textContent=t),ni.textContent!==n&&(ni.textContent=n)}var oi=()=>new Promise(e=>requestAnimationFrame(()=>e())),si=[`high`,`medium`,`low`];async function ci(){let t=document.createElement(`canvas`);t.setAttribute(`aria-label`,`海边终着站实时场景`),t.tabIndex=0;let n=$.has(`still`),r=t.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`,preserveDrawingBuffer:n});if(!r||!r.getExtension(`EXT_color_buffer_float`))throw Error(`此浏览器需开启 WebGL 2 与浮点颜色缓冲。`);let i=new se({canvas:t,context:r,antialias:!1,preserveDrawingBuffer:n});i.info.autoReset=!1,t.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),ii(Error(`图形设备连接中断，可重新加载。`))}),Qr.appendChild(t);let a=new e,o=new c(50,Qr.clientWidth/Qr.clientHeight,.058,1550),s=si.find(e=>e===$.get(`quality`))||`high`,l=si.find(e=>e===$.get(`reflection`))||s,u=p.clamp(ei(`hour`,15),0,24),d=Math.max(0,ye.findIndex(e=>e.id===$.get(`view`))),f=ei(`time`,5),m=ei(`train`,5),h=`view`,g=n,_=Jr&&$.get(`ui`)!==`1`,v=matchMedia(`(prefers-reduced-motion: reduce)`),y=!Jr&&v.matches,b=!1,x=!1,S=-1,C=``,w=-1,T,E,D=new AbortController,O=!Jr&&!$.has(`scale`),k=1,A=ye[d].fov,j=0,ee=!1,M=!1,te=0,ne=0,N=0,P=0,re=0;be(o,ye[d]),ai(5,`正在下载场景资源…`,`正在连接…`);let ie=new WeakMap,ae=!(Jr&&$.get(`ao`)===`0`),F={"ocean.glb":0xe62e44,"hall.glb":1340836,"harbour.glb":2005252,"shiokaze.glb":1974616,"occlusion.bin":886067};ae||delete F[`occlusion.bin`];let I={},oe=new Set;function L(e,t,n,r=!1){n>0&&(F[e]=n),I[e]=t,r&&oe.add(e);let i=e=>Object.values(e).reduce((e,t)=>e+t,0),a=i(I),o=i(F);oe.size===Object.keys(F).length?ai(81,`正在解析模型…`,`校验岛屿与光影数据`):ai(5+74*Math.min(1,a/o),`正在下载场景资源…`,(a/1e6).toFixed(1)+` / `+(o/1e6).toFixed(1)+` MB`)}function R(e,t){return t(t=>L(e,t.loaded,t.total)).then(t=>(L(e,I[e]||F[e],F[e],!0),t))}let[z,ce,le,ue]=await Promise.all([Ve(L,ae?ie:void 0),R(`harbour.glb`,er),R(`hall.glb`,nr),R(`shiokaze.glb`,Hn)]);ai(84,`铺设站台和街道…`,`正在组装小镇与电车`),await oi();let de=ur(z);sr(z);let B=cn(z),fe=dn(z,B),V=fr(z),H=Jt(o,t,z);fn(a,H);let pe=pr(z,fe.trees,H.height,B.clearance),U=ve(o),me=tn(),he=Ir(a,z,H);pn(z);let W=gt(i,a,o,z);W.setCompact($.get(`hdr`)===`compact`);let ge=tr(a,ce),_e=Wn(a,z),Se=qn(a),Ce=Jn(a),we=Qn(a),Te=Yn(a,z),Ee=qr(a,z),G=Hr(a,z,H),De=Pn(a,z,ie,de),K=ar(a,le,De.mat.noise),Oe=Un(De.rail.root,ue,De.mat.noise);ai(89,`调校海面与光线…`,`正在准备天空与水面`),await oi(),He(z),z.clear();function ke(){let e=Qr.clientWidth,n=Qr.clientHeight;if(ee=!e||!n)return;let r=s===`high`?2560:s===`medium`?2048:1600,a=($.has(`scale`)?p.clamp(ei(`scale`,1),.4,3):Math.min(window.devicePixelRatio,r/Math.max(e,n)))*k;o.aspect=e/n,xe(o,A),i.setPixelRatio(a),i.setSize(e,n),W.resize(t.width,t.height)}function Ae(e,t=e){s=e,l=t,W.setQuality(e),W.setReflection(t),k=1,ke()}function Me(e){y=e,me.setEnabled(b&&!y),j=0}function Ne(e){H.leave(),h=`view`,d=Math.max(0,ye.indexOf(e)),A=e.fov,be(o,e),W.markShadowsDirty()}function Pe(e=!1,n=!0){if(U.reset(),!e&&h!==`walk`&&h!==`fly`){let e=[2,3,4,5,7].includes(d)?ye[d]:ye[7];H.teleport(...e.eye,...e.aim)}h=e?`fly`:`walk`,A=e?58:76,xe(o,A),t.focus(),H.enter(e,n),_=!0,Me(!1)}let Ie=()=>o.getWorldDirection(o.position.clone()).toArray();function q(){return{mode:h,seated:H.seated,crouched:H.crouched,pose:{...U.pose},stopped:y,railRunning:_,sceneName:C,shot:w,eye:o.position.toArray(),direction:Ie(),quaternion:o.quaternion.toArray(),fov:o.fov,elapsed:f,railTime:m,train:Fe(m),boarded:H.boarded,hallOpen:De.doors.open,audio:me.audible,firstLoad:re,baked:ae,hour:u,crates:_e,homes:he.homes,foliage:G.counts,grove:fe.trees.length,shoreRocks:V,treeTops:pe,seed:hn,fps:P,settings:W.getSettings(),adaptive:O,scale:k,dpr:devicePixelRatio,render:{...i.info.render},memory:{...i.info.memory},programs:i.info.programs?.length}}function Le(e=0){H.leave(),h=`film`,_=!0,m=e+5,w=-1,Me(!1)}function ze(){let e=Fe(m);T?.update({index:d,mode:h,seated:H.seated,crouched:H.crouched,hour:u,sound:b,stopped:y,running:_,train:e,riding:H.boarded,sceneName:C,stats:x,fps:P,width:t.width,height:t.height,calls:i.info.render.calls,quality:s,reflection:l,auto:O,compact:W.compact}),S=performance.now()}function Ue(e){u=p.clamp(e,0,24),J(0),ze()}function We(e){Ne(ye[p.euclideanModulo(e,ye.length)]),J(0),ze()}function Ge(e){switch(e){case`home`:case`exit`:m=5,_=!1,We(0);return;case`previous`:We(d-1);return;case`next`:We(d+1);return;case`seat`:if(h!==`walk`||!H.seat()){T?.notify(`请走到车厢内的长椅旁，再按 F`);return}U.reset(),T?.notify(H.seated?`已入座 · F 起身`:`已起身`);break;case`crouch`:if(h===`view`&&Pe(!1),h!==`walk`||H.seated)return;H.crouch(),T?.notify(H.crouched?`已下蹲 · X 站起`:`已站起`,1200);break;case`walk`:Pe(!1);break;case`fly`:Pe(h!==`fly`);break;case`film`:if(h===`film`){Ge(`exit`);return}Le(),t.focus();break;case`motion`:Me(!y),T?.notify(y?`已暂停　·　空格继续`:`继续播放`,1400);break;case`train`:_=!0,Me(!1);break;case`sound`:b=!b,b&&y&&Me(!1),me.setEnabled(b),T?.notify(b?`已开启环境声`:`已关闭环境声`,1300);break;case`stats`:x=!x;break;case`day`:Ue([6.25,15,17.45,20.5].find(e=>e>u+.025)??6.25);return;case`photo`:J(0),t.toBlob(e=>{if(!e){T?.notify(`截图没有生成，请重试`);return}let n=document.createElement(`a`);n.download=`OceanTerminus-`+ye[d].id+`-`+Date.now()+`.png`,n.href=URL.createObjectURL(e),n.click(),setTimeout(()=>URL.revokeObjectURL(n.href),5e3),T?.notify(`已保存 `+t.width+` × `+t.height+` 无界面截图`)});return}J(0),ze()}function J(e){if(h===`film`){let e=Be(o,m-5);e.index!==w&&W.markShadowsDirty(),C=e.name,w=e.index}E?.(f);let t=Fe(m);De.rail.update(t),De.doors.update(o.position,h===`walk`||h===`film`&&C===`候车厅`,H.setHall)&&W.markShadowsDirty();let n=h===`walk`,r=H.update(e,t.x,t.door);n&&U.apply(e,r,v.matches,H.crouched,H.seated,H.boarded?t.speed:0),me.update(e,o,t.x,t.speed,t.door,n?U.pose.contact:0),W.setTime(u),ge(f),Se(f),Ce(f,W.daylight),we.update(u,W.daylight),K.update(u),Te.update(u,W.daylight),Oe.update(W.daylight,t,e,o.position,f,v.matches,u),Math.abs(t.speed)>.1&&Math.abs(o.position.x-t.x)<19&&W.markShadowsDirty(),he.update(f,W.daylight),Ee.update(f,W.daylight,o.position,s),G.update(f,W.daylight,o.position,s),De.mat.update(f,W.daylight,t.door),W.update(f,e),i.info.reset();try{W.render(n,e,v.matches)}finally{n&&U.restore()}}function Ke(e,t=ei(`time`,5),n=ei(`train`,t)){g=!0,f=t,m=n;let r=ye.find(t=>t.id===e)||ye[0];return Ne(r),J(0),{view:r,...q()}}let qe=0,Je=0;function Ye(){if(!O||y||g||document.hidden)return;qe=P<43?qe+1:0,Je=P>57?Je+1:0;let e=qe>=3?Math.max(.66,k-.1):Je>=10?Math.min(1,k+.045):k;e!==k&&(k=e,Je=qe=0,ke())}function Xe(e){if(te=requestAnimationFrame(Xe),M||Yr.hidden===!1||document.hidden||ee||g||y){j=0;return}let t=j?e-j:0,n=Math.min(.1,t*.001);j=e,f+=n,_&&(m+=n),t>0&&(ne++,N+=t),N>=850&&(P=1e3*ne/N,ne=N=0,Ye()),J(n),e-S>240&&ze()}function Ze(){M||(M=!0,cancelAnimationFrame(te),$e.disconnect(),D.abort(),T?.dispose(),H.dispose(),me.dispose(),W.dispose(),De.mat.dispose(),Ee.dispose(),K.dispose(),Oe.dispose(),we.dispose(),Te.dispose(),he.dispose(),G.dispose(),He(a),i.dispose(),t.remove())}Ae(s,l),ai(93,`正在编译材质…`,`首次进入可能需要几秒`);let Qe=!Jr||$.get(`warmup`)!==`0`;Qe&&await W.warmup();let $e=new ResizeObserver(()=>{ke(),(g||y)&&(J(0),ze())});$e.observe(Qr),Jr&&$.get(`ui`)!==`1`||(T=je(t,{action:Ge,choose:We,time:Ue,quality(e){Ae(e),J(0),ze()},water(e){l=e,W.setReflection(e),J(0),ze()},auto(e){O=e,k=1,ke(),J(0),ze()},canPack:W.canPack,compact(e){W.setCompact(e),J(0),ze()}},$.get(`ui`)===`0`)),v.addEventListener(`change`,e=>{e.matches&&(Me(!0),ze())},{signal:D.signal}),$.has(`film`)&&!y?Le():$.has(`ride`)?(m=ei(`train`,36),Pe(!1,!1),H.startRide(Fe(m).x)):$.has(`bodycam`)&&Pe(!1,!1),ai(97,`正在渲染首帧…`,`即将抵达海边终着站`),await oi();let et=[];Qe&&a.traverse(e=>{let t=e;t.isMesh&&t.castShadow&&t.frustumCulled&&(et.push(t),t.frustumCulled=!1)});try{J(0)}finally{for(let e of et)e.frustumCulled=!0}await oi(),ri||(ai(100,`已抵达海边终着站`,`场景加载完成`),await oi(),ri||(re=performance.now(),ze(),Yr.hidden=!0,window.addEventListener(`pagehide`,e=>{e.persisted||Ze()}),Jr&&Object.assign(window,{ocean:{ready:!0,views:ye,read:q,shoot:Ke,explore:Pe,select:Ne,applyQuality:Ae,dispose:Ze,action:Ge,film:Re,programList:()=>i.info.programs?.map(e=>[e.id,e.name,e.cacheKey.slice(0,76),e.cacheKey.slice(-86)]),fixture:e=>{E=e},filmAt:(e,t=u)=>(g=!0,u=t,Le(e),f=e+5,J(0),q()),pose:(e,t,n,r,i,a,s=64)=>{o.position.set(e,t,n),o.lookAt(e+r,t+i,n+a),A=s,xe(o,s)},pause:(e=!0)=>{g=e,j=0},seek:(e,t=e)=>{f=e,m=t,W.markShadowsDirty(),J(0)},teleport:e=>{U.reset(),H.teleport(...e.eye,...e.aim),A=e.fov,xe(o,e.fov),J(0)},step:e=>(f+=e,m+=e,J(e),q()),setTime:e=>{u=e,J(0)},sound:me.setEnabled,effects:W.setEffects}}),te=requestAnimationFrame(Xe)))}ci().catch(ii);