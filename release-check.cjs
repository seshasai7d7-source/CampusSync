const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const response=await page.goto('https://campussync-wine.vercel.app/')
  assert.equal(response.status(),200)
  const headers=response.headers()
  assert.equal(headers['x-content-type-options'],'nosniff')
  assert.match(headers['content-security-policy'],/frame-ancestors 'none'/)
  assert.ok(headers['strict-transport-security'])
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:60000})
  assert.ok(await page.evaluate(async()=>!!await caches.match('readers.js')))
  await page.context().setOffline(true)
  await page.reload()
  assert.equal(await page.locator('.links button').count(),9)
  for(const button of await page.locator('.links button').all())await button.click()
  assert.deepEqual(errors,[])
  console.log('HTTPS, headers, reader cache, offline reload and nine views passed')
 }finally{await browser.close()}
})()
