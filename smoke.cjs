const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,250))})
 await page.setContent('<body style="font:36px Arial;padding:40px">Algorithms exam due 18 December 2026 at 5 PM</body>')
 const png=await page.screenshot({clip:{x:0,y:0,width:1100,height:160}})
 const pdf=await page.pdf({width:'1200px',height:'300px'})
 await page.setContent('<img width="1050" src="data:image/png;base64,'+png.toString('base64')+'">')
 const scan=await page.pdf({width:'1200px',height:'300px'})
 await page.goto(require('node:url').pathToFileURL(process.argv[2]||'index.html').href)
 for(const [name,buffer] of [['text.pdf',pdf],['notice.png',png],['scan.pdf',scan]]){
 await page.click('nav .primary')
 await page.setInputFiles('#upload',{name,buffer,mimeType:name.endsWith('pdf')?'application/pdf':'image/png'})
 await page.waitForFunction(()=>!document.querySelector('#review').disabled)
 console.log(name,await page.textContent('#info'),await page.inputValue('#source'))
 await page.click('#review')
 assert.equal(await page.inputValue('#date',{timeout:2500}),'2026-12-18')
 assert.equal(await page.inputValue('#time'),'17:00')
 assert.equal(await page.inputValue('#type'),'Exam')
 await page.keyboard.press('Escape')
 }
 }finally{await browser.close()}
})()
