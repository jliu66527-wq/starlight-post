const start=require('./preview.cjs')
;(async()=>{
 const {browser,page,click,snap}=await start()
 const errors=[]
 page.on('pageerror',e=>errors.push(e))
 try{
 await click('start');await snap('intro')
 await page.setViewportSize({width:390,height:844})
 const shoot=async n=>{
  await snap('p'+n,460)
  let cropped=await page.evaluate(()=>[...document.querySelectorAll('#screen button, #modal button,.sheet,.board,.prompt')].filter(b=>b.getBoundingClientRect().width>0).filter(b=>{let r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight}).map(b=>b.className))
  if(cropped.length)console.log('裁剪',n,cropped)
 }
 await shoot('intro');await click('depart');await shoot('pattern');await click('map');await shoot('map')
 await click('album');await shoot('album');await click('returnAlbum');await click('home');await shoot('home')
 await click('settings');await shoot('settings');await click('switch','reduce');await click('close')
 await click('music');await shoot('music')
 await click('exitMusic');await click('parents');await shoot('parents');await click('select');await shoot('select')
 for(let i of [30,31,32,33,34,35]){
  await click('level',i);await shoot('lv'+i)
  await click('map');await click('home');await click('parents');await click('select')
 }
 if(errors.length)throw errors[0]
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})()
