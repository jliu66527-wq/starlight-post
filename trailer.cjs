// 用原始离线游戏的交互和音轨录制预告，独立浏览器，不改动正式存档。
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process')
const assert=require('assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const {once}=require('node:events')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--mute-audio','--disable-background-networking','--autoplay-policy=no-user-gesture-required']})
 const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
 page.on('pageerror',e=>console.error(e))
 const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-r','30','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-crf','18','-preset','veryfast','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-pix_fmt','yuv420p','-threads','4','film.mp4'],{stdio:['pipe','inherit','inherit']})
 let previous,prevTick=0,started=0,n=0
 try{
 await page.addInitScript(()=>{
  const main=AudioNode.prototype.connect
  const chunks=[]
  AudioNode.prototype.connect=function(dest,...rest){
   if(dest===this.context.destination&&!window.rec){
    const audio=this.context.createMediaStreamDestination()
    main.call(this,audio)
    window.rec=new MediaRecorder(audio.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000})
    rec.ondataavailable=e=>chunks.push(e.data)
    rec.start()
    window.audioTime=Date.now()
   }
   return main.call(this,dest,...rest)
  }
  window.renderMix=()=>new Promise(resolve=>{
   rec.onstop=async()=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(new Blob(chunks))
   }
   rec.stop()
  })
 })
 await page.goto(pathToFileURL(path.resolve('game.html')).href)
 await page.waitForTimeout(800)
 await page.evaluate(()=>{
   const sel=(a,v)=>document.querySelector('[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]'))
   const hit=(a,v)=>{const b=sel(a,v);if(!b||b.disabled)throw Error('no button '+a+':'+v);b.click()}
   let ripple=document.createElement('style')
   ripple.textContent='@keyframes fooTap{from{opacity:1;transform:scale(.45)}to{opacity:0;transform:scale(1.4)}}'
   document.head.append(ripple)
   window.hit=hit
   window.touch=(a,v)=>{
    const el=sel(a,v)
    const box=el.getBoundingClientRect()
    const ring=document.createElement('div')
    ring.style.cssText='pointer-events:none;position:fixed;left:'+(box.x+box.width/2-47)+'px;top:'+(box.y+box.height/2-47)+'px;height:94px;width:94px;border:7px solid #fffce4;box-shadow:0 0 0 5px #fabb35,0 2px 14px #c36416;animation:fooTap .47s ease-out both;z-index:99;border-radius:100%;'
    document.body.append(ring);setTimeout(()=>ring.remove(),490)
    hit(a,v)
   }
   const press=window.enter=id=>{
    let p=document.querySelector('#world').dataset.page
    if(['play','intro'].includes(p))hit('map')
    if(sel('home'))hit('home')
    hit('parents');hit('select');hit('level',id)
   }
 })
 const cd=await page.context().newCDPSession(page)
 cd.on('Page.screencastFrame',e=>{
   cd.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   const t=e.metadata.timestamp*1000
   if(!started||t<started)return
   if(!previous)previous=e.data
   const tick=Math.round((t-started)*.03)
   if(tick<=prevTick)return
   const buf=Buffer.from(previous,'base64')
   for(let j=prevTick;j<tick;j++)encoder.stdin.write(buf)
   prevTick=tick;previous=e.data;n++
 })
 await cd.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1920,maxHeight:1080,everyNthFrame:1})
 started=await page.evaluate(()=>{enter(0);return audioTime})
 assert.ok(started>1e11)
 const shot=async (s,fn)=>{
  await sleep(Math.max(0,started+s*1000-Date.now()))
  await page.evaluate(fn)
  console.log(s,n,prevTick)
 }
 await shot(3.9,()=>touch('choose','pear'))
 await shot(5.6,()=>touch('next'))
 await shot(12.6,()=>touch('note',0))
 await shot(13.25,()=>touch('note',4))
 await shot(14.5,()=>enter(14))
 await shot(18.6,()=>touch('choose','cloud'))
 await shot(20.1,()=>enter(21))
 await shot(23.5,()=>{hit('hint');window.ids=[...document.querySelectorAll('.card.guide')].map(x=>x.dataset.v);touch('flip',ids[0])})
 await shot(24.65,()=>touch('flip',ids[1]))
 await shot(26,()=>touch('flip',document.querySelector('.card.covered').dataset.v))
 await shot(26.85,()=>touch('flip',document.querySelector('.card.covered').dataset.v))
 await shot(29.3,()=>enter(10))
 await shot(32.7,()=>touch('move','up'))
 await shot(33.4,()=>touch('move','up'))
 await shot(34.1,()=>touch('move','right'))
 await shot(35.6,()=>hit('map'))
 await shot(39.1,()=>{hit('home');hit('music')})
 await shot(42.6,()=>touch('note',0))
 await shot(43.02,()=>touch('note',2))
 await shot(43.44,()=>touch('note',4))
 await shot(43.87,()=>touch('note',3))
 await shot(44.28,()=>touch('note',2))
 await shot(45.1,()=>{hit('exitMusic');hit('greet')})
 await shot(51.5,()=>{})
 await cd.send('Page.stopScreencast')
 fs.writeFileSync('film.webm',Buffer.from(await page.evaluate(()=>renderMix()),'base64'))
 console.log('帧数',n,prevTick)
 }finally{encoder.stdin.end();await browser.close();if(encoder.exitCode===null)await once(encoder,'close')}
})()
