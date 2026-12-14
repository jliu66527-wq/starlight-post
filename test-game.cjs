const assert=require('node:assert/strict')
const start=require('./preview.cjs')
;(async()=>{
 const {browser,page,click,snap}=await start()
 const errors=[]
 page.on('pageerror',e=>errors.push(e))
 const until=async(s)=>page.waitForSelector(s,{timeout:6000})
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('starlight-post-v1')))
 const key=k=>page.keyboard.press(k)
 const tap=async (a,v)=>page.evaluate(([a,v])=>{
  let b=document.querySelector('[data-a='+a+']'+(v==null?'':'[data-v="'+v+'"]'))
  if(!b||b.disabled)throw Error('无法点击 '+a+' '+v);b.click()
 },[a,v])
 const data=await page.evaluate(()=>window.STOPS)
 try{
  await click('settings');await snap('settings')
  await click('switch','reduce');await click('switch','voice')
  await click('close')
  await click('parents');await snap('parents',120);await click('select');await snap('sel',120);await click('close')
  await click('start')
  if(await page.locator('[data-a=depart]').count())await click('depart')
  await click('choose','carrot');await click('choose','apple')
  await until('.choice.guide')
  await click('again')
  for(let s=0;s<6;s++){
   if(s){
    await click('stop',s)
    if(await page.locator('[data-a=depart]').count())await click('depart')
   }
   for(let i=0;i<6;i++){
    const lv=data[s].levels[i]
    assert.equal(await page.locator('.task-header h2').textContent(),lv.title)
    if(s===5)await snap(lv.kind,160)
    if(lv.answer)await click('choose',lv.answer)
    else if(lv.kind==='order')for(const id of lv.seq)await click('choose',id)
    else if(lv.kind==='echo'){
     await page.waitForFunction(()=>document.querySelector('.turn')?.textContent.includes('轮到你'),undefined,{timeout:15000})
     if(!s)await click('note',2)
     for(let id of lv.seq)await click('note',id)
    }
    else if(lv.kind==='pairs'){
     for(let pair of lv.pairs){
      await tap('hint')
      const ids=await page.locator('.card.guide').evaluateAll(ls=>ls.map(b=>b.dataset.v))
      assert.equal(ids.length,2)
      for(let id of ids)await tap('flip',id)
     }
    }
    else if(lv.kind==='path'){
     if(!s){await key('ArrowLeft');await key('ArrowUp')}
     await tap('hint')
     let n=0
     while(await page.locator('.direction.guide').count()){
      if(++n>10)throw Error('提示路径未终止')
      await page.locator('.direction.guide').click({timeout:2600})
     }
    }
    assert.equal((await save()).wins.length,6*s+i+1)
    if(!s&&!i)await snap('win',150)
    if(i<5)await tap('next')
    else{
     await click('take')
     if(!s)await snap('letter',170)
     if(s<5)await click('map')
    }
   }
   console.log('送达',data[s].name)
  }
  await click('party');await snap('party',230)
  await click('album');await snap('done',170)
  await click('letter',5);await click('album');await click('returnAlbum');await click('home')
  await click('music')
  for(const n of [2,4,1,0])await tap('note',n)
  await tap('undo');assert.deepEqual((await save()).song,[2,4,1])
  await click('challenge')
  await page.waitForFunction(()=>document.querySelector('.turn')?.textContent.includes('轮到你'))
  for(const n of [2,4,1])await tap('note',n)
  await until('[data-a=fresh]')
  assert.match(await page.locator('.turn').textContent(),/唱/)
  await page.reload()
  await until('[data-a=start]')
  assert.equal((await save()).wins.length,36)
  assert.match(await page.locator('[data-a=start]').textContent(),/重游/)
  await click('parents');await click('resetAsk')
  await click('reset');assert.equal((await save()).wins.length,36)
  await page.locator('[data-a=reset]').hover();await page.mouse.down();await page.waitForTimeout(2300);await page.mouse.up()
  assert.deepEqual((await save()).wins,[])
  assert.deepEqual(errors,[])
  console.log('通过 36 关模拟通关、回信、音乐信接唱、读档、清档测试')
 }catch(e){await snap('fail',0);console.error(e);process.exitCode=1}
 finally{await browser.close()}
})()
