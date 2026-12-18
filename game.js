(() => {
  'use strict';
  const {items, names, islands, letters, kinds} = PostWorld;
  const sound = window.PostSound;
  const bridge = window.StarPostNative;
  const $ = (q, el=document) => el.querySelector(q);
  const $$ = (q, el=document) => Array.from(el.querySelectorAll(q));
  const view = $('#view'), stage = $('#stage'), overlay = $('#overlay');
  const play = (name, n) => sound.play(name, n);
  const key = 'starpost.game.1';
  const defaults = () => ({progress:Array(9).fill(0), last:0, music:true, sfx:true, voice:true, slow:false, calm:matchMedia('(prefers-reduced-motion: reduce)').matches, muted:false});
  function read() {
    const result = defaults();
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data) {
        for (const k of Object.keys(result)) if (typeof result[k]==='boolean' && typeof data[k]==='boolean') result[k]=data[k];
        if (Number.isInteger(data.last) && letters[data.last]) result.last=data.last;
        result.progress = result.progress.map((_,i) => [1,2,3].includes(data.progress?.[i]) ? data.progress[i] : 0);
      }
    } catch {}
    return result;
  }
  let user = read();
  let screen = 'home', modal = '', run = null, from = 'home', dispose = null, albumPage = 0;
  let lesson = 0, part = 0, memoryTimer, narratorTimer, toastTimer, talkToken = 0;
  let lastFocus, storageWarned = false, lastPress = 0;
  const waits = new Set();
  function later(fn,ms) {
    const id = setTimeout(()=>{ waits.delete(id);fn(); },ms);
    waits.add(id);
    return id;
  }
  function stopWaits() {
    waits.forEach(clearTimeout);
    waits.clear();
    clearTimeout(memoryTimer);
  }
  const shuffle = arr => {
    const r = [...arr];
    for (let i=r.length-1; i>0; --i) {
      const j = Math.floor(Math.random()*(i+1));
      [r[i],r[j]] = [r[j],r[i]];
    }
    return r;
  };
  const earned = () => user.progress.flatMap((v,i)=>v===3?[i]:[]);
  const next = () => user.progress.findIndex(n=>n<3);
  const resume = () => user.progress[user.last] < 3 ? user.last : Math.max(0,next());
  const icon = n => '<i aria-hidden="true" class="fa fa-'+n+'"></i>';
  const btn = (act, content, cls='', label='', value='') =>
    `<button type="button" class="${cls}" data-act="${act}" data-v="${value}" ${label?'aria-label="'+label+'"':''}>${content}</button>`;
  const round = (act,ic,title) => btn(act,icon(ic),'round',title);
  const tag = (text,cls='') => `<span class="tag ${cls}">${text}</span>`;
  const pic = (n,px,animal=false) => {
    const count=animal?3:4;
    const x=n%count, y=Math.floor(n/count);
    const posX=animal?[0,49,100][x]:x*100/3;
    const posY=animal?[0,48.3,100][y]:y*100/3;
    return `<span role="img" aria-label="${(animal?names:items)[n]}" class="sprite ${animal?'friend':'item'} sprite-${n}" style="width:${px}px;height:${px}px;background-position:${posX}% ${posY}%"></span>`;
  };
  const friend = (n,px) => pic(n,px,true);
  const item = (n,px) => pic(n,px);
  const stamp = (n, size=155, locked=false) =>
    `<span class="stamp shade-${n%3} ${locked?'pale':''}" style="font-size:${size}px"><span>${friend(n,size*.82)}</span>${locked?'':icon('check-circle')}</span>`;
  function save() {
    try {localStorage.setItem(key, JSON.stringify(user));}
    catch { if (!storageWarned) {toast('无法存档，本次仍可继续玩。');storageWarned=true;} }
  }
  function toast(t) {
    const el = $('#toast');
    el.hidden=false;
    el.textContent=t;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>el.hidden=true,2400);
  }

  // 语音只使用设备上的普通话声音。切换页面时，已有的朗读和演示一并停止。
  function hush() {
    ++talkToken;
    clearTimeout(narratorTimer);
    if (bridge?.stop) bridge.stop();
    else window.speechSynthesis?.cancel();
    sound.duck(false);
  }
  function speak(text,manual=false) {
    hush();
    if (!text || user.muted || (!manual && !user.voice)) return;
    const token = talkToken;
    const rate = user.slow?.83:1;
    const done = () => { if (token===talkToken) sound.duck(false); };
    sound.duck(true);
    narratorTimer=setTimeout(done,(380*text.length+650)/rate);
    if (bridge?.speak) return bridge.speak(text,rate);
    const synth = window.speechSynthesis;
    const local = synth?.getVoices().filter(v => v.localService && /^(zh[-_](CN|Hans)|cmn|zh$)/i.test(v.lang));
    if (!local?.length) {
      done();
      if (manual) toast('设备缺少普通话语音，请家人帮忙读一读。');
      return;
    }
    const say = new SpeechSynthesisUtterance(text);
    say.voice=local.find(v=>/Tingting|婷婷|Xiaoxiao|Huihui/i.test(v.name))||local[0];
    say.lang='zh-CN';
    say.rate=.92*rate;
    say.onend=done;
    say.onerror=done;
    synth.speak(say);
  }
  function applySettings() {
    document.body.classList.toggle('calm',user.calm);
    sound.setMusic(!user.muted && user.music);
    sound.setSfx(!user.muted && user.sfx);
    if (user.muted || !user.voice) hush();
  }
  function resize() {
    const w=innerWidth, h=innerHeight;
    const tall=w/h < 1.12 && screen!=='draw';
    const width=tall?900:1600, height=tall?1400:900;
    const z=Math.min(w/width,h/height);
    document.body.classList.toggle('tall',tall);
    stage.style.cssText=`width:${width}px;height:${height}px;transform:translate(-50%,-50%) scale(${z});--sx:${w/z}px;--sy:${h/z}px`;
  }
  function fullIcon() {
    const full = bridge?.isFullscreen?.()||document.fullscreenElement||document.webkitFullscreenElement;
    return full?'compress':'expand';
  }
  function tools() {
    return `<div class="tools flex items-center">${round('mute',user.muted?'volume-off':'volume-up',user.muted?'打开声音':'静音')}${round('settings','cog','设置')}${(bridge?.toggleFullscreen||document.fullscreenEnabled||document.webkitFullscreenEnabled)?round('full',fullIcon(),'切换全屏'):''}</div>`;
  }
  function resizeTools() {
    const b=$('[data-act="full"]');
    if (b) b.innerHTML=icon(fullIcon());
    resize();
  }
  function head(left, heading='') {
    return `<header class="bar absolute flex items-center justify-between"><div class="flex gap-5 items-center">${left}</div>${heading?'<h1 class="headline">'+heading+'</h1>':''}${tools()}</header>`;
  }
  function change(name, content) {
    stopWaits();
    hush();
    if(dispose) { dispose(); dispose=null; }
    modal='';
    lastFocus=null;
    overlay.hidden=true;
    overlay.innerHTML='';
    view.inert=false;
    $('#toast').hidden=true;
    $('#effects').innerHTML='';
    screen=name;
    document.body.dataset.screen=name;
    resize();
    sound.scene(['play','draw'].includes(name)?'play':name==='ending'||name==='win'?'win':name==='home'?'home':'map');
    view.innerHTML=content;
  }
  function popup(name,contents,cls='') {
    if (!modal) {
      lastFocus=document.activeElement;
      hush();
      if (screen==='play' && run?.demo) clearTimeout(memoryTimer);
    }
    modal=name;
    view.inert=true;
    overlay.hidden=false;
    overlay.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="dialog-title" class="panel ${cls}">${round('close','times','关闭')}${contents}</section>`;
    if (document.body.classList.contains('keys')) $('button',overlay)?.focus({preventScroll:true});
  }
  function close() {
    hush();
    modal='';
    view.inert=false;
    overlay.hidden=true;
    overlay.innerHTML='';
    if(document.body.classList.contains('keys')) lastFocus?.focus({preventScroll:true});
    if (screen==='play' && run?.demo && run.g.type==='rhythm') demonstrate(350);
  }
  function settings() {
    const options = [['music','music','背景音乐'],['sfx','bell','游戏音效'],['voice','commenting','自动朗读'],['slow','clock-o','慢速演示和朗读'],['calm','leaf','减少动画']];
    popup('settings',`<h2 id="dialog-title">游戏设置</h2>
      <div class="option-list">${options.map(([id,ic,n])=>btn('switch',icon(ic)+n+`<span class="toggle ${user[id]?'on':''}">${user[id]?'开':'关'}</span>`,'option',n+(user[id]?'，已开启':'，已关闭'),id)).join('')}</div>
      <div class="flex justify-center gap-5">${btn('guide',icon('heart')+' 亲子手册','pill small')}${screen!=='home'?btn('home',icon('home')+' 回首页','pill small'):bridge?.quit?btn('quit','退出游戏','pill small'):''}</div>`, 'settings');
  }
  function guide() {
    popup('guide',`<h2 id="dialog-title">亲子手册</h2>
      <p class="guide-count">已送达 ${earned().length} 封信　·　完成 ${user.progress.reduce((a,b)=>a+b,0)} / 27 个任务</p>
      <div class="guide">
        <p><b>让孩子自己出发</b>每封信有三个小任务，完成一个就自动存档。不计时、不扣分。听不清就点喇叭，卡住了就点小灯泡。</p>
        <p><b>听听他的办法</b>找规律时请他说出下一张是什么。记顺序时，可以用拍手打节拍。听信时，先请他复述一遍。</p>
        <p><b>一起收信</b>每送到一封信，就能在邮票册里听回信、画明信片。你们可以轮流出题，也可以在这里休息。</p>
        <p class="privacy">进度和画作只存本机。朗读使用本地普通话语音。方向键选按钮，回车确认，Esc 返回，F 全屏。</p>
      </div>${btn('settings','知道啦','pill gold small')}`, 'wide');
  }
  function glints(count=11) {
    return `<div class="glints absolute inset-0 pointer-events-none" aria-hidden="true">${Array.from({length:count},(_,i)=>
      `<i style="top:${6+(i*43+19)%85}%;left:${3+(i*71+11)%95}%;animation-delay:-${i*.43}s;--sz:${13+(i*17)%24}px"></i>`).join('')}</div>`;
  }
  function home() {
    const start = earned().length===9?'再去冒险':user.progress.some(Boolean)?'继续冒险':'开始冒险';
    change('home',head('')+glints()+`
      <section class="home-menu flex flex-col items-center">
        <h1><img src="assets/logo.png" alt="星星小邮差" draggable="false"></h1>
        ${btn('start','<span class="playicon">'+icon('play')+'</span>'+start,'pill gold big')}
        ${btn('album','<span class="book-icon">'+icon('book')+'</span> 邮票册','pill album-link')}
      </section>`);
  }
  function map() {
    const i=resume(), finished=earned().length===9;
    const active=Math.floor(i/3);
    const routes = islands.map((name,k)=>{
      const n=earned().filter(x=>Math.floor(x/3)===k).length;
      return btn('island',`<span class="islabel"><b>${name}</b><span class="stars">${[0,1,2].map(s=>icon(s<n?'star':'star-o')).join('')}</span></span>${active===k&&!finished?'<span class="pin">'+icon('envelope')+'</span>':''}`,'island island'+k+(active===k&&!finished?' current':''),name+'，已送达'+n+'封',k);
    }).join('');
    change('map',head(round('home','home','首页')+btn('album',icon('book')+' '+earned().length+' / 9','pill tally','邮票册')+btn('relay',icon('heart')+' 亲子接力','pill tally relay-link'),'飞行地图')+
      `<div class="islands">${routes}</div>
      <div class="map-next flex items-center">
        ${finished?btn('ending',icon('star')+' 看星空','pill gold'):btn('journey',friend(i,92)+'<span>'+letters[i].title+'</span><b>出发 '+icon('chevron-right')+'</b>','pill journey','出发，'+letters[i].title,i)}
      </div>`+glints(6));
    speak(finished?'九封信都送到了，一起去看星星吧！':'小邮差，选一座岛，或者点出发，去给'+names[i]+'送信吧！');
  }
  function island(k) {
    popup('island',`<h2 id="dialog-title">${islands[k]}</h2><p>想给谁送信呢？</p>
      <div class="flex select-letters">${[3*k,3*k+1,3*k+2].map(i=>btn('journey',
        friend(i,180)+'<strong>'+letters[i].title+'</strong>'+tag(user.progress[i]===3?'已送达 · 再玩':user.progress[i]?'继续送信':'去送信',user.progress[i]===3?'mint':''),
        'letter-choice',letters[i].title,i)).join('')}</div>`,'wide');
    speak(islands[k]+'。想给谁送信呢？');
  }

  // 同一台设备轮流玩。寄件人选好暗号后，交接屏会遮住答案。
  // 这一封短笺只存在内存里，不会改变主线进度。
  let relay;
  function startRelay() {
    relay={secret:[],picked:[],phase:'write',choices:shuffle([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]).slice(0,6)};
    change('relay',head(round('map','map','飞行地图'),'亲子接力')+'<section class="paper relay"></section>');
    renderRelay();
    speak('请一个人先选两到五个宝贝，排成一句暗号。另一个人先闭上眼睛。');
  }
  function relayVoice() {
    if(user.muted)commands.mute();
    const seq=relay.secret.map(id=>items[id]);
    speak('请按顺序装好，'+seq.join('，然后是')+'。',true);
  }
  function renderRelay() {
    const {phase,secret,picked,choices}=relay;
    const el=$('.relay');
    const write=phase==='write', look=phase==='look';
    const done=phase==='done', handoff=phase==='handoff';
    if(handoff) {
      el.innerHTML=`<div class="sealed">${icon('envelope')}${icon('heart')}</div>
        <h2>把信交给下一位小邮差</h2>
        <p>出题的人可以用自己的话描述宝贝，记得按顺序哦。</p>
        ${btn('receive',icon('envelope-open')+' 我来收信','pill gold')}`;
      speak('信封好啦！请下一位小邮差来收信。');
      return;
    }
    const title=write?'偷偷选 2 ～ 5 个宝贝，可以重复哦':done?'暗号对上啦！':look?'看一看，记住宝贝的顺序':'听听暗号，按顺序装好宝贝';
    const line=write||look?secret:picked;
    const slots=Array.from({length:write?5:secret.length},(_,k)=>
      `<span class="slot ${line[k]!=null?'filled':''}">${line[k]==null?icon('star-o'):item(line[k],88)}</span>`).join('');
    const opts=choices.map(n=>btn('parcel',item(n,118),'choice',items[n],n)).join('');
    const toolbar=write?
      btn('undoParcel',icon('undo')+' 撤回','pill small')+btn('seal',icon('envelope')+' 封好信','pill gold small'):
      done?btn('map','回地图','pill small')+btn('relay',icon('exchange')+' 交换角色','pill gold small'):
      look?btn('receive',icon('check')+' 记好啦','pill gold small'):
      btn('listen',icon('volume-up')+' 听暗号','pill gold small')+btn('peek',icon('eye')+' 看一看','pill small');
    el.innerHTML=`<h2 aria-live="polite">${title}</h2>
      <div class="slots flex justify-center">${slots}</div>
      ${look||done?'<div class="relay-friends">'+friend(done?0:2,163)+friend(8,177)+friend(1,163)+'</div>':'<div class="parcel-row">'+opts+'</div>'}
      <div class="flex justify-center gap-6">${toolbar}</div>`;
  }
  function parcel(n,b) {
    const {phase,secret,picked}=relay;
    if(phase==='write'){
      if(secret.length>=5) {speak('装满啦，点一下封好信吧。');return;}
      secret.push(n);
      play('note',secret.length);
      speak(items[n]);
    } else if(phase==='receive'){
      if(secret[picked.length]!==n) {
        play('no');
        b.classList.add('wiggle');
        later(()=>b.classList.remove('wiggle'),440);
        speak('再听听暗号，或者点眼睛看一看。');
        return;
      }
      picked.push(n);
      play('note',picked.length);
      if(picked.length===secret.length) {
        relay.phase='done';
        play('win');confetti();
        speak('暗号对上啦，换个人出题吧！');
      }
    }
    renderRelay();
  }
  function album(page=0) {
    albumPage=page;
    const ids=Array.from({length:9},(_,i)=>i);
    change('album',head(round('back','arrow-left','返回')+round('map','map','飞行地图'),'邮票册')+
      `<section class="paper collection"><div class="album-top flex items-center justify-between">
       <span>${icon('star')} 已收集 ${earned().length} / 9</span>
       ${btn('draw',icon('paint-brush')+' 画张明信片','pill gold small')}</div>
       <div class="stamp-grid">${ids.map(i=>btn('letter',stamp(i,150,user.progress[i]!==3)+
        '<span class="stamp-name">'+names[i]+'</span>','stamp-slot',names[i]+(user.progress[i]!==3?'，去送信':'的回信'),i)).join('')}</div>
       <div class="album-tip">${earned().length?'点亮的邮票里，藏着朋友的回信':'送到第一封信，收集你的第一张邮票吧！'}</div></section>`);
    speak(earned().length?'点一点彩色邮票，听听朋友的回信吧！':'点击小动物，去送信，就能得到它的邮票啦！');
  }
  function draw() {
    const unlocked=earned();
    if(!unlocked.length) {
      popup('locked',`<h2 id="dialog-title">还差一枚邮票</h2>${friend(8,200)}<p>先送到一封信，就可以用邮票画明信片啦！</p>${btn('journey','去送信 '+icon('arrow-right'),'pill gold','',resume())}`);
      speak('先送到一封信，就可以用邮票画明信片啦！');
      return;
    }
    change('draw','');
    dispose=window.Postcard.mount(view,{unlocked,back:()=>album(albumPage),speak,play,friend,item});
  }
  function readLetter(i) {
    if (user.progress[i]!==3) return journey(i);
    const l=letters[i];
    popup('letter',`<h2 id="dialog-title">${names[i]}的回信</h2>
      <div class="reply flex items-center">${stamp(i,200)}<p>${l.reply}</p></div>
      <div class="talk">${icon('comments')} 一起聊聊<br><strong>${l.talk}</strong></div>
      <div class="flex justify-center gap-6">${round('read','volume-up','听回信')}${btn('journey','再送一次','pill small','',i)}${btn('draw',icon('pencil')+' 画回信','pill gold small')}</div>`,'wide');
    overlay.dataset.id=i;
    speak(l.reply);
  }

  function journey(i) {
    lesson=i;
    part=user.progress[i]%3;
    user.last=i;
    save();
    play('takeoff');
    task();
  }
  function task() {
    const l=letters[lesson], g=l.games[part];
    const choices = g.type==='where' ? g.choices : shuffle(g.choices||[]);
    run = {g, choices, picks:[], demo:false, done:false, busy:false, errors:0, hint:0, cards:[], open:[], matched:[], pos:0, stars:[], path:[0]};
    const r=run;
    if (g.type==='rhythm') {
      r.answer = shuffle(choices).slice(0,g.count);
      if (g.count>=3 && Math.random()<.5) r.answer[g.count-1]=r.answer[0];
    } else if(g.type==='pattern') {
      const period = [2,3].find(d=>g.seq.every((v,i)=>i<d||v===g.seq[i-d]));
      r.answer=[g.seq[g.seq.length-period]];
    } else if (g.type==='match') {
      r.cards=shuffle([...choices,...choices]);
    } else if (g.type==='missing') {
      r.line=shuffle(choices);
      r.answer=[shuffle(choices)[0]];
      r.demo=true;
    } else r.answer=g.answer;
    const progress = [0,1,2].map(n=>`<span class="step ${part>n?'past':n===part?'now':''}">${n<part?icon('check'):n+1}</span>`).join('<i></i>');
    change('play',head(round('map','map','飞行地图')+tag(l.title,'title-tag'))+
      `<div class="steps flex items-center justify-center" aria-label="第 ${part+1} 个任务，共三个">${progress}</div>
      <section class="mission ${g.type}">
        <div class="question flex items-center">
          <div class="speaker">${friend(lesson,168)}</div>
          <section><h2>${kinds[g.type]}</h2><p aria-live="polite" id="prompt">${g.q}</p></section>
          ${round('speak','volume-up','再听一遍')}
        </div>
        <div class="board"></div>
        <div class="actions flex justify-center items-center gap-6"></div>
      </section>`);
    board();
    sayPrompt();
    if(g.type==='rhythm') demonstrate(user.voice&&!user.muted?2900:850);
    else if(g.type==='missing') previewMissing();
  }
  const prompt = () => $('#prompt');
  const sayPrompt = (manual=false) => speak(prompt().textContent,manual);
  const taskText = () => {
    if (run.g.type==='missing'&&!run.demo) return '哪个宝贝藏起来了？';
    if (run.g.type==='rhythm'&&!run.demo) return '轮到你啦！照着刚才的顺序点。';
    return run.g.q;
  };
  function actions(html) {
    $('.actions').innerHTML=html;
  }
  const hintBtn = () => btn('hint',icon('lightbulb-o')+' 提示','pill small hint');
  const replayBtn = () => btn('replay',icon('repeat')+' 再看一次','pill small');
  const countSlots = (r) => `<div class="slots flex justify-center items-center">${r.answer.map((v,i)=>`<span class="slot ${r.picks.length>i?'filled':''}">${i<r.picks.length?item(r.picks[i],85):icon('star-o')}</span>`).join('')}</div>`;
  const rack = (seq, missing=false) => `<div class="rack flex items-center justify-center">
    ${seq.map((n,i)=>`<div style="--j:${i};--angle:${[-5,2,-2,4,-3,4][i]}deg" class="ticket ${n==null?'blank':''}">${n==null?'?':item(n,122)}</div>`).join('')}</div>`;
  function board() {
    const r=run, g=r.g;
    const field=$('.board');
    field.className='board';
    if(g.type==='match') return pairs();
    if(g.type==='route') return routeBoard();
    let upper = countSlots(r);
    if (g.type==='pattern') upper=rack([...g.seq,r.picks[0]]);
    if (g.type==='missing') upper=rack(r.line.map(n=>n===r.answer[0]&&!r.demo&&!r.done&&r.picks.length===0?null:n));
    const opts = r.choices.map((n,i)=>{
      const picked = r.picks.includes(n) && g.type!=='rhythm';
      return btn('pick',item(n,159)+(picked?icon('check-circle'):''),'choice'+(picked?' picked':''),items[n],n);
    }).join('');
    field.innerHTML = upper+`<div class="choices flex items-center justify-center">${opts}</div>`;
    if(g.type==='missing'&&r.demo) {
      $('.choices').innerHTML=btn('ready',icon('eye')+' 记好啦','pill gold');
      actions('');
    } else {
      actions((['rhythm','missing'].includes(g.type)?replayBtn():'')+hintBtn());
    }
  }
  function highlight(n) {
    const t=$(`[data-act="pick"][data-v="${n}"]`);
    if(!t) return;
    t.classList.add('lit');
    play('note',run.choices.indexOf(n)*2);
    later(()=>t.classList.remove('lit'),580);
  }
  function demonstrate(delay=280) {
    const r=run;
    clearTimeout(memoryTimer);
    r.demo=true;
    r.picks=[];
    prompt().textContent=r.g.q;
    board();
    $('.board').classList.add('demo');
    actions(tag(icon('eye')+' 仔细看哦','watch'));
    let i=0;
    function tick() {
      if (modal || r!==run || screen!=='play') return;
      if (i===r.answer.length) {
        r.demo=false;
        prompt().textContent=taskText();
        board();
        speak('轮到你啦！');
        return;
      }
      highlight(r.answer[i++]);
      memoryTimer=setTimeout(tick,user.slow?1400:950);
    }
    memoryTimer=setTimeout(tick, delay);
  }
  function previewMissing() {
    run.demo=true;
    prompt().textContent=run.g.q;
    board();
  }
  function pick(n,b) {
    const r=run, type=r.g.type;
    if(r.demo||r.busy||r.done || (type!=='rhythm' && r.picks.includes(n))) return;
    if(type==='group'?r.answer.includes(n):n===r.answer[r.picks.length]) {
      r.picks.push(n);
      const end=r.picks.length===r.answer.length;
      board();
      if(type==='rhythm') highlight(n);
      if(end) return success();
      if(type!=='rhythm') play('up');
      prompt().textContent=taskText();
      if(type==='group') speak('还有'+(r.answer.length-r.picks.length)+'个。');
    } else {
      wrong(b);
    }
  }
  function pairs() {
    const r=run;
    const html=r.cards.map((n,i)=>{
      const found = r.matched.includes(i);
      const shown = found||r.open.includes(i);
      return btn('flip',shown?item(n,145):'<span class="back-art">'+icon('envelope')+icon('star')+'</span>',
        'choice memory '+(found?'paired':shown?'reveal':'down'),shown?items[n]:'第'+(i+1)+'张邮票',i);
    }).join('');
    $('.board').innerHTML = `<div class="pair-board" style="--cols:${r.cards.length/2}">${html}</div>`;
    actions(hintBtn());
  }
  function flip(i) {
    const r=run;
    if(r.busy||r.done||r.open.includes(i)||r.matched.includes(i))return;
    r.open.push(i);
    play('page');
    pairs();
    const [a,b]=r.open;
    if(b==null)return;
    r.busy=true;
    const paired=r.cards[a]===r.cards[b];
    if(paired) play('yes');
    later(()=>{
      r.busy=false;
      if(paired) r.matched.push(a,b);
      else r.errors++;
      r.open=[];
      pairs();
      if(r.matched.length===r.cards.length) success();
      else if (!paired && r.errors%3===0) hint();
    },paired?390:user.slow?1750:1150);
  }
  function near(a,b,cols) {
    return Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols))===1;
  }
  function routeBoard() {
    const r=run, g=r.g, count=g.cols*3;
    $('.board').innerHTML=`<div class="grid-route" style="--cols:${g.cols}">${Array.from({length:count},(_,n)=>{
      const isRock=g.rocks.includes(n);
      const star=g.stars.includes(n)&&!r.stars.includes(n);
      const reached=n===r.pos;
      const goal=n===count-1;
      const neighbor=!isRock && near(n,r.pos,g.cols);
      const label=reached?'小兔':isRock?'石头':star?'星星':goal?names[lesson]:neighbor?'可以走':'空格';
      const content=reached?friend(8,122):isRock?'<span class="stone"></span>':star?item(12,95):goal?friend(lesson,101):neighbor?icon('circle'):r.path.includes(n)?icon('paw'):'';
      return btn('move',content,'cell'+(reached?' here':isRock?' rock':neighbor?' nearby':'')+(goal?' finish':''),label+'，第'+(Math.floor(n/g.cols)+1)+'排第'+(n%g.cols+1)+'格',n);
    }).join('')}</div>`;
    actions(btn('restart',icon('repeat')+' 重走','pill small')+tag(icon('star')+' '+r.stars.length+' / '+g.stars.length,'stars-left')+hintBtn());
  }
  function move(n,b) {
    const r=run, g=r.g;
    if(r.done||n===r.pos)return;
    if(g.rocks.includes(n)||!near(n,r.pos,g.cols)) return wrong(b,'点小兔身边的格子，绕开石头吧。');
    if(n===g.cols*3-1 && r.stars.length<g.stars.length) return wrong(b,'还有星星在等你呢！');
    r.pos=n;
    r.path.push(n);
    const star=g.stars.includes(n)&&!r.stars.includes(n);
    if(star)r.stars.push(n);
    play(star?'yes':'tap');
    routeBoard();
    if(n===g.cols*3-1)return success();
    prompt().textContent=r.stars.length===g.stars.length?'星星收齐啦，去右下角送信吧！':g.q;
  }
  // 在当前位置与已收集星星的组合中搜索，不给出穿过障碍或提前到达终点的提示。
  function nextStep() {
    const {pos,stars,g}=run;
    const end=3*g.cols-1;
    const q=[{cell:pos,got:stars,first:null}];
    const seen=new Set();
    while(q.length) {
      const {cell,got,first}=q.shift();
      if(cell===end&&got.length===g.stars.length)return first;
      const key=cell+':'+[...got].sort().join();
      if(seen.has(key)) continue;
      seen.add(key);
      for(const n of [cell+1,cell+g.cols,cell-1,cell-g.cols]){
        if(n<0||n>end||!near(cell,n,g.cols)||g.rocks.includes(n)||(n===end&&got.length!==g.stars.length))continue;
        q.push({cell:n,got:g.stars.includes(n)&&!got.includes(n)?[...got,n]:got,first:first??n});
      }
    }
  }
  function hint() {
    const r=run, g=r.g;
    if(r.done||r.busy||r.demo)return;
    ++r.hint;
    play('hint');
    let el;
    if(g.type==='match') {
      const i=r.open[0]??r.cards.findIndex((_,k)=>!r.matched.includes(k));
      const j=r.cards.findIndex((n,k)=>n===r.cards[i]&&i!==k);
      const t=r.open.length?j:i;
      el=$(`[data-act="flip"][data-v="${t}"]`);
    } else if(g.type==='route') {
      el=$(`[data-act="move"][data-v="${nextStep()}"]`);
    } else if(g.type==='rhythm' && r.hint===1 && !r.picks.length) {
      speak(g.hint);
      return demonstrate(3000);
    } else {
      const n = g.type==='group'?r.answer.find(n=>!r.picks.includes(n)):r.answer[r.picks.length];
      if (r.hint>=2||r.errors>=2||['missing','rhythm'].includes(g.type)) el=$(`[data-act="pick"][data-v="${n}"]`);
    }
    const tip=el?'试试会发光的这一个。':g.hint;
    prompt().textContent=tip;
    speak(tip);
    if (el) {
      el.classList.add('suggest');
      later(()=>el.classList.remove('suggest'),4200);
    }
    later(()=>{if (!r.done && prompt()?.textContent===tip) prompt().textContent=taskText();},4500);
  }
  function wrong(b,msg) {
    const r=run;
    r.errors++;
    b?.classList.add('wiggle');
    play('no');
    later(()=>b?.classList.remove('wiggle'),420);
    if(r.errors%2===0)return hint();
    speak(msg||'再想想，你可以再试一次。');
    if(msg) {
      prompt().textContent=msg;
      later(()=>{if (!r.done && prompt()?.textContent===msg)prompt().textContent=taskText();},2800);
    }
  }
  function confetti() {
    if(user.calm)return;
    $('#effects').innerHTML=Array.from({length:48},(_,i)=>`<i style="left:${Math.random()*100}%;background:${['#ffa83c','#77edc8','#f85853','#ffeb82','#54adff','#ffafdc'][i%6]};animation-delay:${Math.random()*.75}s;animation-duration:${1.4+Math.random()}s"></i>`).join('');
    later(()=>$('#effects').innerHTML='',3400);
  }
  function success() {
    const r=run;
    if(r.done)return;
    r.done=true;
    const wasAll=earned().length===9;
    user.progress[lesson]=Math.max(part+1,user.progress[lesson]);
    save();
    play('yes');
    const phrase=({rhythm:'顺序全对啦！',match:'全都配成对啦！',route:'送到啦！',group:'都找齐啦！',missing:'被你找到啦！',pattern:'你找到规律啦！'})[r.g.type]||'选对啦！';
    prompt().textContent=phrase;
    speak(phrase);
    actions(tag(icon('check-circle')+' '+phrase,'good'));
    $$('.step')[part].className='step past';
    $$('.step')[part].innerHTML=icon('check');
    confetti();
    later(()=>{
      if(part===2) return win(!wasAll&&earned().length===9);
      part++;
      task();
    },1900);
  }
  function win(final) {
    const l=letters[lesson], n=next(), all=n===-1;
    const nextBtn=all?btn('ending',icon('star')+' 看星空','pill gold'):btn('journey','下一封信 '+icon('arrow-right'),'pill gold','',n);
    change('win',head(round('home','home','首页')+round('album','book','邮票册'))+
      `<section class="paper delivered">
        <h1>${all?'九封信都送到啦！':'信送到啦！'}</h1>
        <div class="reply flex items-center">
          <div class="won">${stamp(lesson,255)}<b>${icon('star')} ${earned().length} / 9</b></div>
          <section><h2>${names[lesson]}的回信 ${round('again','volume-up','听回信')}</h2><p>${l.reply}</p></section>
        </div>
        <div class="flex justify-center gap-7 winning-buttons">${btn('map',icon('map')+' 看地图','pill')}${nextBtn}</div>
      </section>`);
    play('stamp');
    later(()=>play(final?'end':'win'),360);
    later(()=>speak(l.reply),1050);
    confetti();
  }
  function ending() {
    change('ending',head(round('home','home','首页'))+glints(20)+`
       <section class="finale"><h1>每一颗星星，都是一声谢谢。</h1>
       ${btn('album',icon('book')+' 翻开邮票册','pill gold small')}</section>`);
    play('end');
    speak('看，九颗星星！每一颗星星，都是一声谢谢。晚安，小邮差。');
  }

  function back() {
    if(modal) return close();
    if(screen==='draw')return album(albumPage);
    if(screen==='album')return from==='map'||from==='win'?map():home();
    if(screen==='play'||screen==='win'||screen==='ending'||screen==='relay')return map();
    if(screen==='map')return home();
    settings();
  }
  function toggleFull() {
    if(bridge?.toggleFullscreen) bridge.toggleFullscreen();
    else {
      const root=document.documentElement;
      const result=(document.fullscreenElement||document.webkitFullscreenElement)
        ?(document.exitFullscreen||document.webkitExitFullscreen).call(document)
        :(root.requestFullscreen||root.webkitRequestFullscreen).call(root);
      result?.catch(()=>toast('当前浏览器不支持全屏。'));
    }
  }
  const commands={
    home, close, settings, guide, map, back, draw, ending, full:toggleFull, quit:()=>bridge?.quit(),
    relay:startRelay, parcel, listen:relayVoice,
    undoParcel:()=>{relay.secret.pop();renderRelay();},
    seal:()=>{
      if(relay.secret.length<2) {
        toast('至少选两个宝贝哦！');
        speak('至少选两个宝贝哦！');
        return;
      }
      play('mail');
      relay.phase='handoff';renderRelay();
    },
    receive:()=>{
      hush();
      relay.phase='receive';renderRelay();
      if(!relay.picked.length)speak('听家人说暗号，或点喇叭听一听。');
    },
    peek:()=>{hush();relay.phase='look';renderRelay();},
    mute: () => {
      user.muted=!user.muted;
      if (!user.muted&&!user.music&&!user.voice&&!user.sfx)user.sfx=true;
      applySettings();
      save();
      const b=$('[data-act="mute"]');
      b.innerHTML=icon(user.muted?'volume-off':'volume-up');
      b.setAttribute('aria-label',user.muted?'打开声音':'静音');
      play('up');
    },
    switch: (_,b) => {
      const id=b.dataset.v;
      user[id]=!user[id];
      if(user[id]&&['voice','music','sfx'].includes(id)&&user.muted) commands.mute();
      applySettings();
      save();
      settings();
      if (document.body.classList.contains('keys')) $(`[data-v="${id}"]`,overlay)?.focus();
      if (id==='voice'&&user.voice)speak('你好呀，小邮差！',true);
    },
    start:()=>{play('mail');map();}, journey, island, letter:readLetter,
    album:()=>{from=screen; play('page');album();},
    read:()=>speak(letters[+overlay.dataset.id].reply,true),
    again:()=>speak(letters[lesson].reply,true),
    speak:()=>{if(user.muted)commands.mute();sayPrompt(true);},
    pick, flip, move, hint,
    restart:()=>{if(!run.done)task();},
    ready:()=>{run.demo=false;prompt().textContent=taskText();board();sayPrompt();},
    replay:()=>{
      if (run.done)return;
      if (run.g.type==='rhythm') {hush();demonstrate();}
      else { previewMissing();sayPrompt(); }
    }
  };
  function unlock(){sound.unlock();}
  document.addEventListener('pointerdown',()=>{
    unlock();
    document.body.classList.remove('keys');
  },true);
  document.addEventListener('click',event=>{
    if (event.target===overlay)return close();
    const b=event.target.closest('button[data-act]');
    if(!b || b.disabled)return;
    const action=b.dataset.act;
    if (!commands[action])return;
    if(screen==='play'&&run?.done&&action!=='mute') return;
    const t=performance.now();
    if(t-lastPress<125&&lastPress!==0)return;
    lastPress=t;
    const keyFocus=document.body.classList.contains('keys');
    const n=+b.dataset.v;
    if(!['move','pick','flip','hint','mute'].includes(action))play('tap');
    commands[action](n,b);
    if(keyFocus&&!b.isConnected) {
      const root=modal?overlay:view;
      const best=$(`[data-act="${action}"][data-v="${n}"]`,root) || $('.gold,.choice,.nearby',root)||$('button',root);
      best?.focus({preventScroll:true});
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    unlock();
    document.body.classList.add('keys');
    if(e.key==='Escape') { e.preventDefault();back();return; }
    if (e.key.toLowerCase()==='f'&&$('[data-act="full"]')) {toggleFull();return;}
    const root=modal?overlay:view;
    const all=$$('button:not(:disabled)',root).filter(b=>b.offsetWidth>0);
    const selected=document.activeElement;
    const first=$('.gold,.choice,.nearby',root)||all[0];
    if(e.key==='Tab') {
      e.preventDefault();
      const i=all.indexOf(selected);
      (i<0? first:all[(i+(e.shiftKey?-1:1)+all.length)%all.length])?.focus({preventScroll:true});
    } else if(['Enter',' '].includes(e.key)&&!all.includes(selected)){
      e.preventDefault();
      first?.focus({preventScroll:true});
    } else if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      if(screen==='play'&&!modal&&run?.g.type==='route'&&!run.done) {
        const d={ArrowUp:-run.g.cols,ArrowDown:run.g.cols,ArrowRight:1,ArrowLeft:-1}[e.key];
        const to=run.pos+d;
        const b=$(`[data-act="move"][data-v="${to}"]`);
        if(b)move(to,b);
        return;
      }
      if(!all.includes(selected))return first?.focus({preventScroll:true});
      const v=['ArrowDown','ArrowUp'].includes(e.key);
      const sign=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
      function mid(b) {
        const rect=b.getBoundingClientRect();
        const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
        return v?[y,x]:[x,y];
      }
      const [a,c]=mid(selected);
      let chosen=null, minimum=Infinity;
      for(const b of all) {
        const [x,y]=mid(b), delta=(x-a)*sign;
        if(delta<=5)continue;
        const score=delta+Math.abs(y-c)*2;
        if(score<minimum) {minimum=score;chosen=b;}
      }
      chosen?.focus({preventScroll:true});
    }
  });
  addEventListener('resize',resize);
  addEventListener('starpostfullscreenchange',resizeTools);
  document.addEventListener('fullscreenchange',resizeTools);
  document.addEventListener('webkitfullscreenchange',resizeTools);
  document.addEventListener('visibilitychange',()=>{
    sound.pause(document.hidden);
    if(document.hidden) {
      hush();
      if(run?.demo)clearTimeout(memoryTimer);
    } else if(!modal&&screen==='play'&&run?.demo&&run.g.type==='rhythm')demonstrate(500);
  });
  window.speechSynthesis?.getVoices();
  applySettings();
  home();
})();
