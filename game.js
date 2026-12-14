// 《星光邮局》由场景管理、题型交互、家长选项与输入控制组成。
(() => {
'use strict'
const $ = (s,root=document) => root.querySelector(s)
const $$ = (s,root=document) => [...root.querySelectorAll(s)]
const world=$('#world'), screen=$('#screen'), modal=$('#modal'), effects=$('#effects')
const friends=['squirrel','hedgehog','fox','bear','cat','owl']
const names={apple:'苹果',pear:'梨',carrot:'胡萝卜',strawberry:'草莓',blueberry:'蓝莓',mushroom:'蘑菇',acorn:'橡果',leaf:'树叶',flower:'小花',star:'星星',moon:'月亮',cloud:'白云',sun:'太阳',fish:'小鱼',shell:'贝壳',bell:'铃铛',key:'钥匙',mail:'信封'}
const lines=window.LINES
const KEY='starlight-post-v1'
const defaults={fx:true,music:true,voice:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,rest:true,mute:false}
let data={prefs:{...defaults},wins:[],song:[],revision:0,reset:0},persistent=true
function parseSave(str){
 try{
  const raw=JSON.parse(str)
  if(!raw||!Array.isArray(raw.wins))return null
  const prefs={...defaults}
  for(const k of Object.keys(defaults))if(typeof raw.prefs?.[k]==='boolean')prefs[k]=raw.prefs[k]
  const wins=[...new Set(raw.wins.filter(n=>Number.isInteger(n)&&n>=0&&n<36))]
  const song=(Array.isArray(raw.song)?raw.song:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<5).slice(0,8)
  return {prefs,wins,song,revision:Number(raw.revision)||0,reset:Number(raw.reset)||0}
 }catch{return null}
}
function readSave(){
 let browser
 try{browser=parseSave(localStorage.getItem(KEY))}catch{}
 const native=parseSave(window.desktopSave)
 return browser&&(!native||browser.revision>native.revision)?browser:native
}
data=readSave()||data
const save=(mode='progress')=>{
 const remote=readSave()
 if(remote&&remote.revision>data.revision&&mode!=='reset'){
  if(remote.reset>data.reset){
   toast('进度已在另一个窗口清空，请重新打开游戏')
   return
  }
  data.wins=[...new Set([...data.wins,...remote.wins])]
  if(mode!=='song')data.song=remote.song
 }
 data.revision=Math.max(Date.now(),data.revision+1,(remote?.revision||0)+1)
 if(mode==='reset')data.reset=data.revision
 const raw=JSON.stringify(data)
 try{localStorage.setItem(KEY,raw);persistent=true}catch{persistent=false}
 try{
  if(window.webkit?.messageHandlers?.saveGame){window.webkit.messageHandlers.saveGame.postMessage(raw);persistent=true;window.desktopSave=raw}
 }catch{}
 if(!persistent)toast('本次进度只能保留到关闭游戏前')
}
let page='home',dialog='',q=null,stage=0,index=0,state={},zoom=1,portrait=false,epoch=0,noticeTimer
let fromAlbum='home',fromMusic='home',lastFocus,restSecs=0,prevPage='home'
const pref=data.prefs
function applyPrefs(){
 const {mute,music,voice,fx,reduce}=pref
 Sound.set({music:music&&!mute,voice:voice&&!mute,fx:fx&&!mute})
 world.classList.toggle('reduce',reduce)
}
const icon=id=>`<i class="fa fa-${id}" aria-hidden="true"></i>`
const btn=(a,label,cls,body,params='')=>`<button type="button" data-a="${a}" aria-label="${label}" class="${cls}" ${params}>${body}</button>`
const round=(a,label,id)=>btn(a,label,'roundBtn',icon(id))
const back=(a,label='返回')=>btn(a,label,'backBtn',icon('chevron-left')+label)
const mainBtn=(a,label,id='play',cls='gold',params='')=>btn(a,label,cls,icon(id)+label,params)
const diamond=(x,y,w,d)=>`<i class="diamond" style="left:${x}px;top:${y}px;width:${w}px;height:${w*1.28}px;animation-delay:-${d}s"></i>`
const toolbar=(left='',right='')=>`<div class="topbar"><div class="toolset">${left}</div><div class="toolset">${right}${round('mute',pref.mute?'打开声音':'静音',pref.mute?'volume-off':'volume-up')}${round('settings','设置','cog')}</div></div>`
const has=n=>data.wins.includes(n)
const count=s=>STOPS[s].levels.reduce((n,_,j)=>n+Number(has(s*6+j)),0)
const complete=s=>count(s)===6
const nextUnfinished=()=>Array.from({length:36},(_,i)=>i).find(i=>!has(i))??36
const unlocked=s=>s*6<=nextUnfinished()||count(s)>0
const locationOf=id=>({s:Math.floor(id/6),i:id%6})
const progress=()=>`<span class="counter">${icon('star')}${data.wins.length} / 36</span>`
function toast(text){
 let t=$('#toast');clearTimeout(noticeTimer);t.textContent=text;t.hidden=false
 noticeTimer=setTimeout(()=>t.hidden=true,2400)
}
function resize(){
 let w=innerWidth,h=innerHeight
 portrait=w/h<.94
 let width=portrait?900:1600,height=portrait?1500:900
 zoom=Math.min(w/width,h/height)
 world.classList.toggle('portrait',portrait)
 world.style.cssText=`width:${width}px;height:${height}px;transform:translate(-50%,-50%) scale(${zoom});--vw:${Math.ceil(w/zoom)+3}px;--vh:${Math.ceil(h/zoom)+3}px`
}
window.addEventListener('resize',resize)
function lights(){
 let arr=[]
 for(let i=0;i<68;i++){
  let s=Math.random()*5+2
  arr.push(`<i style="left:${Math.random()*94}%;top:${Math.random()*96}%;width:${s}px;height:${s}px;animation-delay:-${Math.random()*13}s;animation-duration:${Math.random()*6+5}s"></i>`)
 }
 $('#lights').innerHTML=arr.join('')
}
function burst(ref,n=24,rad=175){
 if(pref.reduce||!ref)return
 let a=ref.getBoundingClientRect(),b=world.getBoundingClientRect()
 for(let i=0;i<n;i++){
  const ang=i*2*Math.PI/n,r=(.39+Math.random()*.68)*rad,s=15+Math.random()*24
  let el=document.createElement('i')
  el.className='particle fa fa-star'
  el.style.cssText=`left:${(a.left+a.width/2-b.left)/zoom-s/2}px;top:${(a.top+a.height/2-b.top)/zoom-s/2}px;font-size:${s}px;--tx:${Math.cos(ang)*r}px;--ty:${Math.sin(ang)*r}px;--tr:${Math.random()*600}deg;animation-delay:${Math.random()*.18}s;color:${['#ffb339','#ffef77','#fdf6d9','#ff9361'][i%4]}`
  effects.append(el);setTimeout(()=>el.remove(),1300)
 }
}
// 切换场景或关卡时，只接受当前轮次的异步结果。
function after(ms,fn){const owner=epoch;return setTimeout(()=>{if(owner===epoch)fn()},ms)}
function change(to){
 epoch++;prevPage=page;page=to;q=null;state={}
 Sound.hush();Sound.scene(to==='compose'?'play':to==='album'?'map':to==='read'?'win':to)
 modal.hidden=true;modal.innerHTML='';dialog='';screen.inert=false;screen.innerHTML=''
 effects.replaceChildren();world.dataset.page=to;$('#toast').hidden=true
}
function paint(html){
 screen.classList.remove('demonstrating');screen.innerHTML=html
 screen.classList.remove('enter');void screen.offsetWidth;screen.classList.add('enter')
}
const talk=t=>Sound.speak(typeof t==='number'?lines[t]:t)
function home(){
 change('home')
 const label=data.wins.length===36?'重游森林':data.wins.length?'继续冒险':'开始冒险'
 paint(`${toolbar()}
 <div class="home-logo" role="img" aria-label="星光邮局"><div class="wings"></div><div class="logo"></div>
 ${diamond(158,61,28,1)}${diamond(535,43,21,2.5)}${diamond(119,322,19,.6)}${diamond(578,347,25,1.9)}</div>
 <div class="home-buttons">
 ${mainBtn('start',label,'play','gold mainCTA')}
 <div class="home-second">${mainBtn('album','邮票册','book','glassBtn')}${mainBtn('music','音乐信','music','glassBtn')}</div></div>
 <div class="home-hero"><div class="hero-shadow"></div>
 ${btn('map','查看邮路地图','letterbox hero-box','')}
 ${btn('greet','小兔邮差打招呼','hero-rabbit','<span class="bunny"></span>')}
 ${diamond(101,108,33,1.1)}${diamond(433,71,23,3.1)}${diamond(18,454,32,.7)}${diamond(678,563,20,2)}</div>
 ${mainBtn('parents','家长角','heart','parentBtn')}`)
}
function map(){
 change('map')
 const path='M221 614 C384 637 299 350 475 356 S567 606 744 605 S840 299 995 317 S1107 567 1242 570 S1474 489 1406 247'
 const coords=[[221,614],[475,356],[744,605],[995,317],[1242,570],[1406,247]]
 const small=[[218,1177],[640,1070],[251,803],[644,692],[254,421],[635,294]]
 let current=Math.floor(nextUnfinished()/6)
 paint(`${toolbar(back('home','首页'),progress())}<h1 class="map-heading">森林邮路</h1>
 ${[path,'M218 1177 C564 1296 647 1183 640 1070 C628 848 275 1047 251 803 C232 626 644 908 644 692 C644 491 254 612 254 421 C254 282 537 472 635 294'].map((d,i)=>`<svg class="route route${i}" aria-hidden="true"><path d="${d}" fill="none" stroke="#51382373" stroke-width="35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffda75" stroke-width="12" stroke-dasharray="8 23" stroke-linecap="round"/></svg>`).join('')}
 ${STOPS.map((stop,s)=>{
   let open=unlocked(s),here=s===current
   let [x,y]=coords[s],[a,b]=small[s]
   return btn('stop',stop.name+(open?'':' 未解锁'),'stop '+(open?(here?'current':''):'locked'),
    `<div class="medal">${sticker(friends[s])}<span class="pin ${complete(s)?'done':here?'here':''}">${complete(s)?icon('check'):!open?icon('lock'):s+1}</span></div><span class="tag">${stop.name}</span>`,
    `data-v="${s}" style="left:${x}px;top:${y}px;--mx:${a}px;--my:${b}px"`)
 }).join('')}
 <div class="map-album">${mainBtn('album','邮票册','book','glassBtn')}${current<6?mainBtn('resume',data.wins.length?'继续送信':'去送信','paper-plane'):mainBtn('party','点灯会','star')}</div>`)
 if(current<6)talk(1)
}
function album(){
 if(page!=='read'||state.celebration)fromAlbum=page
 change('album')
 paint(`${toolbar(back('returnAlbum'))}
 <section class="sheet paper album"><h2>我的邮票册</h2>
 <div class="stamp-grid">${STOPS.map((stop,s)=>btn('letter',stop.friend+'的回信','stamp',
 `${sticker(friends[s])}${complete(s)?'':icon('lock')}<strong>${complete(s)?stop.name:count(s)+' / 6'}</strong>`,`style="--tilt:${s%2?3:-3}deg" data-v="${s}" ${complete(s)?'':'disabled'}`)).join('')}</div>
 <div class="row">${data.wins.length===36?mainBtn('party','点灯会','star'):mainBtn('map','去送信','paper-plane')}</div></section>`)
 talk(15)
}
function letter(s,revisit=false){
 stage=s;change('read');state.revisit=revisit
 let t=STOPS[s]
 paint(`${toolbar(back(revisit?'album':'map',revisit?'邮票册':'邮路地图'))}
 <article class="sheet paper letter"><div class="award">${sticker(friends[s])}</div>
 <h2>${t.friend}的回信${btn('retell','再听一次','say',icon('volume-up'))}</h2><p>${t.letter}</p>
 <div class="row">${revisit?mainBtn('album','回到邮票册','book'):data.wins.length===36?mainBtn('party','参加点灯会','star'):mainBtn('map','下一站','arrow-right')}</div></article>`)
 if(!revisit){
  Sound.sfx('stamp');burst($('.award'),28,290)
  $('.award').classList.add('postage')
  const owner=epoch
  talk(32+s).then(()=>{if(owner===epoch&&!dialog&&!state.reading)talk(t.letter)})
 }else talk(t.letter)
}
function party(){
 change('read');state.celebration=true
 paint(`${toolbar(back('home','首页'))}<section class="sheet paper"><div class="party">${friends.map(id=>sticker(id)).join('')}</div><h2>星光点灯会</h2><p>六封信都送到了！<br>谢谢你，小邮差！</p><div class="row">${mainBtn('album','邮票册','book','aqua')}${mainBtn('music','写封音乐信','music')}</div></section>`)
 Sound.sfx('win');talk(11)
 for(let j=0;j<5;j++)after(j*470,()=>burst($$('.party svg')[j%2?4:1],31,326))
}
function openPanel(type,body,wide=false){
 if(!dialog)lastFocus=document.activeElement
 dialog=type;screen.inert=true;modal.hidden=false
 modal.dataset.type=type;modal.innerHTML=`<div class="sheet paper ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${type==='settings'?'设置':'小兔邮差'}">${btn('close','关闭','tiny close',icon('times'))}${body}</div>`
 Sound.hush()
}
function closePanel(){
 dialog='';modal.hidden=true;modal.innerHTML='';screen.inert=false
 Sound.hush()
 if(lastFocus?.isConnected&&lastFocus!==document.body)lastFocus.focus({preventScroll:true})
 if(state.needsReplay)runNotes()
}
const canFull=()=>window.webkit?.messageHandlers?.fullscreen||document.fullscreenEnabled||document.webkitFullscreenEnabled
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement||window.desktopFullscreen
function settings(){
 let rows=[['voice','volume-up','语音提示'],['music','music','背景音乐'],['fx','bell','游戏音效'],['reduce','leaf','减少动画'],['rest','clock-o','每 15 分钟提醒休息']]
 openPanel('settings',`<h2>游戏设置</h2>${rows.map(([key,id,label])=>btn('switch',label,'prefRow',`<span>${icon(id)} ${label}</span><span class="switch"></span>`,`data-v="${key}" role="switch" aria-checked="${pref[key]}"`)).join('')}
 ${canFull()?mainBtn('full',isFull()?'退出全屏':'进入全屏',isFull()?'compress':'expand','prefRow'):''}
 <div class="row">${mainBtn('close','好啦','check')}</div>`)
}
function parents(){
 openPanel('parents',`<h2>家长角</h2><div class="guide-text">
 <p><b>一起玩一站</b>　每站 6 道小题，送完一封信就可以休息。小喇叭能重听题目，小灯泡会给提示。</p>
 <p><b>换孩子出题</b>　在「音乐信」里编一段旋律，交给对方接唱。先从两个音开始，再慢慢加长。</p>
 <p><b>陪他讲出来</b>　可以问“你是怎么发现的？”或“如果换个顺序会怎样？”答错不扣星星。</p>
 <p><b>本机进度</b>　已点亮 ${data.wins.length} 颗星，收集 ${friends.filter((_,i)=>complete(i)).length} 枚邮票。只保存在当前设备上。</p>
 </div><div class="row">${mainBtn('resetAsk','清除进度','trash-o','glassBtn')}${mainBtn('select','自由选关','th-large')}</div>`,true)
}
function select(){
 openPanel('select',`<h2>自由选关</h2><div class="selector">${STOPS.map((stop,s)=>`<section><strong>${stop.name}</strong>${stop.levels.map((lv,i)=>btn('level',lv.title,has(s*6+i)?'achieved':'',lv.title,`data-v="${s*6+i}"`)).join('')}</section>`).join('')}</div><div class="row">${mainBtn('parents','返回家长角','chevron-left','aqua mini')}</div>`,true)
}
function askReset(){
 openPanel('resetAsk',`<h2>清除进度？</h2><p>星星、邮票和音乐信都会清空。<br>长按两秒才能确认。</p><div class="row">${mainBtn('close','保留','heart')}${mainBtn('reset','长按清除','trash-o','glassBtn reset')}</div>`)
}
function rest(){
 restSecs=0;openPanel('rest',`<div class="award">${sticker('moon')}</div><h2>眼睛休息一下吧</h2><p>抬头看看远处，伸个懒腰。</p><div class="row">${mainBtn('home','回首页','home','aqua')}${mainBtn('close','继续','play')}</div>`)
 talk(14)
}
setInterval(()=>{if(!document.hidden&&!dialog&&['play','compose'].includes(page)&&pref.rest&&++restSecs>=900&&!state.demo)rest()},1000)
function shuffle(ids){
 const list=ids.slice()
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list
}
function startStation(id){
 if(id>=36)return map()
 if(id%6!==0||count(id/6)>0)return play(id)
 stage=id/6;change('intro')
 const t=STOPS[stage]
 paint(`${toolbar(back('map','邮路地图'))}
 <section class="sheet paper prologue">
 <div class="mail-route"><div class="bunny"></div>
 <div class="parcel">${sticker('mail')}</div><div class="welcomeFriend">${sticker(friends[stage])}</div></div>
 <h2>${t.name}${btn('brief','再听一遍','say',icon('volume-up'))}</h2>
 <p>${lines[26+stage]}</p><div class="row">${mainBtn('depart','出发','paper-plane')}</div>
 </section>`)
 talk(26+stage)
}
function play(id){
 if(id>=36||id<0)return map()
 change('play')
 ;({s:stage,i:index}=locationOf(id))
 const t=STOPS[stage]
 q=t.levels[index]
 state={mistakes:0,seq:[],pos:q.start,trail:new Set(),help:false,open:[],found:new Set(),deck:q.pairs?shuffle([...q.pairs,...q.pairs]):[]}
 paint(`${toolbar(back('map','邮路地图'))}
 <div class="task-header"><h2>${q.title}</h2><div class="stars">${t.levels.map((lv,i)=>{
   const here=index===i
   return btn('jump',lv.title,here?'now':has(stage*6+i)?'earned':'',icon(here?'star-o':'star'),`data-v="${i}" ${has(stage*6+i)||here?'':'disabled'}`)
 }).join('')}</div></div>
 <section class="paper board ${q.kind==="pairs"?"matching":q.kind}">
 <div class="prompt">${btn('repeat','再听一次','say',icon('volume-up'))}<span aria-live="polite">${q.say}</span>${btn('hint','提示','hint',icon('lightbulb-o'))}</div>
 <div class="task-space"></div></section>
 <footer class="task-footer"><div class="recipient">${sticker(friends[stage])}<span>${t.name} · ${index+1} / 6</span></div>
 ${mainBtn('again','重新试试','repeat','glassBtn')}</footer>`)
 const area=$('.task-space')
 if(q.kind==='pairs'){
  area.innerHTML=`<div class="pairs" style="--cols:${q.pairs.length}">${state.deck.map((v,i)=>btn('flip','翻开第'+(i+1)+'张牌','card covered','',`data-v="${i}"`)).join('')}</div>`
 }else if(q.kind==='path'){
  area.innerHTML=`<div class="pathWrap"><div class="gridway" style="--n:${q.n}"></div><div class="dpad">${['','up','','left','center','right','','down',''].map(d=>d==='center'?`<span class="middle">${icon('compass')}</span>`:d?btn('move',dirLabels[d],'direction',icon('arrow-'+d),`data-v="${d}"`):'<span></span>').join('')}</div></div>`
  grid()
 }else if(q.kind==='echo'){
  area.innerHTML=`<div class="turn" aria-live="polite"></div>${garden()}<div class="dots"></div>`
  runNotes(q.say);return
 }else{
  const slots=q.kind==='pattern'?`<div class="sequence">${q.row.map(v=>`<div class="slot ${v?'':'missing'}">${v?sticker(v):'?'}</div>`).join('')}</div>`:''
  area.innerHTML=`${slots}${q.seq?'<div class="dots"></div>':''}<div class="row choices" style="--count:${q.options.length}">${q.options.map(v=>btn('choose',names[v],'choice '+(slots?'':'large'),sticker(v),`data-v="${v}"`)).join('')}</div>`
  if(q.seq)dots()
 }
 talk(q.say)
 if(id===0)after(7100,()=>{if(!dialog&&!state.help&&!state.done&&!state.mistakes)talk(38)})
}
function setPrompt(text,help=false){
 const el=$('.prompt span');if(!el)return
 el.textContent=text;el.parentNode.classList.toggle('voiceHint',help)
}
function clearGuide(){$$('.guide').forEach(el=>el.classList.remove('guide'))}
const highlight=el=>el?.classList.add('guide')
function showHint(audio=true){
 if(state.done||state.locked||state.demo||!q)return
 state.help=true;clearGuide()
 let clue=q.hint
 if(q.kind==='pairs'){
  const i=state.open[0]??state.deck.findIndex((v,i)=>!state.found.has(i))
  const j=state.deck.findIndex((v,j)=>v===state.deck[i]&&j!==i)
  if(!state.open.length)highlight($$('.card')[i])
  highlight($$('.card')[j])
 }else if(q.kind==='path'){
  const d=nextStep()
  clue=lines[18];highlight($(`[data-a=move][data-v=${d}]`))
  highlight($$('.tile')[neighbor(state.pos,d)])
 }else if(q.kind==='echo'){
  if(!state.demo)highlight($$('.blossom')[q.seq[state.seq.length]])
 }else{
  highlight($(`[data-a=choose][data-v=${q.answer??q.seq[state.seq.length]}]`))
 }
 setPrompt(clue,true);if(audio){Sound.sfx('hint');talk(clue)}
}
function wrong(el,msg=6){
 el?.classList.remove('oops')
 if(el){void el.offsetWidth;el.classList.add('oops');after(430,()=>el.classList.remove('oops'))}
 Sound.sfx('wrong');state.mistakes++
 if(state.mistakes>=2&&q&&!state.demo&&!state.locked)showHint()
 else talk(msg)
}
function won(el){
 if(state.done)return
 state.done=true;state.demo=false;clearGuide()
 const id=stage*6+index,was=complete(stage)
 if(!has(id)){data.wins.push(id);save()}
 state.newStamp=!was&&complete(stage)
 const end=state.newStamp||(complete(stage)&&index===5)
 document.querySelector('.stars .now').innerHTML=icon('star')
 $('.stars .now').className='earned'
 $('.board').classList.add('ok')
 setPrompt(end?'信送到啦，收到了回信！':'太棒啦，星星亮起来了！',true)
 $$('.task-space button,.prompt button').forEach(b=>b.disabled=true)
 Sound.sfx(end?'win':'right')
 burst(el||$('.task-space'),28,257)
 talk(end?10:9)
 let right=end?mainBtn('take','拆开回信','envelope-open'):mainBtn('next','下一关','arrow-right')
 $('.task-footer').innerHTML=`<div class="recipient">${icon('star')} <span>已点亮 ${data.wins.length} 颗星</span></div><div class="row">${mainBtn('again','再玩一次','repeat','glassBtn')}${right}</div>`
 if(document.body.classList.contains('keyboard'))$('.task-footer .gold').focus()
 after(5400,()=>{if(!dialog&&!document.hidden){talk(end?41:40);$('.task-footer .gold')?.classList.add('guide')}})
}
function choose(id,el){
 if(state.done||state.locked||el.disabled)return
 let correct=q.answer??q.seq[state.seq.length]
 if(id!==correct)return wrong(el)
 clearGuide();el.classList.add('selected')
 if(q.kind==='order'){
  state.seq.push(id);el.disabled=true
  el.insertAdjacentHTML('beforeend',`<span class="pick-num">${state.seq.length}</span>`)
  dots()
  if(state.seq.length<q.seq.length){Sound.sfx('right');burst(el,9,93);if(state.help)showHint(false);return}
 }
 if(q.kind==='pattern'){
  const slot=$('.missing');slot.className='slot reveal';slot.innerHTML=sticker(id)
 }
 won(el)
}
function flip(i,el){
 if(state.done||state.locked||state.open.includes(i)||state.found.has(i))return
 state.open.push(i);el.innerHTML=sticker(state.deck[i]);el.classList.remove('covered')
 el.setAttribute('aria-label',names[state.deck[i]])
 Sound.sfx('open')
 if(state.open.length<2){if(state.help)showHint(false);return}
 const [a,b]=state.open,cards=$$('.card');clearGuide()
 if(state.deck[a]===state.deck[b]){
  state.open.forEach(j=>{cards[j].classList.add('found');cards[j].disabled=true;state.found.add(j)})
  state.open=[];state.help=false;state.mistakes=0
  if(state.found.size===cards.length)return won(el)
  Sound.sfx('right');burst(el,11,150);setPrompt(q.say);return
 }
 state.locked=true;state.mistakes++;Sound.sfx('wrong')
 after(1160,()=>{
  for(let j of [a,b]){
   cards[j].classList.add('covered');cards[j].innerHTML=''
   cards[j].setAttribute('aria-label','翻开第'+(j+1)+'张牌')
  }
  state.open=[];state.locked=false
  if(state.mistakes>=3||state.help)showHint(false)
 })
}
const dirLabels={left:'向左',right:'向右',up:'向上',down:'向下'}
function neighbor(v,d){
 if((d==='right'&&v%q.n===q.n-1)||(d==='left'&&v%q.n===0))return -1
 const i=v+({up:-q.n,down:q.n,right:1,left:-1})[d]
 return i>=0&&i<q.n*q.n&&!q.rocks.includes(i)?i:-1
}
// 从兔子的实时位置广度优先搜索，用最短路的第一步提示方向。
function nextStep(){
 let queue=[[state.pos,null]],seen=new Set([state.pos])
 for(let [v,first] of queue){
  for(let d of Object.keys(dirLabels)){
   let n=neighbor(v,d);if(n<0||seen.has(n))continue
   if(n===q.goal)return first||d
   queue.push([n,first||d]);seen.add(n)
  }
 }
}
function grid(){
 const rock='<svg viewBox="0 0 100 100"><ellipse cx="50" cy="76" rx="46" ry="14" fill="#548051"/><path d="M8 75L17 42 38 21 72 24 93 54 88 79 48 85Z" fill="#8999a2" stroke="#445666" stroke-width="5" stroke-linejoin="round"/><path d="M14 70L22 44 42 26 70 29 79 40 37 43Z" fill="#c9d3d0"/><path d="M48 80L73 45 90 56 85 75Z" fill="#60757e"/></svg>'
 $('.gridway').innerHTML=Array.from({length:q.n**2},(_,i)=>{
  let taken=q.rocks.includes(i),dest=i===q.goal,here=i===state.pos
  let cls=taken?'rock':dest?'goal':state.trail.has(i)&&!here?'trail':''
  return `<div data-cell="${i}" class="tile ${cls}">${here?'<span class="bunny reveal"></span>':taken?rock:dest?sticker('mail'):''}</div>`
 }).join('')
}
function move(d){
 if(state.done||q?.kind!=='path')return
 const next=neighbor(state.pos,d)
 if(next<0)return wrong($('.gridway'),16)
 clearGuide();state.trail.add(state.pos);state.pos=next;grid();Sound.sfx('tap')
 if(next===q.goal)won($('.tile.goal'));else if(state.help)showHint(false)
}
const colors=['#ff7467','#ffab3c','#90cd55','#45b8da','#bb8be5']
const flowerNames=['小红花','小橙花','小绿花','小蓝花','小紫花']
function garden(){
 return '<div class="garden">'+colors.map((color,i)=>btn('note',flowerNames[i],'blossom',`
 <svg viewBox="0 0 180 216" aria-hidden="true">
 <path d="M90 120Q83 162 90 207" fill="none" stroke="#41805b" stroke-width="13"/>
 <path d="M88 205Q46 208 27 169Q66 164 88 205M92 200Q102 160 150 161Q143 197 92 200" fill="#87c658" stroke="#477649" stroke-width="5" stroke-linejoin="round"/>
 <g class="petals">${[0,1].map(k=>Array.from({length:7},(_,n)=>`<ellipse transform="rotate(${n*360/7} 90 86)" cx="90" cy="38" rx="${k?29:32}" ry="${k?33:36}" fill="${k?color:'#864127'}"/>`).join('')).join('')}
 ${Array.from({length:7},(_,n)=>`<ellipse transform="rotate(${n*360/7} 90 86)" cx="81" cy="19" rx="8" ry="5" fill="#ffffff78"/>`).join('')}
 <circle cx="90" cy="86" r="44" fill="#ffe081" stroke="#9e5122" stroke-width="5"/>
 <ellipse cx="63" cy="96" rx="9" ry="6" fill="#f58b57"/><ellipse cx="117" cy="96" rx="9" ry="6" fill="#f58b57"/>
 <g fill="#592b22"><ellipse cx="73" cy="82" rx="5" ry="7"/><ellipse cx="107" cy="82" rx="5" ry="7"/></g>
 <path class="mouth" d="M81 95Q90 111 99 95" fill="none" stroke="#653325" stroke-width="5" stroke-linecap="round"/></g></svg>
 <span class="note" style="color:${color}">${icon('music')}</span>`,`data-v="${i}"`)).join('')+'</div>'
}
function dots(){
 const seq=q?.seq||state.song
 $('.dots').innerHTML=seq.map((_,i)=>`<span class="dot ${i<state.seq.length?'filled':''}">${i<state.seq.length?icon('check'):''}</span>`).join('')
}
function lightNote(i){
 const flower=$$('.blossom')[i]
 if(!flower)return
 Sound.note(i);flower.classList.add('lit')
 clearTimeout(flower.timeout)
 flower.timeout=after(487,()=>flower.classList.remove('lit'))
}
async function runNotes(intro){
 if(state.done)return
 const own=epoch,turn=state.turn=(state.turn||0)+1
 state.needsReplay=false;state.demo=true;state.seq=[];clearGuide()
 screen.classList.add('demonstrating')
 $$('.hint,[data-a=undo],[data-a=listen]').forEach(b=>b.disabled=true)
 $$('.blossom,.musicNotes .dot').forEach(b=>b.classList.remove('lit'))
 if(q||state.challenge)dots()
 const seq=q?.seq||state.song
 let label=$('.turn')
 if(label)label.textContent='先听一听，看看花朵'
 const active=()=>epoch===own&&state.turn===turn
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 if(intro)await talk(intro);else Sound.hush()
 await pause(370)
 for(let i=0;i<seq.length;i++){
  if(!active())return
  if(dialog||document.hidden){state.needsReplay=true;return}
  lightNote(seq[i]);let dot=$$('.musicNotes .dot')[i];dot?.classList.add('lit')
  await pause(840);dot?.classList.remove('lit')
 }
 if(!active())return
 if(dialog||document.hidden){state.needsReplay=true;return}
 state.demo=false
 screen.classList.remove('demonstrating')
 $$('.hint,[data-a=undo],[data-a=listen]').forEach(b=>b.disabled=false)
 if(q||state.challenge){
  label.textContent=lines[3];talk(3)
  if(state.help)highlight($$('.blossom')[seq[0]])
 }
}
function note(i,el){
 if(state.done||state.demo)return
 if(!q&&!state.challenge){
  if(state.song.length>=8)return toast('已经写了 8 个音，听听看吧！')
  Sound.hush();lightNote(i);state.song.push(i);data.song=state.song;songDots();save('song')
  if(state.song.length===8)after(450,()=>{if(!state.challenge&&!state.demo&&state.song.length===8)talk(23)})
  return
 }
 const seq=q?.seq||state.song
 if(seq[state.seq.length]!==i){
  wrong(el);if(!q&&state.mistakes>1)highlight($$('.blossom')[seq[state.seq.length]])
  return
 }
 clearGuide();lightNote(i);state.seq.push(i);dots()
 if(state.seq.length<seq.length){
  if(state.help)highlight($$('.blossom')[seq[state.seq.length]])
  return
 }
 if(q)return won(el)
 state.done=true;Sound.sfx('win');talk(24);burst(el,30,215)
 $('.turn').textContent='你会唱这封信啦！'
 $('.music-row').innerHTML=mainBtn('fresh','再写一封','pencil','aqua')+mainBtn('challenge','再接唱一次','repeat')
}
function compose(challenge=false,fresh=false){
 if(page!=='compose')fromMusic=page
 change('compose');state={song:fresh?[]:[...data.song],challenge,seq:[],mistakes:0}
 const prompt=challenge?'听完旋律，按顺序点花朵。':'点花朵，写一封会唱歌的信！'
 paint(`${toolbar(back('exitMusic'))}<h1 class="heading">${challenge?'接唱音乐信':'我的音乐信'}</h1>
 <section class="board paper composer"><div class="prompt">${btn('repeat','再听一次','say',icon('volume-up'))}<span>${prompt}</span></div>
 <div class="task-space">
 ${challenge?'<div class="turn"></div><div class="dots"></div>':'<div class="dots musicNotes"></div>'}${garden()}
 <div class="row music-row">${challenge?mainBtn('edit','返回编曲','pencil','aqua')+mainBtn('listen','再听一次','repeat'):mainBtn('fresh','重写','pencil','glassBtn')+mainBtn('undo','撤销','undo','glassBtn')+mainBtn('listen','试听','play','aqua')+mainBtn('challenge','交给对方接唱','paper-plane')}</div>
 </div></section>`)
 if(challenge)runNotes(lines[22]);else{songDots();talk(21)}
}
function songDots(){
 $('.musicNotes').innerHTML=Array.from({length:8},(_,j)=>{
   let v=state.song[j]
   return v==null?'<span class="dot"></span>':`<span class="dot filled" style="background:${colors[v]}">${icon('music')}</span>`
 }).join('')
 $$('.music-row button').forEach(b=>b.disabled=!state.song.length)
}
const whereBack=from=>from==='map'?map():from==='read'?party():home()
function sayAgain(){
 if(q?.kind==='echo'&&!state.done){setPrompt(q.say);return runNotes(q.say)}
 if(page==='compose'){
   if(!state.done&&state.challenge)return runNotes(lines[25])
   return talk(state.done?24:21)
 }
 if(q){setPrompt(q.say);talk(q.say)}
}
function refreshMute(){
 const b=$('[data-a=mute]')
 if(b){b.innerHTML=icon(pref.mute?'volume-off':'volume-up');b.setAttribute('aria-label',pref.mute?'打开声音':'静音')}
}
async function full(){
 try{
  const native=window.webkit?.messageHandlers?.fullscreen
  if(native)native.postMessage('toggle')
  else if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
 }catch{toast('此窗口不支持全屏')}
}
for(let event of ['fullscreenchange','webkitfullscreenchange','desktopfullscreenchange']){
 window.addEventListener(event,()=>{resize();if(dialog==='settings')settings()})
}
function activate(a,v,b){
 const n=Number(v)
 if(['repeat','retell','brief'].includes(a)&&(pref.mute||!pref.voice)){
  pref.mute=false;pref.voice=true;applyPrefs();refreshMute();save()
 }
 if(['listen','challenge'].includes(a)&&(pref.mute||!pref.fx))toast('声音已关闭，可以看花朵的亮光')
 if(!['note','choose','flip','move','reset','mute','switch'].includes(a))Sound.sfx('tap')
 switch(a){
  case 'start': return data.wins.length===36?map():startStation(nextUnfinished())
  case 'depart':return play(stage*6)
  case 'brief':return talk(26+stage)
  case 'resume':return startStation(nextUnfinished())
  case 'map':return map()
  case 'home':return home()
  case 'stop':{
   if(!unlocked(n)){Sound.sfx('hint');talk(1);toast('先给'+STOPS[Math.floor(nextUnfinished()/6)].friend+'送信吧！');return}
   const j=STOPS[n].levels.findIndex((_,i)=>!has(n*6+i));return startStation(n*6+Math.max(0,j))
  }
  case 'level':return play(n)
  case 'jump':return play(stage*6+n)
  case 'again':return play(stage*6+index)
  case 'next':return play(stage*6+(index===5?STOPS[stage].levels.findIndex((_,i)=>!has(stage*6+i)):index+1))
  case 'take':return letter(stage)
  case 'album':return album()
  case 'returnAlbum':return whereBack(fromAlbum)
  case 'letter':return letter(n,true)
  case 'retell':state.reading=true;return talk(STOPS[stage].letter)
  case 'party':return party()
  case 'parents':return parents()
  case 'select':return select()
  case 'resetAsk':return askReset()
  case 'settings':return settings()
  case 'full':return full()
  case 'switch':
   pref[v]=!pref[v];if(pref[v]&&['music','voice','fx'].includes(v))pref.mute=false
   if(v==='rest')restSecs=0
   applyPrefs();refreshMute();save();b.setAttribute('aria-checked',pref[v])
   Sound.sfx('tap');if(v==='voice'&&pref.voice)talk(9)
   return
  case 'mute':
   pref.mute=!pref.mute;applyPrefs();refreshMute();save()
   if(!pref.mute)Sound.sfx('right')
   return
  case 'close':return closePanel()
  case 'greet':
   talk(0);b.classList.add('greet');burst(b,16,251);after(670,()=>b.classList.remove('greet'));return
  case 'repeat':return sayAgain()
  case 'hint':return showHint()
  case 'choose':return choose(v,b)
  case 'flip':return flip(n,b)
  case 'move':return move(v)
  case 'note':return note(n,b)
  case 'fresh':return compose(false,true)
  case 'music':case 'edit':return compose()
  case 'challenge':return compose(true)
  case 'exitMusic':return whereBack(fromMusic)
  case 'undo':if(!state.demo){state.song.pop();data.song=state.song;songDots();save('song')}return
  case 'listen':return runNotes()
 }
}
let clearing
function hold(b){
 clearTimeout(clearing);b.classList.add('holding')
 clearing=setTimeout(()=>{
  if(dialog!=='resetAsk'||!b.isConnected)return
  data.wins=[];data.song=[];save('reset');home();toast('已清除本机进度')
 },2000)
}
function release(){clearTimeout(clearing);$('.holding')?.classList.remove('holding')}
document.addEventListener('pointerdown',e=>{
 document.body.classList.remove('keyboard');Sound.unlock()
 let b=e.target.closest('[data-a=reset]');if(b&&e.button===0)hold(b)
})
for(const event of ['pointerup','pointercancel','blur','keyup'])window.addEventListener(event,release)
document.addEventListener('pointerout',e=>{const b=e.target.closest('.holding');if(b&&!b.contains(e.relatedTarget))release()})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b&&!b.disabled&&(dialog?modal:screen).contains(b)){Sound.unlock();activate(b.dataset.a,b.dataset.v,b);return}
 if(dialog||state.done||q?.kind!=='path')return
 const tile=e.target.closest('.tile')
 if(tile){
  const d=Object.keys(dirLabels).find(d=>neighbor(state.pos,d)===+tile.dataset.cell)
  if(d)move(d);else if(+tile.dataset.cell!==state.pos)showHint()
 }
})
document.addEventListener('visibilitychange',()=>{
 Sound.suspend(document.hidden)
 if(!document.hidden&&state.needsReplay&&!dialog)runNotes()
 if(document.hidden)release()
})
function escape(){
 if(dialog)return closePanel()
 const button=screen.querySelector('.backBtn')
 if(button)return button.click()
 if(page==='home')settings()
}
function navigate(key){
 let container=dialog?modal:screen
 let options=$$('button:enabled',container).filter(b=>b.offsetWidth)
 let curr=document.activeElement
 if(!options.includes(curr)){
  let first=$('.gold:enabled,.choice:enabled,.card:enabled,.blossom:enabled,.stop.current',container)
  ;(first||options[0])?.focus();return
 }
 const center=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 let [x,y]=center(curr),vertical=key==='up'||key==='down',neg=key==='up'||key==='left'
 let best,dist=Infinity
 for(const b of options){
  let [bx,by]=center(b),dx=bx-x,dy=by-y
  let offset=(vertical?dy:dx)*(neg?-1:1),perp=Math.abs(vertical?dx:dy)
  if(offset<=3||perp>offset*2.1)continue
  let cost=offset+perp*2.3
  if(cost<dist){dist=cost;best=b}
 }
 best?.focus()
}
function keyAction(key){
 document.body.classList.add('keyboard')
 if(key==='Escape')return escape()
 if(key.startsWith('Arrow')){
  let d=key.slice(5).toLowerCase()
  if(!dialog&&q?.kind==='path'&&!state.done)return move(d)
  return navigate(d)
 }
 if(key==='Enter'||key===' '){
  if((dialog?modal:screen).contains(document.activeElement)&&document.activeElement.matches('button:enabled'))return document.activeElement.click()
  let target=dialog?$('.gold:enabled',modal):$('.task-footer .gold,.mainCTA,.current,.choice:enabled,.card:enabled,.blossom:enabled,.gold:enabled',screen)
  if(!target)return
  if(target.matches('.gold,.current'))target.click();else target.focus()
 }
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 Sound.unlock()
 if(e.key==='Tab'){document.body.classList.add('keyboard');return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','Escape'].includes(e.key))return
 e.preventDefault();if(e.repeat)return
 if(document.activeElement?.dataset?.a==='reset'&&[' ','Enter'].includes(e.key))return hold(document.activeElement)
 keyAction(e.key)
})
let prior=[]
function pads(){
 const p=navigator.getGamepads?.()?.[0]
 if(!p)return
 let keys=[0,1,12,13,14,15].map(i=>p.buttons[i]?.pressed)
 keys[2]||=p.axes[1]<-.58;keys[3]||=p.axes[1]>.58;keys[4]||=p.axes[0]<-.58;keys[5]||=p.axes[0]>.58
 keys.forEach((pressed,i)=>{if(pressed&&!prior[i]){Sound.unlock();keyAction(['Enter','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][i])}})
 prior=keys;requestAnimationFrame(pads)
}
window.addEventListener('gamepadconnected',()=>{prior=[];pads()})
resize();lights();applyPrefs();home()
})()
