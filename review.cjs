const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({offline:true,viewport:{width:390,height:844}})
 page.setDefaultTimeout(5000)
 page.on('dialog',dialog=>dialog.accept())
 await page.goto(require('node:url').pathToFileURL('index.html').href)
 await page.click('#demo')
 async function importText(text){
  await page.click('nav .primary')
  await page.fill('#source',text)
  await page.click('#review')
 }
 const first='Eligible: CSE students\nProject due 19 December 2026; Exam on 20 December 2026'
 await importText(first)
 assert.match(await page.inputValue('#audience'),/CSE/)
 assert.equal(await page.locator('.task').count(),0)
 await page.click('dialog .primary')
 await page.click('#skip')
 assert.equal(await page.locator('.task').count(),1)
 await importText('Project due 21 December 2026')
 assert.match(await page.innerText('#warnings'),/Changed deadline/)
 await page.selectOption('#target','0')
 await page.click('dialog .primary')
 await page.reload()
 await page.click('.task')
 assert.ok((await page.innerText('dialog')).includes(first))
 console.log('Offline review, skip, revision and history passed')
 }finally{await browser.close()}
})()
