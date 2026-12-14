const {chromium} = require('playwright')
const url=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'game.html')).href
async function start(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--mute-audio','--disable-background-networking']})
 const page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
 page.on('pageerror',e=>console.error('PAGE',e));page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,180))})
 await page.goto(url)
 const click=async (a,v)=>page.locator('[data-a='+a+']'+(v==null?'':'[data-v="'+v+'"]')).first().click({timeout:13500})
 const snap=async(name,delay=510)=>{await page.waitForTimeout(delay);await page.screenshot({path:'shot-'+name+'.png'})}
 return {browser,page,click,snap}
}
if(require.main===module)(async()=>{
 const {browser,page,click,snap}=await start()
 try{
 await snap('home');await click('start');await snap('game')
 await click('map');await snap('map')
 await click('album');await snap('album')
 await click('returnAlbum');await click('home');await click('music');await snap('music')
 }finally{await browser.close()}
})()
module.exports=start
