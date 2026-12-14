const start=require('./preview.cjs')
;(async()=>{
 const {browser,page,click}=await start()
 const shots=async(n,delay=560)=>{
  await page.mouse.move(16,18);await page.waitForTimeout(delay)
  await page.screenshot({path:'steam/实机截图/'+n+'_schinese.jpg',type:'jpeg',quality:94})
 }
 const jump=async id=>{
  await click('map');await click('home');await click('parents');await click('select');await click('level',id)
 }
 try{
  await page.setViewportSize({width:1920,height:1080})
  await page.waitForTimeout(1100)
  await page.screenshot({path:'cover.jpg',type:'jpeg',quality:95})
  await click('start');await click('depart')
  await shots('01-水果排队')
  await click('map');await shots('02-森林邮路')
  await click('home');await click('parents');await click('select');await click('level',10)
  await shots('03-爬上草坡')
  await jump(21)
  await click('flip',2)
  await shots('04-厨房翻翻乐')
  await jump(26);await shots('05-水中谜语')
  await jump(35);await click('choose','key');await shots('06-点灯仪式')
  await click('map');await click('home');await click('music')
  for(let k of [0,3,1,2,4])await click('note',k)
  await shots('07-音乐信',140)
  const codecs=await page.evaluate(async()=>{
    let context=new OfflineAudioContext(1,24000,24000)
    let sec=0
    const list=Object.values(window.GAME_VOICES)
    for(let audio of list){let source=await context.decodeAudioData(Uint8Array.from(atob(audio), c=>c.charCodeAt(0)).buffer);sec+=source.duration}
    return [list.length,sec]
  })
  console.log('全部音频解码',codecs)
 }finally{await browser.close()}
})()
